#!/usr/bin/env node
/**
 * Verificacion completa y reproducible de la practica.
 * Requiere Docker Compose en ejecucion. No genera capturas: comprueba resultados.
 *
 * Uso: NODE_PATH="$PWD/inventario/node_modules" node scripts/verificar_todo.js
 */
const { execSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const grpc = require("@grpc/grpc-js");
const protoLoader = require("@grpc/proto-loader");

const RAIZ = path.join(__dirname, "..");
const PEDIDOS = "http://localhost:3000";
const INVENTARIO = "http://localhost:3001";
const PROTO = path.join(RAIZ, "inventario", "inventario.proto");
const LOG = path.join(
  RAIZ,
  "evidencias",
  `verificacion_${new Date().toISOString().replace(/[:.]/g, "-")}.log`,
);

fs.mkdirSync(path.join(RAIZ, "evidencias"), { recursive: true });
const lineas = [];
function log(texto = "") {
  console.log(texto);
  lineas.push(texto);
}

let fallos = 0;
function comprobar(descripcion, real, esperado) {
  const ok = JSON.stringify(real) === JSON.stringify(esperado);
  log(`${ok ? "PASS" : "FAIL"}  ${descripcion}  (esperado ${JSON.stringify(esperado)}, real ${JSON.stringify(real)})`);
  if (!ok) fallos += 1;
}

function sh(comando, opciones = {}) {
  return execSync(comando, {
    cwd: RAIZ,
    encoding: "utf-8",
    stdio: opciones.heredar ? "inherit" : "pipe",
    env: { ...process.env, ...(opciones.env || {}) },
  });
}

async function esperarHttp(intentos = 60) {
  for (let i = 0; i < intentos; i += 1) {
    try {
      const r = await fetch(`${PEDIDOS}/health`);
      if (r.ok) return;
    } catch (_) {
      // todavia no
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Pedidos no respondio en http://localhost:3000/health");
}

async function http(base, metodo, ruta, cuerpo) {
  const respuesta = await fetch(`${base}${ruta}`, {
    method: metodo,
    headers: cuerpo ? { "Content-Type": "application/json" } : undefined,
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  let json = null;
  try {
    json = await respuesta.json();
  } catch (_) {
    json = null;
  }
  return { status: respuesta.status, json };
}

const definicion = protoLoader.loadSync(PROTO, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});
const paquete = grpc.loadPackageDefinition(definicion);
const clienteGrpc = new paquete.inventario.Inventario(
  "localhost:50051",
  grpc.credentials.createInsecure(),
);

function reservarGrpc(sku, cantidad) {
  return new Promise((resolve) => {
    clienteGrpc.reservar(
      { sku, cantidad },
      new grpc.Metadata(),
      { deadline: Date.now() + 5000 },
      (error, respuesta) => {
        if (error) {
          resolve({ codigo: error.code, detalle: error.details });
          return;
        }
        resolve({ codigo: 0, respuesta });
      },
    );
  });
}

function dormir(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function reiniciarNormal() {
  sh("docker compose up -d --force-recreate inventario", {
    env: { RETARDO_MS: "0" },
  });
  sh("docker compose restart pedidos");
  await esperarHttp();
}

async function stock(sku) {
  const r = await http(INVENTARIO, "GET", `/stock/${sku}`);
  return r.json;
}

(async () => {
  log(`Verificacion iniciada: ${new Date().toISOString()}`);
  log("");

  log("== 0. Estado inicial ==");
  await reiniciarNormal();
  comprobar("GET /stock/MOUSE-USB disponible", (await stock("MOUSE-USB"))?.disponible, 40);
  comprobar("GET /stock/HERRERA-USB disponible", (await stock("HERRERA-USB"))?.disponible, 25);
  log("");

  log("== 1. Reservar directo por gRPC ==");
  const casos = [
    ["HERRERA-USB", 0, 3],
    ["TABLET-10", 1, 5],
    ["HERRERA-USB", 999, 9],
    ["MOUSE-USB", 30, 0],
  ];
  for (const [sku, cantidad, esperado] of casos) {
    const r = await reservarGrpc(sku, cantidad);
    comprobar(`Reservar ${sku} cantidad=${cantidad}`, r.codigo, esperado);
    if (sku === "MOUSE-USB" && cantidad === 30) {
      comprobar("Respuesta Reservar 30 MOUSE-USB", r.respuesta, {
        sku: "MOUSE-USB",
        reservado: true,
        restante: 10,
      });
    }
  }
  log("");

  log("== 2. Dos pedidos HTTP de 15 HERRERA-USB ==");
  comprobar("GET stock antes", (await stock("HERRERA-USB"))?.disponible, 25);
  const primero = await http(PEDIDOS, "POST", "/pedidos", { sku: "HERRERA-USB", cantidad: 15 });
  comprobar("Primer POST /pedidos", primero.status, 201);
  comprobar("Primer POST restante", primero.json?.reserva?.restante, 10);
  const segundo = await http(PEDIDOS, "POST", "/pedidos", { sku: "HERRERA-USB", cantidad: 15 });
  comprobar("Segundo POST /pedidos", segundo.status, 409);
  comprobar("GET stock despues", (await stock("HERRERA-USB"))?.disponible, 10);
  log("");

  log("== 3. Inventario detenido (503) ==");
  sh("docker compose stop inventario");
  await dormir(1000);
  const detenido = await http(PEDIDOS, "POST", "/pedidos", { sku: "HERRERA-USB", cantidad: 15 });
  comprobar("POST con Inventario detenido", detenido.status, 503);
  comprobar("Codigo gRPC reportado", detenido.json?.error?.grpc, "UNAVAILABLE");
  sh("docker compose start inventario");
  await esperarHttp();
  log("");

  log("== 4. RETARDO_MS=3000 (504) y saldo posterior ==");
  sh("docker compose up -d --force-recreate inventario", {
    env: { RETARDO_MS: "3000" },
  });
  sh("docker compose restart pedidos");
  await esperarHttp();
  comprobar("GET stock antes del 504", (await stock("HERRERA-USB"))?.disponible, 25);
  const lento = await http(PEDIDOS, "POST", "/pedidos", { sku: "HERRERA-USB", cantidad: 15 });
  comprobar("POST con RETARDO_MS=3000", lento.status, 504);
  comprobar("Codigo gRPC reportado", lento.json?.error?.grpc, "DEADLINE_EXCEEDED");
  log("Esperando 4 s a que el servidor termine de procesar...");
  await dormir(4000);
  comprobar("GET stock despues del 504", (await stock("HERRERA-USB"))?.disponible, 10);
  log("");

  log("== 5. Campo cantidad = 3 solo en la copia de Pedidos ==");
  await reiniciarNormal();
  sh("python3 scripts/cambiar_campo.py pedidos/inventario.proto 3");
  sh("docker compose up -d --force-recreate pedidos");
  await esperarHttp();
  comprobar("GET stock antes", (await stock("HERRERA-USB"))?.disponible, 25);
  const desalineado = await http(PEDIDOS, "POST", "/pedidos", { sku: "HERRERA-USB", cantidad: 15 });
  comprobar("POST con campo 3 en Pedidos", desalineado.status, 400);
  comprobar("Codigo gRPC reportado", desalineado.json?.error?.grpc, "INVALID_ARGUMENT");
  comprobar("GET stock despues (sin descuento)", (await stock("HERRERA-USB"))?.disponible, 25);
  sh("python3 scripts/cambiar_campo.py pedidos/inventario.proto 2");
  sh("docker compose up -d --force-recreate pedidos");
  await esperarHttp();
  log("");

  log("== 6. Estado final ==");
  await reiniciarNormal();
  comprobar("GET stock final HERRERA-USB", (await stock("HERRERA-USB"))?.disponible, 25);
  comprobar("GET stock final MOUSE-USB", (await stock("MOUSE-USB"))?.disponible, 40);

  clienteGrpc.close();
  log("");
  log(fallos === 0 ? "RESULTADO: TODO OK" : `RESULTADO: ${fallos} comprobaciones fallaron`);
  fs.writeFileSync(LOG, `${lineas.join("\n")}\n`, "utf-8");
  console.log(`\nLog guardado en ${LOG}`);
  process.exit(fallos === 0 ? 0 : 1);
})().catch((error) => {
  console.error("ERROR:", error.message);
  fs.writeFileSync(LOG, `${lineas.join("\n")}\nERROR: ${error.stack}\n`, "utf-8");
  process.exit(1);
});

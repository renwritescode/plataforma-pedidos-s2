#!/usr/bin/env node
/**
 * Invoca Reservar directamente contra el servicio Inventario.
 * Uso: node scripts/grpc-casos.js [host:puerto]
 */
const path = require("node:path");
const grpc = require("@grpc/grpc-js");
const protoLoader = require("@grpc/proto-loader");

const host = process.argv[2] || "localhost:50051";
const protoPath = path.join(__dirname, "..", "inventario", "inventario.proto");

const definition = protoLoader.loadSync(protoPath, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});
const proto = grpc.loadPackageDefinition(definition);
const cliente = new proto.inventario.Inventario(
  host,
  grpc.credentials.createInsecure(),
);

const NOMBRE = Object.fromEntries(
  Object.entries(grpc.status)
    .filter(([, valor]) => typeof valor === "number")
    .map(([nombre, valor]) => [valor, nombre]),
);

const casos = [
  { nombre: "cantidad 0", sku: "HERRERA-USB", cantidad: 0 },
  { nombre: "SKU TABLET-10", sku: "TABLET-10", cantidad: 1 },
  { nombre: "999 sobre HERRERA-USB", sku: "HERRERA-USB", cantidad: 999 },
  { nombre: "30 sobre MOUSE-USB", sku: "MOUSE-USB", cantidad: 30 },
];

function reservar(caso) {
  return new Promise((resolve) => {
    cliente.reservar(
      { sku: caso.sku, cantidad: caso.cantidad },
      new grpc.Metadata(),
      { deadline: Date.now() + 5000 },
      (error, respuesta) => {
        if (error) {
          resolve({
            caso: caso.nombre,
            sku: caso.sku,
            cantidad: caso.cantidad,
            estado: NOMBRE[error.code] || `CODE_${error.code}`,
            codigo: error.code,
            detalle: error.details,
          });
          return;
        }
        resolve({
          caso: caso.nombre,
          sku: caso.sku,
          cantidad: caso.cantidad,
          estado: "OK",
          codigo: 0,
          respuesta,
        });
      },
    );
  });
}

(async () => {
  console.log(`Destino gRPC: ${host}`);
  for (const caso of casos) {
    const resultado = await reservar(caso);
    console.log(JSON.stringify(resultado));
  }
  cliente.close();
})();

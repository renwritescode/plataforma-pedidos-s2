import path from "node:path";
import {
  loadPackageDefinition,
  Server,
  ServerCredentials,
  status,
  type sendUnaryData,
  type ServerUnaryCall,
} from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import { buscarSku, esperar, RETARDO_MS } from "./stock";

const GRPC_PORT = Number(process.env.GRPC_PORT ?? 50051);
const PROTO_PATH = path.join(__dirname, "..", "inventario.proto");

interface SolicitudStock {
  sku: string;
}

interface Stock {
  sku: string;
  disponible: number;
}

interface SolicitudReserva {
  sku: string;
  cantidad: number;
}

interface Reserva {
  sku: string;
  reservado: boolean;
  restante: number;
}

function log(mensaje: string): void {
  console.log(`[inventario:grpc] ${new Date().toISOString()} ${mensaje}`);
}

function consultarStock(
  call: ServerUnaryCall<SolicitudStock, Stock>,
  callback: sendUnaryData<Stock>,
): void {
  const sku = call.request.sku;
  const item = buscarSku(sku);

  if (!item) {
    log(`ConsultarStock sku=${sku} -> NOT_FOUND`);
    callback({
      code: status.NOT_FOUND,
      message: `El SKU ${sku} no existe en el inventario`,
    });
    return;
  }

  log(`ConsultarStock sku=${sku} -> ${item.disponible}`);
  callback(null, { sku: item.sku, disponible: item.disponible });
}

function reservar(
  call: ServerUnaryCall<SolicitudReserva, Reserva>,
  callback: sendUnaryData<Reserva>,
): void {
  const sku = call.request.sku;
  const cantidad = call.request.cantidad;

  const ejecutar = async (): Promise<void> => {
    // RETARDO_MS va al inicio, antes de leer el stock.
    // El servidor sigue procesando aunque el cliente haya agotado su deadline.
    if (RETARDO_MS > 0) {
      log(`Reservar sku=${sku} cantidad=${cantidad} esperando ${RETARDO_MS} ms`);
      await esperar(RETARDO_MS);
    }

    // 1. Forma del dato
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      log(`Reservar sku=${sku} cantidad=${cantidad} -> INVALID_ARGUMENT`);
      callback({
        code: status.INVALID_ARGUMENT,
        message: "cantidad debe ser un entero mayor que 0",
      });
      return;
    }

    // 2. Existencia del recurso
    const item = buscarSku(sku);
    if (!item) {
      log(`Reservar sku=${sku} cantidad=${cantidad} -> NOT_FOUND`);
      callback({
        code: status.NOT_FOUND,
        message: `El SKU ${sku} no existe en el inventario`,
      });
      return;
    }

    // 3. Regla de negocio y escritura en el mismo paso sincrono.
    if (cantidad > item.disponible) {
      log(
        `Reservar sku=${sku} cantidad=${cantidad} disponible=${item.disponible} -> FAILED_PRECONDITION`,
      );
      callback({
        code: status.FAILED_PRECONDITION,
        message: `Stock insuficiente para ${sku}: disponible ${item.disponible}, solicitado ${cantidad}`,
      });
      return;
    }

    item.disponible -= cantidad;
    log(
      `Reservar sku=${sku} cantidad=${cantidad} -> OK restante=${item.disponible}`,
    );
    callback(null, {
      sku: item.sku,
      reservado: true,
      restante: item.disponible,
    });
  };

  ejecutar().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    log(`Reservar error inesperado: ${message}`);
    callback({ code: status.UNKNOWN, message });
  });
}

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const paquete = loadPackageDefinition(packageDefinition) as unknown as {
  inventario: {
    Inventario: {
      service: Parameters<Server["addService"]>[0];
    };
  };
};

/**
 * Inicia el servidor gRPC de Inventario en el mismo proceso que el HTTP.
 * Devuelve el Server para poder cerrarlo desde index.ts.
 */
export function iniciarGrpc(): Server {
  const server = new Server();

  server.addService(paquete.inventario.Inventario.service, {
    consultarStock,
    reservar,
  });

  server.bindAsync(
    `0.0.0.0:${GRPC_PORT}`,
    ServerCredentials.createInsecure(),
    (error, puerto) => {
      if (error) {
        console.error(
          `[inventario:grpc] No se pudo enlazar el puerto: ${error.message}`,
        );
        process.exit(1);
      }
      console.log(`[inventario:grpc] escuchando en 0.0.0.0:${puerto}`);
      console.log(
        `[inventario:grpc] stock inicial: ${JSON.stringify(inventarioParaLog())}`,
      );
      console.log(`[inventario:grpc] RETARDO_MS=${RETARDO_MS}`);
    },
  );

  return server;
}

function inventarioParaLog(): Record<string, number> {
  return Object.fromEntries(
    ["MOUSE-USB", "HERRERA-USB", "TECLADO-USB", "MONITOR-24"].map((sku) => [
      sku,
      buscarSku(sku)?.disponible ?? 0,
    ]),
  );
}

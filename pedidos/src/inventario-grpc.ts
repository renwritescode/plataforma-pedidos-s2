import path from "node:path";
import {
  credentials,
  loadPackageDefinition,
  Metadata,
  status,
  type Client,
  type ServiceError,
} from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";

const INVENTARIO_GRPC = process.env.INVENTARIO_GRPC ?? "localhost:50051";
const DEADLINE_MS = Number(process.env.GRPC_DEADLINE_MS ?? 2000);
const CONNECT_TIMEOUT_MS = Number(
  process.env.GRPC_CONNECT_TIMEOUT_MS ?? 300,
);
const PROTO_PATH = path.join(__dirname, "..", "inventario.proto");

interface Reserva {
  sku: string;
  reservado: boolean;
  restante: number;
}

interface InventarioClient extends Client {
  reservar(
    request: { sku: string; cantidad: number },
    metadata: Metadata,
    options: { deadline: number },
    callback: (error: ServiceError | null, response?: Reserva) => void,
  ): void;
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
    Inventario: new (address: string, creds: unknown) => InventarioClient;
  };
};

const cliente = new paquete.inventario.Inventario(
  INVENTARIO_GRPC,
  credentials.createInsecure(),
);

const NOMBRE_DE_CODIGO: Readonly<Record<number, string>> = Object.fromEntries(
  Object.entries(status)
    .filter(([, valor]) => typeof valor === "number")
    .map(([nombre, valor]) => [valor as number, nombre]),
);

export function nombreDesdeGrpc(code: number | undefined): string {
  if (typeof code !== "number") return "UNKNOWN";
  return NOMBRE_DE_CODIGO[code] ?? `CODE_${code}`;
}

/**
 * Espera a que el canal este listo. Un fallo aqui significa que Inventario
 * no esta disponible, no que sea lento: se traduce a UNAVAILABLE (503).
 */
function esperarConexion(): Promise<void> {
  return new Promise((resolve, reject) => {
    cliente.waitForReady(Date.now() + CONNECT_TIMEOUT_MS, (error) => {
      if (error) {
        reject({
          code: status.UNAVAILABLE,
          details: `Inventario no disponible en ${INVENTARIO_GRPC}: ${error.message}`,
        });
        return;
      }
      resolve();
    });
  });
}

/**
 * Invoca Reservar con deadline. Si Inventario tarda mas que el deadline,
 * la promesa se rechaza con DEADLINE_EXCEEDED y Pedidos responde 504.
 */
export async function reservarEnInventario(
  sku: string,
  cantidad: number,
): Promise<Reserva> {
  await esperarConexion();

  return new Promise((resolve, reject) => {
    cliente.reservar(
      { sku, cantidad },
      new Metadata(),
      { deadline: Date.now() + DEADLINE_MS },
      (error, respuesta) => {
        if (error) {
          reject(error);
          return;
        }
        if (!respuesta) {
          reject({
            code: status.UNKNOWN,
            details: "Respuesta vacia de Inventario",
          });
          return;
        }
        resolve(respuesta);
      },
    );
  });
}

export function direccionInventario(): string {
  return INVENTARIO_GRPC;
}

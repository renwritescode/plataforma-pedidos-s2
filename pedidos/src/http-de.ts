import { status } from "@grpc/grpc-js";

/**
 * Tabla de traduccion gRPC -> HTTP en el borde de Pedidos.
 * Los codigos no listados caen en 500 por defecto.
 */
export const HTTP_DE: Readonly<Record<number, number>> = {
  [status.INVALID_ARGUMENT]: 400,
  [status.NOT_FOUND]: 404,
  [status.FAILED_PRECONDITION]: 409,
  [status.DEADLINE_EXCEEDED]: 504,
  [status.UNAVAILABLE]: 503,
};

export function httpDesdeGrpc(code: number | undefined): number {
  if (typeof code !== "number") return 500;
  return HTTP_DE[code] ?? 500;
}

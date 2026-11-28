/**
 * Estado compartido por el servidor HTTP y el servidor gRPC de Inventario.
 *
 * Ambos procesos viven en el mismo proceso Node.js para que el GET /stock
 * y la operacion Reservar vean exactamente el mismo mapa de existencias.
 */

export interface ItemStock {
  sku: string;
  nombre: string;
  disponible: number;
}

/**
 * Catalogo de prueba.
 *
 * HERRERA-USB es el producto propio de esta practica y arranca con 25.
 * MOUSE-USB arranca con 40 para el caso de reservar 30 y obtener restante 10.
 * TABLET-10 no existe a proposito: sirve para provocar NOT_FOUND.
 */
export const inventario: ItemStock[] = [
  { sku: "MOUSE-USB", nombre: "Mouse inalambrico USB", disponible: 40 },
  { sku: "TECLADO-USB", nombre: "Teclado mecanico USB", disponible: 12 },
  { sku: "MONITOR-24", nombre: "Monitor 24 pulgadas", disponible: 5 },
  { sku: "HERRERA-USB", nombre: "Producto propio HERRERA-USB", disponible: 25 },
];

/** Retardo simulado de Inventario, en milisegundos. */
export const RETARDO_MS = Math.max(
  0,
  Number(process.env.RETARDO_MS ?? 1000),
);

export function buscarSku(sku: string): ItemStock | undefined {
  return inventario.find((item) => item.sku === sku);
}

export function esperar(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

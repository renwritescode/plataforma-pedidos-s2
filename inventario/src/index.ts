import express, { Request, Response } from "express";
import { buscarSku, esperar, inventario, RETARDO_MS } from "./stock";
import { iniciarGrpc } from "./grpc";

const PORT = Number(process.env.PORT ?? 3001);

const app = express();
app.use(express.json());

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", servicio: "inventario" });
});

/**
 * GET /stock/:sku sigue siendo la lectura HTTP que usa la evidencia
 * "pasados 3 segundos". La decision y el descuento viven en gRPC.
 */
app.get(
  "/stock/:sku",
  async (req: Request<{ sku: string }>, res: Response) => {
    if (RETARDO_MS > 0) await esperar(RETARDO_MS);

    const item = buscarSku(req.params.sku);
    if (!item) {
      res
        .status(404)
        .json({ error: `sku no encontrado: ${req.params.sku}` });
      return;
    }
    res.json({
      sku: item.sku,
      nombre: item.nombre,
      disponible: item.disponible,
    });
  },
);

const httpServer = app.listen(PORT, () => {
  console.log(
    `Servicio de Inventario HTTP escuchando en http://localhost:${PORT} ` +
      `(retardo: ${RETARDO_MS} ms)`,
  );
  console.log(
    `Stock: ${inventario.map((item) => `${item.sku}=${item.disponible}`).join(", ")}`,
  );
});

const grpcServer = iniciarGrpc();

function cerrar(senal: string): void {
  console.log(`[inventario] ${senal}; cerrando HTTP y gRPC`);
  grpcServer.tryShutdown(() => {
    httpServer.close(() => process.exit(0));
  });
}

process.on("SIGTERM", () => cerrar("SIGTERM"));
process.on("SIGINT", () => cerrar("SIGINT"));

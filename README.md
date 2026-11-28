# Plataforma de Pedidos

Servicio de Pedidos e Inventario de la plataforma de la asignatura
**Arquitectura y Servicios Distribuidos** (PUCE Manabí).

Esta rama **`grpc`** continúa el repositorio de las prácticas anteriores:
Pedidos deja de consultar el stock por su cuenta y usa la operación atómica
**`Reservar`** de Inventario por gRPC.

- `pedidos/`: API de pedidos, sonda de salud, métricas y rutas de reporte con workers. Puerto **3000**.
- `inventario/`: dueño del stock. HTTP en **3001** y gRPC en **50051**.
- `compose.yaml`: levanta ambos servicios en Docker.
- `GUIA_MAESTRA.md`: pasos exactos para ejecutar y tomar las 11 capturas.

Repositorio: <https://github.com/renwritescode/plataforma-pedidos-s2> — rama **`grpc`**.

## Ejecución

```bash
docker compose up -d --build
```

- Pedidos: <http://localhost:3000>
- Inventario HTTP: <http://localhost:3001>
- Inventario gRPC: `localhost:50051`

## Rutas principales

### Pedidos (3000)

```text
GET  /health
GET  /pedidos
POST /pedidos                 # usa Reservar por gRPC
GET  /metricas
GET  /reporte/worker?n=2000000
GET  /reporte/bloqueante?ms=1500
```

### Inventario (3001)

```text
GET  /health
GET  /stock/:sku              # lectura directa para la evidencia del 504
```

### gRPC Inventario (50051)

```text
inventario.Inventario/ConsultarStock
inventario.Inventario/Reservar
```

## Contrato

```proto
service Inventario {
  rpc ConsultarStock (SolicitudStock) returns (Stock);
  rpc Reservar (SolicitudReserva) returns (Reserva);
}

message SolicitudReserva { string sku = 1; int32 cantidad = 2; }
message Reserva { string sku = 1; bool reservado = 2; int32 restante = 3; }
```

La copia de `inventario.proto` en `pedidos/` es idéntica a la de `inventario/`.
El script `07_campo_2.sh` verifica las tres copias (Inventario, Pedidos y Postman).

## Stock de partida

| SKU | Unidades | Uso |
|---|---:|---|
| `MOUSE-USB` | 40 | Caso de 30 unidades: queda en 10. |
| `HERRERA-USB` | 25 | Producto propio: dos pedidos de 15, 201 y 409. |
| `TECLADO-USB` | 12 | Stock adicional. |
| `MONITOR-24` | 5 | Stock adicional. |
| `TABLET-10` | no existe | Caso `NOT_FOUND`. |

## Traducción gRPC → HTTP en Pedidos

| gRPC | HTTP | Cuándo |
|---|---|---|
| `INVALID_ARGUMENT` | 400 | `cantidad` no es entero > 0 |
| `NOT_FOUND` | 404 | El SKU no existe |
| `FAILED_PRECONDITION` | 409 | No hay stock suficiente |
| `DEADLINE_EXCEEDED` | 504 | Inventario tarda más que el deadline de 2000 ms |
| `UNAVAILABLE` | 503 | Inventario detenido o inalcanzable |
| otro | 500 | Error no contemplado |

## Scripts

| Script | Para qué |
|---|---|
| `00_requisitos.sh` | Comprueba Node, Docker, Git y los puertos 3000/3001/50051. |
| `01_levantar.sh` | Construye y levanta los servicios. |
| `02_reset.sh` | Restaura `RETARDO_MS=0` y el stock de fábrica. |
| `03_grpc_casos.sh` | Invoca los 4 casos de `Reservar` por gRPC y guarda log. |
| `04_caso_503.sh` | Detiene Inventario y comprueba el 503. |
| `05_caso_504.sh` | Prepara `RETARDO_MS=3000` para el 504. |
| `05b_caso_504_verificar.sh` | Comprueba el saldo después del 504. |
| `06_campo_3.sh` | Renumera `cantidad` a 3 solo en Pedidos. |
| `07_campo_2.sh` | Restaura el campo 2 y verifica las tres copias. |
| `guardar_captura.sh N` | Mueve la captura más reciente del Escritorio con el nombre de la figura N. |
| `insertar_capturas.py` | Reemplaza los 11 marcadores del Word por las capturas reales. |
| `verificar_todo.sh` | Batería completa automática (después de las capturas). |
| `99_detener.sh` | Detiene los contenedores. |

## Ejecución sin Docker

```bash
cd inventario && npm install && npm run build
RETARDO_MS=0 PORT=3001 GRPC_PORT=50051 node dist/index.js

cd ../pedidos && npm install && npm run build
PORT=3000 INVENTARIO_GRPC=localhost:50051 node dist/index.js
```

## Evidencias

Las capturas reales van en `../_material_apoyo/capturas_evidencia/`.
Los logs de verificación van en `evidencias/` (ignorados por Git).

**No se inventan capturas ni resultados**: las cifras del informe deben salir de la ejecución real.

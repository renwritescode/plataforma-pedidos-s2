# Guía maestra — Reservar por gRPC

Esta es **la única guía que necesitas**. Sustituye a las guías SQL anteriores: los archivos `.sql` de `_material_apoyo/workspace` son material de apoyo y **no se ejecutan** en esta práctica. El entregable real son los dos servicios Node.js de esta carpeta, las capturas de Postman y el PDF con el enlace al repositorio.

Tiempo estimado: 35–50 minutos, incluida la toma de las 11 capturas.

## Chuleta de comandos

```bash
cd "/Users/ren/Downloads/PUCE_Entregables/Arquitectura y Servicios Distribuidos/Parcial 2/Trabajo Autónomo Reservar por gRPC/plataforma-pedidos-s2"
./scripts/00_requisitos.sh
./scripts/01_levantar.sh

# Postman: figuras 1, 2, 3 y 4 (gRPC, en ese orden)
./scripts/02_reset.sh
# Postman: figuras 5 y 6 (201 y 409)

./scripts/04_caso_503.sh
# Postman: figura 7 (503)

./scripts/05_caso_504.sh
# Postman: figura 8 (504), esperar 4 s, figura 9 (GET = 10)

./scripts/06_campo_3.sh
# Postman: figura 10 (400) y figura 11 (GET = 25)
./scripts/07_campo_2.sh

./scripts/verificar_todo.sh
python3 scripts/insertar_capturas.py
```

El detalle de qué petición abrir y qué debe responder cada figura está en las secciones siguientes.

---

## 0. Qué vas a entregar

1. Repositorio en GitHub con la rama **`grpc`** publicada.
2. Las **11 capturas reales** en `_material_apoyo/capturas_evidencia/`.
3. El informe Word con las capturas insertadas.
4. El **PDF final** exportado, con el enlace al repositorio y a la rama dentro del documento.

No se entrega SSMS, ni scripts SQL, ni capturas generadas por IA. Cada figura debe salir de una ejecución real en tu máquina.

### Qué se importa y qué no

| Archivo o carpeta | Qué haces |
|---|---|
| `inventario/inventario.proto` | Lo carga el servidor Inventario al arrancar. También es la definición que usa Postman. |
| `pedidos/inventario.proto` | Copia idéntica que usa el cliente Pedidos. No se importa a mano. |
| `postman/collections/` | Se abre la carpeta completa del proyecto en Postman; las dos colecciones aparecen solas. |
| `postman/environments/` | Se carga el entorno **Reservar gRPC - Local**. |
| `*.sql` de `_material_apoyo/workspace` | **No se importan ni se ejecutan**. Son apoyo obsoleto para esta práctica. |
| `compose.yaml` | Se usa con `./scripts/01_levantar.sh`; no se importa en ninguna interfaz. |

---

## 1. Abrir la terminal correcta

Abre Terminal y entra a la carpeta del proyecto:

```bash
cd "/Users/ren/Downloads/PUCE_Entregables/Arquitectura y Servicios Distribuidos/Parcial 2/Trabajo Autónomo Reservar por gRPC/plataforma-pedidos-s2"
```

Todos los comandos de esta guía se ejecutan **desde esa carpeta**. Si cierras la terminal, vuelve a entrar con ese `cd`.

Comprueba el entorno:

```bash
./scripts/00_requisitos.sh
```

Debe mostrar `OK` en Node.js, npm, Docker, Git y `Docker daemon`, y `LIBRE` en los puertos 3000, 3001 y 50051.

Si Docker no está en ejecución:

- Abre **Docker Desktop**, o
- ejecuta `colima start` y espera a que termine.

No continúes hasta que el script termine con `Entorno listo.`

---

## 2. Levantar los dos servicios

```bash
./scripts/01_levantar.sh
```

Esto construye las imágenes y arranca:

| Servicio | Dirección | Qué hace |
|---|---|---|
| Pedidos | `http://localhost:3000` (HTTP) | `POST /pedidos` consume `Reservar` por gRPC. |
| Inventario HTTP | `http://localhost:3001` (HTTP) | `GET /stock/:sku` y `/health` para la evidencia. |
| Inventario gRPC | `localhost:50051` (gRPC) | Valida y descuenta stock con `Reservar`. |

Al final debe imprimir el stock inicial:

```text
MOUSE-USB   -> {"sku":"MOUSE-USB","nombre":"Mouse inalambrico USB","disponible":40}
HERRERA-USB -> {"sku":"HERRERA-USB","nombre":"Producto propio HERRERA-USB","disponible":25}
```

Comprobación rápida manual:

```bash
curl http://localhost:3000/health
curl http://localhost:3001/stock/HERRERA-USB
```

Debe responder `{"status":"ok","servicio":"pedidos"}` y `{"sku":"HERRERA-USB","nombre":"Producto propio HERRERA-USB","disponible":25}`.

Si algo falla:

```bash
docker compose ps
docker compose logs --tail=100 inventario
docker compose logs --tail=100 pedidos
```

---

## 3. Importar la colección en Postman

La colección ya está creada en formato v3 (YAML), con las peticiones, los bodies y las URLs listas.

1. Abre **Postman 12**.
2. En la barra superior entra a **Workspaces** → **Local Files**.
3. Pulsa **Open Folder**.
4. Selecciona exactamente esta carpeta:

```text
/Users/ren/Downloads/PUCE_Entregables/Arquitectura y Servicios Distribuidos/Parcial 2/Trabajo Autónomo Reservar por gRPC/plataforma-pedidos-s2
```

5. Espera a que aparezcan dos colecciones:
   - **Inventario-gRPC** (4 peticiones)
   - **Pedidos-HTTP** (9 peticiones)
6. En el selector de entorno (arriba a la derecha) elige **Reservar gRPC - Local**.
7. Comprueba en **Environments** que existen estas variables:
   - `grpc_url` = `localhost:50051`
   - `base_url` = `http://localhost:3000`
   - `inventario_url` = `http://localhost:3001`

El proyecto ya incluye `.postman/resources.yaml`, el manifiesto de Local View. Si Postman pregunta si quieres conectar la carpeta a un workspace, elige la opción local (**Connect Current Folder** o equivalente); no necesitas publicar nada en la nube.

### Si Postman no carga el esquema gRPC

Abre la primera petición de **Inventario-gRPC**. En la pestaña **Service definition** debe aparecer `inventario/inventario.proto`. Si está en rojo o vacío:

1. Pulsa **Select file**.
2. Elige `inventario/inventario.proto`.
3. Selecciona el método `inventario.Inventario/Reservar`.
4. La URL debe ser `localhost:50051`.

No necesitas crear las peticiones a mano: ya están con sus bodies y nombres.

---

## 4. Capturas 1–4: Reservar directo por gRPC

Hazlas **en orden**. Los casos 1, 2 y 3 no descuentan stock; el caso 4 sí descuenta 30 de MOUSE-USB.

Para cada captura:

1. Abre la petición indicada.
2. Pulsa **Send**.
3. Compara el estado y el cuerpo con la tabla.
4. Toma una captura **de toda la ventana de Postman** con `Cmd + Shift + 4` y luego `Espacio`.
5. Guarda la captura con el script indicado.

| Figura | Petición en Postman | Body | Resultado esperado | Guardar con |
|---|---|---|---|---|
| 1 | `Inventario-gRPC / 01-Reservar-cantidad-0` | `{"sku":"HERRERA-USB","cantidad":0}` | `Status: 3 INVALID_ARGUMENT`, detalle `cantidad debe ser un entero mayor que 0` | `./scripts/guardar_captura.sh 1` |
| 2 | `Inventario-gRPC / 02-Reservar-TABLET-10` | `{"sku":"TABLET-10","cantidad":1}` | `Status: 5 NOT_FOUND` | `./scripts/guardar_captura.sh 2` |
| 3 | `Inventario-gRPC / 03-Reservar-999-HERRERA-USB` | `{"sku":"HERRERA-USB","cantidad":999}` | `Status: 9 FAILED_PRECONDITION`, disponible 25 | `./scripts/guardar_captura.sh 3` |
| 4 | `Inventario-gRPC / 04-Reservar-30-MOUSE-USB` | `{"sku":"MOUSE-USB","cantidad":30}` | `Status: OK`, `reservado: true`, `restante: 10` | `./scripts/guardar_captura.sh 4` |

En la captura deben verse: la URL `localhost:50051`, el método `Reservar`, el body y el panel de respuesta con el estado gRPC.

> Si el caso 4 diera `FAILED_PRECONDITION`, significa que MOUSE-USB ya se consumió en una prueba anterior. Ejecuta `./scripts/02_reset.sh` y repite solo el caso 4.

---

## 5. Capturas 5–6: dos pedidos de 15 por HTTP

Primero restaura el stock para que HERRERA-USB vuelva a 25:

```bash
./scripts/02_reset.sh
```

Debe imprimir `HERRERA-USB -> {"sku":"HERRERA-USB","nombre":"Producto propio HERRERA-USB","disponible":25}`.

| Figura | Petición en Postman | Resultado esperado | Guardar con |
|---|---|---|---|
| 5 | `Pedidos-HTTP / 02-POST-pedido-15-HERRERA-USB-201` | `201 Created`, `reserva.restante = 10` | `./scripts/guardar_captura.sh 5` |
| 6 | `Pedidos-HTTP / 03-POST-pedido-15-HERRERA-USB-409` | `409 Conflict`, `error.grpc = FAILED_PRECONDITION` | `./scripts/guardar_captura.sh 6` |

Pulsa **Send** en la petición 5 y después en la 6, sin resetear entre ambas. En la figura 6 se demuestra que el segundo pedido ya no encuentra las 15 unidades porque el primero las descontó de verdad.

Puedes comprobar el saldo con `Pedidos-HTTP / 04-GET-stock-tras-dos-pedidos`: debe devolver `10`.

---

## 6. Captura 7: Inventario detenido → 503

Ejecuta:

```bash
./scripts/04_caso_503.sh
```

El script detiene Inventario y hace una comprobación por consola. Luego, en Postman:

1. Abre `Pedidos-HTTP / 05-POST-Inventario-detenido-503`.
2. Pulsa **Send**.
3. Debe responder `503 Service Unavailable` con `error.grpc = UNAVAILABLE`.
4. Captura y guarda:

```bash
./scripts/guardar_captura.sh 7
```

No ejecutes `02_reset.sh` todavía si vas a hacer el 504 justo después; el siguiente paso lo hace solo.

---

## 7. Capturas 8–9: RETARDO_MS=3000 → 504 y saldo posterior

Prepara el escenario:

```bash
./scripts/05_caso_504.sh
```

El script recrea Inventario con `RETARDO_MS=3000` y deja HERRERA-USB en 25. **No envía el pedido**, para que lo captures tú.

1. En Postman abre `Pedidos-HTTP / 06-POST-RETARDO-3000-504`.
2. Pulsa **Send**. Tarda unos 2 segundos y responde `504 Gateway Timeout` con `error.grpc = DEADLINE_EXCEEDED`.
3. Captura y guarda:

```bash
./scripts/guardar_captura.sh 8
```

4. Espera **4 segundos** (el servidor sigue procesando después de que el cliente venció).
5. Abre `Pedidos-HTTP / 07-GET-stock-tras-504` y pulsa **Send**.
6. Debe devolver `{"sku":"HERRERA-USB","nombre":"Producto propio HERRERA-USB","disponible":10}`. El GET tarda también 3 s por `RETARDO_MS=3000`.
7. Captura y guarda:

```bash
./scripts/guardar_captura.sh 9
```

Esta pareja de capturas es la prueba del análisis: **el 504 no revierte el descuento**, porque el servidor terminó de procesar aunque Pedidos ya hubiera respondido con error.

Comprobación opcional por consola:

```bash
./scripts/05b_caso_504_verificar.sh
```

---

## 8. Capturas 10–11: renumerar `cantidad` de 2 a 3

Prepara el experimento:

```bash
./scripts/06_campo_3.sh
```

El script:

- restaura el stock a 25,
- cambia **solo en `pedidos/inventario.proto`** el campo `cantidad` de `2` a `3`,
- reinicia Pedidos,
- deja Inventario intacto (sigue esperando el campo 2).

Luego, en Postman:

1. Abre `Pedidos-HTTP / 08-POST-campo-renumerado-400`.
2. Pulsa **Send**. Debe responder `400 Bad Request` con `error.grpc = INVALID_ARGUMENT`, porque Inventario leyó `cantidad = 0`.
3. Captura y guarda:

```bash
./scripts/guardar_captura.sh 10
```

4. Abre `Pedidos-HTTP / 09-GET-stock-sin-descuento`.
5. Debe devolver `{"sku":"HERRERA-USB","nombre":"Producto propio HERRERA-USB","disponible":25}`: no hubo descuento.
6. Captura y guarda:

```bash
./scripts/guardar_captura.sh 11
```

7. Restaura el contrato y verifica que las tres copias vuelven a ser idénticas:

```bash
./scripts/07_campo_2.sh
```

Debe terminar con `OK: las tres copias de inventario.proto son identicas.`

---

## 9. Verificación automática (después de las capturas)

Cuando ya tengas las 11 capturas, ejecuta la batería completa:

```bash
./scripts/verificar_todo.sh
```

Comprueba, con los servicios reales:

- los 4 estados gRPC,
- el 201 y el 409 de los dos pedidos de 15,
- el 503 con Inventario detenido,
- el 504 y el saldo 10 posterior,
- el 400 por el campo renumerado y el stock intacto en 25,
- el estado final.

Debe terminar con `RESULTADO: TODO OK`. El log real queda en `evidencias/verificacion_*.log`.

Si alguna comprobación falla, no maquilles la captura: corrige el servicio y repite.

---

## 10. Insertar las capturas en el Word

Las imágenes quedan en:

```text
_material_apoyo/capturas_evidencia/
```

Abre el informe (está en la carpeta padre):

```text
../RenéHerrera-Trabajo-Autónomo-Reservar-por-gRPC.docx
```

El documento no traía recuadros de figura. Al final del documento se añadió el **Anexo A. Evidencias de ejecución** con los 11 espacios y sus pies de figura.

Cuando ya tengas las 11 capturas guardadas, **no las pegues una por una**: ejecuta

```bash
python3 scripts/insertar_capturas.py
```

El script comprueba que estén los 11 archivos, reemplaza cada marcador gris por su captura real, ajusta el tamaño sin deformarla y genera:

```text
RenéHerrera-Trabajo-Autónomo-Reservar-por-gRPC-FINAL.docx
```

Abre ese archivo final, revisa que cada figura se vea completa y exporta el PDF. El informe original con placeholders se conserva por si necesitas repetir el proceso.

Si prefieres hacerlo a mano, cada marcador se puede reemplazar con clic derecho → **Change Picture** → **From File**.

| Figura | Archivo | Pie de figura sugerido |
|---|---|---|
| 1 | `Figura_01_reservar_cantidad_0_INVALID_ARGUMENT.png` | Reservar con cantidad 0: INVALID_ARGUMENT (400 lógico). |
| 2 | `Figura_02_reservar_TABLET-10_NOT_FOUND.png` | Reservar TABLET-10: NOT_FOUND. |
| 3 | `Figura_03_reservar_999_FAILED_PRECONDITION.png` | Reservar 999 sobre HERRERA-USB: FAILED_PRECONDITION. |
| 4 | `Figura_04_reservar_30_MOUSE-USB_OK_restante_10.png` | Reservar 30 sobre MOUSE-USB: quedan 10. |
| 5 | `Figura_05_primer_pedido_15_201.png` | Primer pedido de 15: 201 y restante 10. |
| 6 | `Figura_06_segundo_pedido_15_409.png` | Segundo pedido de 15: 409, sin stock. |
| 7 | `Figura_07_inventario_detenido_503.png` | Inventario detenido: 503 UNAVAILABLE. |
| 8 | `Figura_08_retardo_3000_504.png` | RETARDO_MS=3000: 504 DEADLINE_EXCEEDED. |
| 9 | `Figura_09_get_stock_10_tras_504.png` | Saldo 10 después del 504: el descuento sí ocurrió. |
| 10 | `Figura_10_post_campo_renumerado_400.png` | Campo `cantidad` renumerado: 400 INVALID_ARGUMENT. |
| 11 | `Figura_11_get_stock_25_sin_descuento.png` | Stock intacto en 25 tras el rechazo. |

Si decides mover las figuras dentro de la sección 5, conserva el mismo orden y los mismos pies.

---

## 11. Publicar el repositorio y cerrar la entrega

El repositorio ya está publicado en:

```text
https://github.com/renwritescode/plataforma-pedidos-s2
```

La rama es **`grpc`**. Comprueba el estado local:

```bash
git status
git branch --show-current
git remote -v
```

Debe decir `grpc` y apuntar a `https://github.com/renwritescode/plataforma-pedidos-s2.git`.

Si cambias código o documentación después de las capturas, publica el cambio:

```bash
git add .
git commit -m "Ajustes finales de la práctica"
git push origin grpc
```

El Word ya tiene insertado el enlace al repositorio y la rama en la sección **7. Producto esperado**. Verifica que se vea antes de exportar.

---

## 12. Cerrar los servicios

Al terminar:

```bash
./scripts/99_detener.sh
```

Comprueba que no queden contenedores:

```bash
docker compose ps
```

Debe aparecer vacío. Las capturas, los logs y el código quedan intactos.

---

## 13. Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| `Docker no esta en ejecucion` | Docker Desktop/Colima apagado | `colima start` o abrir Docker Desktop. |
| `port is already allocated` | Otro proceso usa 3000, 3001 o 50051 | `lsof -nP -iTCP:3000 -sTCP:LISTEN`; cierra ese proceso. |
| Postman muestra `Service definition` en rojo | No resolvió la ruta del `.proto` | Selecciona manualmente `inventario/inventario.proto`. |
| `503` en vez de `201` | Inventario está detenido | `./scripts/02_reset.sh`. |
| `409` en el primer pedido de 15 | HERRERA-USB ya estaba consumido | `./scripts/02_reset.sh` y repite las figuras 5 y 6. |
| `FAILED_PRECONDITION` en el caso 4 | MOUSE-USB ya se consumió | `./scripts/02_reset.sh` y repite solo la figura 4. |
| El 504 responde `503` | El `waitForReady` no encontró el canal | Espera 2 s tras `05_caso_504.sh` y reintenta. |
| El GET tras el 504 devuelve 25 | No esperaste lo suficiente | Espera 4 s después del 504 y repite el GET. |
| `git push` rechazado | Rama remota distinta | `git pull --rebase origin grpc` y vuelve a empujar. |

---

## 14. Regla de oro

Las capturas son evidencia manual. No uses imágenes generadas, editadas ni capturas de otro equipo. Si un resultado no coincide con la tabla, conserva la captura real del error, corrígelo y documenta la corrección.

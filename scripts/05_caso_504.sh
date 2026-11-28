#!/usr/bin/env bash
# Prepara el 504: Inventario con RETARDO_MS=3000 y stock de fabrica.
# NO envia el POST: ese lo haces en Postman para capturarlo.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "Recreando Inventario con RETARDO_MS=3000 (stock de fabrica)..."
RETARDO_MS=3000 docker compose up -d --force-recreate inventario
docker compose restart pedidos >/dev/null

for intento in $(seq 1 40); do
  if curl -fsS http://localhost:3000/health >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

echo
echo "Listo. Stock antes del POST (el GET tarda tambien 3 s):"
curl --max-time 10 -fsS http://localhost:3001/stock/HERRERA-USB
echo
echo
echo "AHORA, en Postman:"
echo "  1. Abre 'Pedidos-HTTP / 06-POST-RETARDO-3000-504' y pulsa Send."
echo "  2. Espera la respuesta 504 (unos 2 s) y captura -> Figura 8."
echo "  3. Espera 4 s mas."
echo "  4. Abre '07-GET-stock-tras-504' y pulsa Send; debe devolver disponible = 10 -> Figura 9."
echo
echo "Comprobacion por consola: ./scripts/05b_caso_504_verificar.sh"

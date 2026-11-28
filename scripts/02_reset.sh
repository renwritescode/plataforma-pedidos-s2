#!/usr/bin/env bash
# Restaura RETARDO_MS=0 y el stock de fabrica.
set -euo pipefail
cd "$(dirname "$0")/.."

RETARDO_MS=0 docker compose up -d --force-recreate inventario
docker compose restart pedidos >/dev/null

for intento in $(seq 1 40); do
  if curl -fsS http://localhost:3000/health >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

echo "Estado inicial restaurado (RETARDO_MS=0)."
echo "MOUSE-USB   -> $(curl -fsS http://localhost:3001/stock/MOUSE-USB)"
echo "HERRERA-USB -> $(curl -fsS http://localhost:3001/stock/HERRERA-USB)"

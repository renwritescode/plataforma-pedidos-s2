#!/usr/bin/env bash
# Caso 503: Inventario detenido, Pedidos debe devolver 503.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "Deteniendo Inventario (HTTP 3001 y gRPC 50051)..."
docker compose stop inventario >/dev/null
sleep 1

echo "POST /pedidos con Inventario detenido:"
curl -sS -o /tmp/reservar_503.json -w 'HTTP %{http_code} en %{time_total}s\n' \
  -X POST http://localhost:3000/pedidos \
  -H 'Content-Type: application/json' \
  -d '{"sku":"HERRERA-USB","cantidad":15}'
cat /tmp/reservar_503.json
echo
echo
echo "Para restaurar: ./scripts/02_reset.sh"

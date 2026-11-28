#!/usr/bin/env bash
# Levanta Pedidos (HTTP 3000), Inventario HTTP (3001) e Inventario gRPC (50051).
set -euo pipefail
cd "$(dirname "$0")/.."

if ! docker info >/dev/null 2>&1; then
  echo "Docker no esta en ejecucion. Inicia Docker Desktop o ejecuta: colima start"
  exit 1
fi

RETARDO_MS="${RETARDO_MS:-0}" docker compose up -d --build

echo "Esperando a que Pedidos responda en http://localhost:3000/health ..."
for intento in $(seq 1 40); do
  if curl -fsS http://localhost:3000/health >/dev/null 2>&1; then
    echo "Pedidos listo."
    break
  fi
  sleep 1
  if [ "$intento" -eq 40 ]; then
    echo "Pedidos no respondio. Revisa: docker compose logs pedidos"
    exit 1
  fi
done

docker compose ps
echo
echo "Stock inicial (Inventario HTTP 3001):"
for sku in MOUSE-USB HERRERA-USB; do
  printf '  %-12s ' "$sku"
  curl -fsS "http://localhost:3001/stock/$sku" || true
  echo
done

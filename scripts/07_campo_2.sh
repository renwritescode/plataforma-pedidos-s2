#!/usr/bin/env bash
# Restaura la copia de Pedidos: cantidad vuelve al campo 2.
set -euo pipefail
cd "$(dirname "$0")/.."

python3 scripts/cambiar_campo.py pedidos/inventario.proto 2
echo "Recreando Pedidos..."
docker compose up -d --force-recreate pedidos >/dev/null
sleep 1

echo
echo "Verificacion: Inventario, Pedidos y la copia de Postman deben coincidir."
if diff -u inventario/inventario.proto pedidos/inventario.proto >/tmp/diff_proto.txt \
  && diff -u inventario/inventario.proto postman/collections/Inventario-gRPC/inventario.proto >>/tmp/diff_proto.txt; then
  echo "OK: las tres copias de inventario.proto son identicas."
else
  echo "ATENCION: los contratos difieren:"
  cat /tmp/diff_proto.txt
  exit 1
fi

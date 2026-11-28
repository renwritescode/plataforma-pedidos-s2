#!/usr/bin/env bash
# Invoca Reservar directamente contra Inventario y guarda el log real.
set -euo pipefail
cd "$(dirname "$0")/.."

DESTINO="${1:-localhost:50051}"
mkdir -p evidencias
NODE_PATH="$PWD/inventario/node_modules" \
  node scripts/grpc-casos.js "$DESTINO" \
  | tee "evidencias/grpc_casos_$(date +%Y%m%d_%H%M%S).log"

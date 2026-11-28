#!/usr/bin/env bash
# Ejecuta la verificacion completa con Docker Compose y guarda un log real.
set -euo pipefail
cd "$(dirname "$0")/.."
NODE_PATH="$PWD/inventario/node_modules" node scripts/verificar_todo.js "$@"

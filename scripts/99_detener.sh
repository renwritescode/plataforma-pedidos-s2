#!/usr/bin/env bash
# Detiene todo y elimina contenedores. No borra el codigo ni las capturas.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose down
echo "Servicios detenidos. Las capturas y el codigo siguen intactos."

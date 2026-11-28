#!/usr/bin/env bash
# Abre la carpeta de capturas en Finder.
set -euo pipefail
cd "$(dirname "$0")/.."
open ../_material_apoyo/capturas_evidencia

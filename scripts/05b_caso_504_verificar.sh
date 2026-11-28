#!/usr/bin/env bash
# Comprueba el saldo despues del 504. Ejecuta esto SOLO despues del POST en Postman.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "Esperando 4 s a que Inventario termine de procesar..."
sleep 4
echo "Stock HERRERA-USB (el GET tarda 3 s por RETARDO_MS=3000):"
curl --max-time 10 -fsS http://localhost:3001/stock/HERRERA-USB
echo
echo "Esperado: disponible = 10."

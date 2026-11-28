#!/usr/bin/env bash
# Prepara el experimento: cantidad = campo 3 SOLO en la copia de Pedidos.
set -euo pipefail
cd "$(dirname "$0")/.."

./scripts/02_reset.sh >/dev/null

python3 scripts/cambiar_campo.py pedidos/inventario.proto 3
echo "Recreando Pedidos para que cargue el contrato modificado..."
docker compose up -d --force-recreate pedidos >/dev/null
sleep 1

echo
echo "Stock antes (debe ser 25):"
curl -fsS http://localhost:3001/stock/HERRERA-USB
echo
echo
echo "AHORA, en Postman:"
echo "  1. Abre 'Pedidos-HTTP / 08-POST-campo-renumerado-400' y pulsa Send."
echo "  2. Debe devolver 400 INVALID_ARGUMENT -> Figura 10."
echo "  3. Abre '09-GET-stock-sin-descuento' y pulsa Send; debe devolver 25 -> Figura 11."
echo
echo "Al terminar: ./scripts/07_campo_2.sh"

#!/usr/bin/env bash
# Guarda la captura mas reciente del Escritorio con el nombre exacto de la figura.
# Uso: ./scripts/guardar_captura.sh 1
set -euo pipefail
cd "$(dirname "$0")/.."

DESTINO="$(cd .. && pwd)/_material_apoyo/capturas_evidencia"
mkdir -p "$DESTINO"

numero="${1:-}"
if [ -z "$numero" ]; then
  echo "Uso: ./scripts/guardar_captura.sh <1-11>"
  exit 1
fi

case "$numero" in
  1) nombre="Figura_01_reservar_cantidad_0_INVALID_ARGUMENT.png" ;;
  2) nombre="Figura_02_reservar_TABLET-10_NOT_FOUND.png" ;;
  3) nombre="Figura_03_reservar_999_FAILED_PRECONDITION.png" ;;
  4) nombre="Figura_04_reservar_30_MOUSE-USB_OK_restante_10.png" ;;
  5) nombre="Figura_05_primer_pedido_15_201.png" ;;
  6) nombre="Figura_06_segundo_pedido_15_409.png" ;;
  7) nombre="Figura_07_inventario_detenido_503.png" ;;
  8) nombre="Figura_08_retardo_3000_504.png" ;;
  9) nombre="Figura_09_get_stock_10_tras_504.png" ;;
  10) nombre="Figura_10_post_campo_renumerado_400.png" ;;
  11) nombre="Figura_11_get_stock_25_sin_descuento.png" ;;
  *)
    echo "Numero de figura no valido: $numero (usa 1-11)"
    exit 1
    ;;
esac

ultima="$(ls -t "$HOME/Desktop"/*.png 2>/dev/null | head -1 || true)"
if [ -z "$ultima" ]; then
  echo "No encontre capturas .png en $HOME/Desktop."
  echo "Haz la captura con Cmd+Shift+4 y vuelve a ejecutar este comando."
  exit 1
fi

mv "$ultima" "$DESTINO/$nombre"
echo "Guardada: $DESTINO/$nombre"

#!/usr/bin/env python3
"""Cambia SOLO el numero de campo de cantidad dentro de message SolicitudReserva."""
import re
import sys
from pathlib import Path

ruta = Path(sys.argv[1])
nuevo = sys.argv[2]
texto = ruta.read_text(encoding="utf-8")

patron = re.compile(
    r"(message\s+SolicitudReserva\s*\{.*?int32\s+cantidad\s*=\s*)(\d+)(\s*;)",
    re.DOTALL,
)
resultado, cantidad = patron.subn(rf"\g<1>{nuevo}\g<3>", texto, count=1)

if cantidad != 1:
    print("ERROR: no se encontro message SolicitudReserva con int32 cantidad", file=sys.stderr)
    sys.exit(1)

ruta.write_text(resultado, encoding="utf-8")
print(f"OK: SolicitudReserva.cantidad ahora usa el numero de campo {nuevo} en {ruta}")

#!/usr/bin/env python3
"""
Reemplaza los 11 marcadores de posición del informe por las capturas reales.

Uso normal, desde la carpeta plataforma-pedidos-s2:
    python3 scripts/insertar_capturas.py
"""
import argparse
import glob
import io
import sys
from pathlib import Path

from docx import Document
from docx.shared import Inches
from PIL import Image

FIGURAS = [
    "Figura_01_reservar_cantidad_0_INVALID_ARGUMENT.png",
    "Figura_02_reservar_TABLET-10_NOT_FOUND.png",
    "Figura_03_reservar_999_FAILED_PRECONDITION.png",
    "Figura_04_reservar_30_MOUSE-USB_OK_restante_10.png",
    "Figura_05_primer_pedido_15_201.png",
    "Figura_06_segundo_pedido_15_409.png",
    "Figura_07_inventario_detenido_503.png",
    "Figura_08_retardo_3000_504.png",
    "Figura_09_get_stock_10_tras_504.png",
    "Figura_10_post_campo_renumerado_400.png",
    "Figura_11_get_stock_25_sin_descuento.png",
]

INTRO_FINAL = (
    "Las once figuras siguientes son capturas reales de Postman tomadas durante la ejecución local de los "
    "servicios. Cada una muestra la petición, el estado HTTP o gRPC y el cuerpo de la respuesta."
)


def buscar_docx(raiz: Path) -> Path:
    candidatos = sorted(raiz.glob("RenéHerrera-Trabajo-Autónomo-Reservar-por-gRPC*.docx"))
    candidatos = [c for c in candidatos if "FINAL" not in c.name and "antes-de" not in c.name]
    if not candidatos:
        raise SystemExit("No encontré el informe .docx en la carpeta padre.")
    return candidatos[0]


def main() -> int:
    raiz = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser()
    parser.add_argument("--docx", type=Path, default=None)
    parser.add_argument("--capturas", type=Path, default=raiz.parent / "_material_apoyo" / "capturas_evidencia")
    parser.add_argument("--salida", type=Path, default=None)
    args = parser.parse_args()

    docx = args.docx or buscar_docx(raiz.parent)
    capturas = args.capturas
    salida = args.salida or docx.with_name(docx.stem + "-FINAL.docx")

    faltantes = [f for f in FIGURAS if not (capturas / f).exists()]
    if faltantes:
        print("Faltan capturas. No se modificó el informe:")
        for f in faltantes:
            print("  -", capturas / f)
        return 1

    doc = Document(docx)
    indices = {}
    for shape in doc.inline_shapes:
        descr = shape._inline.docPr.get("descr") or ""
        if descr.startswith("PLACEHOLDER Figura "):
            numero = int(descr.split()[-1])
            indices[numero] = shape

    faltan_marcadores = [n for n in range(1, 12) if n not in indices]
    if faltan_marcadores:
        print("El informe no tiene los 11 marcadores esperados. Faltan:", faltan_marcadores)
        return 1

    reemplazadas = 0
    for numero, archivo in enumerate(FIGURAS, start=1):
        ruta = capturas / archivo
        datos = ruta.read_bytes()
        with Image.open(io.BytesIO(datos)) as img:
            ancho_px, alto_px = img.size

        shape = indices[numero]
        ancho = 6.2
        alto = ancho * alto_px / ancho_px
        if alto > 7.2:
            alto = 7.2
            ancho = alto * ancho_px / alto_px
        shape.width = Inches(ancho)
        shape.height = Inches(alto)

        r_id = shape._inline.graphic.graphicData.pic.blipFill.blip.embed
        parte = doc.part.related_parts[r_id]
        parte._blob = datos
        shape._inline.docPr.set("descr", f"Figura {numero}: {archivo}")
        reemplazadas += 1

    for p in doc.paragraphs:
        if p.text.startswith("Las once figuras siguientes son capturas reales"):
            if p.runs:
                p.runs[0].text = INTRO_FINAL
                for r in p.runs[1:]:
                    r.text = ""

    doc.save(salida)
    print(f"OK: {reemplazadas} capturas insertadas.")
    print(f"Informe final: {salida}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

"""Prepara las fotos de la carta a partir de los originales (originales/v2, 1024 px).

Uso, desde la carpeta del proyecto:  python herramientas/preparar_fotos.py

- Encuadra las fotos donde la bebida quedó chica (ENCUADRES): en la carta manda la bebida, no el instrumento.
- Lleva el fondo de las bebidas frías al mismo azul hielo de la página, porque en la carta se tocan.
- Recorta la portada en tres piezas sueltas (taza, espuma y brazo) para que la espuma gire y el brazo baje.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

BASE = Path(__file__).resolve().parent.parent
ORIGEN, DESTINO = BASE / "originales" / "v2", BASE / "fotos"

# recorte cuadrado (x, y, lado); sin recorte, la foto va entera
ENCUADRES = {"espresso": (30, 90, 870), "americano": (130, 50, 790), "frappe-de-cafe": (110, 0, 860),
             "frappe-de-frutos-rojos": (104, 60, 920), "limonada": (110, 130, 880)}
HIELO = (201, 217, 223)
FRIAS = ("frappe-de-cafe", "frappe-oreo", "frappe-de-frutos-rojos", "latte-frio", "jugo-de-naranja", "limonada", "combo-salida")
ESPUMA = (508.8, 473.8, 312)      # centro y radio de la espuma en la foto de la portada


def igualar_fondo(im):
    """Balance de blancos: lleva el color de la esquina de arriba a la izquierda al azul hielo."""
    a = np.asarray(im).astype(float)
    ganancia = np.array(HIELO) / np.median(a[20:170, 15:110].reshape(-1, 3), axis=0)
    luz = (a.mean(2, keepdims=True) / 255) ** 6      # las luces altas casi no se tocan: la crema sigue blanca
    return Image.fromarray((a * (ganancia * (1 - luz) + luz)).clip(0, 255).astype("uint8"))


def con_transparencia(rgb, alfa, lado=None):
    im = Image.fromarray(np.dstack([rgb, alfa * 255]).clip(0, 255).astype("uint8"), "RGBA")
    return im.resize(lado, Image.LANCZOS) if lado else im


def portada():
    a = np.asarray(Image.open(ORIGEN / "portada-taza.png").convert("RGB")).astype(float)
    y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    r = np.hypot(x - ESPUMA[0], y - ESPUMA[1])
    # el borgoña casi no tiene verde y la porcelana sí: eso separa la taza del fondo
    alfa = np.maximum(np.clip((a[..., 1] - 14) / 46, 0, 1), r < ESPUMA[2] + 8)
    suave = np.asarray(Image.fromarray((alfa * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(.8))) / 255
    con_transparencia(a, np.where(np.hypot(x - 505, y - 487) < 480, suave, 0), (1400, 1400)).save(DESTINO / "portada-taza.webp", quality=86, method=6)
    n = int(ESPUMA[2] + 6)
    giro = con_transparencia(a, np.clip((ESPUMA[2] - r) / 7, 0, 1)).crop((round(ESPUMA[0]) - n, round(ESPUMA[1]) - n, round(ESPUMA[0]) + n, round(ESPUMA[1]) + n))
    giro.resize((900, 900), Image.LANCZOS).save(DESTINO / "portada-espuma.webp", quality=86, method=6)

    b = np.asarray(Image.open(ORIGEN / "portada-aguja.png").convert("RGB")).astype(float)
    sobra = b[..., 1] - np.maximum(b[..., 0], b[..., 2])      # cuánto verde hay de más
    alfa = 1 - np.clip((sobra - 18) / 150, 0, 1)
    b[..., 1] = np.minimum(b[..., 1], np.maximum(b[..., 0], b[..., 2]))
    con_transparencia(b, alfa).save(DESTINO / "portada-brazo.webp", quality=88, method=6)


def main():
    DESTINO.mkdir(exist_ok=True)
    portada()
    for ruta in sorted(ORIGEN.glob("*.png")):
        nombre = ruta.stem
        if nombre.startswith("portada"):
            continue
        im = Image.open(ruta).convert("RGB")
        if nombre in FRIAS:
            im = igualar_fondo(im)
        if nombre in ENCUADRES:
            x, y, lado = ENCUADRES[nombre]
            im = im.crop((x, y, x + lado, y + lado))
        for lado in (640, 1024):      # los combos son 4:3; el resto, cuadradas
            im.resize((lado, round(lado * im.height / im.width)), Image.LANCZOS).save(DESTINO / f"{nombre}-{lado}.webp", quality=82, method=6)
    total = sum(f.stat().st_size for f in DESTINO.glob("*.webp"))
    print(len(list(DESTINO.glob("*.webp"))), "archivos,", round(total / 1024), "KB en total")


if __name__ == "__main__":
    main()

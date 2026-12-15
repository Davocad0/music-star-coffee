"""Prepara las fotos de la carta a partir de los originales de 2048 px.

Uso, desde la carpeta del proyecto:  python herramientas/preparar_fotos.py

- Retoca los sellos que la IA inventó (RETOQUES).
- Encuadra cada foto (ENCUADRES) y la guarda en dos tamaños WebP, 640 y 1280 px.
- Recorta el vinilo y la taza de la portada como dos círculos, para que la taza gire sola.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

BASE = Path(__file__).resolve().parent.parent
ORIGEN, DESTINO = BASE / "originales", BASE / "fotos"

# zona a limpiar (x0, y0, x1, y1), en píxeles del original
RETOQUES = {"latte-frio": [(930, 425, 1135, 650)]}
# en el platillo los surcos son circulares: centro, ángulos del sello y radios (en grados y píxeles)
SECTORES = {"americano": ((1021, 1021), (-57, -32), (285, 715))}
# recorte cuadrado (x, y, lado); sin recorte, la foto va entera
ENCUADRES = {"capuchino": (424, 420, 1200), "americano": (174, 160, 1700), "espresso": (264, 264, 1520), "infusion": (740, 170, 1290),
             "croissant": (424, 414, 1230), "brownie": (424, 424, 1200)}
# cuánto se aclara y se entibia una foto que salió opaca: (gamma, rojo, verde, azul)
LUZ = {"brownie": (.62, 1.16, .98, .86)}
# estas fotos se tocan en la carta: su fondo se lleva al mismo azul hielo
HIELO, FRIAS = (201, 217, 223), ("frappe-de-cafe", "frappe-oreo", "frappe-de-frutos-rojos", "latte-frio",
                                  "jugo-de-naranja", "limonada-con-menta", "licuado-de-platano-y-chocolate")
VINILO, TAZA = (1024.6, 1024.5, 653), (1023.9, 1020.2, 267.5)


def limpiar(im, zona):
    """Rellena la zona con un degradado entre sus cuatro bordes, más el grano de la foto."""
    x0, y0, x1, y1 = zona
    a = np.asarray(im).astype(float)
    alto, ancho, m = y1 - y0, x1 - x0, 14
    arriba, abajo = a[y0 - m:y0, x0:x1].mean(0), a[y1:y1 + m, x0:x1].mean(0)
    izq, der = a[y0:y1, x0 - m:x0].mean(1), a[y0:y1, x1:x1 + m].mean(1)
    v = np.linspace(0, 1, alto)[:, None, None]
    h = np.linspace(0, 1, ancho)[None, :, None]
    peso_v, peso_h = 1 / (np.minimum(v, 1 - v) + .03), 1 / (np.minimum(h, 1 - h) + .03)
    relleno = ((arriba[None] * (1 - v) + abajo[None] * v) * peso_v + (izq[:, None] * (1 - h) + der[:, None] * h) * peso_h) / (peso_v + peso_h)
    grano = a[y0:y1, x0 - ancho - m:x0 - m]
    if grano.shape[1] == ancho:
        suave = np.asarray(Image.fromarray(grano.astype("uint8")).filter(ImageFilter.GaussianBlur(3))).astype(float)
        relleno += grano - suave
    parche = Image.fromarray(relleno.clip(0, 255).astype("uint8"))
    borde = Image.new("L", parche.size, 0)
    ImageDraw.Draw(borde).rectangle((10, 10, ancho - 11, alto - 11), fill=255)
    im.paste(parche, (x0, y0), borde.filter(ImageFilter.GaussianBlur(6)))


def seguir_surco(im, centro, angulos, radios):
    """Tapa un sector continuando cada surco desde sus dos costados, como si el sello no estuviera."""
    a = np.asarray(im).astype(float)
    y, x = np.mgrid[0:im.height, 0:im.width]
    dx, dy = x - centro[0], y - centro[1]
    r, g = np.hypot(dx, dy), np.degrees(np.arctan2(dy, dx))
    (g0, g1), (r0, r1) = angulos, radios
    dentro = (g > g0) & (g < g1) & (r > r0) & (r < r1)

    def costado(grado):
        t = np.radians(grado)
        fx, fy = centro[0] + r[dentro] * np.cos(t), centro[1] + r[dentro] * np.sin(t)
        x0, y0 = np.floor(fx).astype(int), np.floor(fy).astype(int)
        u, v = (fx - x0)[:, None], (fy - y0)[:, None]
        return (a[y0, x0] * (1 - u) + a[y0, x0 + 1] * u) * (1 - v) + (a[y0 + 1, x0] * (1 - u) + a[y0 + 1, x0 + 1] * u) * v

    u = ((g[dentro] - g0) / (g1 - g0))[:, None]
    nuevo = costado(g0) * (1 - u) + costado(g1) * u
    borde = np.minimum(np.minimum(r[dentro] - r0, r1 - r[dentro]) / 14, 1).clip(0, 1)[:, None]
    a[dentro] = a[dentro] * (1 - borde) + nuevo * borde
    return Image.fromarray(a.clip(0, 255).astype("uint8"))


def dar_luz(im, gamma, rojo, verde, azul):
    """Sube los medios tonos del producto sin tocar el fondo borgoña: solo donde no domina el rojo."""
    a = np.asarray(im).astype(float) / 255
    neutro = 1 - np.clip((a[..., 0] - a[..., 1:].mean(2)) * 9 - .45, 0, 1)
    mascara = np.asarray(Image.fromarray((neutro * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(5))).astype(float)[..., None] / 255
    claro = np.clip(a ** gamma * np.array([rojo, verde, azul]), 0, 1)
    return Image.fromarray(((a * (1 - mascara) + claro * mascara) * 255).astype("uint8"))


def igualar_fondo(im):
    """Balance de blancos: lleva el color de las esquinas de arriba al azul hielo de la página."""
    a = np.asarray(im).astype(float)
    esquinas = np.concatenate([a[60:420, 40:260].reshape(-1, 3), a[60:420, -260:-40].reshape(-1, 3)])
    ganancia = np.array(HIELO) / np.median(esquinas, axis=0)
    # las luces altas casi no se tocan, para que la crema y los brillos sigan blancos
    luz = (a.mean(2, keepdims=True) / 255) ** 6
    return Image.fromarray((a * (ganancia * (1 - luz) + luz)).clip(0, 255).astype("uint8"))


def circulo(im, centro, lado):
    x, y, r = centro
    k = 4  # el borde se dibuja 4 veces más grande y se achica: queda suave
    caja = (round(x - r), round(y - r), round(x - r) + round(2 * r), round(y - r) + round(2 * r))
    corte = im.crop(caja).convert("RGBA").resize((lado, lado), Image.LANCZOS)
    mascara = Image.new("L", (lado * k, lado * k), 0)
    ImageDraw.Draw(mascara).ellipse((k, k, lado * k - k, lado * k - k), fill=255)
    corte.putalpha(mascara.resize((lado, lado), Image.LANCZOS))
    return corte


def main():
    DESTINO.mkdir(exist_ok=True)
    for ruta in sorted(ORIGEN.glob("*.png")):
        nombre, im = ruta.stem, Image.open(ruta).convert("RGB")
        if nombre == "capuchino":
            circulo(im, VINILO, 1300).save(DESTINO / "portada-disco.webp", quality=86, method=6)
            circulo(im, TAZA, 534).save(DESTINO / "portada-taza.webp", quality=88, method=6)
        for zona in RETOQUES.get(nombre, []):
            limpiar(im, zona)
        if nombre in SECTORES:
            im = seguir_surco(im, *SECTORES[nombre])
        if nombre in FRIAS:
            im = igualar_fondo(im)
        if nombre in LUZ:
            im = dar_luz(im, *LUZ[nombre])
        if nombre in ENCUADRES:
            x, y, lado = ENCUADRES[nombre]
            im = im.crop((x, y, x + lado, y + lado))
        for lado in (640, 1280):
            im.resize((lado, lado), Image.LANCZOS).save(DESTINO / f"{nombre}-{lado}.webp", quality=80, method=6)
        print(nombre, round((DESTINO / f"{nombre}-640.webp").stat().st_size / 1024), "KB en 640,", round((DESTINO / f"{nombre}-1280.webp").stat().st_size / 1024), "KB en 1280")


if __name__ == "__main__":
    main()

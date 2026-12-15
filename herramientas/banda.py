"""
La banda de la carta: un blues de 12 compases en fa, a 96 pulsos por minuto (30 segundos exactos).

Aquí está la partitura completa. Cada pista se toca con grabaciones de instrumentos reales (dominio
público o CC0, ver README) y sale como un archivo suelto en audio/. La página los junta: una bebida
son tres o cuatro músicos, y un pedido es la banda entera, porque todos tocan el mismo tema.

    python herramientas/banda.py CARPETA_DE_GRABACIONES            todas las pistas
    python herramientas/banda.py CARPETA_DE_GRABACIONES saxo bombo solo esas

Necesita numpy, scipy, soundfile y ffmpeg.

Cómo se escribe una frase: un compás por renglón; cada nota es "pulso nota duración", en pulsos.
"2.5 C5 1" es un do a la mitad del segundo pulso, y dura un pulso. "C4+E4" es un acorde.
"""
import glob, os, re, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
from scipy.ndimage import map_coordinates
from scipy.signal import butter, sosfilt, fftconvolve

SR, BPM, COMPASES = 44100, 96, 12
PULSO = 60 / BPM
LARGO = int(round(COMPASES * 4 * PULSO * SR))     # 30 s
BORDE = SR // 4                                   # un cuarto de segundo repetido a cada lado, para que el bucle no se note
SWING = 0.63                                      # dónde cae la segunda mitad del pulso (0,5 sería recto)
azar = np.random.default_rng(1959)                # siempre la misma toma

SEMITONO = {'C': 0, 'Db': 1, 'C#': 1, 'D': 2, 'Eb': 3, 'D#': 3, 'E': 4, 'F': 5, 'Gb': 6, 'F#': 6, 'G': 7, 'Ab': 8, 'G#': 8, 'A': 9, 'Bb': 10, 'A#': 10, 'B': 11}


def midi(nombre):
    m = re.fullmatch(r'([A-Ga-g][b#]?)(-?\d)', nombre)
    return SEMITONO[m[1][0].upper() + m[1][1:]] + 12 * (int(m[2]) + 1)


# ---------------------------------------------------------------- Partitura

SOLOS = {
    'saxo': """
        2 A4 .5, 2.5 C5 1, 3.5 A4 .5, 4 F4 1
        1 Ab4 1.5, 2.5 F4 .5, 3 D4 1.7
        1.5 C4 .5, 2 D4 .5, 2.5 F4 .5, 3 A4 .5, 3.5 G4 .5, 4 F4 1
        1 Eb4 2.6
        1.5 F4 .5, 2 Ab4 .5, 2.5 Bb4 .5, 3 D5 1, 4 C5 .5, 4.5 Bb4 .5
        1 B4 1, 2 Ab4 .5, 2.5 F4 .5, 3 D4 1.6
        1 C4 .5, 1.5 F4 .5, 2 A4 .5, 2.5 C5 1, 3.5 A4 .5, 4 G4 .5, 4.5 F4 .5
        1 E4 .5, 1.5 G4 .5, 2 C5 .5, 2.5 A4 .5, 3 F#4 1.4
        1.5 D4 .5, 2 G4 .5, 2.5 Bb4 .5, 3 D5 1, 4 C5 .5, 4.5 Bb4 .5
        1 A4 1, 2 G4 .5, 2.5 E4 .5, 3 C4 .5, 3.5 Db4 .5, 4 D4 .5, 4.5 E4 .5
        1 F4 1.5, 2.5 Ab4 .5, 3 F4 .5, 3.5 D4 .5, 4 C4 1
        1 F4 2.4""",
    'trompeta': """
        2 C5 .5, 2.5 Eb5 1.5, 4 D5 .5, 4.5 C5 .5
        1 D5 3
        2 A4 .5, 2.5 C5 .5, 3 Eb5 .5, 3.5 C5 .5, 4 A4 .5, 4.5 F4 .5
        1 G4 2.5
        1.5 Ab4 .5, 2 Bb4 .5, 2.5 D5 1.5, 4 F5 1
        1 F5 .5, 1.5 D5 .5, 2 B4 .5, 2.5 Ab4 1.7
        1.5 A4 .5, 2 C5 .5, 2.5 A4 .5, 3 F4 1.5, 4.5 G4 .5
        1 A4 1, 2 C5 .5, 2.5 D5 .5, 3 Eb5 1.2
        1 D5 1.5, 2.5 Bb4 .5, 3 G4 1, 4 A4 .5, 4.5 Bb4 .5
        1 Db5 1, 2 C5 .5, 2.5 Bb4 .5, 3 G4 .5, 3.5 E4 1.2
        1 F4 .5, 1.5 A4 .5, 2 C5 1.5, 3.5 Ab4 .5, 4 F4 1
        1 D5 .5, 1.5 C5 2""",
    'armonica': """
        1 C5 .5, 1.5 Eb5 .5, 2 F5 1.5, 3.5 Eb5 .5, 4 C5 1
        1 D5 .5, 1.5 C5 .5, 2 Ab4 .5, 2.5 F4 1.7
        1 C5 .5, 1.5 Eb5 .5, 2 F5 1, 3 Ab5 .5, 3.5 F5 .5, 4 Eb5 .5, 4.5 C5 .5
        1 Eb5 .5, 1.5 C5 2
        1 F5 .5, 1.5 F5 .5, 2 Ab5 1, 3 F5 .5, 3.5 D5 .5, 4 Bb4 .5, 4.5 Ab4 .5
        1 Ab4 .5, 1.5 B4 .5, 2 D5 2
        1 C5 .5, 1.5 Eb5 .5, 2 C5 .5, 2.5 A4 .5, 3 F4 .5, 3.5 A4 .5, 4 C5 1
        1 A4 1, 2 C5 1, 3 A4 1.4
        1 Bb4 .5, 1.5 D5 .5, 2 F5 1.5, 3.5 D5 .5, 4 Bb4 1
        1 Bb4 .5, 1.5 C5 .5, 2 E5 .5, 2.5 C5 .5, 3 G4 .5, 3.5 Bb4 1.2
        1 A4 .33, 1.33 C5 .33, 1.67 A4 .33, 2 F4 1, 3 Ab4 .5, 3.5 F4 1.2
        1 C5 .5, 1.5 C5 1.7""",
    'flauta': """
        1 C6 .5, 1.5 A5 .5, 2 F5 .5, 2.5 G5 .5, 3 A5 1, 4 C6 .5, 4.5 D6 .5
        1 D6 1, 2 Bb5 .5, 2.5 Ab5 .5, 3 F5 1.6
        1 C6 .5, 1.5 D6 .5, 2 C6 .5, 2.5 A5 .5, 3 Ab5 .5, 3.5 G5 .5, 4 F5 1
        1 G5 .5, 1.5 Bb5 .5, 2 A5 1.8
        1.5 F5 .5, 2 Ab5 .5, 2.5 Bb5 .5, 3 D6 .5, 3.5 F6 1, 4.5 D6 .5
        1 B5 .5, 1.5 D6 .5, 2 Ab5 .5, 2.5 B5 .5, 3 F5 1.5
        1 A5 .5, 1.5 C6 .5, 2 F6 1, 3 Eb6 .5, 3.5 C6 .5, 4 A5 .5, 4.5 G5 .5
        1 E5 .5, 1.5 G5 .5, 2 C6 .5, 2.5 A5 .5, 3 F#5 1.4
        1 Bb5 .33, 1.33 A5 .33, 1.67 Bb5 .33, 2 D6 1, 3 F6 .5, 3.5 D6 .5, 4 Bb5 .5, 4.5 G5 .5
        1 E5 .5, 1.5 G5 .5, 2 Bb5 .5, 2.5 Db6 .5, 3 C6 1, 4 Bb5 .5, 4.5 G5 .5
        1 A5 1, 2 F5 .5, 2.5 Ab5 .5, 3 G5 .5, 3.5 F5 1.3
        1 D6 .5, 1.5 C6 1.6""",
    'guitarra': """
        1 A4 .5, 1.5 C5 .5, 2 F5 .5, 2.5 D5 .5, 3 C5 .5, 3.5 A4 .5, 4 G4 .5, 4.5 Ab4 .5
        1 F4 .5, 1.5 Ab4 .5, 2 D5 1, 3 C5 .5, 3.5 Bb4 1.2
        1 A4 .5, 1.5 G4 .5, 2 F4 .5, 2.5 A4 .5, 3 C5 .5, 3.5 Eb5 .5, 4 D5 .5, 4.5 C5 .5
        1 Bb4 .5, 1.5 G4 .5, 2 Eb4 .5, 2.5 A4 1.6
        1 Bb4 .5, 1.5 D5 .5, 2 F5 .5, 2.5 D5 .5, 3 Ab4 .5, 3.5 Bb4 .5, 4 F4 1
        1 B4 .5, 1.5 D5 .5, 2 F5 1, 3 Ab4 .5, 3.5 B4 1.1
        1 C5 .33, 1.33 D5 .33, 1.67 C5 .33, 2 A4 .5, 2.5 F4 .5, 3 G4 .5, 3.5 A4 .5, 4 C5 1
        1 E5 .5, 1.5 C5 .5, 2 A4 .5, 2.5 G4 .5, 3 F#4 .5, 3.5 A4 .9
        1 D5 .5, 1.5 Bb4 .5, 2 G4 .5, 2.5 F4 .5, 3 D4 .5, 3.5 F4 .5, 4 G4 .5, 4.5 Bb4 .5
        1 E4 .5, 1.5 G4 .5, 2 Bb4 .5, 2.5 Db5 .5, 3 C5 .5, 3.5 Bb4 .5, 4 G4 .5, 4.5 E4 .5
        1 F4 1, 2 A4 .5, 2.5 C5 .5, 3 D5 .5, 3.5 C5 1.2
        1 A3+Eb4+A4 .5, 1.5 A3+Eb4+F4 1.8""",
    'guitarra-electrica': """
        1 C5 .5, 1.5 Eb5 .5, 2 F5 1.8, 4 Eb5 .5, 4.5 F5 .5
        1 Eb5 .5, 1.5 C5 .5, 2 Ab4 .5, 2.5 Bb4 1.8
        2 C5 .5, 2.5 Eb5 .5, 3 C5 .5, 3.5 Bb4 .5, 4 Ab4 .5, 4.5 F4 .5
        1 F4 2.6
        1 F5 .5, 1.5 F5 .5, 2 Ab5 1.5, 3.5 F5 .5, 4 Eb5 .5, 4.5 D5 .5
        1 D5 .5, 1.5 B4 .5, 2 Ab4 2
        2 C5 .5, 2.5 D5 .5, 3 F5 .5, 3.5 D5 .5, 4 C5 .5, 4.5 A4 .5
        1 G4 .5, 1.5 A4 2.2
        1 Bb4 .5, 1.5 D5 .5, 2 F5 1, 3 D5 .5, 3.5 Bb4 .5, 4 G4 1
        1 C5 .5, 1.5 Bb4 .5, 2 G4 .5, 2.5 E4 .5, 3 C4 1.4
        1 F4 .5, 1.5 Ab4 .5, 2 A4 .5, 2.5 C5 .5, 3 D5 .5, 3.5 F5 1.3
        1 C5 .5, 1.5 F4 2""",
    'piano-solo': """
        .92 Ab5 .1, 1 A5 .5, 1.5 F5 .5, 2 C5 .5, 2.5 D5 .5, 3 F5 .5, 3.5 A5 .5, 4 C6 1
        1 Ab5+D6 1, 2.5 F5+Bb5 .5, 3 D5+Ab5 1.4
        1 C6 .33, 1.33 D6 .33, 1.67 C6 .33, 2 A5 .5, 2.5 F5 .5, 2.94 G5 .1, 3 Ab5 .5, 3.5 G5 .5, 4 F5 .5, 4.5 D5 .5
        1 C5 .5, 1.5 Eb5 .5, 2 G5+Bb5 .5, 2.5 Eb5+A5+C6 1.4
        1 Bb5+F6 .5, 2 D6 .5, 2.5 Bb5 .5, 3 Ab5 .5, 3.5 F5 .5, 4 D5 .5, 4.5 F5 .5
        1 Ab5 .5, 1.5 B5 .5, 2 D6 .5, 2.5 F6 .5, 3 Ab5+D6 1.5
        1 A5+C6 1, 2.44 Ab5 .1, 2.5 G5 .5, 3 F5 .5, 3.5 D5 .5, 4 C5 .5, 4.5 A4 .5
        1 C5 .5, 1.5 E5 .5, 2 G5 .5, 2.5 C6 .5, 3 C5+F#5+A5 1.4
        1 Bb5 .5, 1.5 G5 .5, 2 D5 .5, 2.5 F5 .5, 3 A5 .5, 3.5 G5 .5, 4 D6 .5, 4.5 Bb5 .5
        1 Bb5 .5, 1.5 G5 .5, 2 E5 .5, 2.5 Db5 .5, 3 C5 .5, 3.5 E5 .5, 4 G5 .5, 4.5 Bb5 .5
        1 F5+A5 1, 2 C6 .5, 2.5 Ab5 .5, 3 F5 .5, 3.5 D5 .5, 4 C5 1
        1 D5+F5+Bb5 .5, 1.5 E5+A5+D6 2""",
    'vibrafono': """
        1 C6 1.5, 2.5 A5 .5, 3 F5 1.5, 4.5 G5 .5
        1 Ab5 2, 3 D5 1.6
        1.5 C5 .5, 2 F5 .5, 2.5 A5 .5, 3 C6 1.5, 4.5 D6 .5
        1 Bb5 1, 2 G5 .5, 2.5 A5 2
        1 D6 1.5, 2.5 Bb5 .5, 3 F5 1, 4 Ab5 1
        1 B5 1.5, 2.5 Ab5 .5, 3 D5 2
        1.5 F5 .5, 2 A5 .5, 2.5 C6 .5, 3 Eb6 1.5, 4.5 C6 .5
        1 G5 1, 2 E5 1, 3 C5+F#5 1.6
        1 Bb5 1, 2 D6 .5, 2.5 Bb5 .5, 3 G5 1, 4 F5 1
        1 E5 1, 2 G5 .5, 2.5 Bb5 .5, 3 D6 1, 4 C6 1
        1 A5 1.5, 2.5 F5 .5, 3 Ab5 .5, 3.5 F5 1.2
        1 F5+A5 .5, 1.5 D5+F5+Bb5 2""",
    'chelo': """
        1 A3 2, 3 C4 2
        1 D4 2, 3 Ab3 1.7
        1 A3 1, 2 C4 1, 3 F4 2
        1 Eb4 2.7
        1 D4 2, 3 F4 2
        1 F4 1, 2 D4 1, 3 B3 1.7
        1 C4 2, 3 A3 2
        1 G3 2, 3 F#3 1.6
        1 Bb3 2, 3 D4 2
        1 E4 2, 3 Db4 1, 4 C4 1
        1 A3 2, 3 F#3 2
        1 G3 2.6""",
    # La bossa va con las corcheas rectas.
    'flauta-bossa': """
        1 C5 1.5, 2.5 D5 .5, 3 C5 1, 4 A4 1
        1 Ab4 2.5, 3.5 F4 .5, 4 Ab4 1
        1 A4 1.5, 2.5 C5 .5, 3 D5 1, 4 C5 1
        1 Bb4 1, 2 G4 .5, 2.5 A4 1.7
        1 F5 1.5, 2.5 D5 .5, 3 Bb4 1, 4 D5 1
        1 D5 .5, 1.5 B4 1, 2.5 Ab4 .5, 3 F4 1.6
        1 A4 1.5, 2.5 C5 .5, 3 F5 1, 4 Eb5 1
        1 E5 1, 2 C5 .5, 2.5 A4 .5, 3 F#4 1.6
        1 G4 1, 2 Bb4 .5, 2.5 D5 1.5, 4 F5 1
        1 E5 1.5, 2.5 D5 .5, 3 Db5 .5, 3.5 C5 .5, 4 Bb4 1
        1 A4 2, 3 C5 .5, 3.5 A4 .5, 4 F#4 1
        1 G4 1, 2 A4 .5, 2.5 F4 1.9""",
}

# El bajo camina a negras. Los números chicos son notas fantasma: avisan el paso que viene.
BAJO = """
    1 F2 1, 2 A2 1, 3 C3 1, 4 B2 1
    1 Bb2 1, 2 Ab2 1, 3 F2 1, 4 E2 1
    1 F2 1, 2 G2 1, 3 A2 1, 3.67 A2 .3, 4 B2 1
    1 C3 1, 2 G2 1, 3 F2 1, 4 A2 1
    1 Bb2 1, 2 D3 1, 3 C3 1, 4 Bb2 1
    1 B2 1, 2 Ab2 1, 3 F2 1, 3.67 F2 .3, 4 B2 1
    1 C3 1, 2 A2 1, 3 F2 1, 4 G2 1
    1 A2 1, 2 E2 1, 3 D2 1, 4 F#2 1
    1 G2 1, 2 Bb2 1, 3 D3 1, 4 Db3 1
    1 C3 1, 2 Bb2 1, 3 G2 1, 3.67 G2 .3, 4 E2 1
    1 F2 1, 2 A2 1, 3 D2 1, 4 F#2 1
    1 G2 1, 2 D2 1, 3 C2 1, 3.67 C2 .3, 4 E2 1"""

# Acordes por medio compás: fundamental del bajo, voces del piano, voces de la guitarra.
ACORDES = [('F', 'F')] + [('Bb', 'Bb')] + [('F', 'F')] + [('Cm', 'F')] + [('Bb', 'Bb')] + [('Bo', 'Bo')] + [('F', 'F')] + [('Am', 'D')] + [('Gm', 'Gm')] + [('C', 'C')] + [('F', 'D')] + [('Gm', 'C')]
FUNDAMENTAL = {'F': ('F2', 'C3'), 'Bb': ('Bb2', 'F2'), 'Cm': ('C3', 'G2'), 'Bo': ('B2', 'F2'), 'Am': ('A2', 'E2'), 'D': ('D2', 'A2'), 'Gm': ('G2', 'D2'), 'C': ('C2', 'G2')}
PIANO = {'F': 'Eb4+A4+D5', 'Bb': 'D4+Ab4+C5', 'Cm': 'Eb4+Bb4+D5', 'Bo': 'D4+Ab4+B4', 'Am': 'C4+G4+B4', 'D': 'C4+F#4+Bb4', 'Gm': 'Bb3+F4+A4', 'C': 'Bb3+E4+A4'}
GUITARRA = {'F': 'Eb3+A3+D4+G4', 'Bb': 'D3+Ab3+C4+F4', 'Cm': 'Eb3+Bb3+D4+G4', 'Bo': 'D3+Ab3+B3+F4', 'Am': 'C3+G3+B3+E4', 'D': 'C3+F#3+Bb3+E4', 'Gm': 'Bb2+F3+A3+D4', 'C': 'Bb2+E3+A3+D4'}
# Dónde entra el piano en cada compás: casi nunca en el uno, para dejar hablar al solista.
ENTRADAS = [[(1, .35), (2.5, 1.2)], [(2.5, .4), (4, .8)], [(1, .35), (2.5, 1.2)], [(1.5, .4), (3, 1.4)], [(1, .35), (2.5, 1.4)], [(2, .35), (3.5, 1)], [(1.5, .4), (4, .7)], [(1, .9), (3, 1.4)], [(1, .35), (2.5, 1.2)], [(2, .35), (3.5, .9)], [(1, .5), (3, .9)], [(1, .4), (2.5, .4), (4, .6)]]


def leer(texto, recto=False):
    """Pasa una frase escrita a notas: (pulso absoluto, midi, duración, acento)."""
    notas = []
    for c, renglon in enumerate([r for r in texto.strip().splitlines() if r.strip()]):
        for trozo in renglon.split(','):
            p, n, d = trozo.split()
            pulso, dur = float(p) - 1, float(d)
            fin = pulso + dur
            for x in n.split('+'):
                notas.append((c * 4 + atrasar(pulso, recto), midi(x), atrasar(fin, recto) - atrasar(pulso, recto), pulso))
    return notas


def atrasar(p, recto=False):
    """El swing: la corchea del medio cae más tarde. Los tresillos y las notas de adorno no se mueven."""
    entero, resto = int(np.floor(p)), p - np.floor(p)
    return p if recto or abs(resto - .5) > .02 else entero + SWING


# ---------------------------------------------------------------- Grabaciones

class Instrumento:
    """Un instrumento afinado: elige la grabación más cercana a cada nota y la corrige hasta la altura exacta."""

    def __init__(self, carpeta, patron, octava=0, filtro=None, rango=(0, 127)):
        self.tomas = {}
        for ruta in sorted(glob.glob(os.path.join(GRABACIONES, carpeta, '*'))):
            m = re.search(patron, os.path.basename(ruta))
            if m and (not filtro or re.search(filtro, os.path.basename(ruta))):
                n = midi(m[1][0].upper() + m[1][1:] + m[2]) + octava
                if rango[0] <= n <= rango[1]:
                    self.tomas.setdefault(n, []).append(ruta)
        assert self.tomas, carpeta
        self.leidas, self.ultima = {}, {}

    def toma(self, nota):
        base = min(self.tomas, key=lambda n: (abs(n - nota), n))
        rutas = self.tomas[base]
        i = (self.ultima.get(base, -1) + 1) % len(rutas)      # nunca dos veces seguidas la misma toma
        self.ultima[base] = i
        if rutas[i] not in self.leidas:
            x, sr = sf.read(rutas[i], always_2d=True)
            x = x.mean(1)
            x = x[max(0, int(np.argmax(np.abs(x) > np.abs(x).max() * .03)) - int(.002 * sr)):]
            x /= np.sqrt(np.mean(x[:int(sr * .6)] ** 2)) + 1e-9   # todas las tomas parten de la misma fuerza
            self.leidas[rutas[i]] = (x, sr, base + desafinacion(x, sr, base))
        return self.leidas[rutas[i]]


def desafinacion(x, sr, nota):
    """Cuánto se aparta la grabación de su nota, en semitonos (la afinación real, no la del nombre del archivo)."""
    ini = int(.08 * sr)
    y = x[ini:ini + int(.5 * sr)]
    n = 1 << 18
    e = np.abs(np.fft.rfft((y - y.mean()) * np.hanning(len(y)), n))
    mejor, total = 0.0, 0.0
    for arm in (1, 2, 3):
        f = 440 * 2 ** ((nota - 69) / 12) * arm
        a, b = int(f * 2 ** (-.6 / 12) * n / sr), int(f * 2 ** (.6 / 12) * n / sr) + 2
        if b >= len(e):
            break
        k = a + int(np.argmax(e[a:b]))
        mejor += e[k] * 12 * np.log2(k * sr / n / f); total += e[k]
    d = mejor / max(total, 1e-12)
    return d if abs(d) < .45 else 0.0


def estirar(x, sr, razon, n):
    """Lee la grabación a otra velocidad. "razon" puede cambiar en el tiempo: así se hacen los vibratos y las ligaduras."""
    pos = np.cumsum(np.broadcast_to(razon, n)) * sr / SR
    pos = pos[pos < len(x) - 2]
    return map_coordinates(x, [pos], order=3, mode='nearest')


def sumar(pista, x, t):
    """Suma un sonido en el segundo t. Lo que pasa del final vuelve al principio: la pista es un círculo."""
    i = int(round(t * SR)) % LARGO
    for k in range(0, len(x), LARGO):
        idx = (i + k + np.arange(len(x[k:k + LARGO]))) % LARGO
        pista[idx] += x[k:k + LARGO]


def filtrar(x, tipo, f, orden=2):
    """Filtro que respeta el círculo: deja pasar una vuelta de calentamiento."""
    s = butter(orden, f, tipo, fs=SR, output='sos')
    return sosfilt(s, np.concatenate([x[-SR:], x]))[SR:]


def sala(x, segundos, cantidad, brillo=5000):
    """Un cuarto chico con madera: primeras reflexiones y una cola corta que se apaga antes en los agudos."""
    n = int(segundos * 1.6 * SR); t = np.arange(n) / SR
    r = np.random.default_rng(7)
    cola = r.standard_normal(n) * 10 ** (-3 * t / segundos)
    cola = sosfilt(butter(1, brillo, 'lowpass', fs=SR, output='sos'), cola)
    cola = sosfilt(butter(2, 220, 'highpass', fs=SR, output='sos'), cola)
    cola[:int(.011 * SR)] = 0
    cola /= np.sqrt((cola ** 2).sum())
    for d, g in ((.007, .5), (.0131, -.4), (.0197, .34), (.0283, -.25)):
        cola[int(d * SR)] += g
    y = fftconvolve(np.concatenate([x[-n:], x]), cola)[n:n + LARGO]
    return x + cantidad * y


# ---------------------------------------------------------------- Músicos

def melodia(ins, notas, soltar=.07, ligado=False, vibrato=0, bajada=0, humano=.008, atras=0, fuerza=1.0, sostiene=None, brillo=0):
    """Toca una frase. ligado: une notas pegadas. bajada: entra desde abajo, como el blues. atras: toca perezoso."""
    pista = np.zeros(LARGO); notas = sorted(notas)
    for i, (p, n, d, sitio) in enumerate(notas):
        x, sr, real = ins.toma(n)
        antes = [m for m in notas[:i] if abs(m[0] + m[2] - p) < .06]
        unida = ligado and bool(antes)
        dur = (sostiene or d * PULSO) + soltar
        n_m = int(dur * SR); t = np.arange(n_m) / SR
        curva = np.full(n_m, float(n - real))
        if bajada and (d >= .9 or not unida) and d > .2:
            curva -= bajada * np.exp(-t / .045)
        elif unida:
            curva += np.clip(antes[-1][1] - n, -2, 2) * .5 * np.exp(-t / .016)
        if vibrato and d >= .9:
            curva += vibrato * np.clip((t - .28) / .4, 0, 1) * np.sin(2 * np.pi * (5.1 + azar.uniform(-.25, .25)) * t)
        desde = x[int(.055 * sr):] if unida else x
        y = estirar(desde, sr, 2 ** (curva / 12), n_m); t = t[:len(y)]
        corte = min(dur, len(y) / SR)
        env = np.clip((corte - t) / soltar, 0, 1) ** 1.5 * np.clip(t / (.022 if unida else .002), 0, 1)
        acento = (1.0 if sitio % 1 == 0 else .86) * (1.08 if d >= .9 else 1) * azar.uniform(.9, 1.08) * (.55 if d < .2 else 1)
        y = y * env * acento * fuerza
        if brillo:      # las notas fuertes suenan más claras que las suaves
            y = y + brillo * (acento - .9) * np.diff(y, prepend=0) * 4
        sumar(pista, y, p * PULSO + atras + azar.normal(0, humano))
    return pista


def golpe(pista, ruta, t, g, largo=None, tono=1.0, seco=None):
    """Pone una grabación en su lugar. seco: en cuántos segundos se apaga después del ataque, para que no quede zumbando."""
    if ruta not in GOLPES:
        x, sr = sf.read(ruta, always_2d=True); x = x.mean(1)
        x = x[max(0, int(np.argmax(np.abs(x) > np.abs(x).max() * .05)) - 40):]
        GOLPES[ruta] = (x / np.abs(x).max(), sr)
    x, sr = GOLPES[ruta]
    n = int(min(len(x) / sr / tono, largo or 99) * SR)
    y = estirar(x, sr, np.full(n, tono), n)
    cola = min(len(y), int(.03 * SR)); y = y.copy(); y[-cola:] *= np.linspace(1, 0, cola)
    if seco:
        y *= np.exp(-np.maximum(0, np.arange(len(y)) / SR - .03) / seco)
    sumar(pista, y * g, t + azar.normal(0, .004))


GOLPES = {}
tomas = lambda patron: sorted(glob.glob(os.path.join(GRABACIONES, patron)))
elegir = lambda rutas: rutas[azar.integers(len(rutas))]
seg = lambda compas, pulso, recto=False: (compas * 4 + atrasar(pulso - 1, recto)) * PULSO


def contrabajo():
    ins = Instrumento('contrabajo', r'pizz_([a-g]b?)(\d)_[mf]', filtro=r'_m[a-d]\.wav')
    notas = leer(BAJO)
    largas = [n for n in notas if n[2] > .5]; fantasmas = [n for n in notas if n[2] <= .5]
    x = melodia(ins, largas, soltar=.09, humano=.006, atras=-.004) + melodia(ins, fantasmas, soltar=.05, fuerza=.35)
    return sala(filtrar(x, 'highpass', 38), .35, .05)


def contrabajo_bossa():
    ins = Instrumento('contrabajo', r'pizz_([a-g]b?)(\d)_[mf]', filtro=r'_m[a-d]\.wav')
    notas = []
    for c, (a, b) in enumerate(ACORDES):
        r, q = FUNDAMENTAL[a][0], FUNDAMENTAL[b][1 if a == b else 0]
        sig = FUNDAMENTAL[ACORDES[(c + 1) % 12][0]][0]
        notas += [(c * 4, midi(r), 1.45, 0), (c * 4 + 1.5, midi(q), .45, .5), (c * 4 + 2, midi(q), 1.45, 2), (c * 4 + 3.5, midi(r if a == b else sig), .45, .5)]
    return sala(filtrar(melodia(ins, notas, soltar=.1, humano=.006), 'highpass', 38), .35, .05)


def piano():
    ins = Instrumento('piano', r' ([A-G]#?)(\d)\.', 12, 'Mp')
    notas = []
    for c, entradas in enumerate(ENTRADAS):
        for p, d in entradas:
            ac = ACORDES[c][0 if p < 2.9 else 1]
            for k, n in enumerate(PIANO[ac].split('+')):
                notas.append((c * 4 + atrasar(p - 1) + k * .012, midi(n), d, p - 1))
    return sala(filtrar(melodia(ins, notas, soltar=.14, humano=.003, fuerza=.8), 'lowpass', 6500), .6, .13)


def piano_solo():
    ins = Instrumento('piano', r' ([A-G]#?)(\d)\.', 12, 'M[fF]')
    izquierda = []      # la mano izquierda apenas marca el acorde
    for c, (a, b) in enumerate(ACORDES):
        izquierda += [(c * 4 + atrasar(1.5), midi(n), 1.1, .5) for n in PIANO[a].split('+')[:2]]
    return sala(melodia(ins, leer(SOLOS['piano-solo']), soltar=.16, humano=.007, atras=.012) + .38 * melodia(ins, izquierda, soltar=.16, humano=.004), .7, .14)


def saxo():
    ins = Instrumento('saxo', r'Main_([A-G]#?)(\d)', 12, 'NV_Main.*vl2|Vib')
    x = melodia(ins, leer(SOLOS['saxo']), soltar=.09, ligado=True, vibrato=.16, bajada=.55, humano=.012, atras=.028)
    return sala(filtrar(filtrar(x, 'highpass', 90), 'lowpass', 7500), .9, .17)


def trompeta():
    """Trompeta abierta: dos tomas por nota, y en las dos el sonido crece solo, como cuando alguien sopla.
    Con sordina, una sola toma por nota y ese timbre de lata, sonaba a teclado."""
    ins = Instrumento('trompeta-abierta', r'_sus(?:vib)?_([A-G]#?)(\d)', 12, '_sus_.*_v3|_susvib_.*_v2')
    x = melodia(ins, leer(SOLOS['trompeta']), soltar=.09, ligado=True, vibrato=.12, bajada=.4, humano=.014, atras=.03)
    return sala(filtrar(filtrar(x, 'highpass', 160), 'lowpass', 6000, 1), 1.1, .2)


def armonica():
    ins = Instrumento('armonica', r'F_(?:Normal|Vib)_([A-G]#?)(\d)', 12)
    x = melodia(ins, leer(SOLOS['armonica']), soltar=.06, ligado=True, vibrato=.2, bajada=.9, humano=.01, atras=.02)
    x = x / np.abs(x).max()
    return sala(filtrar(filtrar(np.tanh(x * 2.6), 'highpass', 260), 'lowpass', 4200), .7, .16)      # por el micrófono, apenas roto


def flauta():
    ins = Instrumento('flauta', r'sus(?:vib|NV)_([A-G]#?)(\d)', 12, r'susvib|susNV_.*v1')
    return sala(filtrar(melodia(ins, leer(SOLOS['flauta']), soltar=.07, ligado=True, vibrato=.05, humano=.009), 'highpass', 220), 1, .18)


def flauta_bossa():
    ins = Instrumento('flauta', r'sus(?:vib|NV)_([A-G]#?)(\d)', 12, r'susvib|susNV_.*v1')
    return sala(filtrar(melodia(ins, leer(SOLOS['flauta-bossa'], True), soltar=.1, ligado=True, vibrato=.05, humano=.012, atras=.02), 'highpass', 180), 1.2, .2)


def guitarra():
    ins = Instrumento('guitarra', r'^([a-g]b?)(\d)_', 0, '_mp_')
    return sala(filtrar(melodia(ins, leer(SOLOS['guitarra']), soltar=.08, humano=.008, atras=.012), 'lowpass', 4800), .6, .13)


def guitarra_bossa():
    ins = Instrumento('guitarra', r'^([a-g]b?)(\d)_', 0, '_mp_')
    notas = []
    for c, (a, b) in enumerate(ACORDES):
        for p, d in ([(1, 1.2), (2.5, 1.1), (4, .9)] if c % 2 == 0 else [(1.5, .45), (2, 1.2), (3.5, 1.3)]):
            for k, n in enumerate(GUITARRA[a if p < 3 else b].split('+')):
                notas.append((c * 4 + p - 1 + k * .011, midi(n), d, 0 if k == 3 else .5))
    return sala(filtrar(melodia(ins, notas, soltar=.12, humano=.003, fuerza=.8), 'lowpass', 5200), .7, .14)


def guitarra_electrica():
    ins = Instrumento('guitarra', r'^([a-g]b?)(\d)_', 0, '_mf_')
    x = melodia(ins, leer(SOLOS['guitarra-electrica']), soltar=.07, ligado=True, vibrato=.28, bajada=1.0, humano=.01, atras=.022)
    x = filtrar(x / np.abs(x).max(), 'highpass', 120)
    x = np.tanh(x * 5 + .12) - np.tanh(.12)              # un amplificador de válvulas pidiendo permiso
    return sala(filtrar(filtrar(x, 'lowpass', 3600), 'highpass', 110), .8, .17)


def vibrafono():
    ins = Instrumento('vibrafono', r'soft_([A-G]#?)(\d)', 12, '_v2_')
    x = melodia(ins, leer(SOLOS['vibrafono']), soltar=.9, humano=.008, atras=.015)
    t = np.arange(LARGO) / SR
    return sala(x * (1 - .16 * (1 + np.sin(2 * np.pi * 4.8 * t)) / 2), 1.1, .16)     # el motor del vibráfono


def chelo():
    ins = Instrumento('chelo', r'^([A-G]b?)(\d)_', 12, 'mp')
    return sala(filtrar(melodia(ins, leer(SOLOS['chelo']), soltar=.16, ligado=True, vibrato=.13, bajada=.2, humano=.012, atras=.01), 'lowpass', 5200), 1.1, .2)


def marimba():
    ins = Instrumento('marimba', r'Outrigger_([A-G])(\d)', 12, 'loud')
    notas = []
    for c, (a, b) in enumerate(ACORDES):
        v1, v2 = [midi(n) for n in PIANO[a].split('+')], [midi(n) for n in PIANO[b].split('+')]
        dibujo = [(0, v1[0]), (.5, v1[1]), (1, v1[2]), (1.5, v1[1])] + ([(2.5, v2[2]), (3, v2[1])] if c % 2 == 0 else [(2, v2[2] + 12), (2.5, v2[1]), (3, v2[0])])
        notas += [(c * 4 + atrasar(p), n, .5, p) for p, n in dibujo]
    return sala(melodia(ins, notas, soltar=.4, sostiene=.5, humano=.006), .6, .12)


def acordeon_de_boca():
    """Armónica en acordes, abriendo y cerrando las manos: la prima del acordeón."""
    ins = Instrumento('armonica', r'F_(?:Normal)_([A-G]#?)(\d)', 12, rango=(60, 84))
    notas = []
    for c, entradas in enumerate(ENTRADAS):
        for p, d in entradas:
            ac = ACORDES[c][0 if p < 2.9 else 1]
            notas += [(c * 4 + atrasar(p - 1), midi(n) + (12 if midi(n) < 63 else 0), d, p - 1) for n in PIANO[ac].split('+')]
    x = melodia(ins, notas, soltar=.08, humano=.006, fuerza=.7)
    t = np.arange(LARGO) / SR
    return sala(filtrar(x * (1 - .25 * (1 + np.sin(2 * np.pi * 5.6 * t)) / 2), 'lowpass', 4800), .7, .15)


def escobillas():
    """Escobillas sobre la caja, cortas y secas: marcan el dos y el cuatro junto con el pie del hi-hat.
    No llevan el remolino continuo: entre golpe y golpe tiene que haber silencio, o la caja suena floja."""
    x = np.zeros(LARGO)
    for c in range(COMPASES):
        for q, g, v in ((1, .16, 5), (2, .62, 7), (2.5, .14, 4), (3, .2, 5), (4, .7, 7), (4.5, .2, 5)):
            golpe(x, elegir(tomas(f'bateria/snare_hit_vl{v}_rr*_top.wav')), seg(c, q), g * azar.uniform(.88, 1.12), .4, seco=.08)
        if c % 4 == 3:
            golpe(x, elegir(tomas('bateria/snare_hit_vl6_rr*_top.wav')), seg(c, 3.67), .34, .4, seco=.08)
        for q in (2, 4):
            golpe(x, elegir(tomas('bateria/hh_foot_vl5_rr*.wav')), seg(c, q), .34, .35, seco=.1)
    return sala(filtrar(x, 'highpass', 190), .5, .1)


def platillo():
    """El ride: tin, tin-ti-tin. El hi-hat se cierra con el pie en el dos y el cuatro."""
    x = np.zeros(LARGO)
    for c in range(COMPASES):
        for q, g, v in ((1, .5, 6), (2, .62, 8), (2.5, .34, 4), (3, .5, 6), (4, .62, 8), (4.5, .34, 4)):
            golpe(x, elegir(tomas(f'bateria/ride_vl{v}_rr*.wav')), seg(c, q), g * azar.uniform(.85, 1.1), 2.6)
        for q in (2, 4):
            golpe(x, elegir(tomas('bateria/hh_foot_vl5_rr*.wav')), seg(c, q), .3, .4)
    return sala(filtrar(filtrar(x, 'highpass', 300), 'lowpass', 11000), .5, .07)


def hihat():
    """Hi-hat con baqueta, crocante, y un bombo suave que empuja."""
    x = np.zeros(LARGO)
    for c in range(COMPASES):
        for q, g, v in ((1, .55, 7), (1.5, .22, 3), (2, .75, 9), (2.5, .28, 4), (3, .55, 7), (3.5, .22, 3), (4, .75, 9), (4.5, .34, 5)):
            golpe(x, elegir(tomas(f'bateria/hh_closed_vl{v}_rr*.wav')), seg(c, q), g * azar.uniform(.85, 1.1), .35)
        if c % 2 == 1:
            golpe(x, elegir(tomas('bateria/hh_half_vl5_rr*.wav')), seg(c, 4.5), .4, .42)
        for q, g in ((1, .5), (2.67, .28), (3, .42)):
            golpe(x, elegir(tomas('bateria/marching_kick_vl3_rr*_reso.wav')), seg(c, q), g, .5)
    return sala(filtrar(x, 'highpass', 40), .4, .06)


def redoblante():
    """El solo del espresso: escobillas sobre la caja, en frases de dos compases, con el pie marcando."""
    x = np.zeros(LARGO)
    frases = [[(1, 8), (1.67, 4), (2, 5), (2.67, 8), (3.33, 4), (3.67, 5), (4, 9)], [(1.67, 5), (2, 8), (3, 3), (3.33, 4), (3.67, 5), (4, 6), (4.33, 7), (4.67, 8)],
              [(1, 9), (2, 4), (2.33, 4), (2.67, 7), (3, 4), (4, 8)], [(1, 3), (1.33, 3), (1.67, 4), (2, 5), (2.33, 5), (2.67, 6), (3, 7), (3.67, 9)],
              [(1, 5), (1.5, 7), (2, 4), (2.5, 8), (3, 4), (3.5, 7), (4, 5), (4.5, 8)], [(1, 9), (2.67, 5), (3, 8), (4.33, 5), (4.67, 6)]]
    for c in range(COMPASES):
        for q, v in frases[c % 6]:
            golpe(x, elegir(tomas(f'bateria/snare_hit_vl{v}_rr*_top.wav')), seg(c, q), .12 + (v / 9) ** 1.8 * .62, .4, seco=.07)
        for q in (2, 4):
            golpe(x, elegir(tomas('bateria/hh_foot_vl6_rr*.wav')), seg(c, q), .25, .4)
        golpe(x, elegir(tomas('bateria/marching_kick_vl3_rr*_reso.wav')), seg(c, 1), .4, .5)
    return sala(filtrar(x, 'highpass', 45), .6, .12)


def bombo():
    x = np.zeros(LARGO)
    for c in range(COMPASES):
        for q, g, v in ((1, .8, 5), (2.67, .32, 3), (3, .6, 5), (4.67, .34, 3)):
            golpe(x, elegir(tomas(f'bombo/BDrumNew_hit_v{v}_rr*_Sum.wav')), seg(c, q), g, 1.1, 1.18)
    return sala(filtrar(filtrar(x, 'highpass', 35), 'lowpass', 1800), .7, .1)


def pandereta():
    x = np.zeros(LARGO)
    for c in range(COMPASES):
        for q, g in ((1, .16), (1.5, .12), (2, .7), (2.5, .16), (3, .18), (3.5, .12), (4, .75), (4.5, .2)):
            golpe(x, elegir(tomas('pandereta/tamb3_rr[1-8].wav')), seg(c, q), g * azar.uniform(.85, 1.1))
    return sala(filtrar(filtrar(x, 'highpass', 900), 'lowpass', 10500), .5, .09)


def semillas():
    """Almendras que suenan a semillas: un shaker en corcheas rectas, y las claves con el dibujo de la bossa."""
    x = np.zeros(LARGO)
    for c in range(COMPASES):
        for k in range(8):
            g = (.6, .3, .42, .34)[k % 4] * azar.uniform(.88, 1.1)
            golpe(x, elegir(tomas(f'semillas/Mid_ShakerDouble_{"Down" if k % 2 == 0 else "Up"}_rr*.wav')), seg(c, 1 + k / 2, True) - .02, g, .3)
        for q in ((1, 2.5, 4) if c % 2 == 0 else (2, 3.5)):
            golpe(x, tomas('semillas/claves_mp.wav')[0], seg(c, q, True), .10, .2, .8)
    return sala(filtrar(filtrar(x, 'highpass', 500), 'lowpass', 11000), .5, .1)


# nombre: (quién la toca, volumen en la mezcla en LUFS aproximados, kilobits por segundo)
PISTAS = {
    'contrabajo': (contrabajo, -21, 48), 'contrabajo-bossa': (contrabajo_bossa, -21, 48),
    'piano': (piano, -26, 56), 'piano-solo': (piano_solo, -20.5, 64),
    'saxo': (saxo, -19.5, 64), 'trompeta': (trompeta, -20.5, 64), 'armonica': (armonica, -21.5, 64),
    'flauta': (flauta, -22, 64), 'flauta-bossa': (flauta_bossa, -21.5, 64), 'chelo': (chelo, -21, 56),
    'guitarra': (guitarra, -21, 56), 'guitarra-bossa': (guitarra_bossa, -22, 56), 'guitarra-electrica': (guitarra_electrica, -22, 56),
    'vibrafono': (vibrafono, -21.5, 64), 'marimba': (marimba, -24, 56), 'armonica-acordes': (acordeon_de_boca, -25, 56),
    'escobillas': (escobillas, -34, 64), 'platillo': (platillo, -31, 64), 'hihat': (hihat, -28, 64), 'redoblante': (redoblante, -27, 64),
    'bombo': (bombo, -24, 48), 'pandereta': (pandereta, -31, 64), 'semillas': (semillas, -30, 64),
}


def sonoridad(x):
    """Sonoridad parecida a la norma BS.1770: realza la presencia, quita los graves profundos y no cuenta los silencios."""
    y = filtrar(x, 'highpass', 60); y = y + .6 * filtrar(y, 'highpass', 1500)
    b = np.array([np.mean(y[i:i + int(.4 * SR)] ** 2) for i in range(0, LARGO - int(.4 * SR), int(.1 * SR))])
    b = b[b > b.max() * 10 ** -2.5]
    b = b[b > b.mean() * .1]
    return -.69 + 10 * np.log10(b.mean())


def guardar(x, nombre, kbps):
    x = np.concatenate([x[-BORDE:], x, x[:BORDE]]) if len(x) == LARGO else x
    with tempfile.TemporaryDirectory() as d:
        sf.write(os.path.join(d, 'a.wav'), x, SR, subtype='PCM_24')
        destino = os.path.join(SALIDA, nombre + '.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(d, 'a.wav'), '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-ac', '1', '-map_metadata', '-1', destino], check=True)
    return os.path.getsize(destino)


def cuerdas_sueltas():
    """Las cinco líneas del pentagrama: fa, si bemol, do, mi bemol y sol. Juntas son un acorde abierto que va con todo el blues."""
    ins = Instrumento('guitarra', r'^([a-g]b?)(\d)_', 0, '_mf_')
    for i, n in enumerate(('F3', 'Bb3', 'C4', 'Eb4', 'G4')):
        x, sr, real = ins.toma(midi(n)); m = int(2.4 * SR)
        y = estirar(x, sr, np.full(m, 2 ** ((midi(n) - real) / 12)), m); t = np.arange(len(y)) / SR
        y = sosfilt(butter(1, 4200, 'lowpass', fs=SR, output='sos'), y * np.clip((2.4 - t) / .9, 0, 1) ** 1.5)
        guardar(y / np.abs(y).max() * .5, f'cuerda-{i + 1}', 56)


if __name__ == '__main__':
    GRABACIONES = os.path.abspath(sys.argv[1]); SALIDA = os.environ.get('SALIDA') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio')
    os.makedirs(SALIDA, exist_ok=True)
    for nombre in sys.argv[2:] or list(PISTAS) + ['cuerdas']:
        if nombre == 'cuerdas':
            cuerdas_sueltas(); continue
        azar = np.random.default_rng(1959)
        toca, objetivo, kbps = PISTAS[nombre]
        x = toca(); x = x * 10 ** ((objetivo - sonoridad(x)) / 20)
        pico = np.abs(x).max()
        if pico > .8:      # redondea solo las puntas que se pasan
            x = np.where(np.abs(x) > .6, np.sign(x) * (.6 + .25 * np.tanh((np.abs(x) - .6) / .25)), x)
        print(f'{nombre:20s} {guardar(x, nombre, kbps) // 1024:4d} kB   pico {20 * np.log10(pico):6.1f} dB   {sonoridad(x):6.1f} LUFS')

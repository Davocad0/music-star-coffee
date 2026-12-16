"""
La música de la portada: un blues de 12 compases en fa, a 96 pulsos por minuto (30 segundos exactos).

Aquí está la partitura completa: contrabajo, piano, platillo y saxo. Cada pista se toca con grabaciones
de instrumentos reales (dominio público o CC0, ver README) y sale como un archivo suelto en audio/.
La página los junta. Las cinco cuerdas de la portada son notas sueltas de guitarra.

    python herramientas/banda.py CARPETA_DE_GRABACIONES            todas las pistas
    python herramientas/banda.py CARPETA_DE_GRABACIONES saxo piano solo esas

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

SOLO = """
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
        1 F4 2.4"""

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

# Acordes por medio compás, y las voces con que los toca el piano.
ACORDES = [('F', 'F')] + [('Bb', 'Bb')] + [('F', 'F')] + [('Cm', 'F')] + [('Bb', 'Bb')] + [('Bo', 'Bo')] + [('F', 'F')] + [('Am', 'D')] + [('Gm', 'Gm')] + [('C', 'C')] + [('F', 'D')] + [('Gm', 'C')]
PIANO = {'F': 'Eb4+A4+D5', 'Bb': 'D4+Ab4+C5', 'Cm': 'Eb4+Bb4+D5', 'Bo': 'D4+Ab4+B4', 'Am': 'C4+G4+B4', 'D': 'C4+F#4+Bb4', 'Gm': 'Bb3+F4+A4', 'C': 'Bb3+E4+A4'}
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


def piano():
    ins = Instrumento('piano', r' ([A-G]#?)(\d)\.', 12, 'Mp')
    notas = []
    for c, entradas in enumerate(ENTRADAS):
        for p, d in entradas:
            ac = ACORDES[c][0 if p < 2.9 else 1]
            for k, n in enumerate(PIANO[ac].split('+')):
                notas.append((c * 4 + atrasar(p - 1) + k * .012, midi(n), d, p - 1))
    return sala(filtrar(melodia(ins, notas, soltar=.14, humano=.003, fuerza=.8), 'lowpass', 6500), .6, .13)


def saxo():
    ins = Instrumento('saxo', r'Main_([A-G]#?)(\d)', 12, 'NV_Main.*vl2|Vib')
    x = melodia(ins, leer(SOLO), soltar=.09, ligado=True, vibrato=.16, bajada=.55, humano=.012, atras=.028)
    return sala(filtrar(filtrar(x, 'highpass', 90), 'lowpass', 7500), .9, .17)


def platillo():
    """El ride: tin, tin-ti-tin. El hi-hat se cierra con el pie en el dos y el cuatro."""
    x = np.zeros(LARGO)
    for c in range(COMPASES):
        for q, g, v in ((1, .5, 6), (2, .62, 8), (2.5, .34, 4), (3, .5, 6), (4, .62, 8), (4.5, .34, 4)):
            golpe(x, elegir(tomas(f'bateria/ride_vl{v}_rr*.wav')), seg(c, q), g * azar.uniform(.85, 1.1), 2.6)
        for q in (2, 4):
            golpe(x, elegir(tomas('bateria/hh_foot_vl5_rr*.wav')), seg(c, q), .3, .4)
    return sala(filtrar(filtrar(x, 'highpass', 300), 'lowpass', 11000), .5, .07)


# nombre: (quién la toca, volumen en la mezcla en LUFS aproximados, kilobits por segundo)
PISTAS = {'contrabajo': (contrabajo, -21, 48), 'piano': (piano, -26, 56), 'saxo': (saxo, -19.5, 64), 'platillo': (platillo, -31, 64)}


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

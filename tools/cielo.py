"""Rifà le due immagini del cielo della finestra di Gioca (js/tempio-finestra.js): assets/tempio/cielo-nuvole.webp e cielo-luna-vera.webp.
Uso: python3 tools/cielo.py [moon_4k.jpg] (servono numpy e Pillow). La mappa della luna è usr/share/stellarium/textures/moon_4k.jpg del pacchetto
Ubuntu stellarium-data: dati USGS Astrogeology e Clementine, pubblico dominio. Senza mappa rifà solo le nuvole."""
import os
import sys
import numpy as np
from PIL import Image
DOVE = os.path.join(os.path.dirname(__file__), '..', 'assets', 'tempio')
rng = np.random.default_rng(11)
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))

def rumore(x, y, n):
    """rumore morbido che si ripete ogni n passi"""
    g = rng.random((n, n)); i, j = np.floor(x).astype(int), np.floor(y).astype(int); f, h = x - i, y - j
    u, v = f ** 3 * (f * (f * 6 - 15) + 10), h ** 3 * (h * (h * 6 - 15) + 10); p = lambda a, b: g[b % n, a % n]
    return (p(i, j) * (1 - u) + p(i + 1, j) * u) * (1 - v) + (p(i, j + 1) * (1 - u) + p(i + 1, j + 1) * u) * v

def fbm(x, y, n, ott):
    return sum(0.5 ** (k + 1) * rumore(x * n * 2 ** k, y * n * 2 ** k, n * 2 ** k) for k in range(ott)) / (1 - 0.5 ** ott)

# nuvole: si ripetono sui quattro lati
N = 512; y, x = np.mgrid[0:N, 0:N] / N
d = fbm(x + 0.1 * fbm(x, y, 3, 4), y + 0.1 * fbm(x, y, 3, 4), 4, 7); d = (d - d.min()) / (d.max() - d.min())
Image.fromarray((d * 255).astype('uint8')).convert('RGB').save(os.path.join(DOVE, 'cielo-nuvole.webp'), quality=82)

# luna piena: la faccia visibile, proiettata da una mappa vera (longitudine 0 al centro). Nessun disegno: mari, crateri e raggi sono quelli
if len(sys.argv) > 1:
    N, Q = 512, 3; m = np.asarray(Image.open(sys.argv[1]).convert('L'), float); A, L = m.shape
    y, x = (np.mgrid[0:N * Q, 0:N * Q] + 0.5) / (N * Q) * 2 - 1; r = np.hypot(x, y); k = np.where(r > 0.999, 0.999 / np.maximum(r, 1e-6), 1); x, y = x * k, y * k
    z = np.sqrt(1 - x * x - y * y); lon, lat = np.arctan2(x, z), np.arcsin(-y)
    t = m[np.clip(((0.5 - lat / np.pi) * A).astype(int), 0, A - 1), ((0.5 + lon / (2 * np.pi)) * L).astype(int) % L].reshape(N, Q, N, Q).mean((1, 3))
    a, b = np.percentile(t, [0.5, 99.7]); t = np.clip((t - a) / (b - a), 0, 1) * 0.72 + 0.26
    Image.fromarray((np.clip(t, 0, 1) * 255).astype('uint8')).convert('RGB').save(os.path.join(DOVE, 'cielo-luna-vera.webp'), quality=88)
print('fatto')

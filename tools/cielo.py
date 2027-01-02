"""Rifà le due immagini del cielo della finestra di Gioca (js/tempio-finestra.js): assets/tempio/cielo-nuvole.webp e cielo-luna.webp.
Uso: python3 tools/cielo.py (servono numpy e Pillow)"""
import os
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

# luna piena: mari scuri, crateri in rilievo coi raggi chiari
N = 320; y, x = (np.mgrid[0:N, 0:N] + 0.5) / N * 2 - 1; r = np.hypot(x, y); z = np.sqrt(np.clip(1 - r * r, 0, 1)); a, b = x / (0.62 + 0.38 * z), y / (0.62 + 0.38 * z)
q = lambda n, o: fbm((a + 2) / 4, (b + 2) / 4, n, o)
mari = np.zeros_like(x)
for cx, cy, cr in [(-0.35, -0.42, 0.3), (0.12, -0.36, 0.2), (0.38, -0.12, 0.24), (-0.55, 0.0, 0.3), (-0.2, 0.18, 0.2), (0.58, 0.08, 0.15), (0.66, -0.34, 0.11)]:
    mari = np.maximum(mari, sm(1.25, 0.75, np.hypot(a - cx, b - cy) / cr + (q(14, 5) - 0.5) * 1.5))
t = 0.9 - 0.36 * mari + (q(40, 4) - 0.5) * 0.3; h = (q(60, 4) - 0.5) * 0.02
for k in range(150):
    an, d0 = rng.random() * 7, rng.random() ** 0.5; cx, cy, cr = np.cos(an) * d0, np.sin(an) * d0, 0.012 + 0.07 * rng.random() ** 5
    e = np.hypot(a - cx, b - cy) / cr; h += cr * 0.35 * (np.exp(-((e - 1) / 0.25) ** 2) - 0.7 * (e < 1) * (1 - e * e))
for cx, cy, cr, n in [(-0.08, 0.66, 0.045, 15), (-0.3, -0.05, 0.035, 11), (-0.62, -0.22, 0.03, 9)]:
    e, an = np.hypot(a - cx, b - cy), np.arctan2(b - cy, a - cx); t += 0.2 * np.exp(-e / (cr * 5)) * (0.45 + 0.55 * np.abs(np.cos(an * n / 2 + 3 * np.sin(an * 2))) ** 5)
gy, gx = np.gradient(h, 2 / N); t = np.clip(t * (1 - 1.1 * np.clip(gx + gy, -0.45, 0.45)) * (0.7 + 0.3 * z), 0, 1)
Image.fromarray((t * 255).astype('uint8')).convert('RGB').save(os.path.join(DOVE, 'cielo-luna.webp'), quality=88)
print('fatto')

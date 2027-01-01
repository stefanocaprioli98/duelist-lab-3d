"""Scolpisce la testa di Anubi dei vasi canopi (stanza delle Impostazioni) e la scrive in assets/modelli/anubi.bin.
Uso: pip install numpy scikit-image fast-simplification; python3 tools/anubi.py
Forma = volumi morbidi fusi insieme (campo di distanza). Base a y 0, raggio 0.125, muso verso +z.
File come teschio.bin: n punti e n indici (uint32), posizioni (int16, scala 0.45), indici (uint16), normali (int8), poi due byte a punto:
ombra nelle cavità e copricapo (255 = stoffa, 0 = pelle)."""
import numpy as np, fast_simplification as fs
from pathlib import Path
from skimage.measure import marching_cubes
SCALA, PASSO = 0.45, 0.0022
L = np.linalg.norm
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(p, c, r): q = (p - c) / r; k0 = L(q, axis=-1); k1 = L(q / r, axis=-1); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
def cono(p, a, b, ra, rb, sch=(1, 1, 1)):   # capsula che si stringe; sch schiaccia gli assi
    s = np.array(sch); p, a, b = p / s, np.array(a) / s, np.array(b) / s; d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
    return (L(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)) * min(sch)
def apertura(x, y):   # apertura del copricapo vista da davanti: ovale del viso e fessura sul collo
    viso = (np.sqrt((x / .058) ** 2 + ((y - .186) / .07) ** 2) - 1) * .058
    return smin(viso, np.maximum(x - .024 - .1 * np.maximum(0, .1 - y), y - .17), .03)
def parti(P):
    p = P.copy(); p[..., 0] = np.abs(p[..., 0]); x, y, z = p[..., 0], p[..., 1], p[..., 2]; A = np.array
    t = ell(p, A([0, .212, .018]), A([.056, .05, .066]))                                                  # cranio
    t = smin(t, ell(p, A([.03, .19, .045]), A([.026, .027, .036])), .02)                                  # guance
    t = smin(t, cono(p, [0, .2, .062], [0, .176, .196], .036, .0165, (.9, 1, 1)), .022)                   # muso
    bocca = cono(p, [0, .175, .05], [0, .156, .176], .026, .0115, (1, .8, 1)); t = smin(t, bocca, .006)   # mandibola: il taglio tra le due è la bocca
    t = smin(t, ell(p, A([0, .185, .203]), A([.0145, .011, .012])), .006)                                 # tartufo
    t = smax(t, -ell(p, A([.0075, .183, .215]), A([.0036, .0028, .006])), .003)                            # narici
    t = smin(t, cono(p, [.016, .238, .066], [.047, .24, .04], .008, .006), .012)                          # arcate
    t = smax(t, -ell(p, A([.037, .22, .068]), A([.017, .0105, .013])), .007)                              # orbite
    t = smin(t, ell(p, A([.0345, .2195, .058]), A([.016, .0088, .013])), .0025)                           # occhi
    t = smin(t, cono(p, [0, -.02, .012], [0, .17, .006], .088, .048), .025)                               # collo
    # orecchie: foglie alte, cave davanti
    a, b = A([.034, .235, .0]), A([.05, .437, -.02]); d = b - a; q = np.clip(((p - a) @ d) / (d @ d), 0, 1); w = .0265 * np.sin(np.pi * np.clip(.24 + .76 * q, 0, 1)) ** .8 + .0015
    r = p - a - q[..., None] * d; lat = (r @ A([.94, -.12, .32])); pro = (r @ A([-.32, 0, .94])); lun = L(r - lat[..., None] * A([.94, -.12, .32]) - pro[..., None] * A([-.32, 0, .94]), axis=-1)
    f = lambda m, s, o: (np.sqrt((lat / (w * m)) ** 2 + ((pro - o) / s) ** 2 + (lun / .01) ** 2) - 1) * np.minimum(w * m, s)
    o = np.maximum(f(1, .0135, 0), -f(.72, .013, .0125)); t = smin(t, o * .8, .008)
    # copricapo: campana di stoffa che scende sulle spalle
    R = np.interp(y, [-.01, .0, .04, .1, .15, .2, .235, .258, .27, .276], [.124, .124, .121, .108, .096, .086, .073, .051, .028, .0]); R = R + np.where(y > .276, .276 - y, 0)
    n = (L(np.stack([x, (z + .006) / .93], -1), axis=-1) - R) * .82
    righe = .0016 * np.cos((y + .25 * np.maximum(0, .05 - z) * 0) * 2 * np.pi / .026); n = n - righe
    n = np.maximum(n, -(apertura(x, y) + np.where(z > .0, 0, 1)))
    n = np.maximum(n, -.004 - y)
    t = np.maximum(t, -y)
    return t, n
def campo(P): t, n = parti(P); return smin(t, n, .003)
lo, hi = np.array([-.14, -.012, -.135]), np.array([.14, .44, .215]); N = np.ceil((hi - lo) / PASSO).astype(int)
ass = [lo[i] + np.arange(N[i]) * PASSO for i in range(3)]; V = np.empty(N, np.float32)
for i, x in enumerate(ass[0]): V[i] = campo(np.stack(np.meshgrid([x], ass[1], ass[2], indexing='ij'), -1)[0])
v, f, _, _ = marching_cubes(V, 0, spacing=(PASSO,) * 3); v = v + lo; f = f[:, ::-1]
v, f = fs.simplify(v.astype(np.float32), f.astype(np.int32), target_count=11000)
v = v.astype(float); e = .0022; g = np.stack([campo(v + np.eye(3)[i] * e) - campo(v - np.eye(3)[i] * e) for i in range(3)], -1); nr = g / np.maximum(L(g, axis=-1, keepdims=True), 1e-9)
a = v[f]; c = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]); 
if np.mean(np.sum(c * nr[f].mean(1), -1)) < 0: f = f[:, ::-1]
om = sum(np.clip(h - campo(v + nr * h), 0, None) / h * k for h, k in [(.006, .35), (.014, .35), (.03, .3), (.05, .25)]); om = np.clip(1 - 1.15 * om, 0, 1)
t, n = parti(v); st = (n < t).astype(float)
assert len(v) < 65536 and np.abs(v).max() < SCALA
out = Path(__file__).resolve().parent.parent / 'assets/modelli/anubi.bin'
b = np.array([len(v), f.size], np.uint32).tobytes() + np.round(v / SCALA * 32767).astype(np.int16).tobytes() + f.astype(np.uint16).tobytes() + np.round(nr * 127).astype(np.int8).tobytes() + np.stack([om * 255, st * 255], -1).round().astype(np.uint8).tobytes()
out.write_bytes(b); print(len(v), 'punti', len(f), 'triangoli', len(b), 'byte')

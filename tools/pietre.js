/* ============================================================
   Duelist Lab 3D · FABBRICA DELLE PIETRE DEL TEMPIO (strumento: non va sul sito)
   Disegna le mappe PBR che l'app carica già pronte da assets/tempio/: per ogni materiale
   c = albedo (colore) con l'ambient occlusion già dentro, n = rilievo, r = ruvidità. Le salva tools/pietre.cjs
   ============================================================ */
import { glifo, inciso } from '../js/tempio-glifi.js';
const gr = v => { v = Math.max(0, Math.min(255, v | 0)); return `rgb(${v},${v},${v})`; };
const nuvole = (g, w, h, rnd, n, r0, r1, col) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = r0 + rnd() * (r1 - r0), c = col(i); for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { if (x + dx + r < 0 || x + dx - r > w || y + dy + r < 0 || y + dy - r > h) continue; const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } } };
const crepa = (g, x, y, a, n, rnd, c, l) => { for (let k = 0; k < n; k++) { g.strokeStyle = c; g.lineWidth = Math.max(0.7, l * (1 - k / n)); g.beginPath(); g.moveTo(x, y); g.lineTo(x += Math.cos(a) * 9 + (rnd() - 0.5) * 11, y += Math.sin(a) * 9 + (rnd() - 0.5) * 11); g.stroke(); a += (rnd() - 0.5) * 0.5; } };
/* ---- venature: rumore morbido piegato su se stesso; dove passa per lo zero nasce una vena, sottile e continua come nel marmo vero ---- */
const TAB = (() => { let s = 91; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, g = new Float32Array(512), p = new Uint8Array(512); for (let i = 0; i < 256; i++) { const a = r() * 6.2832; g[i * 2] = Math.cos(a); g[i * 2 + 1] = Math.sin(a); p[i] = i; } for (let i = 255; i; i--) { const k = r() * (i + 1) | 0, t = p[i]; p[i] = p[k]; p[k] = t; } for (let i = 0; i < 256; i++) p[i + 256] = p[i]; return { g, p }; })();
const { g: GR, p: PE } = TAB, curva = t => t * t * t * (t * (t * 6 - 15) + 10), mod = (a, n) => ((a % n) + n) % n;
function rum(x, y, n = 256) {   // n = ogni quanto si ripete (per le trame che girano attorno alle colonne)
  const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, x0 = mod(X, n), x1 = mod(X + 1, n), y0 = mod(Y, n), y1 = mod(Y + 1, n);
  const a = PE[PE[x0] + y0] * 2, b = PE[PE[x1] + y0] * 2, c = PE[PE[x0] + y1] * 2, d = PE[PE[x1] + y1] * 2, u = curva(fx), v = curva(fy);
  const p = GR[a] * fx + GR[a + 1] * fy, q = GR[b] * (fx - 1) + GR[b + 1] * fy, r = GR[c] * fx + GR[c + 1] * (fy - 1), s = GR[d] * (fx - 1) + GR[d + 1] * (fy - 1);
  return p + (q - p) * u + (r + (s - r) * u - p - (q - p) * u) * v;
}
const taglia = (v, a, b) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/* dove(x, y) → [u, v, quante vene] in unità di rumore, o null nelle fughe. Tre fogli trasparenti: vene chiare, vene scure, sfumature larghe */
function venature(N, dove, per) {
  const fogli = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }), I = fogli.map(() => new ImageData(N, N)), P2 = per && per * 2, P4 = per && per * 4, P8 = per && per * 8;
  const n = N * N, F = [0, 1, 2, 3].map(() => new Float32Array(n).fill(NaN)), SP = new Float32Array(n), Q = new Float32Array(n), FO = new Float32Array(n), m = per ? 1 : 0.55;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const q = dove(x, y); if (!q) continue; const [u, v, k] = q;
    const gx = rum(u * 8 + 3, v * 8 + 1, P8), gy = rum(u * 8 + 9, v * 8 + 5, P8), wx = m * (rum(u + 5, v + 9, per) * 0.8 + rum(u * 2 + 31, v * 2 + 7, P2) * 0.3) + gx * 0.09, wy = m * (rum(u + 77, v + 41, per) * 0.8 + rum(u * 2 + 13, v * 2 + 57, P2) * 0.3) + gy * 0.09;
    F[0][i] = rum(u + wx, v + wy, per); F[1][i] = rum(u * 2 + wx * 1.7 + 50, v * 2 + wy * 1.7 + 50, P2); F[2][i] = rum(u * 4 + wx * 2.4 + 20, v * 4 + wy * 2.4 + 70, P4); F[3][i] = rum(u * 2 + wx * 1.4 + 8, v * 2 + wy * 1.4 + 120, P2);
    SP[i] = 0.5 + rum(u * 2 + 90, v * 2 + 20, P2); Q[i] = 0.5 + rum(u + 12, v + 66, per); FO[i] = k; I[2].data[i * 4 + 3] = 255 * taglia(0.5 + wx * 0.6 + rum(u * 4 + 2, v * 4 + 8, P4) * 0.4, 0.25, 0.95);
  }
  /* distanza dalla vena in punti (valore diviso la pendenza): lo spessore resta quello voluto, senza macchie dove il rumore è piatto */
  const dist = (f, i, x) => { const a = f[i], d = (p, q) => { const b = f[p], c = f[q]; return b === b && c === c ? (b - c) / 2 : b === b ? b - a : c === c ? c - a : 0; }, dx = d(x + 1 < N ? i + 1 : i + 1 - N, x ? i - 1 : i - 1 + N), dy = d((i + N) % n, (i - N + n) % n); return Math.abs(a) / (Math.sqrt(dx * dx + dy * dy) + 1e-4); };
  const riga = (d, l) => 1 - taglia(d, l * 0.35, l + 0.9), s0 = N / 1024;
  for (let y = 0, i = 0, j = 3; y < N; y++) for (let x = 0; x < N; x++, i++, j += 4) {
    const k = FO[i]; if (!k) continue; const sp = SP[i], da = dist(F[0], i, x), g1 = riga(da, (0.5 + taglia(sp, 0.3, 0.9) * 5.2) * s0) * (0.35 + 0.65 * taglia(sp, 0.25, 0.6)), g2 = riga(dist(F[1], i, x), (0.5 + sp * 1.3) * s0) * taglia(sp, 0.4, 0.75) * 0.6, g3 = riga(dist(F[2], i, x), 0.5 * s0) * taglia(Q[i], 0.5, 0.8) * 0.28, al = (1 - taglia(da, 0, 26 * s0)) * 0.13 * taglia(sp, 0.3, 0.7);
    I[0].data[j] = 255 * Math.min(1, (Math.max(g1, g2, g3) + al) * k); I[1].data[j] = 255 * Math.min(1, riga(dist(F[3], i, x), 1.1 * s0) * taglia(Q[i], 0.42, 0.7) * 0.7);
  }
  fogli.forEach((c, i) => c.getContext('2d').putImageData(I[i], 0, 0));
  const tinte = new Map();
  /* stende un foglio colorato con una certa forza */
  return (g, i, col, k = 1) => { const n = i + col; let c = tinte.get(n); if (!c) { c = document.createElement('canvas'); c.width = c.height = N; const q = c.getContext('2d'); q.drawImage(fogli[i], 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, N, N); tinte.set(n, c); } g.globalAlpha = k; g.drawImage(c, 0, 0); g.globalAlpha = 1; };
}
/* mattoni sfalsati: ognuno è tagliato da un pezzo di pietra diverso, quindi le vene si fermano alla fuga e cambiano verso */
function pietre(rnd, N, righe, colonne, { fuga, rMin, rMax, usura, scala = 2.2 }) {
  const B = []; for (let a = 0; a < righe; a++) for (let i = 0; i < colonne; i++) { const an = -0.5 + (rnd() - 0.5) * 1.3; B.push({ a, i, t: rnd(), h: rnd(), r: rnd(), c: rnd(), sx: rnd() - 0.5, u: rnd() * 200, v: rnd() * 200, ca: Math.cos(an), sa: Math.sin(an), k: rnd() < 0.25 ? 0.35 : 0.7 + rnd() * 0.3 }); }
  const W = N / colonne, H = N / righe, ogni = (g, f) => { for (const b of B) for (const d of [-N, 0]) { const x = (b.i + (b.a % 2) * 0.5) * W + d, y = b.a * H; if (x + W > 0 && x < N) f(b, x + fuga, y + fuga, W - 2 * fuga, H - 2 * fuga); } };
  let vn; const V = () => vn || (vn = venature(N, (x, y) => { const a = y / H | 0, xx = mod(x - (a % 2) * 0.5 * W, N), i = xx / W | 0, b = B[a * colonne + i], lx = xx - i * W, ly = y - a * H; if (lx < fuga || ly < fuga || lx > W - fuga || ly > H - fuga) return null; const px = (xx - i * W) / W * scala, py = (y - a * H) / W * scala; return [b.u + px * b.ca - py * b.sa, b.v + (px * b.sa + py * b.ca) * 2.9, b.k]; }));
  const sbec = []; for (let i = 0; i < B.length * 2; i++) { const b = B[i % B.length], v = rnd() < 0.5; sbec.push([(b.i + (b.a % 2) * 0.5) * W + (v ? (rnd() < 0.5 ? fuga : W - fuga) : rnd() * W), b.a * H + (v ? rnd() * H : rnd() < 0.5 ? fuga : H - fuga), 2 + rnd() * rnd() * 9]); }
  const forma = (g, x, y, w, h, k, r) => { g.beginPath(); g.roundRect(x + k, y + k, w - 2 * k, h - 2 * k, r); g.fill(); };
  return scolpisci(N, N, { ripeti: true, forza: 3.6, ombra: 1, liscio: 1, grana: 0.022,
    colore(g) { g.fillStyle = '#0e0d0c'; g.fillRect(0, 0, N, N); ogni(g, (b, x, y, w, h) => { g.fillStyle = `hsl(${28 + b.c * 16},${2 + b.t * 5}%,${9 + b.h * 6}%)`; forma(g, x, y, w, h, 0, 4); });
      const v = V(); v(g, 2, '#0c0b0b', 0.55); nuvole(g, N, N, rnd, 40, 40, 170, i => i % 2 ? 'rgba(20,16,12,.14)' : 'rgba(255,244,226,.03)'); v(g, 1, '#050505', 0.75); v(g, 0, '#efe2ca', 0.9);
      for (let i = 0; i < 7000; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '30,24,18' : '255,246,226'},${rnd() * 0.12})`; g.fillRect(rnd() * N, rnd() * N, 1 + rnd(), 1 + rnd()); } },
    alto(g) { g.fillStyle = gr(64); g.fillRect(0, 0, N, N); ogni(g, (b, x, y, w, h) => { for (const [k, v] of [[0, -42], [1.5, -20], [3, -7], [5, 0]]) { g.fillStyle = gr(150 + b.h * 22 + v); forma(g, x, y, w, h, k, 6); }
        const q = g.createLinearGradient(x, y, x + w, y + h), c = b.sx > 0 ? ['255,255,255', '0,0,0'] : ['0,0,0', '255,255,255']; q.addColorStop(0, `rgba(${c[0]},.07)`); q.addColorStop(1, `rgba(${c[1]},.07)`); g.fillStyle = q; g.fillRect(x + 5, y + 5, w - 10, h - 10); });
      nuvole(g, N, N, rnd, 200, 10, 60, i => i % 2 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)'); const v = V(); v(g, 1, '#303030', 0.16); v(g, 0, '#ffffff', 0.03);
      for (const [x, y, r] of sbec) { g.fillStyle = gr(84 + r * 3); g.beginPath(); for (let k = 0; k < 7; k++) { const q = r * (0.6 + ((x * 7 + k * 31) % 10) / 16); g.lineTo(x + Math.cos(k * 0.9) * q, y + Math.sin(k * 0.9) * q); } g.fill(); } },
    ruvido(g) { g.fillStyle = gr(245); g.fillRect(0, 0, N, N); ogni(g, (b, x, y, w, h) => { g.fillStyle = gr(255 * (rMin + b.r * (rMax - rMin))); forma(g, x, y, w, h, 1, 4); }); nuvole(g, N, N, rnd, usura, 30, 150, i => i % 3 ? 'rgba(60,60,60,.25)' : 'rgba(240,240,240,.22)'); V()(g, 0, '#3a3a3a', 0.6); } });
}
export const pbrBlocchi = rnd => pietre(rnd, 1024, 8, 4, { fuga: 3, rMin: 0.56, rMax: 0.8, usura: 24, scala: 1.25 });
/* pietra intera, senza fughe: si ripete senza giunte (colonne, capitelli, basi, piano del tavolo) */
let intera; export const vena = () => intera || (intera = venature(1024, (x, y) => [x / 1024 * 5, y / 1024 * 5, 0.9], 5));
export const pbrIntera = rnd => scolpisci(1024, 1024, { ripeti: true, forza: 1.6, ombra: 0.8, grana: 0.02, rb: 0.5,
  colore(g, w) { g.fillStyle = '#211f1e'; g.fillRect(0, 0, w, w); const v = vena(); v(g, 2, '#0c0b0b', 0.5); v(g, 1, '#050505', 0.7); v(g, 0, '#efe2ca', 0.9); },
  alto(g, w) { g.fillStyle = gr(150); g.fillRect(0, 0, w, w); nuvole(g, w, w, rnd, 160, 12, 70, i => i % 2 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)'); vena()(g, 0, '#ffffff', 0.03); },
  ruvido(g, w) { g.fillStyle = gr(135); g.fillRect(0, 0, w, w); nuvole(g, w, w, rnd, 24, 30, 150, i => i % 2 ? 'rgba(60,60,60,.25)' : 'rgba(240,240,240,.2)'); vena()(g, 0, '#3a3a3a', 0.6); } });
/* oro battuto a mano: ammaccature, graffi lucidi, patina scura e opaca nelle cavità (lì il metallo sparisce) */
export function pbrOro(rnd) {
  const N = 512, pat = Array.from({ length: 34 }, () => [rnd() * N, rnd() * N, 14 + rnd() * 60, rnd()]);
  const patina = (g, c) => { for (const [x, y, r, k] of pat) for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, `rgba(${c},${0.25 + k * 0.45})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } };
  const graffi = (g, n, c) => { for (let i = 0; i < n; i++) { g.strokeStyle = c; g.lineWidth = 0.6 + rnd(); const x = rnd() * N, y = rnd() * N, a = rnd() * 6.3, l = 10 + rnd() * 70; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } };
  return scolpisci(N, N, { ripeti: true, forza: 2.2, ombra: 0.7, liscio: 1, grana: 0.012,
    colore(g) { g.fillStyle = '#ffc04a'; g.fillRect(0, 0, N, N); nuvole(g, N, N, rnd, 30, 20, 110, i => i % 2 ? 'rgba(214,128,36,.35)' : 'rgba(255,224,140,.3)'); patina(g, '86,46,16'); },
    alto(g) { g.fillStyle = gr(150); g.fillRect(0, 0, N, N); nuvole(g, N, N, rnd, 420, 7, 24, i => i % 3 ? 'rgba(40,40,40,.28)' : 'rgba(240,240,240,.22)'); graffi(g, 90, 'rgba(50,50,50,.4)'); },
    ruvido(g) { g.fillStyle = gr(64); g.fillRect(0, 0, N, N); nuvole(g, N, N, rnd, 40, 20, 90, i => i % 2 ? 'rgba(120,120,120,.5)' : 'rgba(30,30,30,.4)'); patina(g, '205,205,205'); graffi(g, 200, 'rgba(150,150,150,.45)'); },
    metallo(g) { g.fillStyle = gr(255); g.fillRect(0, 0, N, N); patina(g, '70,70,70'); } });
}

const media = (a, w, h, r, b = new Float32Array(a.length)) => {   // sfocatura veloce, avanti e indietro
  const n = 2 * r + 1;
  for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = -r; x <= r; x++) s += a[o + (x + w) % w]; for (let x = 0; x < w; x++) { b[o + x] = s / n; s += a[o + (x + r + 1) % w] - a[o + (x - r + w) % w]; } }
  const c = new Float32Array(a.length);
  for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[(y + h) % h * w + x]; for (let y = 0; y < h; y++) { c[y * w + x] = s / n; s += b[(y + r + 1) % h * w + x] - b[(y - r + h) % h * w + x]; } }
  return c;
};
function scolpisci(w0, h0, { ruvido, metallo, rb = 0.8, mb = 0, colore, alto, luce, forza = 3, ombra = 1, liscio = 1, grana = 0.03, ripeti = false }) {
  const k0 = 1, w = Math.round(w0 * k0), h = Math.round(h0 * k0), tele = {};
  const tela = (nome, base) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.lineCap = g.lineJoin = 'round'; if (base) { g.fillStyle = base; g.fillRect(0, 0, w, h); } tele[nome] = g; return c; };
  const r = { c: tela('c', '#000'), n: tela('n', '#000'), o: tela('o', '#000') }; ombra *= 0.55;
  {
    const disegna = (g, f) => { g.clearRect(0, 0, w, h); g.save(); g.scale(k0, k0); f(g, w0, h0); g.restore(); };
    const gc = tele.c, gh = tele.n; disegna(gc, colore); disegna(gh, alto);
    const H = gh.getImageData(0, 0, w, h).data, n = w * h; let a = new Float32Array(n), s = 7;
    for (let i = 0; i < n; i++) a[i] = H[i * 4] / 255;
    if (liscio) a = media(a, w, h, liscio); const B = media(a, w, h, Math.max(3, Math.min(w, h) / 45 | 0)), C = media(a, w, h, 1 + liscio), I = gc.getImageData(0, 0, w, h), A = I.data;
    let RU, ME, OO, O; const B2 = media(a, w, h, Math.max(6, Math.min(w, h) / 18 | 0));
    { const gr = tele.o, leggi = f => { disegna(gr, f); return gr.getImageData(0, 0, w, h).data; }; RU = ruvido && leggi(ruvido); ME = metallo && leggi(metallo); OO = new ImageData(w, h); O = OO.data; }
    const N = new ImageData(w, h), M = N.data; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; a[i] += (s / 2147483647 - 0.5) * grana; }
    for (let y = 0, i = 0; y < h; y++) { const y1 = (y + 1) % h * w, y0 = (y + h - 1) % h * w, yy = y * w; for (let x = 0; x < w; x++, i++) {
      const j = i * 4, dx = (a[yy + (x ? x - 1 : w - 1)] - a[yy + (x + 1 < w ? x + 1 : 0)]) * forza, dy = (a[y1 + x] - a[y0 + x]) * forza, l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      M[j] = (dx * l * 0.5 + 0.5) * 255; M[j + 1] = (dy * l * 0.5 + 0.5) * 255; M[j + 2] = (l * 0.5 + 0.5) * 255; M[j + 3] = 255;
      { const c1 = Math.min(0, a[i] - B[i]), c2 = Math.min(0, a[i] - B2[i]), sp = Math.max(0, a[i] - C[i]), ru = RU ? RU[j] / 255 : rb, me = ME ? ME[j] / 255 : mb;
        O[j] = 255 * Math.max(0.08, 1 + c1 * 2.6 + c2 * 1.7); O[j + 1] = 255 * Math.min(1, Math.max(0.08, ru - c1 * 1.1 - sp * 1.6 + (s / 2147483647 - 0.5) * 0.07)); O[j + 2] = 255 * Math.max(0, me + c1 * me * 2.2); O[j + 3] = 255; }
      const d = a[i] - B[i], e = a[i] - C[i], k = Math.max(0.1, 1 + (Math.min(0, d) * 2.4 + Math.max(0, d) * 0.7 + Math.max(0, e) * 2.2 + Math.min(0, e) * 1.6) * ombra); A[j] *= k; A[j + 1] *= k; A[j + 2] *= k;
    } }
    gc.putImageData(I, 0, 0); gh.putImageData(N, 0, 0); tele.o.putImageData(OO, 0, 0); 
  }
  return r;
}

const FILA = ['falco', 'acqua', 'ankh', 'canna', 'occhio', 'scarabeo', 'piuma', 'gufo', 'bocca', 'djed', 'avvoltoio', 'was', 'ibis', 'sole', 'loto', 'cobra2', 'mano', 'pulcino', 'nodo', 'sciacallo', 'braccio', 'papiro'];
export function tutte() {
  let sd = 5; const PI = Math.PI, rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const pietra = pbrBlocchi(rnd), intera = pbrIntera(rnd), oro = pbrOro(rnd); sd = 19;
  const vene = (g, w, h, col, n) => { sd = 61; for (let i = 0; i < n; i++) { const y = rnd() * h, a = 2 + rnd() * 9, f = 1 + (rnd() * 3 | 0), p = rnd() * 6.3; g.strokeStyle = col(i); g.lineWidth = 0.6 + rnd() * 2.6; for (const d of [-h, 0, h]) { g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + d + Math.sin(x / w * 6.2832 * f + p) * a + Math.sin(x / w * 12.566 + p * 2) * a * 0.3); g.stroke(); } } };
  const rE = (scolpisci(1024, 512, { rb: 0.4, ripeti: true, forza: 1.5, ombra: 0.6, grana: 0.02,
    colore(g, w, h) { g.fillStyle = '#33200f'; g.fillRect(0, 0, w, h); vene(g, w, h, i => i % 4 ? `rgba(8,4,2,${0.18 + rnd() * 0.4})` : `rgba(122,74,34,${0.12 + rnd() * 0.3})`, 260); },
    alto(g, w, h) { g.fillStyle = gr(140); g.fillRect(0, 0, w, h); vene(g, w, h, i => `rgba(${i % 3 ? '40,40,40' : '210,210,210'},.3)`, 170); for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(20,20,20,.45)'; g.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 22, 1.2); } } }));
  /* pietra chiara con macchie, graffi e granelli: si tinge col materiale */
  const base = (g, w, h, c = '#282726') => { sd = 19; g.fillStyle = c; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 120, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${i % 3 ? '40,28,16' : '255,236,200'},${0.1 + rnd() * 0.2})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    { const v = vena(); g.save(); g.scale(w / 1024, w / 1024); v(g, 2, '#0c0b0b', 0.4); v(g, 1, '#1b1512', 0.5); v(g, 0, '#e9dcc4', 0.75); g.restore(); }
    for (let i = 0; i < w * h / 160; i++) { g.fillStyle = `rgba(${rnd() < 0.55 ? '0,0,0' : '255,255,255'},${rnd() * 0.13})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } };
  const crepe = (g, w, h, n, v) => { sd = 43; for (let i = 0; i < n; i++) { let x = rnd() * w, y = rnd() * h; const a = rnd() * 6.3; for (let k = 0; k < 14; k++) { g.strokeStyle = gr(v); g.lineWidth = Math.max(0.8, 4 - k * 0.25); g.beginPath(); g.moveTo(x, y); g.lineTo(x += Math.cos(a) * 12 + (rnd() - 0.5) * 20, y += Math.sin(a) * 12 + (rnd() - 0.5) * 20); g.stroke(); } } };
  /* bordo a scaletta: blocchetti alternati, come nelle tombe dipinte */
  const scaletta = (g, x, y, w, h, n, col) => { const oriz = w > h, L = (oriz ? w : h) / n; for (let i = 0; i < n; i++) { g.fillStyle = col(i); if (oriz) g.fillRect(x + i * L + 1.5, y, L - 3, h); else g.fillRect(x, y + i * L + 1.5, w, L - 3); } };
  const FA = [[150, 0], [430, 5], [710, 11]];
  const segniCol = (g, f) => FA.forEach(([y, o]) => { for (let c = 0; c < 8; c++) f(FILA[(c + o) % FILA.length], 64 + c * 128, y); });
  const rc = (scolpisci(1024, 1024, { rb: 0.62, ripeti: true, forza: 3.4, ombra: 1.15,
    colore(g, w, h) { base(g, w, h); for (const y of [290, 570, 850]) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, y, w, 5); } },
    alto(g, w, h) { g.fillStyle = gr(150); g.fillRect(0, 0, w, h); crepe(g, w, h, 2, 70);
      for (const y of [290, 570, 850]) { g.fillStyle = gr(40); g.fillRect(0, y, w, 6); }
      for (const [y] of FA) for (const v of [-1, 1]) { for (const [d, l, c] of [[84, 15, 205], [100, 5, 60], [68, 4, 60]]) { g.fillStyle = gr(c); g.fillRect(0, y + v * d - l / 2, w, l); } scaletta(g, 0, y + v * 84 - 5, w, 10, 64, i => gr(i % 2 ? 235 : 150)); }
      segniCol(g, (n, x, y) => inciso(g, n, x, y, 108, 150, { largo: 104 })); for (const [y] of FA) for (let c = 0; c < 8; c++) { g.fillStyle = gr(70); g.fillRect(c * 128 - 2, y - 62, 4, 124); }
      // tra una fascia e l'altra: righe di segni piccoli; in fondo i petali
      for (const [y, o] of [[272, 3], [318, 9], [552, 14], [598, 7]]) for (let c = 0; c < 20; c++) inciso(g, FILA[(c * 5 + o) % FILA.length], 26 + c * 51.2, y + (y % 100 > 60 ? -4 : 4), 30, 150, { largo: 40 });
      for (let r = 0; r < 2; r++) for (let c = 0; c <= 16; c++) { const x = c * 64 + r * 32, y = 1024; for (const [k, v] of [[0, 60], [5, 215], [12, 165]]) { g.fillStyle = gr(v); g.beginPath(); g.moveTo(x - 32 + k, y); g.quadraticCurveTo(x - 30 + k, y - 90 + r * 50, x, y - 165 + r * 60 + k * 2); g.quadraticCurveTo(x + 30 - k, y - 90 + r * 50, x + 32 - k, y); g.fill(); } } },
    luce(g) { const c = css(linea); segniCol(g, (n, x, y) => { g.fillStyle = c; g.globalAlpha = 0.75; glifo(g, n, x, y, 108, 'linee', { largo: 104 }); }); g.globalAlpha = 1; } }));
  const N = 18, segniFr = (g, f) => { for (let i = 0; i < N; i++) f(FILA[(i * 7 + 2) % FILA.length], (i + 0.5) * 1536 / N, 80); };
  const rf = (scolpisci(1536, 160, { rb: 0.6, ripeti: true, forza: 3,
    colore: (g, w, h) => base(g, w, h),
    alto(g, w, h) { g.fillStyle = gr(145); g.fillRect(0, 0, w, h); for (const y of [10, 150]) { g.fillStyle = gr(210); g.fillRect(0, y - 8, w, 16); scaletta(g, 0, y - 5, w, 10, 96, i => gr(i % 2 ? 245 : 130)); } for (const y of [23, 137]) { g.fillStyle = gr(60); g.fillRect(0, y - 2, w, 4); } segniFr(g, (n, x, y) => inciso(g, n, x, y, 88, 145, { largo: 74 })); },
    luce(g) { g.fillStyle = css(linea); g.globalAlpha = 0.7; segniFr(g, (n, x, y) => glifo(g, n, x, y, 88, 'linee', { largo: 74 })); } }));
  const v = document.createElement('canvas'); v.width = v.height = 1024; { const g = v.getContext('2d'), q = vena(); q(g, 2, '#0c0b0b', 0.4); q(g, 1, '#050505', 0.5); q(g, 0, '#efe2ca', 0.75); }
  return { pietra, intera, oro, ebano: rE, colonna: rc, fregio: rf, vena: { c: v } };
}

/* ============================================================
   Duelist Lab 3D · TERRENI SPERIMENTALI
   Campi di pietra in rilievo, ognuno col suo ambiente vivo attorno (lava, acqua, vortice, ghiaccio, sabbia d'oro, foresta).
   Le cascate ci sono solo dove c'è acqua vera: Acciaio notte e Giada.
   Si accendono in Impostazioni → Terreni sperimentali; questo file si carica solo allora (lo chiama scena.js).
   - Lastre, cornici e scritte: disegnate come mappa di altezza → rilievo, ombre e bordi consumati, su un solo piano
   - Ambiente: lago, cascate, crateri che eruttano, rocce, particelle, aurora e fasci di luce, mossi dalla scheda grafica
   - Particelle attenuate sopra le carte; meno particelle con Grafica Media; con Bassa resta il pavimento di pietra
   - Le parti ferme con lo stesso materiale sono fuse in un pezzo solo (meno lavoro per il telefono)
   ============================================================ */
import { creaVetta } from './terreno-vetta.js';
import { foresta } from './terreno-foresta.js';
import { bordo, fascia, girata } from './terreni-bordi.js';
import { ambienteMarmo, campoMarmo, piedistallo, riflessi, tempio, tintaMarmo } from './terreno-marmo.js';
const THREE = window.THREE;
export const PASSO = 1.2;   // distanza tra le colonne: nel tavolo normale è 1,3, qui le lastre sono più larghe
const COL = i => (i - 2) * PASSO, ROW_M = 1.2, ROW_S = 2.4, SIDE_X = 3.35;   // come in scena.js

export const TEMI = {
  acciaio:  { nome: 'Acciaio notte',  nota: 'Lastre blu acciaio con tre feritoie accese, spade piantate nei piedistalli.',
    fondo: '#141b2a', lastra: '#2c3a55', cornice: '#6d83ab', luce: '#46b0ff', cielo: '#070b14', orna: 'feritoie', prop: 'spada' },
  ossidiana:{ nome: 'Ossidiana viola', nota: 'Pietra vulcanica quasi nera, rombi incisi e grappoli di ametista.',
    fondo: '#16101f', lastra: '#2b2040', cornice: '#7a62a6', luce: '#b468ff', cielo: '#0a0612', orna: 'rombi', prop: 'cristalli' },
  giada:    { nome: 'Giada e ottone', nota: 'Tempio di giada scura con greche e bordi in ottone, obelischi con la sfera.',
    casella: '#6f6448', acceso: 0.45, fondo: '#0d1a17', lastra: '#1f4036', cornice: '#b0935a', luce: '#38e6a6', cielo: '#050d0b', orna: 'greca', prop: 'obelisco' },
  brace:    { nome: 'Forgia di brace', nota: 'Basalto scuro e liscio, due bracieri accesi, lava tutto attorno.',
    fondo: '#191110', lastra: '#352724', cornice: '#80604f', luce: '#ff5a1c', cielo: '#0e0605', orna: 'fiamma', prop: 'braciere' },
  ghiaccio: { nome: 'Ghiacciaio', nota: 'Il più chiaro dei freddi: lastre di ghiaccio, esagoni e pilastri di ghiaccio.',
    casella: '#6f8f9f', acceso: 0.4, fondo: '#1d3140', lastra: '#5b8499', cornice: '#bcdcea', luce: '#9af0ff', cielo: '#0a1620', orna: 'esagoni', prop: 'guglie' },
  avorio:   { nome: 'Marmo e oro', nota: 'Tempio di marmo venato e oro: colonne scanalate, bracieri accesi e sabbia sul pavimento.',
    marmo: true, casella: '#7d6f52', acceso: 0.5, fondo: '#1b1a1e', lastra: '#c3b8a2', cornice: '#d3a23c', luce: '#ffcf5a', cielo: '#0c0c10', orna: 'sole', prop: 'piramide' },
  foresta:  { nome: 'Foresta oscura', nota: 'Pietre coperte di muschio in un bosco nero, lucciole, funghi luminosi e occhi nel buio.',
    casella: '#4a5240', acceso: 0.5, fondo: '#121a12', lastra: '#27352a', cornice: '#5f6a48', luce: '#8dff6a', cielo: '#03070a', prop: 'funghi' },
  vetta:    { nome: 'Vetta Antica', nota: 'Rovine sopra le nuvole: colonne spezzate, lastricato color sabbia.',
    casella: '#7d6d47', acceso: 0.6, fondo: '#5f5236', lastra: '#8c7a4c', cornice: '#bfa766', luce: '#8fd4e8', cielo: '#9db9d3', prop: 'stele' },
};

const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const tinta = (h, k) => `rgb(${hex(h).map(v => Math.min(255, v * k | 0))})`;
const css = (h, a = 1) => `rgba(${hex(h)},${a})`;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

/* rumore di pietra, ripetibile ai bordi */
let NOISE = null;
function noise() {
  if (NOISE) return NOISE;
  const S = 512, a = new Float32Array(S * S); sd = 11;
  for (let o = 0, n = 8, k = 0.42; o < 6; o++, n *= 2, k *= 0.66) {
    const g = Array.from({ length: n * n }, rnd);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / S * n, v = y / S * n, i = u | 0, j = v | 0; let f = u - i, h = v - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h);
      const q = (p, r) => g[(r % n) * n + p % n];
      a[y * S + x] += k * ((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - h) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * h - 0.5);
    }
  }
  return NOISE = { S, a };
}

/* ---------- pennello: disegna insieme altezza (H), colore (A) e luce (E) ---------- */
class Lastra {
  constructor(W, H, U, t) {
    this.W = W; this.HH = H; this.U = U; this.t = t;
    [this.cH, this.h] = mk(W, H); [this.cA, this.a] = mk(W, H); [this.cE, this.e] = mk(W, H);
    this.e.fillStyle = '#000'; this.e.fillRect(0, 0, W, H);
  }
  /* forma con bordo smussato: path(g, rientro) */
  smusso(path, h0, h1, b, col) {
    const n = Math.max(1, Math.round(b));
    for (let i = 0; i <= n; i++) { const v = Math.round(h0 + (h1 - h0) * Math.sin(i / n * Math.PI / 2)); this.h.fillStyle = `rgb(${v},${v},${v})`; path(this.h, i); this.h.fill(); }
    if (col) { this.a.fillStyle = this.tinta(col); path(this.a, 0); this.a.fill(); }
  }
  /* colore della pietra: per Marmo e oro è un pezzo di marmo venato */
  tinta(col, fisso) { return this.t.marmo ? tintaMarmo(this.a, this.t, col, fisso) : col; }
  luce(path, k, lw) {
    const g = this.e; g.save(); g.globalCompositeOperation = 'lighter'; g.shadowColor = this.t.luce; g.shadowBlur = this.U * 0.07;
    if (lw) { g.strokeStyle = css(this.t.luce, k); g.lineWidth = lw; path(g, 0); g.stroke(); } else { g.fillStyle = css(this.t.luce, k); path(g, 0); g.fill(); }
    g.restore();
  }
  incidi(path, lw, v) { const g = this.h; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = lw; g.lineJoin = 'miter'; path(g, 0); g.stroke(); }
}
const rett = (x, y, w, h, r) => (g, i) => { g.beginPath(); g.roundRect(x - w / 2 + i, y - h / 2 + i, Math.max(1, w - 2 * i), Math.max(1, h - 2 * i), Math.max(0, r - i * 0.5)); };
const cerchio = (x, y, r) => (g, i) => { g.beginPath(); g.arc(x, y, Math.max(1, r - i), 0, 7); };
const poli = p => (g, i) => { g.beginPath(); p.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
const otto = (x, y, w, h, c) => (g, i) => { const a = w / 2 - i, b = h / 2 - i, d = c - i * 0.4; poli([[x - a + d, y - b], [x + a - d, y - b], [x + a, y - b + d], [x + a, y + b - d], [x + a - d, y + b], [x - a + d, y + b], [x - a, y + b - d], [x - a, y - b + d]])(g); };
/* pannello a gradini (angoli scalati) */
const gradini = (x, y, w, h, s) => (g, i) => {
  const a = w / 2 - i, b = h / 2 - i;
  poli([[x - a + 2 * s, y - b], [x + a - 2 * s, y - b], [x + a - 2 * s, y - b + s], [x + a - s, y - b + s], [x + a - s, y - b + 2 * s], [x + a, y - b + 2 * s],
    [x + a, y + b - 2 * s], [x + a - s, y + b - 2 * s], [x + a - s, y + b - s], [x + a - 2 * s, y + b - s], [x + a - 2 * s, y + b], [x - a + 2 * s, y + b],
    [x - a + 2 * s, y + b - s], [x - a + s, y + b - s], [x - a + s, y + b - 2 * s], [x - a, y + b - 2 * s], [x - a, y - b + 2 * s], [x - a + s, y - b + 2 * s], [x - a + s, y - b + s], [x - a + 2 * s, y - b + s]])(g);
};

/* ornamento al centro della lastra, diverso per tema (k = quanto è acceso) */
const ORNA = {
  feritoie(L, x, y, u, k) { for (const d of [-0.15, 0, 0.15]) { const p = rett(x + d * u, y, 0.055 * u, 0.38 * u, 0.03 * u); L.smusso(p, 120, 30, 3, '#05070c'); L.luce(rett(x + d * u, y, 0.022 * u, 0.32 * u, 0.01 * u), 0.75 * k); } },
  rombi(L, x, y, u, k) {
    const r = (a, b) => (g, i) => poli([[x, y - b * u], [x + a * u, y], [x, y + b * u], [x - a * u, y]])(g);
    L.incidi(r(0.3, 0.36), 7, 60); L.luce(r(0.3, 0.36), 0.42 * k, 2.5); L.smusso(r(0.13, 0.17), 60, 60, 1, '#0a0612'); L.luce(r(0.085, 0.115), 0.8 * k);
  },
  greca(L, x, y, u, k) {
    const s = 0.075 * u, q = [[-1, -4], [4, -4], [4, 4], [-4, 4], [-4, -2], [2, -2], [2, 2], [-2, 2], [-2, 0], [0, 0]];
    const p = g => { g.beginPath(); q.forEach(([a, b], i) => i ? g.lineTo(x + a * s, y + b * s) : g.moveTo(x + a * s, y + b * s)); };
    L.incidi(p, 9, 50); L.luce(p, 0.5 * k, 2.5);
  },
  fiamma(L, x, y, u, k) {
    const f = (w, h, dy) => g => { g.beginPath(); g.moveTo(x, y + (dy - h) * u); g.bezierCurveTo(x + w * 0.35 * u, y + (dy - h * 0.45) * u, x + w * 1.25 * u, y + (dy - h * 0.2) * u, x + w * 0.8 * u, y + (dy + h * 0.3) * u); g.bezierCurveTo(x + w * 0.5 * u, y + (dy + h * 0.62) * u, x - w * 0.5 * u, y + (dy + h * 0.62) * u, x - w * 0.8 * u, y + (dy + h * 0.3) * u); g.bezierCurveTo(x - w * 1.1 * u, y + (dy - h * 0.05) * u, x - w * 0.3 * u, y + (dy - h * 0.3) * u, x, y + (dy - h) * u); g.closePath(); };
    L.incidi(f(0.22, 0.32, 0.05), 7, 60); L.luce(f(0.22, 0.32, 0.05), 0.6 * k, 3); L.luce(f(0.1, 0.15, 0.13), 0.5 * k, 2.5);
  },
  esagoni(L, x, y, u, k) {
    const e = (a, b, r) => g => poli([0, 1, 2, 3, 4, 5].map(i => [a + Math.cos(i * Math.PI / 3 + 0.5236) * r, b + Math.sin(i * Math.PI / 3 + 0.5236) * r]))(g);
    for (let i = 0; i < 6; i++) L.incidi(e(x + Math.cos(i * 1.0472) * 0.235 * u, y + Math.sin(i * 1.0472) * 0.235 * u, 0.125 * u), 5, 70);
    L.incidi(e(x, y, 0.125 * u), 6, 50); L.luce(e(x, y, 0.125 * u), 0.7 * k, 3);
  },
  sole(L, x, y, u, k) {
    L.smusso(cerchio(x, y, 0.15 * u), 100, 150, 5, L.t.cornice); L.luce(cerchio(x, y, 0.17 * u), 0.28 * k, 2.5);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r1 = 0.215 * u, r2 = (i % 2 ? 0.29 : 0.36) * u; const p = g => poli([[x + Math.cos(a - 0.13) * r1, y + Math.sin(a - 0.13) * r1], [x + Math.cos(a) * r2, y + Math.sin(a) * r2], [x + Math.cos(a + 0.13) * r1, y + Math.sin(a + 0.13) * r1]])(g); L.smusso(p, 60, 60, 1, L.t.cornice); }
  },
};

/* altezza + colore → colore finito (ombre negli angoli, bordi consumati) e mappa del rilievo */
function cuoci(L, forza) {
  const { W, HH } = L, N = noise(), H = L.h.getImageData(0, 0, W, HH).data, Aim = L.a.getImageData(0, 0, W, HH), A = Aim.data;
  const [s1, g1] = mk(W >> 4, HH >> 4); g1.imageSmoothingQuality = 'high';
  const [m, gm] = mk(W >> 2, HH >> 2); gm.imageSmoothingQuality = 'high'; gm.drawImage(L.cH, 0, 0, W >> 2, HH >> 2); g1.drawImage(m, 0, 0, W >> 4, HH >> 4);
  const [b, gb] = mk(W, HH); gb.imageSmoothingQuality = 'high'; gb.drawImage(s1, 0, 0, W, HH); const B = gb.getImageData(0, 0, W, HH).data;
  gb.drawImage(m, 0, 0, W, HH); const B2 = gb.getImageData(0, 0, W, HH).data;
  const h = new Float32Array(W * HH), mm = L.t.marmo, grana = mm ? 0.008 : 0.16;   // il marmo è levigato: quasi niente grana
  const Mim = mm ? new ImageData(W, HH) : null;   // Marmo e oro: dove c'è oro la superficie è metallo, dove c'è marmo è pietra lucida
  for (let y = 0, i = 0; y < HH; y++) for (let x = 0; x < W; x++, i++) h[i] = H[i * 4] / 255 + N.a[(y & 511) * 512 + (x & 511)] * grana;
  const Nim = new ImageData(W, HH), n = Nim.data;
  for (let y = 0, i = 0; y < HH; y++) for (let x = 0; x < W; x++, i++) {
    const j = i * 4, dx = (h[x ? i - 1 : i] - h[x < W - 1 ? i + 1 : i]) * forza, dy = (h[y < HH - 1 ? i + W : i] - h[y ? i - W : i]) * forza, l = 1 / Math.hypot(dx, dy, 1);
    n[j] = (dx * l * 0.5 + 0.5) * 255; n[j + 1] = (dy * l * 0.5 + 0.5) * 255; n[j + 2] = (l * 0.5 + 0.5) * 255; n[j + 3] = 255;
    const d = (H[j] - B[j]) / 255, d2 = (H[j] - B2[j]) / 255;
    const no = N.a[(y * 2 & 511) * 512 + (x * 2 & 511)] * 0.55 + N.a[((y >> 1) + 90 & 511) * 512 + ((x >> 1) + 40 & 511)] * 0.75;
    if (mm) { const r = A[j], g = Math.max(0, Math.min(1, ((r - A[j + 2]) / (r + 12) - 0.38) * 4)); Mim.data[j + 1] = 70 + g * 34; Mim.data[j + 2] = g * 215; Mim.data[j + 3] = 255; }
    let k = 1 + Math.min(0, d) * 1.7 + Math.max(0, d) * 0.55 + Math.max(0, d2) * 1.5 + Math.min(0, d2) * 1.3 + (mm ? no * 0.1 : no);
    k = Math.max(0.12, k);
    A[j] *= k; A[j + 1] *= k; A[j + 2] *= k;
  }
  L.a.putImageData(Aim, 0, 0); const [cn, gn] = mk(W, HH); gn.putImageData(Nim, 0, 0);
  const T = (c) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };
  const r = { map: T(L.cA), normalMap: T(cn), emissiveMap: T(L.cE) };
  if (mm) { const [cm, gm2] = mk(W, HH); gm2.putImageData(Mim, 0, 0); r.metalnessMap = r.roughnessMap = T(cm); }
  return r;
}

/* ---------- il piano del campo ---------- */
const PX = 8.4, PZ = 6.24;
function campo(t, U, modern, tema) {
  const W = Math.round(PX * U), H = Math.round(PZ * U), L = new Lastra(W, H, U, t), X = x => W / 2 + x * U, Z = z => H / 2 + z * U;
  sd = 23;
  L.h.fillStyle = 'rgb(62,62,62)'; L.h.fillRect(0, 0, W, H); L.a.fillStyle = '#05060a'; L.a.fillRect(0, 0, W, H);
  // lastricato di fondo
  for (let r = 0, z = 0; z < H; r++) { const hh = U * 0.52; for (let x = -U * (r % 2 ? 0.45 : 0); x < W;) { const w = U * (0.7 + rnd() * 0.5), v = 74 + rnd() * 16; L.smusso(rett(x + w / 2, z + hh / 2, w - 5, hh - 5, 5), 50, v, 5, t.fondo); x += w; } z += hh; }
  // binario di mezzo
  const bx = modern ? 2.95 : 2.4, bw = modern ? 2.55 : 3.65;   // regole Edison: niente Zone Mostri Extra, il binario arriva al medaglione
  for (const s of [-1, 1]) { L.smusso(rett(X(s * bx), Z(0), U * bw, U * 0.1, 3), 60, 125, 5, t.cornice); L.smusso(rett(X(s * bx), Z(0), U * (bw - 0.05), U * 0.026, 2), 90, 40, 2, '#05060a'); L.luce(rett(X(s * bx), Z(0), U * (bw - 0.1), U * 0.012, 1), 0.7); }
  // crepe sottili nel lastricato e due fregi scolpiti ai lati del binario
  for (let i = 0; i < 26; i++) { let x = rnd() * W, z = rnd() * H, a = rnd() * 6.3; const p = [[x, z]]; for (let k = 0; k < 7; k++) { a += (rnd() - 0.5) * 1.1; p.push([x += Math.cos(a) * U * 0.07, z += Math.sin(a) * U * 0.07]); } L.incidi(g => { g.beginPath(); p.forEach(v => g.lineTo(...v)); }, 1.5 + rnd() * 1.5, 25); }
  for (const s of [-1, 1]) for (const z of [-0.33, 0.33]) { const a = X(s * (modern ? 1.86 : 0.72)), b = X(s * 2.84); fascia(L, tema, Math.min(a, b), Math.max(a, b), Z(z), U * 0.26); }
  for (const s of [-1, 1]) { girata(L, X(s * 3.97), Z(0), s * Math.PI / 2, () => fascia(L, tema, -2.72 * U, 2.72 * U, 0, U * 0.24)); for (const z of [-2.92, 0, 2.92]) { const x = X(s * 3.97), y = Z(z); L.smusso(cerchio(x, y, 0.17 * U), 40, 190, 7, t.cornice); L.smusso(cerchio(x, y, 0.125 * U), 190, 60, 5, t.lastra); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; L.smusso(cerchio(x + Math.cos(a) * 0.08 * U, y + Math.sin(a) * 0.08 * U, 0.024 * U), 60, 200, 4, t.cornice); } L.smusso(cerchio(x, y, 0.045 * U), 60, 235, 7, t.cornice); L.luce(cerchio(x, y, 0.022 * U), 0.7); } }   // fascia lungo i fianchi con tre rosoni
  const bordoC = t.casella || t.cornice;   // bordo delle caselle: più spento sui terreni dove copriva i colori dei segnali
  // cornice delle caselle: filetto inciso, tacche, borchie a metà lato
  const rifinisci = (x, y, w, h) => { const q = 0.034 * U; L.incidi(rett(x, y, w - q * 2, h - q * 2, 4), 2, 70); for (const v of [-1, 1]) { for (let i = -4; i <= 4; i++) { if (!i) continue; L.smusso(rett(x + i * w * 0.098, y + v * (h / 2 - q), 0.05 * U, 0.02 * U, 1), 90, 200, 2, bordoC); L.smusso(rett(x + v * (w / 2 - q), y + i * h * 0.098, 0.02 * U, 0.05 * U, 1), 90, 200, 2, bordoC); }
    for (const [a, b] of [[0, v * (h / 2 - q)], [v * (w / 2 - q), 0]]) { const k = r => (g, i) => { const e = r * U - i; poli([[x + a, y + b - e], [x + a + e, y + b], [x + a, y + b + e], [x + a - e, y + b]])(g); }; L.smusso(k(0.042), 60, 215, 5, bordoC); L.luce(k(0.016), 0.55); } } };
  const zona = (cx, cz, tipo) => {
    const x = X(cx), y = Z(cz), w = 1.13 * U, h = 1.12 * U;
    L.smusso(rett(x, y, w, h, 7), 40, 150, 9, bordoC);
    rifinisci(x, y, w, h);
    L.smusso(rett(x, y, w - 0.13 * U, h - 0.13 * U, 3), 150, 70, 6, t.lastra);
    L.smusso(gradini(x, y, w - 0.2 * U, h - 0.2 * U, 0.085 * U), 40, 118, 7, tinta(t.lastra, 0.86 + rnd() * 0.3));
    L.smusso(gradini(x, y, w - 0.34 * U, h - 0.34 * U, 0.075 * U), 118, 88, 5, tinta(t.lastra, 0.72));
    if (tipo === 'extra') { L.incidi(gradini(x, y, w - 0.36 * U, h - 0.36 * U, 0.07 * U), 5, 70); L.luce(gradini(x, y, w - 0.36 * U, h - 0.36 * U, 0.07 * U), 0.55, 2.5); }
    else if (t.orna && t.orna !== 'fiamma') ORNA[t.orna](L, x, y, U, tipo === 'mostro' ? 1 : 0.5);   // Forgia e Vetta: caselle lisce (Vetta e Foresta anche al centro)
    for (const a of [-1, 1]) for (const b of [-1, 1]) L.smusso(cerchio(x + a * (w / 2 - 0.065 * U), y + b * (h / 2 - 0.065 * U), 0.034 * U), 120, 205, 4, bordoC);
  };
  const pozzo = (cx, cz, lato, nome, k) => {
    const x = X(cx), y = Z(cz), w = 0.8 * U, h = 1.09 * U, c = 0.17 * U;
    L.smusso(otto(x, y, w, h, c), 40, 160, 9, bordoC);
    L.incidi(otto(x, y, w - 0.05 * U, h - 0.05 * U, c * 0.93), 2, 70); for (const a of [-1, 1]) for (const b of [-1, 1]) L.smusso(cerchio(x + a * (w / 2 - c * 0.5 - 0.02 * U), y + b * (h / 2 - c * 0.5 - 0.02 * U), 0.026 * U), 100, 220, 4, bordoC);
    L.smusso(otto(x, y, w - 0.1 * U, h - 0.1 * U, c * 0.85), 160, 22, 9, '#07080c');
    L.luce(otto(x, y, w - 0.12 * U, h - 0.12 * U, c * 0.85), k, 3);
    const g = L.e; g.save(); g.translate(x, y); if (lato < 0) g.rotate(Math.PI); g.fillStyle = css(t.luce, 0.6); g.font = `600 ${0.095 * U}px Rajdhani,Inter,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nome, 0, 0); g.restore();
  };
  const vassoio = (cx, cz, lato, nome) => {
    const x = X(cx), y = Z(cz), w = 0.8 * U, h = 1.09 * U;
    L.smusso(rett(x, y, w, h, 8), 40, 170, 9, bordoC); rifinisci(x, y, w, h); L.smusso(rett(x, y, w - 0.11 * U, h - 0.11 * U, 4), 170, 60, 6, t.lastra);
    const g = L.e; g.save(); g.translate(x, y); if (lato < 0) g.rotate(Math.PI); g.fillStyle = css(t.luce, 0.5); g.font = `600 ${0.095 * U}px Rajdhani,Inter,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nome, 0, 0); g.restore();
  };
  for (const s of [1, -1]) {
    for (let i = 0; i < 5; i++) { zona(COL(i), s * ROW_M, 'mostro'); zona(COL(i), s * ROW_S, 'magia'); }
    vassoio(-SIDE_X * s, s * ROW_M, s, 'Terreno'); vassoio(-SIDE_X * s, s * ROW_S, s, 'Extra'); vassoio(SIDE_X * s, s * ROW_S, s, 'Deck');
    pozzo(SIDE_X * s, s * ROW_M, s, 'Cimitero', 0.85); pozzo(SIDE_X * s, 0, s, 'Bandite', 0.4);
  }
  if (modern) { zona(COL(1), 0, 'extra'); zona(COL(3), 0, 'extra'); }   // Zone Mostri Extra: solo con le regole moderne
  // medaglione al centro
  const cx = X(0), cy = Z(0);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r0 = 0.5 * U, r1 = (i % 2 ? 0.57 : 0.62) * U, q = 0.07; L.smusso((g, k) => poli([[cx + Math.cos(a - q) * r0, cy + Math.sin(a - q) * r0], [cx + Math.cos(a) * (r1 - k), cy + Math.sin(a) * (r1 - k)], [cx + Math.cos(a + q) * r0, cy + Math.sin(a + q) * r0]])(g), 60, 190, 4, t.cornice); }   // raggi attorno al medaglione
  L.smusso(cerchio(cx, cy, 0.52 * U), 40, 185, 10, t.cornice); L.smusso(cerchio(cx, cy, 0.43 * U), 185, 60, 7, t.lastra); L.luce(cerchio(cx, cy, 0.435 * U), 0.8, 3);
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; L.smusso(cerchio(cx + Math.cos(a) * 0.475 * U, cy + Math.sin(a) * 0.475 * U, 0.012 * U), 150, 90, 2, '#0a0a0e'); }
  if (t.orna) ORNA[t.orna](L, cx, cy, L.U * 0.92, 1.25);   // senza ornamento: cerchio liscio
  return cuoci(L, 3.2);
}

/* ---------- pietra semplice per cornice, piedistalli e pavimento ---------- */
function pietra(t, col, S = 512) {
  const L = new Lastra(S, S, 100, t); L.h.fillStyle = 'rgb(90,90,90)'; L.h.fillRect(0, 0, S, S); L.a.fillStyle = L.tinta(col, true); L.a.fillRect(0, 0, S, S);
  const r = cuoci(L, 3); for (const k of ['map', 'normalMap', 'metalnessMap']) if (r[k]) r[k].wrapS = r[k].wrapT = THREE.RepeatWrapping; r.emissiveMap.dispose(); delete r.emissiveMap; return r;
}
function pavimento(t) {
  const S = 1024, L = new Lastra(S, S, 128, t); sd = 5; L.h.fillStyle = 'rgb(40,40,40)'; L.h.fillRect(0, 0, S, S); L.a.fillStyle = '#040406'; L.a.fillRect(0, 0, S, S);
  for (let y = 0; y < 4; y++) for (let x = -1; x < 4; x++) { const w = 256, px = x * w + (y % 2 ? 128 : 0) + 128; L.smusso(rett(px, y * w + 128, w - 8, w - 8, 6), 40, 95 + ((x + 4) % 4 * 7 + y * 5) % 18, 9, t.fondo); if ((x + y) % 2) L.incidi(gradini(px, y * w + 128, 170, 170, 18), 6, 60); }
  const r = cuoci(L, 3); for (const k in r) r[k].wrapS = r[k].wrapT = THREE.RepeatWrapping; r.emissiveMap.dispose(); delete r.emissiveMap; return r;
}
const morbido = (() => { let t; return () => t || (t = (() => { const [c, g] = mk(128, 128), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.3, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })()); })();

/* ---------- tutto insieme ---------- */
function arena(tema, U, modern) {
  const t = TEMI[tema], G = new THREE.Group(), anim = [];
  const luce = new THREE.Color(t.luce);
  const std = (o, r = 0.6, m = 0.25) => new THREE.MeshStandardMaterial({ roughness: o.roughnessMap ? 1 : r, metalness: o.metalnessMap ? 1 : m, ...(t.marmo ? { envMap: riflessi(), envMapIntensity: 0.8 } : {}), ...o });
  const add = (geo, mat, x = 0, y = 0, z = 0, p = G) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
  const alone = (x, y, z, s, k, p = G) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: morbido(), color: luce, opacity: k, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); m.scale.setScalar(s); p.add(m); return m; };

  const c = t.marmo ? campoMarmo(t, U, modern, { Lastra, rett, cerchio, otto, poli, cuoci, fascia, girata, PX, PZ, COL, ROW_M, ROW_S, SIDE_X }) : campo(t, U, modern, tema);
  add(new THREE.PlaneGeometry(PX, PZ).rotateX(-Math.PI / 2), std({ ...c, emissive: 0xffffff, emissiveIntensity: 1.15 * (t.acceso || 1), normalScale: new THREE.Vector2(1.1, 1.1) }, 0.52, 0.3));
  const mPietra = std(pietra(t, t.lastra), 0.7, 0.15), mMet = std(pietra(t, t.cornice), 0.6, 0.3), mLuce = new THREE.MeshBasicMaterial({ color: luce });
  const pv = pavimento(t); for (const k in pv) pv[k].repeat.set(7, 7);
  const fl = add(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), std({ ...pv, color: 0x8a8a8a }, 0.85, 0.1), 0, t.marmo ? -0.95 : -0.55, 0);   // Marmo e oro: più in basso, sotto i gradini

  // fianchi leggermente ad arco, come un'arena: qui il fondo, la cornice sta in terreni-bordi.js
  const blocco = (w, h, d, b = 0.04) => { const s = new THREE.Shape(); s.moveTo(-w / 2, -d / 2); s.lineTo(w / 2, -d / 2); s.lineTo(w / 2, d / 2); s.lineTo(-w / 2, d / 2); const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 1 }); g.rotateX(-Math.PI / 2); return g; };
  const arco = z => 4.36 + 0.42 * (1 - (z / 3.4) ** 2);
  const riemp = std(pietra(t, t.fondo), 0.8, 0.1), lb = new Lastra(512, 512, 240, t); lb.h.fillStyle = 'rgb(50,50,50)'; lb.h.fillRect(0, 0, 512, 512); lb.a.fillStyle = '#05060a'; lb.a.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) lb.smusso(rett(c * 171 + (r % 2) * 85 + 85, r * 128 + 64, 166, 123, 5), 50, 78 + (r * 5 + c * 7) % 14, 5, t.fondo);
  const rl = cuoci(lb, 3.2); rl.emissiveMap.dispose(); delete rl.emissiveMap; for (const k in rl) { rl[k].wrapS = rl[k].wrapT = THREE.RepeatWrapping; rl[k].repeat.set(0.47, 0.47); } const mLastr = std(rl, 0.6, 0.25);   // lastricato delle mezzelune ai lati
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape(); sh.moveTo(4.15, -3.3); for (let i = 0; i <= 24; i++) { const z = -3.3 + i * 0.275; sh.lineTo(arco(z), z); } sh.lineTo(4.15, 3.3);
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); const m = add(g, mLastr, 0, -0.012, 0); if (s < 0) m.rotation.y = Math.PI;
  }
  bordo({ tema, t, G, add, std, mPietra, mMet, mLuce, alone, Lastra, cuoci, arco, fine: U > 200 });   // cornice scolpita, staffe, angoli
  add(new THREE.BoxGeometry(9.2, 0.5, 6.6), riemp, 0, -0.3, 0);

  // piedistalli con l'oggetto del tema: uno per parte, come nella foto
  const PROP = {
    spada(g) {
      const b = new THREE.Shape(); b.moveTo(0, 0); b.lineTo(0.13, 0.28); b.lineTo(0.13, 1.7); b.lineTo(-0.13, 1.7); b.lineTo(-0.13, 0.28);
      add(new THREE.ExtrudeGeometry(b, { depth: 0.02, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 }), std({ color: '#9fb4d6' }, 0.25, 0.5), 0, 0.02, -0.01, g);
      add(new THREE.BoxGeometry(0.03, 1.25, 0.14), mLuce, 0, 0.95, 0, g); add(blocco(0.84, 0.15, 0.17, 0.03), mMet, 0, 1.74, 0, g);
      add(new THREE.CylinderGeometry(0.055, 0.055, 0.5, 10), std({ color: '#1a2234' }), 0, 2.12, 0, g); add(new THREE.OctahedronGeometry(0.13), mLuce, 0, 2.45, 0, g); alone(0, 1, 0, 1.8, 0.22, g); g.rotation.z = 0.06;
    },
    cristalli(g) { const m = std({ color: '#8d4fe0', emissive: '#5a1fb0', emissiveIntensity: 0.55, flatShading: true }, 0.12, 0.3); sd = 3; for (let i = 0; i < 8; i++) { const h = i ? 0.7 + rnd() * 0.8 : 2.1, r = i ? 0.13 + rnd() * 0.07 : 0.27, a = i * 0.9; const q = new THREE.Group(); add(new THREE.CylinderGeometry(r, r * 0.8, h, 6), m, 0, h / 2, 0, q); add(new THREE.ConeGeometry(r, r * 1.7, 6), m, 0, h + r * 0.85, 0, q); q.position.set(i ? Math.cos(a) * 0.3 : 0, 0, i ? Math.sin(a) * 0.3 : 0); if (i) q.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45); g.add(q); } alone(0, 1, 0, 2.6, 0.35, g); },
    obelisco(g) { add(new THREE.CylinderGeometry(0.24, 0.38, 1.7, 4), mPietra, 0, 0.85, 0, g).rotation.y = 0.785; for (const y of [0.25, 0.9, 1.55]) add(new THREE.CylinderGeometry(0.42 - y * 0.085, 0.43 - y * 0.085, 0.08, 4), mMet, 0, y, 0, g).rotation.y = 0.785; const o = add(new THREE.SphereGeometry(0.24, 24, 16), std({ color: '#0f6b4c', emissive: t.luce, emissiveIntensity: 0.5 }, 0.15, 0.2), 0, 2.15, 0, g); const r = add(new THREE.TorusGeometry(0.38, 0.025, 8, 40), mMet, 0, 2.15, 0, g); alone(0, 2.15, 0, 1.7, 0.45, g); o.userData.vivo = r.userData.vivo = true; anim.push(T => { o.position.y = r.position.y = 2.15 + Math.sin(T * 1.2) * 0.05; r.rotation.set(1.2 + Math.sin(T * 0.6) * 0.3, T * 0.8, 0); }); },
    braciere(g) { add(new THREE.CylinderGeometry(0.1, 0.24, 0.8, 8), mMet, 0, 0.4, 0, g); add(new THREE.CylinderGeometry(0.62, 0.26, 0.42, 10), mPietra, 0, 1, 0, g); add(new THREE.TorusGeometry(0.6, 0.06, 8, 24).rotateX(1.5708), mMet, 0, 1.21, 0, g); add(new THREE.CircleGeometry(0.55, 20).rotateX(-1.5708), mLuce, 0, 1.17, 0, g); const f = []; for (let i = 0; i < 16; i++) { const s = alone(0, 0, 0, 1, 0.5, g); s.material.color.set(i % 3 ? '#ff5a14' : '#ffc04a'); f.push(s); } anim.push(T => f.forEach((s, i) => { const k = (T * 0.75 + i / 16) % 1; s.position.set(Math.sin(i * 7 + T * 2) * 0.26 * (1 - k * 0.7), 1.2 + k * 1.15, Math.cos(i * 5) * 0.24 * (1 - k)); s.scale.setScalar(0.85 * (1 - k) + 0.12); s.material.opacity = 0.55 * (1 - k); })); },
    guglie(g) { const m = std({ color: '#a8dcee', emissive: '#2b7f9c', emissiveIntensity: 0.4, flatShading: true }, 0.1, 0.2); sd = 9; for (let i = 0; i < 9; i++) { const h = i ? 0.6 + rnd() : 2.5, a = i * 0.79, q = add(new THREE.ConeGeometry(i ? 0.16 : 0.32, h, 5), m, i ? Math.cos(a) * 0.4 : 0, h / 2, i ? Math.sin(a) * 0.4 : 0, g); q.rotation.set(i ? Math.sin(a) * 0.2 : 0, a, i ? -Math.cos(a) * 0.2 : 0); } alone(0, 0.9, 0, 2.4, 0.3, g); },
    funghi(g) {   // ceppo tagliato coi funghi che brillano
      add(new THREE.CylinderGeometry(0.42, 0.62, 0.8, 11), std({ color: '#3a2f22', flatShading: true }, 0.95, 0), 0, 0.4, 0, g); add(new THREE.CylinderGeometry(0.38, 0.4, 0.03, 11), std({ color: '#7a6646' }, 0.9, 0), 0, 0.81, 0, g);
      for (const [x, z, y, h, r] of [[0.05, 0, 0.82, 1, 0.42], [-0.26, 0.16, 0.8, 0.55, 0.25], [0.28, 0.2, 0.8, 0.4, 0.2], [0.5, 0.28, 0.1, 0.5, 0.2], [-0.55, 0.3, 0.05, 0.36, 0.17]]) { add(new THREE.CylinderGeometry(0.05 * r / 0.25, 0.09 * r / 0.25, h, 10), std({ color: '#b9cdb4', emissive: '#2f5a3a' }, 0.6, 0), x, y + h / 2, z, g); const c = add(new THREE.SphereGeometry(r, 20, 8, 0, 6.2832, 0, 1.5), std({ color: '#2c7a4a', emissive: t.luce, emissiveIntensity: 0.55 }, 0.35, 0), x, y + h - r * 0.12, z, g); c.scale.y = 0.75; add(new THREE.CircleGeometry(r * 0.96, 20).rotateX(1.5708), mLuce, x, y + h - r * 0.08, z, g); }
      const a1 = alone(0, 1.75, 0, 2.6, 0.32, g); a1.userData.vivo = true; anim.push(T => { a1.material.opacity = 0.28 + Math.sin(T * 1.2) * 0.08; });
    },
    stele(g) { add(new THREE.CylinderGeometry(0.13, 0.3, 1.5, 4), mPietra, 0, 0.75, 0, g).rotation.y = 0.785; add(blocco(0.62, 0.14, 0.62, 0.03), mMet, 0, 0, 0, g); add(blocco(0.42, 0.12, 0.42, 0.03), mMet, 0, 1.42, 0, g); const p = add(new THREE.OctahedronGeometry(0.25), std({ color: '#b9e3ee', emissive: t.luce, emissiveIntensity: 0.35, flatShading: true }, 0.15, 0.1), 0, 2.15, 0, g); p.scale.set(0.8, 1.9, 0.8); p.userData.vivo = true; alone(0, 2.15, 0, 1.5, 0.3, g); anim.push(T => { p.position.y = 2.15 + Math.sin(T * 1.1) * 0.06; p.rotation.y = T * 0.5; }); },
  };
  const cache = {}, mNero = t.marmo ? std({ color: '#17151a' }, 0.2, 0) : null;
  for (const [x, z, ry] of [[-5.72, 0.9, 0.35], [5.72, -0.1, -0.35]]) {
    const g = new THREE.Group(); g.position.set(x, -0.55, z); g.scale.setScalar(0.8); G.add(g);
    if (t.marmo) { piedistallo(g, { add, t, mPietra, mMet, mLuce, mNero, anim, alone, Lastra, cerchio, cuoci, std }, cache); continue; }
    add(new THREE.CylinderGeometry(1.06, 1.16, 0.26, 40), mPietra, 0, 0.13, 0, g); add(new THREE.CylinderGeometry(0.92, 0.98, 0.2, 40), mMet, 0, 0.36, 0, g); add(new THREE.CylinderGeometry(0.8, 0.8, 0.02, 40), mPietra, 0, 0.47, 0, g);
    add(new THREE.TorusGeometry(0.86, 0.018, 8, 60).rotateX(1.5708), mLuce, 0, 0.465, 0, g);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(new THREE.BoxGeometry(0.12, 0.2, 0.06), i % 3 ? mMet : mLuce, Math.cos(a) * 1.08, 0.16, Math.sin(a) * 1.08, g).rotation.y = Math.PI / 2 - a; }
    const o = new THREE.Group(); o.position.y = 0.48; o.rotation.y = ry; o.scale.setScalar(0.88); g.add(o); PROP[t.prop](o);
  }
  // pilastri sul fondo e agli angoli (nel Ghiacciaio sono di ghiaccio)
  if (tema === 'ghiaccio') ghiacci(G, alone);
  else if (tema === 'vetta' || tema === 'foresta' || t.marmo);   // colonne e alberi li mettono terreno-vetta.js, terreno-foresta.js e terreno-marmo.js
  else for (const [x, z] of [[-7.6, -3.6], [7.6, -3.6], [-7.9, 3.4], [7.9, 3.4]]) { add(blocco(1.2, 0.5, 1.2, 0.08), mPietra, x, -0.55, z); add(blocco(0.8, 2.4, 0.8, 0.1), mPietra, x, -0.1, z); add(blocco(1.05, 0.25, 1.05, 0.06), mMet, x, 2.3, z); add(new THREE.BoxGeometry(0.1, 1.5, 0.82), mLuce, x, 1.1, z + 0.12); alone(x, 1.1, z + 0.6, 1.8, 0.16); }
  fl.userData.vivo = true; fondi(G);
  return { group: G, pavimento: fl, tema: t, anim: T => anim.forEach(f => f(T)), dispose() { G.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { for (const k of ['map', 'normalMap', 'emissiveMap', 'metalnessMap']) if (o.material[k] && o.material[k] !== morbido()) o.material[k].dispose(); o.material.dispose(); } }); } };
}
/* ============================================================
   BOZZA · Ambiente vivo attorno all'arena
   Lago (lava, acqua, ghiaccio, sabbia d'oro) o vortice, cascate, crateri che eruttano, rocce e particelle.
   Tutto il movimento lo calcola la scheda grafica (shader): ogni gruppo di particelle è un solo disegno.
   ============================================================ */
/* a = fondo, b = mezzo, c = acceso; modo: 0 lava, 1 acqua, 2 vortice, 3 ghiaccio, 5 sottobosco (Marmo e oro ha il suo pavimento in terreno-marmo.js); aria: 0 sale, 1 cade, 2 lucciole */
const AMB = {
  acciaio:   { modo: 1, a: '#04101f', b: '#0c3f6e', c: '#8fdcff', cascate: 1, crateri: 0, aria: 2, parti: 130, taglia: 0.055 },
  ossidiana: { modo: 2, a: '#06030d', b: '#4a1c8c', c: '#d79bff', cascate: 0, crateri: 1, aria: 0, parti: 220, taglia: 0.07, sospese: 1, nebbia: '#a888e0' },
  giada:     { modo: 1, a: '#03130f', b: '#0c5a46', c: '#a5ffdc', cascate: 1, crateri: 0, aria: 2, parti: 170, taglia: 0.085 },
  brace:     { modo: 0, a: '#120504', b: '#d93806', c: '#ffc04a', cascate: 0, crateri: 1, aria: 0, parti: 260, taglia: 0.06 },
  ghiaccio:  { modo: 3, a: '#0d2c40', b: '#3d86a8', c: '#e2fbff', cascate: 0, crateri: 0, aria: 1, parti: 420, taglia: 0.07, aurora: 1 },
  foresta:   { modo: 5, a: '#030605', b: '#12331d', c: '#b8ff6a', cascate: 0, crateri: 0, aria: 2, parti: 230, taglia: 0.085, nebbia: '#3d6357' },
  avorio:    { a: '#17130c', b: '#7d5a1e', c: '#ffdf8a', cascate: 0, crateri: 0, aria: 0, parti: 200, taglia: 0.05 },
};
let RUM = null;
function rumoreTex() {
  if (RUM) return RUM; const N = noise(), S = N.S, d = new Uint8Array(S * S * 4);
  let lo = 9, hi = -9; for (const v of N.a) { if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let i = 0; i < S * S; i++) { const v = (N.a[i] - lo) / (hi - lo) * 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  RUM = new THREE.DataTexture(d, S, S); RUM.wrapS = RUM.wrapT = THREE.RepeatWrapping; RUM.magFilter = THREE.LinearFilter; RUM.minFilter = THREE.LinearMipmapLinearFilter; RUM.generateMipmaps = true; RUM.anisotropy = 4; RUM.needsUpdate = true; return RUM;
}
const LAGO_V = 'varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }';
const LAGO_F = `uniform sampler2D n; uniform vec3 a, b, c, cielo; uniform float T; varying vec2 p;
float R(vec2 q){ return texture2D(n, q).r; } float S(vec2 q){ return texture2D(n, q, 3.2).r; }   // S = versione liscia
void main(){
  // distanza dal bordo dell'arena: lì schiuma e bagliore
  vec2 q = abs(p) - vec2(4.5 + .42 * (1. - min(1., p.y * p.y / 11.5)), 3.5); float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
  vec3 col; float far = length(p);
#if MODO == 0
  vec2 u = p * .045; float w = R(u + vec2(T * .006, T * .004)); float m = R(u * 1.9 + w * .22 - vec2(T * .008, 0.)), k = R(u * 5. + w * .3 + T * .004);
  float vena = 1. - smoothstep(0., .11, abs(m - .5)); float caldo = smoothstep(.52, .8, w);
  col = mix(a * (.6 + k), b, clamp(vena * (.55 + k * .7) + caldo * .75, 0., 1.)); col = mix(col, c, pow(vena, 3.) * .75 * k * 1.5 + caldo * smoothstep(.45, .8, k) * .8);
  col += b * exp(-max(d, 0.) * 2.4) * .8;
#elif MODO == 1
  vec2 u = p * .07; float r1 = S(u + vec2(T * .012, T * .02)), r2 = S(u * 1.7 - vec2(T * .018, -T * .01)), r = abs(r1 - r2);
  float caust = pow(1. - smoothstep(0., .07, r), 2.); col = mix(a, b, r1 * .95) + c * caust * .2;
  float sp = R(p * .2 + vec2(0., T * .03)); col += c * smoothstep(.35, .0, d) * smoothstep(.35, .75, sp) * .9 + b * exp(-max(d, 0.) * 1.6) * .6;
#elif MODO == 2
  float an = atan(p.y, p.x), l = length(p * vec2(.8, 1.)); vec2 u = vec2(cos(an + l * .28 - T * .1), sin(an + l * .28 - T * .1)) * l;
  float r1 = R(u * .045), r2 = R(u * .11 + r1 * .25); float br = smoothstep(.42, .85, r1 * .65 + r2 * .45);
  col = mix(a, b, br * 1.15) + c * pow(br, 3.) * .55; float st = R(u * .9); col += c * smoothstep(.86, .93, st) * .7; col += b * exp(-max(d, 0.) * 1.3) * .55;
#elif MODO == 3
  vec2 u = p * .06; float r1 = R(u), r2 = R(u * 2.3 + r1 * .3), f1 = 1. - smoothstep(0., .02, abs(r1 - .5)), f2 = 1. - smoothstep(0., .028, abs(r2 - .47));
  col = mix(a, b, r2 * .75) + c * (f1 * .3 + f2 * .12); float neve = smoothstep(.5, .78, R(u * 1.3 + .37)); col = mix(col, c * .6, neve * .5);
  col += c * smoothstep(.5, .0, d) * .3 + c * pow(R(p * .9 + T * .003), 9.) * .8;
#elif MODO == 5
  float w = R(p * .06), k = R(p * .33 + w * .2), h = R(p * .95); col = mix(a, b, smoothstep(.35, .8, w * .6 + k * .5)) * (.55 + h * .8);
  float rad = 1. - smoothstep(0., .03, abs(R(p * .12 + k * .06) - .5)); col = mix(col, vec3(.075, .055, .035) * (.6 + h), rad * .8);   // radici
  col += c * pow(smoothstep(.62, .9, R(p * .5 + .2)), 3.) * .16 + b * exp(-max(d, 0.) * 1.4) * .35;
#endif
  gl_FragColor = vec4(mix(col, cielo, smoothstep(6.5, 15., far)), 1.);
}`;
const CASC_F = `uniform sampler2D n; uniform vec3 a, b, c; uniform float T, vel; varying vec2 u;
void main(){ float R1 = texture2D(n, vec2(u.x * .35, u.y * .22 + T * vel)).r, R2 = texture2D(n, vec2(u.x * .9 + .3, u.y * .4 + T * vel * 1.7)).r;
  float s = R1 * .6 + R2 * .55, bordo = smoothstep(0., .13, u.x) * smoothstep(1., .87, u.x), piede = smoothstep(.3, 0., u.y);
#if MODO == 0
  vec3 col = mix(b * .55, b, smoothstep(.3, .55, s)); col = mix(col, c, smoothstep(.55, .8, s)); col = mix(a, col, .35 + .65 * bordo); float al = 1.;
#else
  vec3 col = mix(b * .8, c, smoothstep(.42, .8, s)) + c * piede * .4; float al = smoothstep(0., .1, u.x + (s - .5) * .12) * smoothstep(1., .9, u.x - (s - .5) * .12) * (.62 + .38 * s);
#endif
  gl_FragColor = vec4(col, al * smoothstep(0., .05, u.y)); }`;
/* particelle: seme = (x, y, z, fase), moto = (vx, vy, vz, vita). tipo 0-2 aria, 3 = getto che ricade */
const PART_V = `attribute vec4 seme, moto; uniform float T, H, taglia, TIPO, grav; varying float al; varying float cal;
void main(){ vec3 p = seme.xyz; float f = fract(T / moto.w + seme.w); cal = fract(seme.w * 7.31);
  if (TIPO > 2.5) { float t = f * moto.w; p += moto.xyz * t; p.y -= grav * t * t * .5; al = smoothstep(0., .05, f) * (1. - f * f); }
  else if (TIPO < .5) { p.y += f * 4.6; p.x += sin(T * .7 + seme.w * 40.) * .35 + moto.x * f; p.z += cos(T * .5 + seme.w * 60.) * .3; al = smoothstep(0., .12, f) * smoothstep(1., .55, f) * (.65 + .35 * sin(T * 6. + seme.w * 90.)); }
  else if (TIPO < 1.5) { p.y += (1. - f) * 6.; p.x += sin(T * .6 + seme.w * 30.) * .5 + f * 1.1; p.z += cos(T * .4 + seme.w * 50.) * .4; al = smoothstep(0., .1, f) * smoothstep(1., .9, f); }
  else { p += vec3(sin(T * .33 + seme.w * 40.), sin(T * .5 + seme.w * 70.) * .45 + .5, cos(T * .27 + seme.w * 55.)) * .8; al = pow(.5 + .5 * sin(T * 1.3 + seme.w * 80.), 2.); }
  if (TIPO < 2.5 && abs(p.x) < 3.9 && abs(p.z) < 3.1) al *= .3;   // sopra le carte quasi spariscono: si deve leggere
  vec4 m = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = taglia * 1.9 * (.6 + cal * .9) * H * .5 * projectionMatrix[1][1] / -m.z; }`;
const PART_F = 'uniform vec3 b, c; uniform float forza; varying float al; varying float cal; void main(){ float d = length(gl_PointCoord - .5) * 2.; float g = smoothstep(1., 0., d); g = g * g * .55 + smoothstep(.4, .0, d); gl_FragColor = vec4(mix(b, c, cal) * g * al * forza, 1.); }';

/* pilastri di ghiaccio: prismi a sei lati con la punta, blu alla base e quasi bianchi in cima; un disegno solo per tutti */
function ghiacci(G, alone) {
  const g = new THREE.LatheGeometry([[1, 0], [0.86, 0.8], [0.0001, 1]].map(v => new THREE.Vector2(...v)), 6).toNonIndexed(); g.computeVertexNormals();
  const p = g.attributes.position, c = new Float32Array(p.count * 3), giu = new THREE.Color('#2f7da6'), su = new THREE.Color('#d4f3fb'), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { k.copy(giu).lerp(su, p.getY(i) ** 1.4); c.set([k.r, k.g, k.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const L = [], O = new THREE.Object3D(); sd = 41;
  // [x, z, altezza]: alti dietro e agli angoli, bassi davanti per non coprire le carte
  for (const [x, z, h] of [[-7.6, -3.6, 4], [7.6, -3.6, 4.3], [-7.9, 3.4, 3], [7.9, 3.4, 3.2], [0, -6.1, 3], [-4.9, -6.2, 3.5], [4.9, -6.2, 3.3], [-3.5, 5.3, 1.1], [3.4, 5.4, 1.2], [-6.2, 5.6, 1.7], [6.2, 5.5, 1.6]]) {
    L.push([x, z, h * 0.13 + 0.06, h, 0, 0]);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + rnd(), r = h * 0.13 + 0.12, q = h * (0.25 + rnd() * 0.42); L.push([x + Math.cos(a) * r, z + Math.sin(a) * r, h * 0.055 + 0.07, q, Math.sin(a) * 0.16, -Math.cos(a) * 0.16]); }
    alone(x, -0.6 + h * 0.45, z + 0.3, h * 0.95, 0.16);
  }
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#1f6d92', emissiveIntensity: 0.35, roughness: 0.18, metalness: 0.15 }), L.length);
  L.forEach(([x, z, r, h, rx, rz], i) => { O.position.set(x, -1, z); O.rotation.set(rx, i * 0.7, rz); O.scale.set(r, h, r); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.frustumCulled = false; G.add(m);
}

/* nebbiolina: rumore che scorre a due velocità; sopra il campo resta un velo leggerissimo */
const NEBBIA_F = `uniform sampler2D n; uniform vec3 b; uniform float T, forza; varying vec2 p;
void main(){ vec2 u = p * .035; float w = texture2D(n, u * .8 + vec2(T * .004, -T * .003)).r;
  float r = texture2D(n, u + w * .28 + vec2(T * .011, T * .005) + forza).r * .62 + texture2D(n, u * 2.3 - vec2(T * .016, T * .007) + w * .2).r * .38;
  vec2 q = abs(p) - vec2(4.1, 3.1); float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
  float al = smoothstep(.40, .74, r) * forza * mix(.1, 1., smoothstep(-.5, .7, d)) * smoothstep(13., 7., length(p));
  gl_FragColor = vec4(b * (.75 + r * .55), al); }`;

function ambiente(tema, opz = {}) {
  if (TEMI[tema].marmo) return ambienteMarmo(TEMI[tema], AMB[tema], { LAGO_V, PART_V, PART_F, rumoreTex, morbido, leggero: opz.leggero });
  const P = AMB[tema], t = TEMI[tema], G = new THREE.Group(), q = opz.leggero ? 0.55 : 1, C = h => new THREE.Color(h), n = rumoreTex(), tempo = { value: 0 }, alt = { value: 800 };
  const uni = o => ({ n: { value: n }, T: tempo, H: alt, a: { value: C(P.a) }, b: { value: C(P.b) }, c: { value: C(P.c) }, cielo: { value: C(t.cielo) }, ...o });
  const add = (g, m, x = 0, y = 0, z = 0, p = G) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
  const LIV = -0.95; sd = 31;
  add(new THREE.PlaneGeometry(44, 44).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ defines: { MODO: P.modo }, uniforms: uni(), vertexShader: LAGO_V, fragmentShader: LAGO_F }), 0, LIV, 0);
  const px = pietra(t, t.fondo, 256), roccia = new THREE.MeshStandardMaterial({ ...px, color: 0xffffff, roughness: 0.9, metalness: 0.05, flatShading: true });
  const cappello = new THREE.MeshStandardMaterial({ color: t.cornice, roughness: 0.6, metalness: 0.3 }), muro = new THREE.MeshStandardMaterial({ map: px.map, normalMap: px.normalMap, roughness: 0.8, metalness: 0.1, color: 0xd8d8d8 });

  // zoccolo dell'arena che scende nel lago, con i fianchi ad arco
  const sh = new THREE.Shape(), arco = z => 4.62 + 0.42 * (1 - (z / 3.4) ** 2); for (let i = 0; i <= 16; i++) { const z = -3.42 + i * 0.4275; i ? sh.lineTo(arco(z), z) : sh.moveTo(arco(z), z); } for (let i = 16; i >= 0; i--) { const z = -3.42 + i * 0.4275; sh.lineTo(-arco(z), z); }
  const zoc = [add(new THREE.ExtrudeGeometry(sh, { depth: 0.75, bevelEnabled: false }).rotateX(-Math.PI / 2), muro, 0, -1.2, 0)];
  for (const [x, z, r] of [[-5.72, 0.9, 0.95], [5.72, -0.1, 0.95]]) zoc.push(add(new THREE.CylinderGeometry(r, r * 1.12, 0.7, 28), muro, x, -0.88, z)); zoc.forEach(z => { /* le scene dei colpi finali li nascondono quando il campo si rompe */ z.userData.vivo = z.userData.zoccolo = true; });
  if (tema !== 'ghiaccio' && tema !== 'foresta') for (const [x, z] of [[-7.6, -3.6], [7.6, -3.6], [-7.9, 3.4], [7.9, 3.4]]) add(new THREE.BoxGeometry(1.4, 0.7, 1.4), muro, x, -0.88, z);

  // rocce: una sola forma ripetuta
  const rg = new THREE.IcosahedronGeometry(1, 1), ps = rg.attributes.position; for (let i = 0; i < ps.count; i++) { const k = 0.8 + 0.4 * Math.abs(Math.sin(ps.getX(i) * 12.9 + ps.getY(i) * 78.2 + ps.getZ(i) * 37.7)); ps.setXYZ(i, ps.getX(i) * k, ps.getY(i) * k * 0.8, ps.getZ(i) * k); } rg.computeVertexNormals();
  const nr = 46, rocce = new THREE.InstancedMesh(rg, roccia, nr), M = new THREE.Object3D(), dati = [];
  for (let i = 0; i < nr; i++) { let x, z, g = 0; do { x = (rnd() - 0.5) * 21; z = (rnd() - 0.5) * 17; } while (++g < 60 && (Math.abs(x) < 5.5 && Math.abs(z) < 4.1 || Math.hypot(Math.abs(x) - 5.72, z - 0.4) < 1.9)); dati.push([x, z, 0.16 + rnd() ** 2 * 0.6, rnd() * 6, P.sospese ? rnd() * 1.6 : 0]); }
  const posa = T => { dati.forEach(([x, z, s, f, h], i) => { M.position.set(x, LIV + (P.sospese ? 0.5 + h + Math.sin(T * 0.5 + f) * 0.16 : 0), z); M.rotation.set(f + (P.sospese ? T * 0.07 : 0), f * 2 + (P.sospese ? T * 0.1 : 0), f * 3); M.scale.setScalar(s); M.updateMatrix(); rocce.setMatrixAt(i, M.matrix); }); rocce.instanceMatrix.needsUpdate = true; };
  posa(0); rocce.frustumCulled = false; G.add(rocce);

  const parti = [], punti = (lista, tipo, taglia, forza, grav = 0) => { for (let i = lista.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [lista[i], lista[j]] = [lista[j], lista[i]]; } const N = lista.length, a = new Float32Array(N * 4), b = new Float32Array(N * 4); lista.forEach((v, i) => { a.set(v.slice(0, 4), i * 4); b.set(v.slice(4), i * 4); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('seme', new THREE.BufferAttribute(a, 4)); g.setAttribute('moto', new THREE.BufferAttribute(b, 4)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: uni({ taglia: { value: taglia }, TIPO: { value: tipo }, forza: { value: forza }, grav: { value: grav } }), vertexShader: PART_V, fragmentShader: PART_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 5; G.add(m); parti.push([g, N]); };
  punti(Array.from({ length: P.parti * q | 0 }, () => [(rnd() - 0.5) * 17, LIV + (P.aria === 2 ? 0.5 + rnd() * 1.4 : 0), (rnd() - 0.5) * 14, rnd(), (rnd() - 0.5) * 1.5, 0, 0, 6 + rnd() * 7]), P.aria, P.taglia, 1);

  // cascate: due sul fondo e una per lato
  const getti = [];
  if (P.cascate) for (const [x, z, ry, w] of [[-2.75, -7.5, 0, 2.1], [2.75, -7.5, 0, 2.1], [-8.75, -1.55, Math.PI / 2, 1.8], [8.75, 1.75, -Math.PI / 2, 1.8]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g);
    add(new THREE.BoxGeometry(w + 1.1, 2.9, 1.1), muro, 0, 0.35, -0.35, g); for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.42, 3.4, 1.35), muro, s * (w / 2 + 0.3), 0.55, -0.25, g); add(new THREE.BoxGeometry(0.55, 0.2, 1.5), cappello, s * (w / 2 + 0.3), 2.3, -0.25, g); }
    const f = new THREE.PlaneGeometry(1, 1, 1, 26), p = f.attributes.position, uv = f.attributes.uv; for (let i = 0; i < p.count; i++) { const k = 1 - uv.getY(i), d = k < 0.25 ? -0.8 + k * 4 : 0.2 + (k - 0.25) * 1.75, y = k < 0.25 ? 1.93 : 1.93 - ((k - 0.25) / 0.75) ** 1.7 * (1.93 - LIV); p.setXYZ(i, (uv.getX(i) - 0.5) * w, y, d); }
    add(f, new THREE.ShaderMaterial({ defines: { MODO: P.modo }, uniforms: uni({ vel: { value: [0.1, 0.15, 0, 0.3, 0.5][P.modo] } }), vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: CASC_F, transparent: P.modo !== 0, side: THREE.DoubleSide }), 0, 0, 0, g);
    const fu = new THREE.Sprite(new THREE.SpriteMaterial({ map: morbido(), color: C(P.c), opacity: 0.3, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); fu.position.set(0, LIV + 0.25, 1.6); fu.scale.set(w * 1.7, 1.5, 1); g.add(fu);
    const cs = Math.cos(ry), sn = Math.sin(ry); for (let i = 0; i < 46 * q; i++) { const lx = (rnd() - 0.5) * w, vx = (rnd() - 0.5) * 1.3, vz = 0.2 + rnd() * 1.1; getti.push([x + lx * cs + 1.5 * sn, LIV, z - lx * sn + 1.5 * cs, rnd(), (vx * cs + vz * sn) * 0.6, 0.7 + rnd(), (-vx * sn + vz * cs) * 0.6, 0.7 + rnd() * 0.5]); }
  }
  // crateri: coni di roccia con la bocca accesa che sputa lapilli
  if (P.crateri) for (const [x, z, s] of [[-6.7, 3.5, 1], [6.7, -2.5, 1.05], [0.1, -5.6, 0.95], [-3.3, 5.5, 0.8], [3.1, 5.7, 1]]) {
    const g = new THREE.LatheGeometry([[1.5, -0.1], [1.15, 0.25], [0.85, 0.7], [0.62, 1.02], [0.5, 1.06], [0.4, 0.85], [0.36, 0.62]].map(v => new THREE.Vector2(...v)), 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const an = Math.atan2(p.getZ(i), p.getX(i)), mo = Math.max(0.15, Math.min(1, (Math.hypot(p.getX(i), p.getZ(i)) - 0.4) * 2)), k = 1 + mo * (0.14 * Math.sin(an * 5 + p.getY(i) * 4) + 0.06 * Math.sin(an * 11)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * (1 + 0.1 * Math.sin(an * 3)), p.getZ(i) * k); } g.computeVertexNormals();
    const m = roccia.clone(); m.side = THREE.DoubleSide; add(g, m, x, LIV, z).scale.setScalar(s); add(new THREE.CircleGeometry(0.44 * s, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: C(P.c) }), x, LIV + 0.72 * s, z);
    const fu = new THREE.Sprite(new THREE.SpriteMaterial({ map: morbido(), color: C(P.b), opacity: 0.75, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); fu.position.set(x, LIV + 1.15 * s, z); fu.scale.setScalar(2.3 * s); G.add(fu);
    for (let i = 0; i < 40 * q; i++) { const a = rnd() * 6.28, v = rnd() * 0.9; getti.push([x, LIV + 0.8 * s, z, rnd(), Math.cos(a) * v, 2 + rnd() * 2.2, Math.sin(a) * v, 1.1 + rnd() * 0.6]); }
  }
  if (getti.length) punti(getti, 3, P.crateri ? 0.085 : 0.075, 0.9, 5);
  const tenda = (frag, w, h, x, y, z, ry = 0, rz = 0) => { const m = add(new THREE.PlaneGeometry(w, h, 40, 1), new THREE.ShaderMaterial({ uniforms: uni(), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'uniform float T; varying vec2 u; void main(){ u = uv; vec3 p = position; ONDA gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }'.replace('ONDA', P.aurora ? 'p.z += sin(p.x * .7 + T * .35) * .7;' : ''), fragmentShader: frag }), x, y, z); m.rotation.set(P.aurora ? -0.75 : 0, ry, rz); m.renderOrder = 4; };
  if (P.nebbia) for (const [y, f] of opz.leggero ? [[-0.55, 0.75], [0.4, 0.5]] : [[-0.6, 0.7], [-0.15, 0.55], [0.45, 0.5]]) { const m = add(new THREE.PlaneGeometry(27, 27).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: uni({ b: { value: C(P.nebbia) }, forza: { value: f } }), vertexShader: LAGO_V, fragmentShader: NEBBIA_F, transparent: true, depthWrite: false }), 0, y, 0); m.renderOrder = 3; }
  if (P.aurora) for (const [z, y] of [[-5.6, 1.1], [-7.4, 2.2]]) tenda('uniform sampler2D n; uniform float T; uniform vec3 b, c; varying vec2 u; void main(){ float r = texture2D(n, vec2(u.x * 1.6 + T * .012, .3)).r, s = texture2D(n, vec2(u.x * 5. - T * .02, .7)).r; float al = pow(1. - u.y, 1.3) * smoothstep(0., .12, u.y) * smoothstep(.35, .7, r) * (.5 + s) * smoothstep(0., .15, u.x) * smoothstep(1., .85, u.x); gl_FragColor = vec4(mix(vec3(.15, 1., .65), vec3(.45, .4, 1.), u.y * 1.3) * al * .55, 1.); }', 19, 3, 0, y, z);
  const bosco = tema === 'foresta' ? foresta(G, { LIV, morbido, tenda, leggero: opz.leggero }) : null;
  fondi(G);
  return { group: G, parti, anim(T, H) { tempo.value = T; alt.value = H; if (P.sospese) posa(T); if (bosco) bosco.anim(T); }, dispose() { if (bosco) bosco.dispose(); G.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); for (const k in px) px[k].dispose(); } };
}
/* visore della bozza: stesse luci e stessa inquadratura automatica del duello vero */

/* fonde le parti ferme che hanno lo stesso materiale: un disegno solo invece di tanti */
function fondi(G) {
  G.updateMatrixWorld(true); const per = new Map();
  (function giro(o) { if (o.userData.vivo) return; if (o.isMesh && !o.isInstancedMesh && !o.material.isShaderMaterial) { if (!per.has(o.material)) per.set(o.material, []); per.get(o.material).push(o); } o.children.forEach(giro); })(G);
  for (const [mat, l] of per) {
    if (l.length < 2) continue;
    const gg = l.map(o => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); return g.applyMatrix4(o.matrixWorld); }), out = new THREE.BufferGeometry();
    for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(gg.reduce((s, g) => s + g.attributes.position.count * n, 0)); let i = 0; for (const g of gg) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, n)); }
    gg.forEach(g => g.dispose()); l.forEach(o => { o.parent.remove(o); o.geometry.dispose(); }); G.add(new THREE.Mesh(out, mat));
  }
}

/* crea il terreno. modern: con le Zone Mostri Extra; U: punti di disegno per unità; effetti: ambiente acceso */
export function crea(tema, { modern = true, U = 240, effetti = true, leggero = false } = {}) {
  if (tema === 'vetta') return creaVetta({ arena, Lastra, rett, cuoci, pietra, fondi, rumoreTex, LAGO_V, PART_V, PART_F, TEMI }, { modern, U, effetti, leggero });
  const A = arena(tema, U, modern), B = effetti ? ambiente(tema, { leggero }) : null, C = TEMI[tema].marmo ? tempio(TEMI[tema]) : null, G = new THREE.Group();
  G.add(A.group); if (B) G.add(B.group); if (C) G.add(C.group);   // C: colonne e arredi fermi, restano anche con la Grafica Bassa
  return { group: G,
    /* T tempo, H altezza della tela in pixel, k quota di particelle (0 = grafica Bassa: ambiente spento) */
    anim(T, H, k) { const on = !!B && k > 0; if (B) B.group.visible = on; A.pavimento.visible = !on; A.anim(T); if (on) { for (const [g, n] of B.parti) g.setDrawRange(0, Math.round(n * k)); B.anim(T, H); } },
    dispose() { A.dispose(); if (B) B.dispose(); if (C) C.dispose(); } };
}

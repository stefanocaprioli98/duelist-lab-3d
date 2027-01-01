/* ============================================================
   Duelist Lab 3D · TERRENI EPICI
   Campi di pietra in rilievo, ognuno col suo ambiente vivo attorno (lava, acqua, vortice, ghiaccio, sabbia d'oro, foresta).
   Le cascate ci sono solo dove c'è acqua vera: Acciaio notte e Giada.
   Si accendono in Impostazioni → Terreni epici; questo file si carica solo allora (lo chiama scena.js).
   - Lastre, cornici e scritte: disegnate come mappa di altezza → rilievo, ombre e bordi consumati, su un solo piano
   - Ambiente: lago, cascate, crateri che eruttano, rocce, particelle, aurora e fasci di luce, mossi dalla scheda grafica
   - Particelle attenuate sopra le carte; meno particelle con Grafica Media; con Bassa resta il pavimento di pietra
   - Le parti ferme con lo stesso materiale sono fuse in un pezzo solo (meno lavoro per il telefono)
   ============================================================ */
import { creaVetta } from './terreno-vetta.js';
import { foresta } from './terreno-foresta.js';
import { bordo, fascia, FREGI, girata } from './terreni-bordi.js';
import { creaKit, SPECCHIO_U, specchio, SUPERFICIE, sassoGeo, tintaPietra, tornio } from './terreni-kit.js';
import { OGGETTI, scenario } from './terreni-scenari.js';
import { ambienteMarmo, campoMarmo, fusto, piedistallo, riflessi, tempio, tintaMarmo } from './terreno-marmo.js';
const THREE = window.THREE;
export const PASSO = 1.2;   // distanza tra le colonne: nel tavolo normale è 1,3, qui le lastre sono più larghe
const COL = i => (i - 2) * PASSO, ROW_M = 1.2, ROW_S = 2.4, SIDE_X = 3.35;   // come in scena.js

export const TEMI = {
  acciaio:  { nome: 'Acciaio notte',  nota: 'Acciaio damascato, spade incatenate, cascate e fulmini.',
    luci: [[-5.7, 1.5, 0.9, '#46b0ff', 1.5, 6.5], [5.7, 1.5, -0.1, '#46b0ff', 1.5, 6.5], [0, 2.2, -5.2, '#6fc0ff', 1.6, 8]],
    fondo: '#141b2a', lastra: '#2c3a55', cornice: '#6d83ab', luce: '#46b0ff', cielo: '#070b14', orna: 'spada', orna2: 'feritoie', prop: 'spada' },
  ossidiana:{ nome: 'Ossidiana viola', nota: 'Pietra vulcanica quasi nera, geodi e grappoli di ametista sul vortice.',
    luci: [[-5.6, 1.1, 0.9, '#a24dff', 2.2, 6.5, 0.15], [5.6, 1.1, -0.1, '#a24dff', 2.2, 6.5, 0.15], [0, 1.6, -5, '#b468ff', 1.6, 8]],
    fondo: '#16101f', lastra: '#2b2040', cornice: '#7a62a6', luce: '#b468ff', cielo: '#0a0612', orna: 'gemma', orna2: 'rombi', prop: 'cristalli' },
  giada:    { nome: 'Giada e ottone', nota: 'Tempio di giada e ottone: colonne a loto, lanterne, bambù e ninfee.',
    casella: '#6f6448', acceso: 0.45, luci: [[-5.6, 1.2, 0.9, '#5affb8', 0.8, 6], [5.6, 1.2, -0.1, '#5affb8', 0.8, 6], [0, 2.2, -5.2, '#ffe0a0', 1.3, 8]],
    fondo: '#0d1a17', lastra: '#1f4036', cornice: '#b0935a', luce: '#38e6a6', cielo: '#050d0b', orna: 'greca', orna2: 'loto', prop: 'obelisco' },
  brace:    { nome: 'Forgia di brace', nota: 'Basalto scuro e liscio, colonne di roccia e bracieri accesi sulla lava.',
    luci: [[-5.6, 1.4, 0.9, '#ff7a24', 2.6, 7, 0.3], [5.6, 1.4, -0.1, '#ff7a24', 2.6, 7, 0.3], [0, 1.2, -5, '#ff5a14', 2, 8, 0.2]],
    fondo: '#191110', lastra: '#352724', cornice: '#80604f', luce: '#ff5a1c', cielo: '#0e0605', orna: 'fiamma', prop: 'braciere' },
  ghiaccio: { nome: 'Ghiacciaio', nota: 'Il più chiaro dei freddi: cristalli di ghiaccio, aurora e neve.',
    casella: '#6f8f9f', acceso: 0.4, luci: [[-5.6, 1.4, 0.9, '#5fc0f0', 0.6, 6], [5.6, 1.4, -0.1, '#5fc0f0', 0.6, 6], [0, 2, -5.2, '#6affc8', 0.8, 8]],
    fondo: '#1d3140', lastra: '#5b8499', cornice: '#93b8ca', luce: '#9af0ff', cielo: '#0a1620', orna: 'fiocco', orna2: 'esagoni', prop: 'guglie' },
  avorio:   { nome: 'Marmo e oro', nota: 'Tempio di marmo venato e oro: colonne scanalate, bracieri accesi e sabbia sul pavimento.',
    marmo: true, casella: '#7d6f52', acceso: 0.5, fondo: '#1b1a1e', lastra: '#c3b8a2', cornice: '#d3a23c', luce: '#ffcf5a', cielo: '#0c0c10', orna: 'sole', prop: 'piramide' },
  foresta:  { nome: 'Foresta oscura', nota: 'Pietre coperte di muschio in un bosco nero, lucciole, funghi luminosi e occhi nel buio.',
    casella: '#4a5240', acceso: 0.5, luci: [[-5.6, 1.6, 0.9, '#8dff6a', 1.5, 6.5, 0.15], [5.6, 1.6, -0.1, '#8dff6a', 1.5, 6.5, 0.15], [0, 2.6, -5, '#8fc8ff', 1.5, 8]],
    fondo: '#121a12', lastra: '#27352a', cornice: '#5f6a48', luce: '#8dff6a', cielo: '#03070a', prop: 'funghi' },
  vetta:    { nome: 'Vetta Antica', nota: 'Rovine sopra le nuvole: colonne scanalate, edera e lastricato color sabbia.',
    casella: '#7d6d47', acceso: 0.6, luci: [[-5.6, 1.1, 0.9, '#6fd6f0', 0.4, 4], [5.6, 1.1, -0.1, '#6fd6f0', 0.4, 4], [-3, 3.4, -4.6, '#ffc27a', 1, 9]],
    fondo: '#5f5236', lastra: '#8c7a4c', cornice: '#bfa766', luce: '#8fd4e8', cielo: '#9db9d3', prop: 'stele' },
};
for (const k in TEMI) TEMI[k].id = k;

const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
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
    this.W = W; this.HH = H; this.U = U; this.t = t; this.tele = null;
    [this.cH, this.h] = mk(W, H); [this.cA, this.a] = mk(W, H); [this.cE, this.e] = mk(W, H);
    this.e.fillStyle = '#000'; this.e.fillRect(0, 0, W, H);
    if (!t.marmo) { [this.cM, this.m] = mk(W, H); this.m.fillStyle = '#000'; this.m.fillRect(0, 0, W, H); }   // dove c'è metallo (cornici, borchie, fregi)
    this.tele = [this.h, this.a, this.e, ...(this.m ? [this.m] : [])];
  }
  /* forma con bordo smussato: path(g, rientro) */
  smusso(path, h0, h1, b, col) {
    const n = Math.max(1, Math.round(b));
    for (let i = 0; i <= n; i++) { const v = Math.round(h0 + (h1 - h0) * Math.sin(i / n * Math.PI / 2)); this.h.fillStyle = `rgb(${v},${v},${v})`; path(this.h, i); this.h.fill(); }
    if (col) {
      const [c, k] = Array.isArray(col) ? col : [col, 1];   // [colore, quanto chiaro]: stessa pietra, più scura o più chiara
      this.a.fillStyle = this.tinta(c); path(this.a, 0); this.a.fill(); if (k !== 1) { this.a.fillStyle = k < 1 ? `rgba(0,0,0,${1 - k})` : `rgba(255,255,255,${(k - 1) * 0.5})`; this.a.fill(); }
      if (this.m) { this.m.fillStyle = this.metallo(c); path(this.m, 0); this.m.fill(); }
    }
  }
  /* colore della pietra: per Marmo e oro è un pezzo di marmo venato */
  tinta(col, fisso) { return this.t.marmo ? tintaMarmo(this.a, this.t, col, fisso) : tintaPietra(this.a, this.t.id, this.t, col, fisso); }
  metallo(col) { return col === this.t.cornice || col === this.t.casella ? '#fff' : '#000'; }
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
  /* spada accesa dentro uno scudo a sei lati */
  spada(L, x, y, u, k) {
    const P = l => l.map(([a, b]) => [x + a * u, y + b * u]), es = r => g => poli([0, 1, 2, 3, 4, 5].map(i => [x + Math.cos(i * Math.PI / 3 + Math.PI / 2) * r * u, y + Math.sin(i * Math.PI / 3 + Math.PI / 2) * r * u]))(g);
    L.incidi(es(0.385), 7, 50); L.incidi(es(0.33), 2.5, 175); L.luce(es(0.385), 0.4 * k, 2.5);
    L.smusso(poli(P([[0, -0.35], [0.05, -0.27], [0.042, 0.13], [-0.042, 0.13], [-0.05, -0.27]])), 90, 205, 1, L.t.cornice); L.smusso(poli(P([[-0.17, 0.09], [-0.05, 0.13], [0.05, 0.13], [0.17, 0.09], [0.15, 0.17], [0.03, 0.185], [0.03, 0.29], [-0.03, 0.29], [-0.03, 0.185], [-0.15, 0.17]])), 90, 215, 1, L.t.cornice); L.smusso(cerchio(x, y + 0.31 * u, 0.04 * u), 90, 220, 4, L.t.cornice);
    L.luce(rett(x, y - 0.07 * u, 0.016 * u, 0.36 * u, 2), 0.85 * k); for (const s of [-1, 1]) L.luce(rett(x + s * 0.2 * u, y - 0.06 * u, 0.018 * u, 0.2 * u, 2), 0.5 * k);
  },
  /* ametista tagliata: rombo a faccette dentro una stella a quattro punte */
  gemma(L, x, y, u, k) {
    const r = (a, b) => (g, i) => poli([[x, y - b * u + i], [x + a * u - i, y], [x, y + b * u - i], [x - a * u + i, y]])(g), st = g => poli(Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4 - Math.PI / 2, q = (i % 2 ? 0.17 : 0.4) * u; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }))(g);
    L.incidi(st, 7, 45); L.luce(st, 0.4 * k, 2.5); for (const a of [-1, 1]) for (const b of [-1, 1]) { const c = [x + a * 0.25 * u, y + b * 0.25 * u]; L.smusso(cerchio(...c, 0.03 * u), 70, 200, 4, L.t.cornice); L.luce(cerchio(...c, 0.011 * u), 0.7 * k); }
    L.smusso(r(0.17, 0.23), 60, 210, 7, L.t.cornice); L.smusso(r(0.135, 0.19), 200, 60, 4, '#1a0b33');
    const F = [['#8a4be0', [[0, -0.17], [0.12, 0], [0, 0]]], ['#5a249e', [[0.12, 0], [0, 0.17], [0, 0]]], ['#b98aff', [[0, 0.17], [-0.12, 0], [0, 0]]], ['#6f34c4', [[-0.12, 0], [0, -0.17], [0, 0]]]]; for (const [c, p] of F) { L.a.fillStyle = c; poli(p.map(([a, b]) => [x + a * u, y + b * u]))(L.a); L.a.fill(); } L.incidi(g => { g.beginPath(); g.moveTo(x, y - 0.17 * u); g.lineTo(x, y + 0.17 * u); g.moveTo(x - 0.12 * u, y); g.lineTo(x + 0.12 * u, y); }, 2, 230); L.luce(r(0.05, 0.07), 0.75 * k); L.luce(r(0.125, 0.175), 0.35 * k, 2);
  },
  /* fiore di loto visto dall'alto: tre giri di petali, bottone d'ottone */
  loto(L, x, y, u, k) {
    const pe = (a, r0, r1, l) => (g, i) => { const c = Math.cos(a), s = Math.sin(a), P = (r, w) => [x + c * r * u - s * w * u, y + s * r * u + c * w * u], q = l - i / u; g.beginPath(); g.moveTo(...P(r0, 0)); g.quadraticCurveTo(...P(r0 + (r1 - r0) * 0.55, q * 1.7), ...P(r1 - i / u * 2, 0)); g.quadraticCurveTo(...P(r0 + (r1 - r0) * 0.55, -q * 1.7), ...P(r0, 0)); g.closePath(); };
    for (const [n, r0, r1, l, f] of [[12, 0.1, 0.37, 0.05, 0], [8, 0.08, 0.27, 0.055, 0.39], [8, 0.05, 0.18, 0.04, 0]]) for (let i = 0; i < n; i++) { const p = pe(i / n * 6.2832 + f, r0, r1, l); L.smusso(p, 60, 150, 5, [L.t.lastra, 1.15]); L.incidi(p, 2.2, 205); L.luce(p, 0.16 * k, 1.5); } L.smusso(cerchio(x, y, 0.06 * u), 80, 225, 7, L.t.cornice); L.luce(cerchio(x, y, 0.025 * u), 0.7 * k);
  },
  /* cristallo di neve scolpito */
  fiocco(L, x, y, u, k) {
    const p = g => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, P = (d, o = 0) => [x + Math.cos(a + o) * d * u, y + Math.sin(a + o) * d * u]; g.moveTo(...P(0.07)); g.lineTo(...P(0.38)); for (const [d, e, o] of [[0.15, 0.24, 0.42], [0.23, 0.34, 0.32], [0.31, 0.385, 0.18]]) { g.moveTo(...P(e, o)); g.lineTo(...P(d)); g.lineTo(...P(e, -o)); } } };
    L.incidi(p, 11, 60); L.incidi(p, 6, 185); L.incidi(p, 2.5, 230); L.luce(p, 0.34 * k, 2); const e = r => (g, i) => poli([0, 1, 2, 3, 4, 5].map(j => [x + Math.cos(j * Math.PI / 3) * (r * u - i), y + Math.sin(j * Math.PI / 3) * (r * u - i)]))(g); L.smusso(e(0.085), 60, 215, 6, L.t.cornice); L.luce(e(0.045), 0.75 * k);
  },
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
  const h = new Float32Array(W * HH), mm = L.t.marmo, SU = mm ? null : SUPERFICIE[L.t.id], grana = mm ? 0.008 : SU.grana, MM = SU && L.m.getImageData(0, 0, W, HH).data;   // il marmo è levigato: quasi niente grana
  const Mim = new ImageData(W, HH);   // Marmo e oro: dove c'è oro la superficie è metallo, dove c'è marmo è pietra lucida
  for (let y = 0, i = 0; y < HH; y++) for (let x = 0; x < W; x++, i++) h[i] = H[i * 4] / 255 + N.a[(y & 511) * 512 + (x & 511)] * grana;
  const Nim = new ImageData(W, HH), n = Nim.data;
  for (let y = 0, i = 0; y < HH; y++) for (let x = 0; x < W; x++, i++) {
    const j = i * 4, dx = (h[x ? i - 1 : i] - h[x < W - 1 ? i + 1 : i]) * forza, dy = (h[y < HH - 1 ? i + W : i] - h[y ? i - W : i]) * forza, l = 1 / Math.hypot(dx, dy, 1);
    n[j] = (dx * l * 0.5 + 0.5) * 255; n[j + 1] = (dy * l * 0.5 + 0.5) * 255; n[j + 2] = (l * 0.5 + 0.5) * 255; n[j + 3] = 255;
    const d = (H[j] - B[j]) / 255, d2 = (H[j] - B2[j]) / 255;
    const no = N.a[(y * 2 & 511) * 512 + (x * 2 & 511)] * 0.55 + N.a[((y >> 1) + 90 & 511) * 512 + ((x >> 1) + 40 & 511)] * 0.75;
    if (mm) { const r = A[j], g = Math.max(0, Math.min(1, ((r - A[j + 2]) / (r + 12) - 0.38) * 4)); Mim.data[j + 1] = 70 + g * 34; Mim.data[j + 2] = g * 215; Mim.data[j + 3] = 255; }
    else { const g = MM[j] / 255; Mim.data[j + 1] = Math.max(20, Math.min(255, (SU.liscia + (SU.lucido - SU.liscia) * g + no * 0.35) * 255)); Mim.data[j + 2] = ((SU.pietraMetallo || 0) + (SU.metallo - (SU.pietraMetallo || 0)) * g) * 255; Mim.data[j + 3] = 255; }   // verde = ruvido, blu = metallo
    let k = 1 + Math.min(0, d) * 1.7 + Math.max(0, d) * 0.55 + Math.max(0, d2) * 1.5 + Math.min(0, d2) * 1.3 + no * (mm ? 0.1 : 0.45);
    k = Math.max(0.12, k);
    A[j] *= k; A[j + 1] *= k; A[j + 2] *= k;
  }
  L.a.putImageData(Aim, 0, 0); const [cn, gn] = mk(W, HH); gn.putImageData(Nim, 0, 0);
  const T = (c) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };
  const r = { map: T(L.cA), normalMap: T(cn), emissiveMap: T(L.cE) };
  { const [cm, gm2] = mk(W, HH); gm2.putImageData(Mim, 0, 0); r.metalnessMap = r.roughnessMap = T(cm); }
  return r;
}

/* ---------- il piano del campo ---------- */
const PX = 8.4, PZ = 6.24;
function campo(t, U, modern, tema, sobrio) {
  const W = Math.round(PX * U), H = Math.round(PZ * U), L = new Lastra(W, H, U, t), X = x => W / 2 + x * U, Z = z => H / 2 + z * U;
  sd = 23;
  L.h.fillStyle = 'rgb(62,62,62)'; L.h.fillRect(0, 0, W, H); L.a.fillStyle = '#05060a'; L.a.fillRect(0, 0, W, H);
  // lastricato di fondo
  for (let r = 0, z = 0; z < H; r++) { const hh = U * 0.52; for (let x = -U * (r % 2 ? 0.45 : 0); x < W;) { const w = U * (0.7 + rnd() * 0.5), v = 74 + rnd() * 16; L.smusso(rett(x + w / 2, z + hh / 2, w - 5, hh - 5, 5), 50, v, 5, t.fondo); x += w; } z += hh; }
  // binario di mezzo
  const bx = modern ? 2.95 : 2.4, bw = modern ? 2.55 : 3.65;   // regole Edison: niente Zone Mostri Extra, il binario arriva al medaglione
  for (const s of [-1, 1]) { L.smusso(rett(X(s * bx), Z(0), U * bw, U * 0.1, 3), 60, 125, 5, t.cornice); L.smusso(rett(X(s * bx), Z(0), U * (bw - 0.05), U * 0.026, 2), 90, 40, 2, '#05060a'); L.luce(rett(X(s * bx), Z(0), U * (bw - 0.1), U * 0.012, 1), 0.7); }
  // crepe sottili nel lastricato e due fregi scolpiti ai lati del binario
  if (!sobrio) for (let i = 0; i < 26; i++) { let x = rnd() * W, z = rnd() * H, a = rnd() * 6.3; const p = [[x, z]]; for (let k = 0; k < 7; k++) { a += (rnd() - 0.5) * 1.1; p.push([x += Math.cos(a) * U * 0.07, z += Math.sin(a) * U * 0.07]); } L.incidi(g => { g.beginPath(); p.forEach(v => g.lineTo(...v)); }, 1.5 + rnd() * 1.5, 25); }
  for (const s of [-1, 1]) for (const z of [-0.33, 0.33]) { const a = X(s * (modern ? 1.86 : 0.72)), b = X(s * 2.84); fascia(L, tema, Math.min(a, b), Math.max(a, b), Z(z), U * 0.26); }
  for (const s of [-1, 1]) { girata(L, X(s * 3.97), Z(0), s * Math.PI / 2, () => fascia(L, tema, -2.72 * U, 2.72 * U, 0, U * 0.24)); for (const z of [-2.92, 0, 2.92]) { const x = X(s * 3.97), y = Z(z); L.smusso(cerchio(x, y, 0.17 * U), 40, 190, 7, t.cornice); L.smusso(cerchio(x, y, 0.125 * U), 190, 60, 5, t.lastra); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; L.smusso(cerchio(x + Math.cos(a) * 0.08 * U, y + Math.sin(a) * 0.08 * U, 0.024 * U), 60, 200, 4, t.cornice); } L.smusso(cerchio(x, y, 0.045 * U), 60, 235, 7, t.cornice); L.luce(cerchio(x, y, 0.022 * U), 0.7); } }   // fascia lungo i fianchi con tre rosoni
  const bordoC = t.casella || t.cornice;   // bordo delle caselle: più spento sui terreni dove copriva i colori dei segnali
  // cornice delle caselle: filetto inciso, tacche, borchie a metà lato
  const rifinisci = (x, y, w, h) => { const q = 0.034 * U; L.incidi(rett(x, y, w - q * 2, h - q * 2, 4), 2, 70); if (sobrio) return; for (const v of [-1, 1]) { for (let i = -4; i <= 4; i++) { if (!i) continue; L.smusso(rett(x + i * w * 0.098, y + v * (h / 2 - q), 0.05 * U, 0.02 * U, 1), 90, 200, 2, bordoC); L.smusso(rett(x + v * (w / 2 - q), y + i * h * 0.098, 0.02 * U, 0.05 * U, 1), 90, 200, 2, bordoC); }
    for (const [a, b] of [[0, v * (h / 2 - q)], [v * (w / 2 - q), 0]]) { const k = r => (g, i) => { const e = r * U - i; poli([[x + a, y + b - e], [x + a + e, y + b], [x + a, y + b + e], [x + a - e, y + b]])(g); }; L.smusso(k(0.042), 60, 215, 5, bordoC); L.luce(k(0.016), 0.55); } } };
  const zona = (cx, cz, tipo) => {
    const x = X(cx), y = Z(cz), w = 1.13 * U, h = 1.12 * U, pie = tipo === 'magia' ? t.fondo : t.lastra;   // file delle Magie in pietra scura, file dei Mostri in pietra chiara
    L.smusso(rett(x, y, w, h, 7), 40, 150, 9, bordoC);
    rifinisci(x, y, w, h);
    L.smusso(rett(x, y, w - 0.13 * U, h - 0.13 * U, 3), 150, 70, 6, pie);
    L.smusso(gradini(x, y, w - 0.2 * U, h - 0.2 * U, 0.085 * U), 40, 118, 7, [pie, 0.86 + rnd() * 0.3]);
    L.smusso(gradini(x, y, w - 0.34 * U, h - 0.34 * U, 0.075 * U), 118, 88, 5, [pie, tipo === 'magia' ? 1.12 : 0.8]);
    if (tipo === 'extra') { L.incidi(gradini(x, y, w - 0.36 * U, h - 0.36 * U, 0.07 * U), 5, 70); L.luce(gradini(x, y, w - 0.36 * U, h - 0.36 * U, 0.07 * U), 0.55, 2.5); }
    else if (!sobrio && t.orna && t.orna !== 'fiamma') ORNA[tipo === 'mostro' ? t.orna : t.orna2](L, x, y, U, tipo === 'mostro' ? 1 : 0.6);   // Forgia e Vetta: caselle lisce (Vetta e Foresta anche al centro)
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
  const r = cuoci(L, 3); for (const k of ['map', 'normalMap', 'metalnessMap', 'roughnessMap']) if (r[k]) r[k].wrapS = r[k].wrapT = THREE.RepeatWrapping; r.emissiveMap.dispose(); delete r.emissiveMap; return r;
}
function pavimento(t) {
  const S = 1024, L = new Lastra(S, S, 128, t); sd = 5; L.h.fillStyle = 'rgb(40,40,40)'; L.h.fillRect(0, 0, S, S); L.a.fillStyle = '#040406'; L.a.fillRect(0, 0, S, S);
  for (let y = 0; y < 4; y++) for (let x = -1; x < 4; x++) { const w = 256, px = x * w + (y % 2 ? 128 : 0) + 128; L.smusso(rett(px, y * w + 128, w - 8, w - 8, 6), 40, 95 + ((x + 4) % 4 * 7 + y * 5) % 18, 9, t.fondo); if ((x + y) % 2) L.incidi(gradini(px, y * w + 128, 170, 170, 18), 6, 60); }
  const r = cuoci(L, 3); for (const k in r) r[k].wrapS = r[k].wrapT = THREE.RepeatWrapping; r.emissiveMap.dispose(); delete r.emissiveMap; return r;
}
const morbido = (() => { let t; return () => t || (t = (() => { const [c, g] = mk(128, 128), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.3, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })()); })();

/* ---------- tutto insieme ---------- */
function arena(tema, U, modern, K, sobrio = false) {
  const t = TEMI[tema], G = new THREE.Group(), anim = [];
  const luce = new THREE.Color(t.luce);
  const std = (o, r = 0.6, m = 0.25) => new THREE.MeshStandardMaterial({ roughness: o.roughnessMap ? 1 : r, metalness: o.metalnessMap ? 1 : m, ...(t.marmo ? { envMap: riflessi(), envMapIntensity: 0.8 } : { envMap: K.env, envMapIntensity: SUPERFICIE[tema].env }), ...o });
  const add = (geo, mat, x = 0, y = 0, z = 0, p = G) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
  const alone = (x, y, z, s, k, p = G) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: morbido(), color: luce, opacity: sobrio ? k * 0.5 : k, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); m.scale.setScalar(s); p.add(m); return m; };

  const c = t.marmo ? campoMarmo(t, U, modern, { Lastra, rett, cerchio, otto, poli, cuoci, fascia, girata, PX, PZ, COL, ROW_M, ROW_S, SIDE_X, sobrio }) : campo(t, U, modern, tema, sobrio);
  add(new THREE.PlaneGeometry(PX, PZ).rotateX(-Math.PI / 2), std({ ...c, emissive: 0xffffff, emissiveIntensity: 1.15 * (t.acceso || 1) * (sobrio ? 0.7 : 1), normalScale: new THREE.Vector2(1.1, 1.1) }, 0.52, 0.3));
  const mPietra = std(pietra(t, t.lastra), 0.7, 0.15), mMet = std(pietra(t, t.cornice), 0.6, 0.3), mLuce = new THREE.MeshBasicMaterial({ color: luce });
  const pv = pavimento(t); for (const k in pv) pv[k].repeat.set(7, 7);
  const fl = add(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), std({ ...pv, color: 0x8a8a8a }, 0.85, 0.1), 0, t.marmo ? -0.95 : -0.55, 0);   // Marmo e oro: più in basso, sotto i gradini

  // fianchi leggermente ad arco, come un'arena: qui il fondo, la cornice sta in terreni-bordi.js
  const arco = z => 4.36 + 0.42 * (1 - (z / 3.4) ** 2);
  const riemp = std(pietra(t, t.fondo), 0.8, 0.1), lb = new Lastra(512, 512, 240, t); lb.h.fillStyle = 'rgb(50,50,50)'; lb.h.fillRect(0, 0, 512, 512); lb.a.fillStyle = '#05060a'; lb.a.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) lb.smusso(rett(c * 171 + (r % 2) * 85 + 85, r * 128 + 64, 166, 123, 5), 50, 78 + (r * 5 + c * 7) % 14, 5, t.fondo);
  const rl = cuoci(lb, 3.2); rl.emissiveMap.dispose(); delete rl.emissiveMap; for (const k in rl) { rl[k].wrapS = rl[k].wrapT = THREE.RepeatWrapping; rl[k].repeat.set(0.47, 0.47); } const mLastr = std(rl, 0.6, 0.25);   // lastricato delle mezzelune ai lati
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape(); sh.moveTo(4.15, -3.3); for (let i = 0; i <= 24; i++) { const z = -3.3 + i * 0.275; sh.lineTo(arco(z), z); } sh.lineTo(4.15, 3.3);
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); const m = add(g, mLastr, 0, -0.012, 0); if (s < 0) m.rotation.y = Math.PI;
  }
  bordo({ tema, t, G, K, add, std, mPietra, mMet, mLuce, alone, Lastra, cuoci, arco, fine: U > 200, sobrio });   // cornice scolpita, staffe, angoli
  add(new THREE.BoxGeometry(9.2, 0.5, 6.6), riemp, 0, -0.3, 0);

  const fuochi = [];
  /* tamburo scanalato con le cornici di metallo; sopra, un disco col fregio del tema in cerchio */
  let disco = null;
  const tamburo = g => {
    add(tornio([[1.2, 0], [1.2, 0.07], [1.12, 0.1]], 48), mPietra, 0, 0, 0, g); add(tornio([[1.0, 0.09], [1.12, 0.09], [1.15, 0.115], [1.12, 0.14], [1.0, 0.145]], 48), mMet, 0, 0, 0, g);
    add(fusto(32, 0.13, 0.36, 1, 0.96, 0.045, 1), mPietra, 0, 0, 0, g); add(tornio([[0.94, 0.35], [1.06, 0.355], [1.1, 0.39], [1.09, 0.44], [1.02, 0.47], [0.9, 0.472]], 48), mMet, 0, 0, 0, g); add(new THREE.TorusGeometry(0.93, 0.014, 6, 60).rotateX(1.5708), mLuce, 0, 0.478, 0, g);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; add(new THREE.OctahedronGeometry(i % 2 ? 0.035 : 0.05), i % 2 ? mMet : mLuce, Math.cos(a) * 1.1, 0.4, Math.sin(a) * 1.1, g); }
    if (!disco) {
      const D = 512, L = new Lastra(D, D, 240, t), c = D / 2; L.h.fillStyle = 'rgb(80,80,80)'; L.h.fillRect(0, 0, D, D); L.a.fillStyle = L.tinta(t.lastra); L.a.fillRect(0, 0, D, D); L.smusso(cerchio(c, c, 252), 60, 190, 6, t.cornice); L.smusso(cerchio(c, c, 238), 190, 60, 5, t.fondo);
      const n = 24, r = 208, s = Math.PI * r / n; for (let i = 0; i < n; i++) girata(L, c + Math.cos(i / n * 6.2832) * r, c + Math.sin(i / n * 6.2832) * r, i / n * 6.2832 + Math.PI / 2, () => FREGI[tema](L, 0, 0, s, i % 8)); for (const [q, w] of [[180, 9], [168, 3]]) { L.incidi(cerchio(c, c, q), w * 1.6, 45); L.incidi(cerchio(c, c, q), w, 200); for (const [x, z] of [[L.a, t.cornice], [L.m, '#fff']]) { x.strokeStyle = z; x.lineWidth = w; cerchio(c, c, q)(x, 0); x.stroke(); } } L.luce(cerchio(c, c, 174), 0.6, 3); disco = std({ ...cuoci(L, 3), emissive: 0xffffff, emissiveIntensity: 1.1 });
    }
    add(new THREE.CircleGeometry(0.925, 48).rotateX(-Math.PI / 2), disco, 0, 0.476, 0, g);
  };
  const mNero = t.marmo ? std({ color: '#17151a' }, 0.2, 0) : null, cache = {};
  for (const [x, z, ry] of [[-5.72, 0.9, 0.35], [5.72, -0.1, -0.35]]) {
    const g = new THREE.Group(); g.position.set(x, -0.55, z); g.scale.setScalar(0.8); G.add(g);
    if (t.marmo) { piedistallo(g, { add, t, mPietra, mMet, mLuce, mNero, anim, alone, Lastra, cerchio, cuoci, std }, cache); continue; }
tamburo(g);
    const o = new THREE.Group(); o.position.y = 0.48; o.rotation.y = ry; o.scale.setScalar(0.88); g.add(o);
    const mondo = (q, a, b, c) => { G.updateMatrixWorld(true); return q.localToWorld(new THREE.Vector3(a, b, c)); };
    OGGETTI[tema](o, { add, anim, alone, mMet, mPietra, mLuce, std, K, mCri: K.cri, mondo, fuochi });
  }
  if (fuochi.length) K.fuochi(G, fuochi);
  // luci vere: colorano campo, cornici e carte vicine. Stanno nel gruppo del campo, così nei colpi finali non ci sono
  const luci = (t.luci || []).slice(0, K && K.leggero ? 2 : 3).map(([x, y, z, c, forza, r, trema]) => { const l = new THREE.PointLight(c, forza, r, 1.6); l.position.set(x, y, z); l.userData = { forza, trema: trema || 0 }; G.add(l); return l; });
  anim.push(T => luci.forEach((l, i) => { const k = l.userData; l.intensity = k.forza * (1 - k.trema * (0.5 + 0.5 * Math.sin(T * 7.3 + i * 2.1) * Math.sin(T * 4.1 + i))); }));
  fl.userData.vivo = true; fondi(G);
  return { group: G, pavimento: fl, tema: t, anim: T => anim.forEach(f => f(T)), dispose() { butta(G, true); } };
}
const butta = (G, tex) => G.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material) { if (tex) for (const k of ['map', 'normalMap', 'emissiveMap', 'metalnessMap', 'roughnessMap']) if (o.material[k] && o.material[k] !== morbido()) o.material[k].dispose(); o.material.dispose(); } });
/* ============================================================
   Ambiente vivo attorno al campo: il lago (lava, acqua, vortice, ghiaccio) o il sottobosco, le cascate, gli scogli, la nebbia.
   Tutto il movimento lo calcola la scheda grafica (shader). Architetture e particelle dei temi stanno in terreni-scenari.js
   ============================================================ */
/* a = fondo, b = mezzo, c = acceso; modo: 0 lava, 1 acqua, 2 vortice, 3 ghiaccio, 5 sottobosco (Marmo e oro e Vetta hanno il loro) ; specchio = quanto riflette */
const AMB = {
  acciaio:   { modo: 1, a: '#020b18', b: '#0b3c6c', c: '#8fdcff', cascate: 1, specchio: 1 },
  ossidiana: { modo: 2, a: '#05020c', b: '#481a8a', c: '#d79bff', sospese: 1, nebbia: '#8a68c8', specchio: 0 },
  giada:     { modo: 1, a: '#020f0c', b: '#0b5642', c: '#a5ffdc', cascate: 1, specchio: 1 },
  brace:     { modo: 0, a: '#0d0403', b: '#d93806', c: '#ffc04a', specchio: 0, fumo: '#3a1c12' },
  ghiaccio:  { modo: 3, a: '#082234', b: '#2f7698', c: '#e2fbff', aurora: 1, specchio: 1, nebbia: '#7fb4c8' },
  foresta:   { modo: 5, a: '#030605', b: '#12331d', c: '#b8ff6a', nebbia: '#335a4c', specchio: 1 },
  avorio:    { a: '#17130c', b: '#7d5a1e', c: '#ffdf8a', aria: 0, parti: 200, taglia: 0.05 },
};
let RUM = null;
function rumoreTex() {
  if (RUM) return RUM; const N = noise(), S = N.S, d = new Uint8Array(S * S * 4);
  let lo = 9, hi = -9; for (const v of N.a) { if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let i = 0; i < S * S; i++) { const v = (N.a[i] - lo) / (hi - lo) * 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  RUM = new THREE.DataTexture(d, S, S); RUM.wrapS = RUM.wrapT = THREE.RepeatWrapping; RUM.magFilter = THREE.LinearFilter; RUM.minFilter = THREE.LinearMipmapLinearFilter; RUM.generateMipmaps = true; RUM.anisotropy = 4; RUM.needsUpdate = true; return RUM;
}
const LAGO_V = 'varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }';
/* bordo = distanza dal campo; N = onde o crepe come rilievo; spec = scena riflessa */
const LAGO_F = `uniform sampler2D n, spec; uniform mat4 mS; uniform float kS, T; uniform vec3 a, b, c, cielo, luce; varying vec2 p;
float R(vec2 q){ return texture2D(n, q).r; } float S(vec2 q){ return texture2D(n, q, 3.2).r; }   // S = versione liscia
vec3 RIF(vec2 d, float sfoca){ vec3 base = mix(cielo * 1.4, c * .35, .35); if (kS < .01) return base * .5; vec4 s = mS * vec4(p.x, LIV, p.y, 1.); vec2 q = s.xy / s.w + d; vec3 r = texture2D(spec, q).rgb;
  if (sfoca > 0.) r = r * .28 + .18 * (texture2D(spec, q + vec2(sfoca, 0.)).rgb + texture2D(spec, q - vec2(sfoca, 0.)).rgb + texture2D(spec, q + vec2(0., sfoca * 1.6)).rgb + texture2D(spec, q - vec2(0., sfoca * 1.6)).rgb); return r * kS; }
void main(){
  vec2 q = abs(p) - vec2(4.62 + .42 * (1. - min(1., p.y * p.y / 11.5)), 3.45); float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.); q = vec2(abs(p.x) - 5.72, p.y - (p.x < 0. ? .9 : -.1)); d = min(d, length(q) - 1.02);
  vec3 col, V = normalize(cameraPosition - vec3(p.x, LIV, p.y)); float far = length(p);
#ifdef SOBRIO
  // Grafica enhanced spenta: la stessa materia, ma calma: due tinte sfumate, un solo segno tenue per tema, niente riflessi
  float w = S(p * .04 + T * .0015), k = S(p * .11 - T * .002 + w * .2);
#if MODO == 0
  float ve = abs(R(p * .075 + w * .35 - T * .001) - .5); col = mix(vec3(.045, .026, .022), vec3(.105, .058, .046), smoothstep(.3, .75, w * .5 + k * .5)) + b * (smoothstep(.022, 0., ve) * .30 + smoothstep(.10, 0., ve) * .07) * smoothstep(.42, .62, w);
#elif MODO == 2
  float l = length(p * vec2(.82, 1.)), g = atan(p.y, p.x) + l * .3 - T * .05; vec2 u = vec2(cos(g), sin(g)) * l; col = a + b * smoothstep(.35, .85, S(u * .05) * .7 + S(u * .12) * .3) * .55;
#elif MODO == 3
  col = mix(a, b, .15 + .5 * smoothstep(.3, .75, w * .6 + k * .4)) + c * smoothstep(.009, 0., abs(R(p * .05) - .5)) * .13;
#elif MODO == 5
  col = mix(vec3(.030, .034, .020), vec3(.055, .105, .040), smoothstep(.3, .65, w * .5 + k * .5)) * (1.1 + .5 * R(p * .5));
#else
  float o = sin(p.y * 2.6 + w * 16. + k * 5. + T * .35) * .5 + .5; col = mix(a, b, .22 + .42 * smoothstep(.3, .75, w * .7 + k * .3)) + b * o * o * o * .07;
#endif
  col += b * exp(-max(d, 0.) * 1.7) * .22;
#elif MODO == 0
  // lava: zolle di crosta che si spostano, crepe incandescenti, chiazze fuse
  vec2 u = p * .05; float w = R(u + vec2(T * .005, T * .0035)); vec2 z = u * 2.1 + w * .3 - vec2(T * .006, 0.); float m = R(z), k = R(u * 6. + w * .4 + T * .003), g = R(p * .34 + w * .8 - T * .004);
  float ex = R(p * .34 + w * .8 - T * .004 + vec2(.006, 0.)) - g, ey = R(p * .34 + w * .8 - T * .004 + vec2(0., .006)) - g; float lum = clamp(.75 + (ex * .5 - ey) * 9., .2, 1.9);
  float ve = abs(m - .5), vena = smoothstep(.075, 0., ve), filo = smoothstep(.02, .0, abs(g - .5)) * smoothstep(.2, .02, ve) * .8, caldo = smoothstep(.55, .78, w + (k - .5) * .16), pul = .85 + .15 * sin(T * .7 + w * 20.);
  vec3 crosta = vec3(.085, .048, .042) * (.35 + g * 1.5) * lum + b * smoothstep(.28, .02, ve) * .16; float f = clamp(max(vena * (.35 + k), caldo) + filo, 0., 1.3) * pul;
  col = mix(crosta, b * 1.05, smoothstep(.12, .6, f)); col = mix(col, c, smoothstep(.6, 1.05, f) * .9); col += vec3(1., .9, .6) * smoothstep(1.02, 1.3, f) * .5;
  col += b * exp(-max(d, 0.) * 2.2) * (.35 + .5 * k);
#elif MODO == 1
  // acqua: onde vere (rilievo), riflessi della scena, fondale con le caustiche, schiuma dove tocca la pietra
  vec2 e = vec2(.09, 0.); 
  #ifdef LEGGERO
  #define ON(x) (S((x) * .075 + vec2(T * .009, T * .014)) * 1.1 + S((x) * .17 - vec2(T * .016, -T * .008)) * .6)
  #else
  #define ON(x) (S((x) * .075 + vec2(T * .009, T * .014)) * 1.1 + S((x) * .17 - vec2(T * .016, -T * .008)) * .55 + R((x) * .42 + vec2(T * .02, -T * .012)) * .13)
  #endif
  float o0 = ON(p), ox = ON(p + e.xy) - o0, oy = ON(p + e.yx) - o0; vec3 N = normalize(vec3(-ox * 3.2, 1., -oy * 3.2)); float nv = clamp(dot(N, V), 0., 1.), fr = .2 + .8 * pow(1. - nv, 2.6);
  vec2 g = p * .085 - V.xz * .05 + N.xz * .05; float r1 = S(g + vec2(T * .010, T * .016)), r2 = S(g * 1.7 - vec2(T * .015, -T * .009)), ca = pow(1. - smoothstep(0., .06, abs(r1 - r2)), 2.5), fo = R(p * .16 - V.xz * .1);
  col = mix(a, b, smoothstep(.2, .85, r1) * .55 + .35 * exp(-max(d, 0.) * .7)) * (.55 + .7 * fo) + c * ca * .13 * (.4 + fo);
  col = mix(col, RIF(N.xz * vec2(.16, .22), 0.) * 1.15 + b * .06, fr * .85);
  vec3 L1 = normalize(vec3(-.35, .62, -.7)), L2 = normalize(vec3(.4, .8, .3)); float s1 = pow(max(dot(reflect(-L1, N), V), 0.), 90.), s2 = pow(max(dot(reflect(-L2, N), V), 0.), 240.); col += c * (s1 * .5 + s2 * .9);
  float sc = R(p * .55 + N.xz * .5 + vec2(T * .012, 0.)), sg = smoothstep(.62, 0., d + (o0 - .8) * .5) * smoothstep(.38, .72, sc) + smoothstep(.05, 0., abs(d - .42 - .16 * sin(T * .7 + o0 * 6.))) * smoothstep(.45, .7, sc) * .55; col += mix(b, c, .7) * sg * .75 + b * exp(-max(d, 0.) * 2.) * .4;
#elif MODO == 2
  // vortice: tre strati a profondità diverse, filamenti, stelle dentro
  col = vec3(0.); float an = atan(p.y, p.x), l0 = length(p * vec2(.82, 1.)); for (int i = 0; i < 3; i++) { float z = float(i), l = l0 * (1. + z * .22) + z * .6; vec2 o = -V.xz * z * .55; float g = an + l * (.30 - z * .03) - T * (.11 - z * .028); vec2 u = vec2(cos(g), sin(g)) * l + o; float r1 = R(u * .05 + z * .37), r2 = R(u * .13 + r1 * .28 + z * .11), br = smoothstep(.44, .86, r1 * .62 + r2 * .48), fi = smoothstep(.035, 0., abs(r2 - .52)) * smoothstep(.4, .7, r1);
    vec3 t = mix(b, vec3(.16, .22, .75), z * .3); col = mix(col, vec3(0.), .0) + (t * br * 1.05 + c * pow(br, 3.) * .42 + c * fi * .28) * (i == 0 ? .8 : i == 1 ? .5 : .32); float st = R(u * 1.35 + z * .5); col += mix(c, vec3(1.), .5) * smoothstep(.87, .93, st) * (.4 + .6 * sin(T * 3. + st * 300. + p.x)) * (.9 - z * .2); }
  col = a + col; col += b * exp(-max(d, 0.) * 1.2) * .5 + c * exp(-max(d, 0.) * 5.) * .22;
#elif MODO == 3
  // ghiaccio: crepe a tre profondità (si spostano con lo sguardo), bolle, neve in rilievo, riflessi appannati
  float ne0 = R(p * .075 + .37) * .75 + R(p * .3) * .25, nx = R((p + vec2(.06, 0.)) * .075 + .37) * .75 + R((p + vec2(.06, 0.)) * .3) * .25 - ne0, ny = R((p + vec2(0., .06)) * .075 + .37) * .75 + R((p + vec2(0., .06)) * .3) * .25 - ne0, neve = smoothstep(.49, .6, ne0 + smoothstep(.6, .1, d) * .07);
  col = mix(a, b, R(p * .05 - V.xz * .05) * .85); for (int i = 0; i < 3; i++) { float z = float(i) * .42 + .05; vec2 u = p - V.xz / V.y * z; float r1 = R(u * (.055 + .03 * float(i)) + float(i) * .3), r2 = R(u * .21 + r1 * .3 + float(i) * .17), k = 1. - float(i) * .28; col += c * (smoothstep(.014, 0., abs(r1 - .5)) * .42 + smoothstep(.018, 0., abs(r2 - .47)) * .16 + smoothstep(.10, 0., abs(r1 - .5)) * .06) * k; col += c * smoothstep(.80, .9, R(u * .8 + float(i) * .4)) * .12 * k; }
  vec2 gr = vec2(R(p * .9), R(p * .9 + .5)) - .5; float fr = .25 + .75 * pow(1. - V.y, 2.); col = mix(col, RIF(gr * .035, .006) * 1.1, fr * .75);
  vec3 sn = vec3(.60, .74, .82) * clamp(.72 + (nx * .6 - ny) * 7., .3, 1.35) + c * smoothstep(.86, .93, R(p * 2.6 + floor(T * 2.) * .0)) * (.3 + .7 * sin(T * 2. + p.x * 9. + p.y * 7.)) * .5; col = mix(col, sn, neve * .86); col += c * smoothstep(.45, 0., d) * .16;
#elif MODO == 5
  // sottobosco: terra, muschio, foglie morte, pozzanghere che riflettono la luna
  float w = R(p * .055), k = R(p * .31 + w * .2), h = R(p * 1.1), e = R((p + vec2(.03, -.03)) * 1.1) - h, lum = clamp(.85 + e * 5., .3, 1.7); vec3 terra = vec3(.075, .058, .038) * (.5 + h), mu = mix(vec3(.05, .11, .035), vec3(.17, .29, .08), h) ; col = mix(terra, mu, smoothstep(.42, .62, w * .5 + k * .55)) * lum;
  float rad = smoothstep(.028, 0., abs(R(p * .12 + k * .06) - .5)); col = mix(col, vec3(.10, .072, .045) * (.5 + h) * lum * 1.3, rad * .85);
  vec2 fc = p * 3.1; vec2 fi = floor(fc); float fh = fract(sin(dot(fi, vec2(12.99, 78.2))) * 43758.5), fg = fract(fh * 17.3) * 6.28; vec2 fq = mat2(cos(fg), -sin(fg), sin(fg), cos(fg)) * (fract(fc) - .5 - (vec2(fract(fh * 5.1), fract(fh * 9.7)) - .5) * .4); float fo = step(.45, fh) * smoothstep(.0, -.03, abs(fq.y) - .11 * (1. - fq.x * fq.x * 9.)) * step(abs(fq.x), .33); col = mix(col, mix(vec3(.16, .085, .03), vec3(.12, .15, .04), fract(fh * 3.3)) * (.6 + h * .8) * (1. - .5 * smoothstep(.02, 0., abs(fq.y))), fo * .85);
  float po = smoothstep(.355, .33, R(p * .07 + .6) + smoothstep(.9, .2, d) * .1), on = R(p * .5 + T * .01) - .5; vec3 acq = mix(vec3(.01, .02, .02), RIF(vec2(on) * .03, .0015) * 1.25 + b * .12, .3 + .7 * pow(1. - V.y, 1.5)); col = mix(col * (1. - .5 * smoothstep(.40, .33, R(p * .07 + .6))), acq, po); col += c * .06 * pow(smoothstep(.6, .9, R(p * .5 + .2)), 3.) + b * exp(-max(d, 0.) * 1.4) * .3;
#endif
#if MODO != 0
  col *= mix(.55, 1., smoothstep(-.05, .7, d));   // ombra di contatto sotto il campo
#endif
  gl_FragColor = vec4(mix(col, cielo, smoothstep(7.5, 17., far)), 1.);
}`;
const CASC_F = `uniform sampler2D n; uniform vec3 a, b, c; uniform float T, vel; varying vec2 u;
void main(){ float cade = u.y + (1. - u.y) * (1. - u.y) * .35, w = texture2D(n, vec2(u.x * .5, cade * .12 + T * vel * .3)).r; float s1 = texture2D(n, vec2(u.x * 1.1 + w * .05, cade * .16 + T * vel)).r, s2 = texture2D(n, vec2(u.x * 3.1 + .3, cade * .3 + T * vel * 1.6)).r, s3 = texture2D(n, vec2(u.x * 6.3, cade * .5 + T * vel * 2.1)).r;
  float s = s1 * .45 + s2 * .4 + s3 * .25, lab = smoothstep(.985, .93, u.y), piede = smoothstep(.36, 0., u.y), sch = smoothstep(.52, .72, s) + piede * smoothstep(.35, .65, s2) * .9;
  vec3 col = mix(a * 1.5 + b * .5, b * 1.25, smoothstep(.25, .6, s)); col = mix(col, mix(c, vec3(1.), .35), clamp(sch, 0., 1.) * .85) + c * lab * smoothstep(1., .96, u.y) * .25;
  float bo = smoothstep(0., .1, u.x + (s2 - .5) * .16) * smoothstep(1., .9, u.x - (s3 - .5) * .16), al = bo * clamp(.5 + s * .55 + sch * .4 - piede * .25, 0., 1.); gl_FragColor = vec4(col, al * smoothstep(0., .06, u.y)); }`;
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

/* nebbiolina: rumore che scorre a due velocità; sopra il campo resta un velo leggerissimo */
const NEBBIA_F = `uniform sampler2D n; uniform vec3 b; uniform float T, forza; varying vec2 p;
void main(){ vec2 u = p * .035; float w = texture2D(n, u * .8 + vec2(T * .004, -T * .003)).r;
  float r = texture2D(n, u + w * .28 + vec2(T * .011, T * .005) + forza).r * .62 + texture2D(n, u * 2.3 - vec2(T * .016, T * .007) + w * .2).r * .38;
  vec2 q = abs(p) - vec2(4.1, 3.1); float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.);
  float al = smoothstep(.40, .74, r) * forza * mix(.1, 1., smoothstep(-.5, .7, d)) * smoothstep(13., 7., length(p));
  gl_FragColor = vec4(b * (.75 + r * .55), al); }`;

const CRISTALLI = { ossidiana: { profondo: '#2a0c66', cuore: '#a24dff', bordo: '#f4dcff', colore: '#6a34c0' }, ghiaccio: { profondo: '#08304c', cuore: '#3a9fd0', bordo: '#d8f4ff', colore: '#4a93b4', forza: 0.75 }, acciaio: { profondo: '#0a3a78', cuore: '#3fa8ff', bordo: '#e2f5ff', colore: '#3a7ac0', forza: 1.2 }, giada: { profondo: '#06402c', cuore: '#22b57c', bordo: '#d8ffec', colore: '#1f8a62', forza: 0.8 }, brace: { profondo: '#7a1c04', cuore: '#ff6a1c', bordo: '#ffe2a0', colore: '#b03a10', forza: 1.2 }, vetta: { profondo: '#0f4c60', cuore: '#4fc0dc', bordo: '#eefcff', colore: '#5aa9bd', forza: 0.9 }, foresta: { profondo: '#123f1c', cuore: '#6fe05a', bordo: '#eaffd8', colore: '#3f8a3a' } };
function ambiente(tema, K, opz = {}) {
  if (TEMI[tema].marmo) return ambienteMarmo(TEMI[tema], AMB[tema], { LAGO_V, PART_V, PART_F, rumoreTex, morbido, leggero: opz.leggero, sobrio: opz.sobrio, specchi: opz.specchi, SPECCHIO_U, specchio });
  const sobrio = !!opz.sobrio, P = sobrio ? { ...AMB[tema], cascate: 0, sospese: 0, nebbia: null, aurora: 0, specchio: 0 } : AMB[tema], t = TEMI[tema], G = new THREE.Group(), C = K.C, muovi = [];
  const uni = o => K.uni({ a: { value: C(P.a) }, b: { value: C(P.b) }, c: { value: C(P.c) }, luce: { value: C(t.luce) }, cielo: { value: C(t.cielo) }, ...o });
  const add = (g, m, x = 0, y = 0, z = 0, p = G) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
  const LIV = -0.95; sd = 31;
  const lago = add(new THREE.PlaneGeometry(44, 44).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ defines: { MODO: P.modo, LIV: '-.95', ...(opz.leggero ? { LEGGERO: 1 } : {}), ...(sobrio ? { SOBRIO: 1 } : {}) }, uniforms: uni(SPECCHIO_U()), vertexShader: LAGO_V, fragmentShader: LAGO_F }), 0, LIV, 0), sp = P.specchio && opz.specchi ? specchio(lago, LIV, opz.leggero) : null;
  const fuso = tema === 'brace' ? '#ff5a14' : t.luce, sopra = { ghiaccio: ['#a9c6d6', 0.95], foresta: ['#4f7a2c', 0.9], giada: ['#2f7a4c', 0.55] }[tema] || null;
  const muro = K.mRoccia({ pietra: 'fondo', tinta: 1.7, sotto: fuso, kSotto: tema === 'brace' ? 1.6 : 0.8 }), roccia = K.mRoccia({ pietra: 'fondo', tinta: { ghiaccio: 1.5, giada: 1.6, acciaio: 1.7, foresta: 1.9 }[tema] || 1.8, sotto: fuso, kSotto: { brace: 2, ossidiana: 1.2, foresta: 0.4 }[tema] || 0.8, crepe: { brace: 2, ossidiana: 1.4, acciaio: 0.35 }[tema] || 0, sopra, rilievo: 1.4 }), cappello = K.mMetallo();

  // zoccolo dell'arena che scende nel lago, con i fianchi ad arco
  const sh = new THREE.Shape(), arco = z => 4.62 + 0.42 * (1 - (z / 3.4) ** 2); for (let i = 0; i <= 16; i++) { const z = -3.42 + i * 0.4275; i ? sh.lineTo(arco(z), z) : sh.moveTo(arco(z), z); } for (let i = 16; i >= 0; i--) { const z = -3.42 + i * 0.4275; sh.lineTo(-arco(z), z); }
  const zoc = [add(new THREE.ExtrudeGeometry(sh, { depth: 0.75, bevelEnabled: false }).rotateX(-Math.PI / 2), muro, 0, -1.2, 0)];
  for (const [x, z, r] of [[-5.72, 0.9, 0.95], [5.72, -0.1, 0.95]]) zoc.push(add(new THREE.CylinderGeometry(r, r * 1.12, 0.7, 28), muro, x, -0.88, z)); zoc.forEach(z => { /* le scene dei colpi finali li nascondono quando il campo si rompe */ z.userData.vivo = z.userData.zoccolo = true; });

  // scogli: tre forme scolpite, ripetute
  const nr = sobrio ? 0 : opz.leggero ? 36 : 54, M = new THREE.Object3D(), dati = [[], [], []];
  for (let i = 0; i < nr; i++) { let x, z, g = 0; do { x = (rnd() - 0.5) * 21; z = (rnd() - 0.5) * 17; } while (++g < 60 && (Math.abs(x) < 5.6 && Math.abs(z) < 4.2 || Math.hypot(Math.abs(x) - 5.72, z - 0.4) < 1.9)); dati[i % 3].push([x, z, 0.16 + rnd() ** 2 * 0.6, rnd() * 6, P.sospese ? rnd() * 1.6 : 0]); }
  // Ossidiana: sulle rocce sospese crescono cristalli
  const scogli = sobrio ? [] : dati.map((l, k) => { const m = new THREE.InstancedMesh(sassoGeo(k * 31 + 4, opz.leggero ? 3 : 5), roccia, l.length); m.frustumCulled = false; G.add(m); let c = null; if (P.sospese) { c = new THREE.InstancedMesh(K.grappolo(k * 17 + 3, { h: 1.5, r: 0.35, medi: 4, piccoli: 7, spess: 0.15 }).translate(0, 0.5, 0), K.cri, l.length); c.frustumCulled = false; G.add(c); } return [m, c]; });
  const posa = T => scogli.forEach(([m, c], k) => { dati[k].forEach(([x, z, s, f, h], i) => { M.position.set(x, LIV + (P.sospese ? 0.5 + h + Math.sin(T * 0.5 + f) * 0.16 : -s * 0.12), z); if (P.sospese) M.rotation.set(Math.sin(T * 0.3 + f) * 0.18 + (i % 4 ? 0 : 2.6), f + T * 0.06, Math.cos(T * 0.26 + f) * 0.18); else M.rotation.set((f % 1 - 0.5) * 0.5, f * 2, (f * 3 % 1 - 0.5) * 0.5); M.scale.setScalar(s); M.updateMatrix(); m.setMatrixAt(i, M.matrix); if (c) c.setMatrixAt(i, M.matrix); }); m.instanceMatrix.needsUpdate = true; if (c) c.instanceMatrix.needsUpdate = true; });
  posa(0); if (P.sospese) muovi.push(posa);

  // cascate: due sul fondo e una per lato, tra pilastri di pietra
  const getti = [], spruzzi = [];
  if (P.cascate) for (const [x, z, ry, w] of [[-2.75, -7.5, 0, 2.1], [2.75, -7.5, 0, 2.1], [-8.75, -1.55, Math.PI / 2, 1.8], [8.75, 1.75, -Math.PI / 2, 1.8]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g);
    add(new THREE.BoxGeometry(w + 1.1, 2.9, 1.1), muro, 0, 0.35, -0.35, g); for (const s of [-1, 1]) { const X = s * (w / 2 + 0.3); add(new THREE.CylinderGeometry(0.27, 0.32, 3.2, 8).rotateY(Math.PI / 8), roccia, X, 0.5, 0, g); add(tornio([[0.27, 0], [0.38, 0.04], [0.42, 0.12], [0.36, 0.2], [0.0001, 0.3]], 8), cappello, X, 2.08, 0, g); for (const y of [-0.5, 0.6, 1.7]) add(new THREE.TorusGeometry(0.3, 0.035, 6, 8).rotateX(Math.PI / 2), cappello, X, y, 0, g); add(new THREE.OctahedronGeometry(0.13), K.cri, X, 2.5, 0, g); }
    add(tornio([[0.0001, -0.02], [0.05, -0.02], [0.09, 0.03], [0.05, 0.08], [0.0001, 0.08]], 12).rotateZ(Math.PI / 2).scale(w * 9, 1, 1), cappello, w * 0.25, 1.86, 0.1, g);
    for (let i = 0; i < 9; i++) { const k = sassoGeo(i + 60, opz.leggero ? 2 : 3); add(k, roccia, (i / 8 - 0.5) * (w + 0.9), LIV + 0.02, 1.35 + (i % 2) * 0.45 + (i % 3) * 0.12, g).scale.setScalar(0.17 + (i * 7 % 5) * 0.05); }
    for (const [dx, dz, fo, ve] of [[0, 0, 1, 0.15], [0, 0.09, 0.93, 0.19]]) { const f = new THREE.PlaneGeometry(1, 1, 18, 30), p = f.attributes.position, uv = f.attributes.uv; for (let i = 0; i < p.count; i++) { const U = uv.getX(i), k = 1 - uv.getY(i), d = k < 0.2 ? -0.8 + k * 5 : 0.2 + (k - 0.2) * 1.55, y = k < 0.2 ? 1.93 : 1.93 - ((k - 0.2) / 0.8) ** 1.75 * (1.93 - LIV), on = (Math.sin(U * 21) * 0.05 + Math.sin(U * 9 + 1) * 0.07) * Math.min(1, k * 2.2); p.setXYZ(i, (U - 0.5) * w * fo * (1 + k * 0.12) + dx, y, d + on + dz); } add(f, new THREE.ShaderMaterial({ uniforms: uni({ vel: { value: ve } }), vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: CASC_F, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0, g); }
    const cs = Math.cos(ry), sn = Math.sin(ry), mo = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs]; for (const [lx, s, k] of [[-0.6, 1.9, 0.24], [0.5, 2.1, 0.24], [0, 2.8, 0.16]]) { const [X, Z] = mo(lx, 1.55); K.alone(G, X, LIV + 0.3, Z, s, k, P.c); }
    for (let i = 0; i < K.quante(110); i++) { const [X, Z] = mo((rnd() - 0.5) * w, 1.4 + rnd() * 0.2), vx = (rnd() - 0.5) * 1.5, vz = 0.2 + rnd() * 1.2; getti.push([X, LIV, Z, rnd(), (vx * cs + vz * sn) * 0.6, 0.8 + rnd() * 1.3, (-vx * sn + vz * cs) * 0.6, 0.6 + rnd() * 0.6]); }
    for (let i = 0; i < K.quante(26); i++) { const [X, Z] = mo((rnd() - 0.5) * w, 1.5), v = 0.25 + rnd() * 0.4; spruzzi.push([X, LIV + 0.1, Z, rnd(), v * sn, 0.35 + rnd() * 0.4, v * cs, 2.4 + rnd() * 1.6]); }
  }
  if (getti.length) { K.punti(G, getti, { tipo: 3, taglia: 0.055, grav: 5, b: P.b, c: '#f0fffb' }); K.punti(G, spruzzi, { tipo: 3, taglia: 0.75, forza: 0.07, b: P.c, c: '#ffffff' }); K.punti(G, K.sparse(60, LIV, LIV + 0.2, 91), { tipo: 0, forma: 4, taglia: 0.11, forza: 0.6, b: P.c, c: '#ffffff' }); }
  // crateri della Forgia: coni di crosta con la bocca di lava viva che sputa lapilli
  if (tema === 'brace' && !sobrio) { const boc = new THREE.ShaderMaterial({ uniforms: uni(), vertexShader: 'varying vec2 u; void main(){ u = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D n; uniform float T; uniform vec3 b, c; varying vec2 u; void main(){ float l = length(u) * 2., w = texture2D(n, u * .5 + T * .02).r, k = texture2D(n, u * 1.1 + w * .5 - T * .035).r; float f = smoothstep(.3, .68, k) ; vec3 o = mix(b * .7, c, f); o = mix(o, vec3(1., .96, .75), smoothstep(.62, .8, k)); gl_FragColor = vec4(o * (1.1 - l * .25), 1.); }' }); const fz = [], es = [], fumo = [];
    for (const [x, z, s] of [[-6.8, 4.5, 0.85], [7, -1.9, 0.9], [0.1, -5.9, 0.95], [-3.2, 5.7, 0.75], [3.1, 5.8, 0.85], [-9.8, 3, 1.2]]) {
      const g = tornio([[1.7, -0.12], [1.3, 0.2], [0.98, 0.6], [0.76, 0.96], [0.64, 1.06], [0.52, 1.02], [0.44, 0.84], [0.4, 0.6]], 46), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), an = Math.atan2(Z, X), mo = Math.max(0.1, Math.min(1, (Math.hypot(X, Z) - 0.4) * 2)), k = 1 + mo * (0.13 * Math.sin(an * 5 + Y * 4) + 0.07 * Math.sin(an * 11 + Y * 2) + 0.03 * Math.sin(an * 23)); p.setXYZ(i, X * k, Y * (1 + 0.12 * Math.sin(an * 3) + 0.05 * Math.sin(an * 7)), Z * k); } g.computeVertexNormals(); add(g, K.brucia || (K.brucia = K.mRoccia({ pietra: 'fondo', tinta: 1.8, sotto: fuso, kSotto: 2, crepe: 3, rilievo: 1.6, lati: THREE.DoubleSide })), x, LIV, z).scale.setScalar(s); add(new THREE.CircleGeometry(0.48 * s, 26).rotateX(-Math.PI / 2), boc, x, LIV + 0.78 * s, z);
      K.alone(G, x, LIV + 1.1 * s, z, 2.8 * s, 0.6, P.b); K.alone(G, x, LIV + 0.95 * s, z, 1.3 * s, 0.5, P.c); fz.push([x, LIV + 0.75 * s, z, 0.9 * s]); for (let i = 0; i < K.quante(56); i++) { const a = rnd() * 6.28, v = rnd() * 0.95; es.push([x, LIV + 0.85 * s, z, rnd(), Math.cos(a) * v, 2 + rnd() * 2.6, Math.sin(a) * v, 1.1 + rnd() * 0.7]); } for (let i = 0; i < K.quante(9); i++) fumo.push([x, LIV + 1.2 * s, z, rnd(), 0.18 + rnd() * 0.2, 0.55 + rnd() * 0.3, (rnd() - 0.5) * 0.2, 4 + rnd() * 2]);
    }
    K.fuochi(G, fz); K.punti(G, fumo, { tipo: 3, taglia: 1, copre: true, forza: 0.32, b: '#1c100c', c: '#4a2c20' }); K.punti(G, es, { tipo: 3, forma: 5, taglia: 0.13, grav: 5, b: '#ff5a10', c: '#ffe08a' }); K.punti(G, es.filter((_, i) => i % 2).map(v => [...v.slice(0, 3), v[3] * 0.77, ...v.slice(4)]), { tipo: 3, taglia: 0.075, grav: 5, b: '#ff5a10', c: '#ffd060' });
  }
  const tenda = (frag, w, h, x, y, z, ry = 0, rz = 0) => { const m = add(new THREE.PlaneGeometry(w, h, 40, 1), new THREE.ShaderMaterial({ uniforms: uni(), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'uniform float T; varying vec2 u; void main(){ u = uv; vec3 p = position; ONDA gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }'.replace('ONDA', P.aurora ? 'p.z += sin(p.x * .7 + T * .35) * .7 + sin(p.x * 1.9 - T * .5) * .2;' : ''), fragmentShader: frag }), x, y, z); m.rotation.set(P.aurora ? -0.75 : 0, ry, rz); m.renderOrder = 4; };
  if (P.nebbia) for (const [y, f] of (opz.leggero ? [[-0.55, 0.75], [0.4, 0.5]] : [[-0.6, 0.7], [-0.15, 0.55], [0.45, 0.5]]).map(([y, f]) => [y, f * { ossidiana: 0.62, ghiaccio: 0.42, foresta: 0.7 }[tema]])) { const m = add(new THREE.PlaneGeometry(27, 27).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: uni({ b: { value: C(P.nebbia) }, forza: { value: f } }), vertexShader: LAGO_V, fragmentShader: NEBBIA_F, transparent: true, depthWrite: false }), 0, y, 0); m.renderOrder = 3; }
  if (P.aurora) for (const [z, y, k] of [[-5.6, 1.1, 1], [-7.2, 2.1, 1.5], [-8.6, 3, 2.2]]) tenda(`uniform sampler2D n; uniform float T; uniform vec3 b, c; varying vec2 u; void main(){ float r = texture2D(n, vec2(u.x * 1.6 * ${k.toFixed(1)} + T * .012, .3)).r, s = texture2D(n, vec2(u.x * 9. - T * .03, .7)).r, h = texture2D(n, vec2(u.x * 3. + T * .02, .1)).r; float al = pow(1. - u.y, 1.2) * smoothstep(0., .1, u.y - h * .12) * smoothstep(.35, .7, r) * (.35 + 1.2 * s) * smoothstep(0., .15, u.x) * smoothstep(1., .85, u.x); gl_FragColor = vec4(mix(mix(vec3(.15, 1., .65), vec3(.2, .75, 1.), h), vec3(.6, .35, 1.), u.y * 1.3) * al * .7, 1.); }`, 21, 3.4, 0, y, z);
  const bosco = tema === 'foresta' ? foresta(G, { LIV, K, tenda, leggero: opz.leggero }) : null; if (bosco) muovi.push(bosco.anim);
  fondi(G);
  return { group: G, parti: K.parti, specchio: sp, anim(T) { muovi.forEach(f => f(T)); }, dispose() { if (sp) sp.dispose(); if (bosco) bosco.dispose(); butta(G); } };
}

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

/* ombre portate: una volta sola, le proiettano e le ricevono le cose ferme (l'accensione è in scena.js) */
const ombre = G => G && G.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial) { o.castShadow = !(o.geometry.type === 'PlaneGeometry' || o.geometry.type === 'CircleGeometry'); o.receiveShadow = true; } });

/* crea il terreno. modern: con le Zone Mostri Extra; U: punti di disegno per unità; effetti: ambiente acceso; specchi: riflessi veri (con Grafica Alta);
   sobrio: versione sgombra (Grafica enhanced spenta) (caselle lisce, attorno solo la materia del tema e l'architettura lontana) */
export function crea(tema, { modern = true, U = 240, effetti = true, leggero = false, specchi = true, sobrio = false } = {}) {
  const t = TEMI[tema], K = t.marmo ? null : creaKit(tema, t, { rumoreTex, leggero, sobrio }), chiuso = () => { if (K) K.dispose(); }; if (K) K.cri = K.mCristallo(CRISTALLI[tema]);
  if (tema === 'vetta') { const V = creaVetta({ arena, Lastra, rett, cuoci, fondi, rumoreTex, LAGO_V, TEMI, K }, { modern, U, effetti, leggero, sobrio }), via = V.dispose; ombre(V.group); V.dispose = () => { via(); chiuso(); }; return V; }
  const A = arena(tema, U, modern, K, sobrio), S = t.marmo || tema === 'foresta' ? null : scenario(tema, K, K.cri), B = effetti ? ambiente(tema, K, { leggero, specchi, sobrio }) : null, C = t.marmo ? tempio(t, sobrio) : S && { group: S.fermo, dispose() { butta(S.fermo); butta(S.vivo); } }, G = new THREE.Group();
  G.add(A.group); if (B) { if (S) B.group.add(S.vivo); G.add(B.group); } if (C) G.add(C.group);   // C: architettura ferma, resta anche con la Grafica Bassa
  ombre(G);
  return { group: G,
    /* T tempo, H altezza della tela in pixel, k quota di particelle (0 = grafica Bassa: ambiente spento; 1 = Alta: anche gli specchi) */
    anim(T, H, k) { const on = !!B && k > 0; if (K) { K.T.value = T; K.H.value = H; } if (B) { B.group.visible = on; if (B.specchio) B.specchio.accendi(on && k >= 1); } A.pavimento.visible = !on; A.anim(T); if (on) { for (const [g, n] of B.parti) g.setDrawRange(0, Math.round(n * k)); B.anim(T, H); if (S) S.anim(T); } },
    dispose() { A.dispose(); if (B) B.dispose(); if (C) C.dispose(); chiuso(); } };
}

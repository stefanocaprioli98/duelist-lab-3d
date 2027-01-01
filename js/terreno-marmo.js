/* ============================================================
   Duelist Lab 3D · TERRENO MARMO E ORO (terreno epico, lo chiama terreni.js)
   - Marmi veri: avorio e nero con le venature (disegnati dal codice, ripetibili ai bordi), ogni lastra presa da un punto diverso
   - Oro che riflette: un'immagine di luci di sala fa da riflesso su oro e marmo lucido (niente file da scaricare)
   - Campo: file dei Mostri in marmo avorio col sole, file delle Magie in marmo nero col rosone, tutto profilato d'oro
   - Tempio: colonne scanalate con capitello d'oro, travi, gradini, bracieri accesi, anfore, colonne cadute, monete
   - Attorno: pavimento a scacchi di marmo intarsiato d'oro, con la sabbia che lo copre a chiazze
   Le colonne e gli arredi sono pezzi ripetuti: ogni tipo è un disegno solo.
   ============================================================ */
const THREE = window.THREE, PI = Math.PI, TAU = PI * 2;
const ORO = '#d3a23c', LIV = -0.95;
const V2 = l => l.map(v => new THREE.Vector2(...v));
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
let sd = 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const ss = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/* ---------- marmi ---------- */
const S = 768;
let MARMI = null;
/* rumore morbido che si ripete ogni S pixel: n = quante celle per lato */
export function reticolo(n, r = rnd) {
  const g = Float32Array.from({ length: n * n }, () => r() * 2 - 1);
  return (x, y) => { const u = (x % 1 + 1) % 1 * n, v = (y % 1 + 1) % 1 * n, i = u | 0, j = v | 0; let f = u - i, h = v - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const a = i % n, b = (i + 1) % n, c = j % n * n, d = (j + 1) % n * n; return (g[c + a] * (1 - f) + g[c + b] * f) * (1 - h) + (g[d + a] * (1 - f) + g[d + b] * f) * h; };
}
function marmi() {
  if (MARMI) return MARMI;
  const fai = (seme, base, nube, vena, oro, kv, ko) => {
    sd = seme; const n3 = reticolo(3), n6 = reticolo(6), n13 = reticolo(13), n29 = reticolo(29), n70 = reticolo(70), m4 = reticolo(4), m9 = reticolo(9);
    const [c, g] = tela(S, S), im = g.createImageData(S, S), d = im.data;
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i += 4) {
      const u = x / S, v = y / S, w = n3(u, v) * 0.22 + n6(u, v) * 0.11 + n13(u, v) * 0.045 + n29(u, v) * 0.016, w2 = n6(v, u) * 0.12 + n13(v, u) * 0.06 + n29(v, u) * 0.022;
      const pres = ss(-0.35, 0.5, m4(u, v)), pres2 = ss(-0.1, 0.6, m9(u, v));   // le vene vanno e vengono
      // distanza dalle vene: grandi in diagonale, sottili che le incrociano
      const a = Math.abs(Math.sin((u + v * 2 + w * 1.5) * PI)), b = Math.abs(Math.sin((u * 3 - v + w2 * 2.4) * PI)), e = Math.abs(Math.sin((u * 2 + v * 5 + w * 2.6 + w2) * PI));
      const alone = (1 - ss(0, 0.42, a)) * (0.25 + 0.75 * pres), filo = (1 - ss(0.004, 0.035 + 0.05 * pres, a)) * (0.35 + 0.65 * pres), fine = (1 - ss(0.004, 0.035, b)) * pres2 * 0.75 + (1 - ss(0.004, 0.05, e)) * pres2 * pres * 0.6;
      const dor = (1 - ss(0.002, 0.03, Math.abs(a - 0.09))) * ss(0.45, 0.9, pres) + (1 - ss(0.002, 0.02, b)) * ss(0.75, 1, pres2) * 0.6;
      const nb = 0.5 + n6(u, v) * 0.35 + n13(u, v) * 0.2 + n70(u, v) * 0.05, kk = Math.min(1, (alone * 0.3 + filo * 0.75 + fine * 0.6) * kv), ok = Math.min(1, dor * ko);
      for (let q = 0; q < 3; q++) { let z = base[q] + (nube[q] - base[q]) * nb; z += (vena[q] - z) * kk; z += (oro[q] - z) * ok; d[i + q] = z; } d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  };
  MARMI = { avorio: fai(77, [138, 129, 112], [116, 107, 90], [68, 60, 54], [150, 104, 36], 0.95, 0.85), nero: fai(1234, [13, 12, 13], [24, 22, 23], [140, 126, 102], [214, 160, 62], 0.42, 0.95) };
  for (const k of ['avorio', 'nero']) { const t = MARMI[k + 'T'] = new THREE.CanvasTexture(MARMI[k]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  return MARMI;
}
/* colore del tema → marmo: ogni lastra ne prende un pezzo diverso, girato a caso (fisso = senza spostarlo, per le texture ripetute) */
export function tintaMarmo(g, t, col, fisso) {
  const c = col === t.lastra ? 'avorio' : col === t.fondo ? 'nero' : null; if (!c) return col;
  const p = g.createPattern(marmi()[c], 'repeat'); if (!fisso) p.setTransform(new DOMMatrix().translateSelf(rnd() * S, rnd() * S).rotateSelf((rnd() * 4 | 0) * 90 + (rnd() - 0.5) * 30)); return p;
}

/* ---------- riflessi: sala buia e calda con finestre alte ---------- */
let RIFL = null;
export function riflessi() {
  if (RIFL) return RIFL;
  const [c, g] = tela(512, 256), q = g.createLinearGradient(0, 0, 0, 256);
  for (const [k, v] of [[0, '#fff0cf'], [0.16, '#e2c087'], [0.32, '#a27a45'], [0.44, '#5d4325'], [0.5, '#a5763a'], [0.56, '#2a1c0e'], [1, '#0d0906']]) q.addColorStop(k, v); g.fillStyle = q; g.fillRect(0, 0, 512, 256);
  g.filter = 'blur(3px)'; for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(255,236,196,.95)' : 'rgba(255,214,140,.6)'; g.fillRect(i * 64 + 14, 40, i % 2 ? 30 : 16, 74); }
  g.filter = 'none'; RIFL = new THREE.CanvasTexture(c); RIFL.mapping = THREE.EquirectangularReflectionMapping; return RIFL;
}

/* ---------- il piano del campo ---------- */
export function campoMarmo(t, U, modern, { Lastra, rett, cerchio, otto, poli, cuoci, fascia, girata, PX, PZ, COL, ROW_M, ROW_S, SIDE_X, sobrio }) {
  const W = Math.round(PX * U), H = Math.round(PZ * U), L = new Lastra(W, H, U, t), X = x => W / 2 + x * U, Z = z => H / 2 + z * U; sd = 91;
  L.h.fillStyle = 'rgb(62,62,62)'; L.h.fillRect(0, 0, W, H); L.a.fillStyle = '#0b0a0c'; L.a.fillRect(0, 0, W, H);
  /* intarsio d'oro lungo una linea, a filo della pietra col bordo appena rialzato */
  const filo = (p, lw, k = 1) => { L.incidi(p, lw * 1.9, 45); L.incidi(p, lw, 175); L.incidi(p, lw * 0.45, 205); const g = L.a; g.save(); g.globalAlpha = k; g.strokeStyle = ORO; g.lineWidth = lw; g.lineJoin = 'miter'; p(g, 0); g.stroke(); g.restore(); };
  const oro = (p, b = 4, h0 = 70, h1 = 205) => L.smusso(p, h0, h1, b, ORO);
  const linea = (x0, y0, x1, y1) => g => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); };
  /* riquadro con gli angoli scavati a quarto di cerchio */
  const scavo = (x, y, w, h, r) => (g, i) => { const a = w / 2 - i, b = h / 2 - i, q = r; g.beginPath(); g.moveTo(x - a + q, y - b); g.lineTo(x + a - q, y - b); g.arc(x + a, y - b, q, PI, PI / 2, true); g.lineTo(x + a, y + b - q); g.arc(x + a, y + b, q, -PI / 2, -PI, true); g.lineTo(x - a + q, y + b); g.arc(x - a, y + b, q, 0, -PI / 2, true); g.lineTo(x - a, y - b + q); g.arc(x - a, y - b, q, PI / 2, 0, true); g.closePath(); };
  const petalo = (x, y, a, r0, r1, l) => (g, i) => { const c = Math.cos(a), s = Math.sin(a), P = (r, w) => [x + c * r - s * w, y + s * r + c * w], q = Math.max(0.3, l - i), m = r0 + (r1 - r0) * 0.42; g.beginPath(); g.moveTo(...P(r0 + i, 0)); g.quadraticCurveTo(...P(m, q * 1.5), ...P(r1 - i * 2, 0)); g.quadraticCurveTo(...P(m, -q * 1.5), ...P(r0 + i, 0)); g.closePath(); };
  const fiamma = (x, y, a, r0, r1, l) => (g, i) => { const c = Math.cos(a), s = Math.sin(a), P = (r, w) => [x + c * r - s * w, y + s * r + c * w], d = r1 - r0, q = Math.max(0.3, l - i); g.beginPath(); g.moveTo(...P(r0, -q)); g.bezierCurveTo(...P(r0 + d * 0.4, -q * 2.1), ...P(r0 + d * 0.6, q * 0.5), ...P(r1 - i, 0)); g.bezierCurveTo(...P(r0 + d * 0.65, q * 2), ...P(r0 + d * 0.35, q * 0.1), ...P(r0, q)); g.closePath(); };
  /* sole: disco con l'anello, raggi dritti e a fiamma che si alternano, puntini in giro */
  const sole = (x, y, u, n = 16) => {
    for (let i = 0; i < n; i++) { const a = i / n * TAU - PI / 2; oro(i % 2 ? fiamma(x, y, a, 0.165 * u, 0.315 * u, 0.021 * u) : petalo(x, y, a, 0.16 * u, 0.385 * u, 0.026 * u), 3); if (i % 2) oro(cerchio(x + Math.cos(a) * 0.355 * u, y + Math.sin(a) * 0.355 * u, 0.011 * u), 2); }
    L.smusso(cerchio(x, y, 0.148 * u), 70, 60, 1, t.fondo); filo(cerchio(x, y, 0.145 * u), 0.014 * u); oro(cerchio(x, y, 0.112 * u), Math.max(5, 0.05 * u), 60, 225); L.incidi(cerchio(x, y, 0.07 * u), 0.01 * u, 120); L.luce(cerchio(x, y, 0.118 * u), 0.3, 2);
  };
  /* rosone delle Magie: otto petali, otto punte, anello */
  const rosone = (x, y, u) => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; oro(petalo(x, y, a + PI / 8, 0.09 * u, 0.225 * u, 0.017 * u), 2); L.incidi(petalo(x, y, a, 0.07 * u, 0.27 * u, 0.05 * u), 0.03 * u, 60); filo(petalo(x, y, a, 0.07 * u, 0.27 * u, 0.05 * u), 0.011 * u); } filo(cerchio(x, y, 0.3 * u), 0.012 * u); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; oro(cerchio(x + Math.cos(a) * 0.328 * u, y + Math.sin(a) * 0.328 * u, 0.0075 * u), 2); } oro(cerchio(x, y, 0.055 * u), 0.03 * u, 60, 225); };
  /* cornice comune: oro, filetto di onice, oro sottile */
  const telaio = (forma, x, y, w, h) => { oro(forma(x, y, w, h), 6, 40, 200); L.smusso(forma(x, y, w - 0.05 * U, h - 0.05 * U), 200, 70, 4, '#0b0a0c'); oro(forma(x, y, w - 0.105 * U, h - 0.105 * U), 3, 70, 185); };
  const quadro = (x, y, w, h) => rett(x, y, w, h, 5);
  const lastra = (x, y, w, h, col, r = 0.1) => {
    telaio(quadro, x, y, w, h); L.smusso(rett(x, y, w - 0.135 * U, h - 0.135 * U, 2), 185, 60, 3, '#0b0a0c');
    L.smusso(scavo(x, y, w - 0.15 * U, h - 0.15 * U, r * U), 60, 118, 5, col);
    const k = [w / 2 - 0.108 * U, h / 2 - 0.108 * U]; for (const a of [-1, 1]) for (const b of [-1, 1]) oro(cerchio(x + a * k[0], y + b * k[1], 0.026 * U), 5, 60, 230);
    filo(scavo(x, y, w - 0.25 * U, h - 0.25 * U, r * U), 0.011 * U);
  };
  const scritta = (s, x, y, lato, scura, px = 0.1) => { L.a.font = L.h.font = L.e.font = `700 ${px * U}px Cinzel,serif`; girata(L, x, y, lato < 0 ? PI : 0, () => { for (const [g, c] of [[L.a, scura ? '#3d2a0c' : '#e9bd58'], [L.h, 'rgb(70,70,70)'], [L.e, scura ? '#000' : 'rgba(150,112,40,.55)']]) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, 0, 0); } }); };

  // fondo: lastroni di marmo nero, giunti sottili d'oro
  for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) L.smusso(rett((c + 0.5) * W / 8, (r + 0.5) * H / 6, W / 8 - 2, H / 6 - 2, 2), 70, 92, 2, t.fondo);
  // fianchi: fregio di palmette fra due fili, con tre rosoni
  for (const s of [-1, 1]) {
    girata(L, X(s * 3.97), Z(0), s * PI / 2, () => fascia(L, 'avorio', -2.72 * U, 2.72 * U, 0, U * 0.24));
    for (const z of [-2.92, 0, 2.92]) { const x = X(s * 3.97), y = Z(z); oro(cerchio(x, y, 0.18 * U), 6, 40, 200); L.smusso(cerchio(x, y, 0.15 * U), 200, 70, 4, t.fondo); for (let i = 0; i < 12; i++) oro(petalo(x, y, i / 12 * TAU, 0.05 * U, 0.14 * U, 0.017 * U), 3); oro(cerchio(x, y, 0.045 * U), 7, 60, 235); }
  }
  // riga di mezzo: asta d'oro, losanghe e fregi
  const bx = modern ? 1.8 : 0.64;
  for (const s of [-1, 1]) {
    const a = X(s * bx), b = X(s * 2.92); oro(rett((a + b) / 2, Z(0), Math.abs(b - a), 0.05 * U, 2), 4, 60, 200);
    for (const z of [-0.33, 0.33]) fascia(L, 'avorio', Math.min(a, b) + 0.05 * U, Math.max(a, b) - 0.05 * U, Z(z), U * 0.26);
    for (let i = 0, n = modern ? 3 : 5; i < n; i++) { const x = a + (b - a) * (i + 0.5) / n, k = r => (g, q) => { const e = r * U - q; poli([[x, Z(0) - e], [x + e * 1.5, Z(0)], [x, Z(0) + e], [x - e * 1.5, Z(0)]])(g); }; oro(k(0.075), 4, 50, 200); L.smusso(k(0.045), 200, 110, 3, t.lastra); }
  }

  const w = 1.13 * U, h = 1.12 * U, pw = 0.8 * U, ph = 1.09 * U;
  const pozzo = (cx, cz, lato, nome) => {
    const x = X(cx), y = Z(cz), c = 0.17 * U; telaio((a, b, m, n) => otto(a, b, m, n, c), x, y, pw, ph);
    L.smusso(otto(x, y, pw - 0.13 * U, ph - 0.13 * U, c * 0.85), 185, 22, 8, '#050406'); filo(otto(x, y, pw - 0.24 * U, ph - 0.24 * U, c * 0.75), 0.008 * U, 0.7);
    for (const v of [-1, 1]) for (let i = 0; i < 5; i++) oro(petalo(x, y + v * 0.2 * U, v * PI / 2 + (i - 2) * 0.5, 0.02 * U, (0.13 - Math.abs(i - 2) * 0.018) * U, 0.012 * U), 2, 30, 120);
    L.luce(otto(x, y, pw - 0.13 * U, ph - 0.13 * U, c * 0.85), 0.3, 2); scritta(nome, x, y, lato, false, 0.092);
  };
  const vassoio = (cx, cz, lato, nome) => { const x = X(cx), y = Z(cz); lastra(x, y, pw, ph, t.lastra, 0.085); for (const v of [-1, 1]) { filo(linea(x - 0.16 * U, y + v * 0.11 * U, x + 0.16 * U, y + v * 0.11 * U), 0.007 * U); for (let i = 0; i < 5; i++) oro(petalo(x, y + v * 0.15 * U, v * PI / 2 + (i - 2) * 0.55, 0.015 * U, (0.13 - Math.abs(i - 2) * 0.02) * U, 0.013 * U), 2); } scritta(nome, x, y, lato, true); };
  for (const s of [1, -1]) {
    for (let i = 0; i < 5; i++) { lastra(X(COL(i)), Z(s * ROW_M), w, h, t.lastra); if (!sobrio) sole(X(COL(i)), Z(s * ROW_M), U); lastra(X(COL(i)), Z(s * ROW_S), w, h, t.fondo); if (!sobrio) rosone(X(COL(i)), Z(s * ROW_S), U); }
    vassoio(-SIDE_X * s, s * ROW_M, s, 'Terreno'); vassoio(-SIDE_X * s, s * ROW_S, s, 'Extra'); vassoio(SIDE_X * s, s * ROW_S, s, 'Deck');
    pozzo(SIDE_X * s, s * ROW_M, s, 'Cimitero'); pozzo(SIDE_X * s, 0, s, 'Bandite');
  }
  // Zone Mostri Extra (solo regole moderne): marmo avorio con un anello di alloro
  if (modern) for (const i of [1, 3]) { const x = X(COL(i)), y = Z(0); lastra(x, y, w, h, t.lastra); filo(cerchio(x, y, 0.29 * U), 0.012 * U); for (let k = 0; k < 28; k++) { const a = k / 28 * TAU, v = k % 2 ? 1 : -1; oro(petalo(x + Math.cos(a) * 0.29 * U, y + Math.sin(a) * 0.29 * U, a + PI / 2 - v * 0.6, 0, 0.085 * U, 0.013 * U), 2); } L.luce(cerchio(x, y, 0.29 * U), 0.22, 2); }

  // medaglione: corona di raggi, anello nero con le perle, disco avorio col sole grande
  const cx = X(0), cy = Z(0); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; oro(petalo(cx, cy, a, 0.46 * U, (i % 2 ? 0.55 : 0.6) * U, 0.018 * U), 3); }
  oro(cerchio(cx, cy, 0.52 * U), 7, 40, 205); L.smusso(cerchio(cx, cy, 0.485 * U), 205, 80, 4, t.fondo); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; oro(cerchio(cx + Math.cos(a) * 0.45 * U, cy + Math.sin(a) * 0.45 * U, 0.014 * U), 3, 80, 220); }
  oro(cerchio(cx, cy, 0.418 * U), 4, 70, 200); L.smusso(cerchio(cx, cy, 0.395 * U), 200, 112, 4, t.lastra); sole(cx, cy, U * 0.98, 24); L.luce(cerchio(cx, cy, 0.41 * U), 0.4, 3);
  return cuoci(L, 3);
}

/* ---------- colonne, piedistalli e arredi ---------- */
/* fusto alto 1 con n scanalature; pieno = terzo basso a bastoncini d'oro (geometria a parte) */
export function fusto(n, y0, y1, r0, r1, dentro = 0.085, righe = 6) {
  const N = n * 6, P = [], T = [], I = [];
  for (let j = 0; j <= righe; j++) { const k = j / righe, y = y0 + (y1 - y0) * k, R = r0 + (r1 - r0) * k ** 1.6; for (let i = 0; i <= N; i++) { const a = i / N * TAU, f = i % 6 / 6, c = f < 0.12 || f > 0.88 ? 0 : Math.sin((f - 0.12) / 0.76 * PI) ** 0.75, r = R * (1 - dentro * c); P.push(Math.cos(a) * r, y, Math.sin(a) * r); T.push(i / N * 2, y * 1.6); } }
  for (let j = 0; j < righe; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/* foglia d'acanto: striscia che sale e si piega in fuori */
export function foglia(h, l, piega, nx = 4, ny = 7) {
  const g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + 0.5, w = l * (1 - v ** 3 * 0.75) * (1 + 0.18 * Math.sin(v * 17)); p.setXYZ(i, u * w / 2, v * h - Math.max(0, v - 0.7) * h * 0.9, piega * v ** 2.6 + 0.02 * (1 - u * u) - Math.abs(u) * 0.012); } g.computeVertexNormals(); return g;
}
/* unisce pezzi in una geometria sola: [geo, matrice] */
export function unisci(l) {
  const gg = l.map(([g, m]) => { const q = g.index ? g.toNonIndexed() : g.clone(); if (m) q.applyMatrix4(m); g.dispose(); return q; }), out = new THREE.BufferGeometry();
  for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(gg.reduce((s, g) => s + g.attributes.position.count * n, 0)); let i = 0; for (const g of gg) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, n)); } gg.forEach(g => g.dispose()); return out;
}
const O = new THREE.Object3D(); export const mat = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz, 'YXZ'); O.scale.setScalar(s); O.updateMatrix(); return O.matrix.clone(); };

const materiali = t => {
  const e = { envMap: riflessi() }; return {
    avorio: new THREE.MeshStandardMaterial({ ...e, map: marmi().avorioT, roughness: 0.52, metalness: 0, envMapIntensity: 0.3 }),
    nero: new THREE.MeshStandardMaterial({ ...e, map: marmi().neroT, roughness: 0.18, metalness: 0, envMapIntensity: 0.7 }),
    oro: new THREE.MeshStandardMaterial({ ...e, color: ORO, roughness: 0.28, metalness: 0.85, envMapIntensity: 1.25, emissive: '#3a2405', emissiveIntensity: 0.5, side: THREE.DoubleSide }),
    brace: new THREE.MeshBasicMaterial({ color: '#ffb347' }) };
};
export const spargi = (G, geo, m, l) => { const q = new THREE.InstancedMesh(geo, m, l.length); l.forEach((v, i) => q.setMatrixAt(i, v)); q.frustumCulled = false; G.add(q); return q; };

/* colonne: [x, z, altezza del fusto, scala, braciere in cima] */
const COLONNE = [[-7.5, -3.5, 2.5, 1, 1], [7.5, -3.5, 2.5, 1, 1], [-7.9, 3.5, 2, 1, 1], [7.9, 3.5, 2, 1, 1],
  [-5.3, -6.5, 2.7, 0.9], [-2.7, -6.5, 2.7, 0.9], [2.7, -6.5, 2.7, 0.9], [5.3, -6.5, 2.7, 0.9], [-9.9, -1, 2.7, 0.9], [-9.9, 1.6, 2.7, 0.9], [9.9, -1.4, 2.7, 0.9], [9.9, 1.2, 2.7, 0.9]];
const BRACIERI = [[-6.45, -2.1, 0.8], [6.5, -2.4, 0.8], [-6.7, 3.1, 0.8], [6.45, 2.5, 0.8]];
/* fuochi: [x, y, z, grandezza] — li accende l'ambiente */
const FUOCHI = [...COLONNE.filter(c => c[4]).map(([x, z, h]) => [x, LIV + 0.5 + h + 0.98, z, 1.25]), ...BRACIERI.map(([x, z, s]) => [x, LIV + 1.13 * s, z, 0.85])];

/* architettura ferma: resta anche con la Grafica Bassa e nei colpi finali */
export function tempio(t, sobrio = false) {
  const G = new THREE.Group(), M = materiali(t), lathe = (l, n = 32) => new THREE.LatheGeometry(V2(l), n);
  const qui = (f = () => true) => COLONNE.filter(f), base = ([x, z, , s]) => mat(x, LIV, z, 0, 0, 0, s);
  // base: due plinti, toro, gola e toro
  spargi(G, unisci([[new THREE.BoxGeometry(1.42, 0.16, 1.42), mat(0, 0.08)], [new THREE.BoxGeometry(1.2, 0.14, 1.2), mat(0, 0.24)], [lathe([[0.56, 0.31], [0.6, 0.35], [0.6, 0.4], [0.56, 0.44], [0.5, 0.45]])]]), M.avorio, COLONNE.map(base));
  spargi(G, unisci([[new THREE.BoxGeometry(1.45, 0.035, 1.45), mat(0, 0.165)], [new THREE.BoxGeometry(1.23, 0.03, 1.23), mat(0, 0.31)], [lathe([[0.47, 0.44], [0.52, 0.45], [0.535, 0.48], [0.52, 0.51], [0.46, 0.52]])]]), M.oro, COLONNE.map(base));
  // fusto: terzo basso rivestito d'oro a bastoncini, sopra marmo scanalato
  const alto = ([x, z, h, s]) => { O.position.set(x, LIV + 0.5 * s, z); O.rotation.set(0, 0, 0); O.scale.set(s, h, s); O.updateMatrix(); return O.matrix.clone(); };
  spargi(G, fusto(20, 0.24, 1, 0.425, 0.355, 0.13), M.avorio, COLONNE.map(alto)); spargi(G, fusto(20, 0, 0.24, 0.44, 0.432, -0.06, 1), M.oro, COLONNE.map(alto));
  spargi(G, lathe([[0.42, -0.05], [0.48, -0.035], [0.49, 0], [0.48, 0.035], [0.42, 0.05]]), M.oro, COLONNE.map(([x, z, h, s]) => mat(x, LIV + 0.5 * s + h * 0.24, z, 0, 0, 0, s)));
  // capitello corinzio: collarino, campana, due giri di foglie, volute e abaco
  const cima = ([x, z, h, s]) => mat(x, LIV + 0.5 * s + h, z, 0, 0, 0, s), foglie = [[lathe([[0.36, -0.06], [0.41, -0.04], [0.41, 0], [0.36, 0.02]])]];
  for (const [n, y, h, l, p, r, f] of [[8, 0, 0.27, 0.24, 0.17, 0.34, 0], [8, 0.08, 0.4, 0.22, 0.2, 0.35, PI / 8]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + f; foglie.push([foglia(h, l, p), mat(Math.sin(a) * r, y, Math.cos(a) * r, 0, a)]); }
  for (let i = 0; i < 4; i++) { const pt = []; for (let k = 0; k <= 22; k++) { const u = k / 22, b = u * PI * 3, r = 0.1 * (1 - u * 0.75); pt.push(new THREE.Vector3(0, 0.36 + Math.cos(b) * r, 0.52 + Math.sin(b) * r)); } pt.unshift(new THREE.Vector3(0, 0.15, 0.36)); foglie.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt), 30, 0.026, 5), mat(0, 0, 0, 0, PI / 4 + i * PI / 2)]); }
  spargi(G, unisci(foglie), M.oro, COLONNE.map(cima)); spargi(G, lathe([[0.355, 0], [0.36, 0.2], [0.42, 0.38], [0.48, 0.46], [0.0001, 0.46]], 24), M.avorio, COLONNE.map(cima));
  const aba = new THREE.Shape(), q = 0.6; aba.moveTo(-q, -q + 0.09); aba.lineTo(-q + 0.09, -q); aba.quadraticCurveTo(0, -q + 0.22, q - 0.09, -q); aba.lineTo(q, -q + 0.09); aba.quadraticCurveTo(q - 0.22, 0, q, q - 0.09); aba.lineTo(q - 0.09, q); aba.quadraticCurveTo(0, q - 0.22, -q + 0.09, q); aba.lineTo(-q, q - 0.09); aba.quadraticCurveTo(-q + 0.22, 0, -q, -q + 0.09);
  const lastrina = (d, y) => new THREE.ExtrudeGeometry(aba, { depth: d, bevelSize: 0.015, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 8 }).rotateX(-PI / 2).translate(0, y, 0);
  spargi(G, lastrina(0.09, 0.47), M.avorio, COLONNE.map(cima)); spargi(G, lastrina(0.025, 0.57), M.oro, COLONNE.map(cima));
  // travi sulle coppie di colonne, col fregio d'oro
  const trave = (x, z, l, ry) => { const y = LIV + 0.45 + 2.7 + 0.62 * 0.9, B = (w, h, d, dy) => [new THREE.BoxGeometry(w, h, d), mat(x, y + dy, z, 0, ry)]; const dent = []; for (let i = 0, n = l / 0.16 | 0; i < n; i++) for (const s of [-1, 1]) { const u = (i + 0.5) / n * l - l / 2, v = s * 0.46; dent.push([new THREE.BoxGeometry(0.08, 0.09, 0.08), mat(x + Math.cos(ry) * u + Math.sin(ry) * v, y + 0.47, z - Math.sin(ry) * u + Math.cos(ry) * v, 0, ry)]); } return { a: [B(l, 0.22, 0.8, 0.11), B(l + 0.24, 0.12, 1.12, 0.57)], n: [B(l - 0.02, 0.2, 0.78, 0.33)], o: [B(l + 0.03, 0.035, 0.84, 0.235), B(l + 0.27, 0.03, 1.15, 0.64), ...dent] }; };
  const tr = [trave(-4, -6.5, 3.7, 0), trave(4, -6.5, 3.7, 0), trave(-9.9, 0.3, 3.7, PI / 2), trave(9.9, -0.1, 3.7, PI / 2)]; for (const [k, m] of [['a', M.avorio], ['n', M.nero], ['o', M.oro]]) G.add(new THREE.Mesh(unisci(tr.flatMap(v => v[k])), m));
  // coppe del fuoco: sulle colonne e su treppiedi a terra
  const coppa = lathe([[0.0001, 0.08], [0.1, 0.08], [0.16, 0], [0.18, 0], [0.1, 0.1], [0.12, 0.15], [0.34, 0.25], [0.43, 0.37], [0.46, 0.38], [0.42, 0.4], [0.32, 0.31], [0.0001, 0.28]], 28);
  spargi(G, coppa, M.oro, [...qui(c => c[4]).map(([x, z, h]) => mat(x, LIV + 1.09 + h, z)), ...BRACIERI.map(([x, z, s]) => mat(x, LIV + 0.72 * s, z, 0, 0, 0, s))]);
  spargi(G, new THREE.CircleGeometry(0.36, 20).rotateX(-PI / 2), M.brace, [...qui(c => c[4]).map(([x, z, h]) => mat(x, LIV + 1.09 + h + 0.345, z)), ...BRACIERI.map(([x, z, s]) => mat(x, LIV + 1.065 * s, z, 0, 0, 0, s))]);
  spargi(G, unisci([[lathe([[0.36, 0], [0.36, 0.1], [0.3, 0.12], [0.3, 0.2], [0.0001, 0.2]], 8)], [fusto(12, 0.2, 0.7, 0.17, 0.13, 0.12, 2)]]), M.avorio, BRACIERI.map(([x, z, s]) => mat(x, LIV, z, 0, 0, 0, s)));
  spargi(G, unisci([[lathe([[0.31, 0.1], [0.38, 0.11], [0.38, 0.135], [0.31, 0.14]], 8)], [lathe([[0.16, 0.2], [0.22, 0.22], [0.22, 0.25], [0.16, 0.27]], 20)], [lathe([[0.12, 0.66], [0.18, 0.68], [0.18, 0.71], [0.12, 0.73]], 20)]]), M.oro, BRACIERI.map(([x, z, s]) => mat(x, LIV, z, 0, 0, 0, s)));
  if (!sobrio) {   // telefoni: niente colonne cadute, anfore e monete
  // colonne cadute, mezze nella sabbia, e rocchi spezzati
  const caduti = [[-8.9, 5.5, 2.3, 0.7, 0.15], [9, 5.9, 2, -0.8, 0.12], [8.7, -5.6, 1.8, 0.5, 0.15]], pezzo = unisci([[fusto(20, 0, 1, 0.42, 0.39, 0.085, 1)], [new THREE.CircleGeometry(0.4, 40).rotateX(-PI / 2), mat(0, 0.999)], [new THREE.CircleGeometry(0.42, 40).rotateX(PI / 2), mat(0, 0.001)]]);
  spargi(G, pezzo, M.avorio, [...caduti.map(([x, z, l, a, y]) => { O.position.set(x, LIV + y, z); O.rotation.set(0, a, PI / 2 - 0.05, 'YXZ'); O.scale.set(1, l, 1); O.updateMatrix(); return O.matrix.clone(); }), ...[[-6.9, 5.3, 0.5, 0.1], [7.1, 5.2, 0.35, -0.12], [-8.6, -5.7, 0.6, 0.08]].map(([x, z, h, r]) => { O.position.set(x, LIV - 0.03, z); O.rotation.set(r, 0, r); O.scale.set(1, h, 1); O.updateMatrix(); return O.matrix.clone(); })]);
  // anfore d'oro e di onice, monete sparse attorno
  const anf = lathe([[0.0001, 0], [0.12, 0], [0.13, 0.03], [0.07, 0.07], [0.17, 0.2], [0.23, 0.36], [0.21, 0.5], [0.11, 0.6], [0.08, 0.68], [0.09, 0.74], [0.14, 0.77], [0.13, 0.79], [0.08, 0.78], [0.0001, 0.72]], 26), manici = [-1, 1].map(s => [new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.09, 0.72], [0.22, 0.72], [0.27, 0.6], [0.2, 0.48]].map(([a, b]) => new THREE.Vector3(a * s, b, 0))), 12, 0.018, 6)]);
  const VASI = [[-6.55, -3.9, 1, 0], [-6.15, -3.45, 0.75, 1], [6.5, -3.95, 1, 1], [6.95, -4.6, 0.8, 0], [-6.9, 4.35, 0.9, 1], [6.85, 4.2, 1, 0], [7.3, 4.6, 0.7, 1], [-1.2, -5.7, 0.9, 0], [1.25, -5.65, 0.9, 0]], posa = ([x, z, s]) => mat(x, LIV - 0.02, z, 0, x * 3, 0, s);
  spargi(G, anf, M.oro, VASI.filter(v => !v[3]).map(posa)); spargi(G, anf.clone(), M.nero, VASI.filter(v => v[3]).map(posa)); spargi(G, unisci([...manici, [lathe([[0.2, 0.44], [0.232, 0.45], [0.232, 0.47], [0.2, 0.48]], 26)], [lathe([[0.11, 0.765], [0.15, 0.77], [0.15, 0.785], [0.11, 0.8]], 26)]]), M.oro, VASI.map(posa));
  sd = 5; const mon = []; for (const [x, z, s] of VASI) for (let i = 0; i < 16; i++) { const a = rnd() * TAU, r = (0.2 + rnd() ** 1.5 * 0.55) * s; mon.push(mat(x + Math.cos(a) * r, LIV + 0.012 + (0.75 - r) * 0.05 * rnd(), z + Math.sin(a) * r, (rnd() - 0.5) * 0.5, rnd() * 6, (rnd() - 0.5) * 0.5)); } spargi(G, new THREE.CylinderGeometry(0.055, 0.055, 0.014, 14), M.oro, mon);
  }
  // piramidi lontane di marmo, con la punta d'oro
  const pir = [[-3.4, -11.5, 2.6], [3.6, -12.5, 3.2], [-13.6, -4, 2.4], [14, -3.4, 2.6]].map(([x, z, s]) => mat(x, LIV + s * 0.55, z, 0, PI / 4, 0, s)); const pg = new THREE.CylinderGeometry(0.22, 1, 0.98, 4).toNonIndexed(); pg.computeVertexNormals(); spargi(G, pg, M.avorio, pir); spargi(G, new THREE.ConeGeometry(0.22, 0.27, 4).translate(0, 0.625, 0), M.oro, pir);
  // gradini attorno all'arena: marmo col filo d'oro (nei colpi finali spariscono quando il campo si rompe)
  const metti = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); G.add(o); return o; };
  const passo = (dx, dz, y0, y1, m, k = 0) => { const s = new THREE.Shape(), a = z => 4.62 + dx + 0.42 * (1 - (z / 3.4) ** 2), Zs = 3.42 + dz; for (let v = 1; v >= -1; v -= 2) for (let i = 0; i <= 16; i++) { const z = v * (-Zs + i / 16 * 2 * Zs), x = v * a(z * 3.42 / Zs); i || v < 0 ? s.lineTo(x, z) : s.moveTo(x, z); } const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(-PI / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.42, uv.getY(i) * 0.42); const o = metti(g, m, 0, y0, 0); o.userData.vivo = o.userData.zoccolo = true; };
  passo(0, 0, -1.2, -0.45, M.nero); passo(0.4, 0.4, -1.1, -0.69, M.avorio); passo(0.425, 0.425, -0.72, -0.695, M.oro); passo(0.72, 0.72, -1.1, -0.83, M.avorio); passo(0.745, 0.745, -0.86, -0.835, M.oro);
  for (const [x, z] of [[-5.72, 0.9], [5.72, -0.1]]) for (const [r, y0, y1, m] of [[1, -1.1, -0.53, M.nero], [1.22, -1.1, -0.7, M.avorio], [1.245, -0.73, -0.705, M.oro]]) { const o = metti(new THREE.CylinderGeometry(r, r, y1 - y0, 48), m, x, (y0 + y1) / 2, z); o.userData.vivo = o.userData.zoccolo = true; }
  return { group: G, dispose() { G.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); }); for (const k in M) M[k].dispose(); } };
}

/* piedistallo ai lati del campo: tamburo scanalato, anelli d'oro, piano di onice col sole; sopra, la piramide sospesa fra due cerchi che girano */
export function piedistallo(g, { add, t, mPietra, mMet, mLuce, mNero, anim, alone, Lastra, rett, cerchio, cuoci, std }, cache) {
  const giro = (l, n = 48) => new THREE.LatheGeometry(V2(l), n);
  add(giro([[1.2, 0], [1.2, 0.07], [1.12, 0.1]]), mPietra, 0, 0, 0, g); add(giro([[1.0, 0.09], [1.12, 0.09], [1.15, 0.115], [1.12, 0.14], [1.0, 0.145]]), mMet, 0, 0, 0, g);
  add(fusto(36, 0.13, 0.36, 1, 0.96, 0.045, 1), mPietra, 0, 0, 0, g); add(giro([[0.94, 0.35], [1.06, 0.355], [1.1, 0.39], [1.09, 0.44], [1.02, 0.47], [0.9, 0.472]]), mMet, 0, 0, 0, g);
  if (!cache.disco) {   // piano di marmo nero col sole intarsiato
    const D = 512, L = new Lastra(D, D, 240, t), c = D / 2; L.h.fillStyle = 'rgb(90,90,90)'; L.h.fillRect(0, 0, D, D); L.a.fillStyle = L.tinta(t.fondo); L.a.fillRect(0, 0, D, D);
    const anello = (r, w) => { L.incidi(cerchio(c, c, r), w * 1.7, 50); L.incidi(cerchio(c, c, r), w, 190); L.a.strokeStyle = ORO; L.a.lineWidth = w; cerchio(c, c, r)(L.a, 0); L.a.stroke(); };
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r1 = i % 2 ? 165 : 205, p = (G, k) => { const w = 0.055 - k * 0.006; G.beginPath(); G.moveTo(c + Math.cos(a - w) * 105, c + Math.sin(a - w) * 105); G.lineTo(c + Math.cos(a) * (r1 - k), c + Math.sin(a) * (r1 - k)); G.lineTo(c + Math.cos(a + w) * 105, c + Math.sin(a + w) * 105); G.closePath(); }; L.smusso(p, 60, 200, 4, ORO); }
    anello(228, 7); anello(215, 3); anello(96, 6); L.smusso(cerchio(c, c, 84), 90, 150, 14, ORO); anello(52, 4); cache.disco = std({ ...cuoci(L, 3), emissive: 0 });
  }
  add(new THREE.CircleGeometry(0.93, 48).rotateX(-PI / 2), cache.disco, 0, 0.474, 0, g);
  const p = new THREE.Group(); p.userData.vivo = true; g.add(p); const oro = cache.oro || (cache.oro = mMet.clone()); oro.flatShading = true;
  const cono = (a, b, h, y) => [new THREE.CylinderGeometry(a, b, h, 4), mat(0, y)];
  add(unisci([cono(0.2, 0.5, 0.42, 0)]), oro, 0, 0, 0, p); add(unisci([-0.12, 0, 0.12].map(y => cono(0.365 - y * 0.714, 0.372 - y * 0.714, 0.014, y))), mNero, 0, 0, 0, p); add(new THREE.CylinderGeometry(0.15, 0.18, 0.05, 4), mLuce, 0, 0.235, 0, p); const pu = add(new THREE.ConeGeometry(0.17, 0.24, 4), oro, 0, 0.4, 0, p);
  const c1 = add(unisci([[new THREE.TorusGeometry(0.72, 0.022, 8, 72)], ...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return [new THREE.SphereGeometry(i % 3 ? 0.024 : 0.042, 10, 8), mat(Math.cos(a) * 0.72, Math.sin(a) * 0.72)]; })]), mMet, 0, 0.05, 0, p), c2 = add(new THREE.TorusGeometry(0.62, 0.016, 8, 64), mMet, 0, 0.05, 0, p);
  alone(0, 0.3, 0, 1.3, 0.3, p);
  anim.push(T => { p.position.y = 1.3 + Math.sin(T * 1.1) * 0.05; p.rotation.y = T * 0.3; pu.position.y = 0.4 + Math.sin(T * 1.7) * 0.015; c1.rotation.set(1.25 + Math.sin(T * 0.5) * 0.25, T * 0.35, 0); c2.rotation.set(0.5, -T * 0.75, 0.9 + Math.cos(T * 0.4) * 0.3); });
}

/* ---------- ambiente vivo ---------- */
/* pavimento: scacchi in diagonale di marmo nero e avorio, giunti d'oro, cornice attorno all'arena; sabbia con le increspature sopra */
const PAV_F = `uniform sampler2D n, av, ne; uniform vec3 cielo; uniform float T; uniform vec4 fuochi[8]; uniform sampler2D spec; uniform mat4 mS; uniform float kS; varying vec2 p;
float R(vec2 q){ return texture2D(n, q).r; } float S(vec2 q){ return texture2DLodEXT(n, q, 3.6).r; }   // S = versione liscia
void main(){
  vec2 q = abs(p) - vec2(5.25 + .42 * (1. - min(1., p.y * p.y / 11.5)), 3.95); float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.), px = length(fwidth(p)) * .8;
  vec2 g = mat2(.7071, -.7071, .7071, .7071) * p / 1.15, c = floor(g), f = g - c; vec2 dx = dFdx(p) * .42, dy = dFdy(p) * .42;
  float h = fract(sin(dot(c, vec2(12.99, 78.23))) * 43758.5); vec2 uv = p * .42 + vec2(h * 7.3, h * 3.1); if (h > .5) uv = uv.yx;
  float sc = mod(c.x + c.y, 2.) * SCACCHI; vec3 A = texture2DGradEXT(av, uv, dx, dy).rgb * vec3(.92, .86, .76), N = texture2DGradEXT(ne, uv, dx, dy).rgb * 1.15, col = mix(N, A, sc);
  // giunti d'oro e piccoli rombi agli incroci
  vec2 e = min(f, 1. - f); float gi = min(e.x, e.y) * 1.15, ro = (e.x + e.y) * 1.15; float lum = .55 + .5 * R(p * .35 + 3.) + .5 * pow(.5 + .5 * sin(p.x * .7 - p.y * .5 + T * .35), 12.); vec3 oro = vec3(.80, .58, .20) * lum;
  float mo = ORI * max(1. - smoothstep(.012, .012 + px, gi), 1. - smoothstep(.13, .13 + px, ro)); col = mix(col, oro, mo); col = mix(col, N * .8, 1. - smoothstep(.085, .085 + px, ro)); 
  // cornice attorno ai gradini: fascia nera con losanghe fra due fili d'oro
  float fa = smoothstep(1.02 + px, 1.02, d); col = mix(col, texture2D(ne, p * .42).rgb * 1.1, fa); float la = q.x > q.y ? p.y : p.x, m = abs(fract(la / .42) - .5) * .42, lo = abs(m - .0) + abs(d - .72) * .9;
  float lz = max((1. - smoothstep(.13, .13 + px, lo)) * smoothstep(.085, .085 + px, lo), 1. - smoothstep(.035, .035 + px, lo)); lz *= step(abs((floor(la / .42) + .5) * .42), q.x > q.y ? 3.75 : 5.1);   // agli angoli niente losanga tagliata
  float fi = 1. - smoothstep(.014, .014 + px, min(abs(d - 1.02), min(abs(d - .96), abs(d - .48)))); col = mix(col, oro, fa * lz * ORI); col = mix(col, oro, fi);
  // marmo lucidato: colonne, fuochi e ori si riflettono (più di striscio che dall'alto); la sabbia sopra copre
  if (kS > .01) { vec4 s = mS * vec4(p.x, -.95, p.y, 1.); vec2 sq = s.xy / s.w + (R(p * .5) - .5) * .006; vec3 V = normalize(cameraPosition - vec3(p.x, -.95, p.y)); vec3 r = texture2D(spec, sq).rgb * .5 + (texture2D(spec, sq + vec2(.004, .003)).rgb + texture2D(spec, sq - vec2(.004, .003)).rgb) * .25; col = col * .92 + r * kS * (.16 + .6 * pow(1. - V.y, 2.)); }
  // sabbia a chiazze, sempre più fitta lontano
  float far = length(p * vec2(.86, 1.)), b = S(p * .038 + .21) * .75 + S(p * .11) * .35 + R(p * .5) * .05 + R(p * 1.9) * .03; float co = smoothstep(.0, .028, b - .715 + smoothstep(6.5, 13., far) * .5 - smoothstep(1.3, .2, d) * .3);
  // increspature: onde lunghe e morbide, piegate dal vento, più dolci dove la sabbia è alta
  float w = S(p * .032) * 5. + S(p * .1 + .4) * .9, fi2 = (p.y * .95 + p.x * .38) * 7. + w * 3.2, on = sin(fi2 + .55 * sin(fi2)), du = S(p * .05 + .6) - S(p * .05 + vec2(.612, .625)); float lu = .86 + on * .13 * (.45 + .55 * R(p * .13)) + du * 1.5;
  vec3 sab = vec3(.86, .65, .37) * lu * (.90 + .2 * R(p * 2.3)); sab += vec3(1., .85, .5) * smoothstep(.80, .92, R(p * 3.1 + T * .002)) * .35; float om = smoothstep(.0, .11, b - .66 + smoothstep(6.5, 13., far) * .5 - smoothstep(1.3, .2, d) * .3);
  #ifndef SOBRIO
  col = mix(col * (1. - om * .45), sab, co);
  // velo di sabbia portato dal vento
  float ve = R(vec2(p.x * .05 - T * .02, p.y * .16 + S(p * .05) * .3)) * R(vec2(p.x * .09 - T * .034, p.y * .3)); col += vec3(.75, .55, .28) * smoothstep(.3, .55, ve) * .22;
  #endif
  // ombra dei gradini e luce dei fuochi
  col *= mix(.38, 1., smoothstep(-.1, .9, d)) * .8; vec3 lf = vec3(0.); for (int i = 0; i < 8; i++) { vec2 v = p - fuochi[i].xz; lf += vec3(1., .58, .2) * fuochi[i].w * (.88 + .12 * sin(T * 7. + float(i) * 2.4) * sin(T * 4.3 + float(i))) / (1. + dot(v, v) * 1.1); } col += col * lf * 1.7 + lf * .035;
  gl_FragColor = vec4(mix(col, cielo, smoothstep(7.5, 17., length(p))), 1.);
}`;
export const FUOCO_V = 'attribute vec4 posto; varying vec2 u; varying float f; void main(){ u = uv; f = fract(posto.x * 3.7 + posto.z * 1.3); vec3 d = cameraPosition - posto.xyz; vec3 dx = normalize(vec3(d.z, 0., -d.x)), su = normalize(mix(vec3(0., 1., 0.), cross(normalize(d), dx), .55)); vec3 p = posto.xyz + (dx * position.x * .85 + su * (position.y + .42) * 1.15) * posto.w; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }';
export const FUOCO_F = `uniform sampler2D n; uniform float T; varying vec2 u; varying float f;
void main(){ vec2 q = vec2((u.x - .5) * 2., u.y); float a = texture2D(n, vec2(q.x * .09 + f, q.y * .13 - T * .17 + f)).r, b = texture2D(n, vec2(q.x * .2 - f, q.y * .25 - T * .31)).r; float r = (a * .65 + b * .45 - .5);
  q.x += r * 1.1 * q.y; float w = .62 * pow(max(0., 1. - q.y), .75) * smoothstep(-.12, .16, q.y); float k = 1. - smoothstep(w * .25, w + .001, abs(q.x) + max(0., r) * q.y * .9); k *= smoothstep(1., .55, q.y + r * .5);
  vec3 c = mix(vec3(1., .28, .03), vec3(1., .66, .16), k); c = mix(c, vec3(1., .95, .72), smoothstep(.55, 1., k) * (1. - q.y * .7)); gl_FragColor = vec4(c * k * 1.15, 1.); }`;

export function ambienteMarmo(t, P, { LAGO_V, PART_V, PART_F, rumoreTex, morbido, leggero, sobrio = false, specchi, SPECCHIO_U, specchio }) {
  const G = new THREE.Group(), T0 = { value: 0 }, H0 = { value: 800 }, butta = [], q = sobrio ? 0.15 : leggero ? 0.55 : 1, C = h => new THREE.Color(h);
  const uni = o => ({ n: { value: rumoreTex() }, T: T0, H: H0, b: { value: C(P.b) }, c: { value: C(P.c) }, cielo: { value: C(t.cielo) }, ...o });
  const add = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); G.add(o); return o; };
  marmi(); const pav = add(new THREE.PlaneGeometry(44, 44).rotateX(-PI / 2), new THREE.ShaderMaterial({ defines: sobrio ? { SOBRIO: 1, SCACCHI: '.3', ORI: '.35' } : { SCACCHI: '1.', ORI: '1.' }, uniforms: uni({ ...SPECCHIO_U(), av: { value: MARMI.avorioT }, ne: { value: MARMI.neroT }, fuochi: { value: FUOCHI.map(([x, y, z, s]) => new THREE.Vector4(x, y, z, s * 0.8)) } }), vertexShader: LAGO_V, fragmentShader: PAV_F, extensions: { derivatives: true, shaderTextureLOD: true } }), 0, LIV, 0);
  const sp = specchi && !sobrio ? specchio(pav, LIV, leggero) : null;
  // ombre morbide sotto le cose
  const [cv, g2] = tela(64, 64), gr = g2.createRadialGradient(32, 32, 6, 32, 32, 32); gr.addColorStop(0, 'rgba(4,3,2,.8)'); gr.addColorStop(0.6, 'rgba(4,3,2,.45)'); gr.addColorStop(1, 'rgba(4,3,2,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64); const ot = new THREE.CanvasTexture(cv); butta.push(ot);
  spargi(G, new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: ot, transparent: true, depthWrite: false }), [...COLONNE.map(([x, z, , s]) => [x, z, 2.5 * s]), ...BRACIERI.map(([x, z, s]) => [x, z, 1.35 * s])].map(([x, z, s], i) => mat(x - 0.12, LIV + 0.006 + i * 0.0004, z - 0.2, 0, 0, 0, s))).renderOrder = 1;
  // fuochi: un disegno solo per tutti, più un alone caldo
  const pf = new THREE.InstancedBufferGeometry(), pp = new THREE.PlaneGeometry(1, 1); pf.index = pp.index; pf.setAttribute('position', pp.attributes.position); pf.setAttribute('uv', pp.attributes.uv); pf.setAttribute('posto', new THREE.InstancedBufferAttribute(new Float32Array(FUOCHI.flat()), 4)); pf.instanceCount = FUOCHI.length;
  const fu = add(pf, new THREE.ShaderMaterial({ uniforms: uni(), vertexShader: FUOCO_V, fragmentShader: FUOCO_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); fu.frustumCulled = false; fu.renderOrder = 4;
  const aloni = FUOCHI.map(([x, y, z, s]) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: morbido(), color: '#ff9a3a', opacity: 0.3, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); o.position.set(x, y + 0.2 * s, z); o.scale.setScalar(2.3 * s); G.add(o); return o; });
  // fasci di luce dall'alto
  if (!sobrio) for (const [x, z, r] of [[-6, -3, -0.35], [-1.8, -5.6, -0.3], [6.4, 1.6, -0.35], [3.6, -5.8, -0.3]]) { const m = add(new THREE.PlaneGeometry(1.7, 7), new THREE.ShaderMaterial({ uniforms: uni(), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float T; uniform vec3 c; varying vec2 u; void main(){ float al = pow(sin(u.x * 3.1416), 2.) * smoothstep(0., .35, u.y) * smoothstep(1., .5, u.y); gl_FragColor = vec4(c * al * (.15 + .04 * sin(T * .6 + u.x * 9.)), 1.); }' }), x, 2, z); m.rotation.z = r; m.renderOrder = 4; }
  // pulviscolo d'oro nell'aria e scintille dai fuochi
  const parti = []; sd = 31;
  const punti = (l, tipo, taglia, forza, grav = 0, u = {}) => { const N = l.length, a = new Float32Array(N * 4), b = new Float32Array(N * 4); l.forEach((v, i) => { a.set(v.slice(0, 4), i * 4); b.set(v.slice(4), i * 4); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('seme', new THREE.BufferAttribute(a, 4)); g.setAttribute('moto', new THREE.BufferAttribute(b, 4)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: uni({ taglia: { value: taglia }, TIPO: { value: tipo }, forza: { value: forza }, grav: { value: grav }, ...u }), vertexShader: PART_V, fragmentShader: PART_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 5; G.add(m); parti.push([g, N]); };
  punti(Array.from({ length: P.parti * q | 0 }, () => [(rnd() - 0.5) * 17, LIV, (rnd() - 0.5) * 14, rnd(), (rnd() - 0.5) * 1.5, 0, 0, 6 + rnd() * 7]), P.aria, P.taglia, 0.9);
  punti(Array.from({ length: 96 * q | 0 }, (_, i) => { const [x, y, z, s] = FUOCHI[i % FUOCHI.length], a = rnd() * TAU; return [x + Math.cos(a) * 0.2 * s, y, z + Math.sin(a) * 0.2 * s, rnd(), Math.cos(a) * 0.25, 0.7 + rnd() * 0.8, Math.sin(a) * 0.25, 1 + rnd()]; }), 3, 0.04, 1, 0.2, { b: { value: C('#ff7a1e') }, c: { value: C('#ffd27a') } });
  return { group: G, parti, specchio: sp, anim(T, H) { T0.value = T; H0.value = H; aloni.forEach((o, i) => { o.material.opacity = (sobrio ? 0.1 : 0.27) + 0.05 * Math.sin(T * 7 + i * 2.4) * Math.sin(T * 4.3 + i); }); },
    dispose() { G.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); butta.forEach(x => x.dispose()); if (sp) sp.dispose(); } };
}

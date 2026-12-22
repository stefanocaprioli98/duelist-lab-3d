/* ============================================================
   Duelist Lab 3D · BORDI DEI TERRENI SPERIMENTALI (li chiama terreni.js)
   - FREGI: un motivo scolpito per ogni tema (piastre, rombi, greca, zanne, cristalli di neve, palmette, treccia, onde)
   - cornice continua attorno al campo: cordone, fregio inclinato verso chi gioca, secondo cordone con le perle, fianco a pannelli, piede
   - staffe con la gemma, basi agli angoli con un oggetto diverso per tema, punte, ghiaccioli o rampicanti
   ============================================================ */
const THREE = window.THREE, PI = Math.PI;
const g3 = v => `rgb(${v | 0},${v | 0},${v | 0})`;
const via = p => g => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
const poligono = (x, y, r, n, a0 = 0, sy = 1) => (g, i) => { g.beginPath(); for (let k = 0; k < n; k++) { const a = a0 + k / n * PI * 2, q = Math.max(0.5, r - i); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * sy); } g.closePath(); };
const rombo = (x, y, a, b) => (g, i) => { const p = Math.max(0.5, a - i), q = Math.max(0.5, b - i * b / a); g.beginPath(); g.moveTo(x, y - q); g.lineTo(x + p, y); g.lineTo(x, y + q); g.lineTo(x - p, y); g.closePath(); };
const tondo = (x, y, r) => (g, i) => { g.beginPath(); g.arc(x, y, Math.max(0.5, r - i), 0, 7); };
const barra = (x, y, w, h, r = 2) => (g, i) => { g.beginPath(); g.roundRect(x - w / 2 + i, y - h / 2 + i, Math.max(1, w - 2 * i), Math.max(1, h - 2 * i), Math.max(0, r - i * 0.5)); };
/* linea in rilievo: tonda, con le ombre ai lati */
const cordone = (L, p, w, col, h1 = 215) => { for (const [k, v] of [[1.35, 25], [1, h1 * 0.55], [0.72, h1 * 0.8], [0.4, h1]]) L.incidi(p, w * k, v | 0); const g = L.a; g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'butt'; p(g, 0); g.stroke(); };

/* f(L, x, y, s, i): una cella larga 2·s e alta 2·s col centro in x, y; i = numero della cella */
export const FREGI = {
  acciaio(L, x, y, s, i) {   // piastre d'acciaio a punta con feritoia e ribattini
    const t = L.t, p = (k, q) => (g, r) => { const a = s * k - r, b = s * q - r; g.beginPath(); g.moveTo(x - a, y - b); g.lineTo(x + a - s * 0.3, y - b); g.lineTo(x + a, y); g.lineTo(x + a - s * 0.3, y + b); g.lineTo(x - a, y + b); g.lineTo(x - a + s * 0.3, y); g.closePath(); };
    L.smusso(p(0.98, 0.86), 25, 170, s * 0.12, t.cornice); L.smusso(p(0.74, 0.58), 170, 95, s * 0.08, t.lastra);
    if (i % 2) { L.smusso(barra(x + s * 0.05, y, s * 0.75, s * 0.2, 4), 95, 20, 3, '#05070c'); L.luce(barra(x + s * 0.05, y, s * 0.62, s * 0.09, 2), 0.9); } else for (const d of [-0.24, 0.05, 0.34]) L.smusso(tondo(x + d * s, y, s * 0.12), 60, 225, s * 0.08, t.cornice);
  },
  ossidiana(L, x, y, s, i) {   // catena di rombi sfaccettati con l'ametista dentro
    const t = L.t; for (const v of [-1, 1]) { L.smusso(rombo(x + s, y + v * s, s * 0.6, s * 0.6), 40, 130, s * 0.2, t.lastra); }
    L.smusso(rombo(x, y, s * 0.98, s * 0.9), 25, 205, s * 0.16, t.cornice); L.smusso(rombo(x, y, s * 0.68, s * 0.62), 205, 35, s * 0.1, '#0a0612'); L.smusso(rombo(x, y, s * 0.46, s * 0.42), 35, 230, s * 0.4, '#6d3bb8'); L.luce(rombo(x, y, s * 0.4, s * 0.36), i % 2 ? 0.6 : 0.25);
    L.smusso(rombo(x + s, y, s * 0.17, s * 0.3), 40, 220, s * 0.1, t.cornice);
  },
  giada(L, x, y, s, i) {   // greca d'ottone, un occhio di giada ogni due
    const t = L.t; if (i % 4 === 3) { L.smusso(barra(x, y, s * 1.7, s * 1.6, 4), 30, 180, s * 0.1, t.cornice); L.smusso(tondo(x, y, s * 0.62), 180, 40, s * 0.08, '#0a1512'); L.smusso(tondo(x, y, s * 0.5), 40, 235, s * 0.42, '#1f8a62'); L.luce(tondo(x, y, s * 0.42), 0.28); return; }
    const q = s * 0.31, P = [[-3.3, 2.4], [-2.3, 2.4], [-2.3, -2.4], [2.3, -2.4], [2.3, 1.2], [-0.6, 1.2], [-0.6, -0.6], [0.8, -0.6]].map(([a, b]) => [x + a * q, y + b * q]); cordone(L, via(P), s * 0.2, t.cornice); cordone(L, via([[x + 2.3 * q, y + 2.4 * q], [x + 3.3 * q, y + 2.4 * q]]), s * 0.2, t.cornice); L.luce(via(P), 0.16, 2);
  },
  brace(L, x, y, s, i) {   // zanne di ferro incrociate, brace nelle fessure
    const t = L.t, z = v => (g, r) => { g.beginPath(); g.moveTo(x - s * 0.92 + r + (v < 0 ? s : 0), y + v * (s * 0.95 - r)); g.quadraticCurveTo(x - s * 0.1 + (v < 0 ? s : 0), y + v * s * 0.35, x + (v < 0 ? s : 0), y - v * (s * 0.72 - r * 1.6)); g.quadraticCurveTo(x + s * 0.1 + (v < 0 ? s : 0), y + v * s * 0.35, x + s * 0.92 - r + (v < 0 ? s : 0), y + v * (s * 0.95 - r)); g.closePath(); };
    L.luce(barra(x, y, s * 2, s * 0.5, 0), 0.16); L.luce(via([[x - s, y + s * 0.1], [x - s * 0.5, y - s * 0.12], [x, y + s * 0.14], [x + s * 0.5, y - s * 0.1], [x + s, y + s * 0.1]]), 0.75, s * 0.09);
    for (const v of [1, -1]) { L.smusso(z(v), 25, 195, s * 0.2, v > 0 ? t.cornice : t.lastra); L.e.fillStyle = '#000'; z(v)(L.e, 0); L.e.fill(); L.smusso(tondo(x + (v < 0 ? s : 0), y + v * s * 0.72, s * 0.11), 90, 240, s * 0.08, t.cornice); }
  },
  ghiaccio(L, x, y, s, i) {   // esagoni di ghiaccio con dentro un cristallo di neve
    const t = L.t; L.smusso(poligono(x, y, s * 0.97, 6), 25, 190, s * 0.13, t.cornice); L.smusso(poligono(x, y, s * 0.74, 6), 190, 60, s * 0.09, t.lastra);
    for (let k = 0; k < 6; k++) { const a = k * PI / 3 + PI / 6, c = Math.cos(a), n = Math.sin(a), P = d => [x + c * d * s, y + n * d * s]; L.incidi(via([[x, y], P(0.6)]), s * 0.09, 225); for (const v of [-1, 1]) L.incidi(via([P(0.34), [x + Math.cos(a + v * 0.45) * s * 0.55, y + Math.sin(a + v * 0.45) * s * 0.55]]), s * 0.06, 205); if (i % 2) L.luce(via([[x, y], P(0.58)]), 0.4, s * 0.05); }
    for (const v of [-1, 1]) L.smusso(poligono(x + s, y + v * s * 0.8, s * 0.3, 3, v * -PI / 2), 40, 190, s * 0.12, t.cornice);
  },
  avorio(L, x, y, s, i) {   // palmetta d'oro e bocciolo che si alternano, legati da un arco
    const t = L.t; if (i % 2 === 0) for (const a of [-1.25, -0.84, -0.42, 0, 0.42, 0.84, 1.25]) { const k = s * (1.5 - Math.abs(a) * 0.38), X = x + Math.sin(a) * k * 0.62, Y = y + s * 0.62 - Math.cos(a) * k * 0.62; const f = (g, r) => { g.save(); g.translate(X, Y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, Math.max(0.5, s * 0.15 - r), Math.max(1, k * 0.36 - r), 0, 0, 7); g.restore(); }; L.smusso(f, 25, 225, s * 0.12, t.cornice); }
    else { L.smusso((g, r) => { g.beginPath(); g.ellipse(x, y - s * 0.02, s * 0.5 - r, s * 0.8 - r, 0, 0, 7); }, 25, 170, s * 0.12, t.cornice); L.smusso((g, r) => { g.beginPath(); g.ellipse(x, y - s * 0.06, s * 0.34 - r, s * 0.6 - r, 0, 0, 7); }, 50, 240, s * 0.3, t.lastra); }
    const arco = g => { g.beginPath(); g.arc(x - s, y + s * 0.42, s * 0.5, 0, PI); }; cordone(L, arco, s * 0.13, t.cornice, 200); L.smusso(tondo(x, y + s * 0.66, s * 0.17), 40, 235, s * 0.13, t.cornice);
  },
  foresta(L, x, y, s, i) {   // treccia di radici, una perla di luce in ogni occhiello
    const t = L.t, on = (v, a, b) => { const p = []; for (let k = 0; k <= 10; k++) { const u = a + (b - a) * k / 10; p.push([x - s + u * 2 * s, y + v * Math.cos(u * PI) * s * 0.6]); } return via(p); };
    cordone(L, on(1, -0.02, 1.02), s * 0.36, t.cornice, 200); cordone(L, i % 2 ? on(1, 0.3, 0.7) : on(-1, 0, 1), s * 0.36, i % 2 ? t.cornice : t.lastra, 215); if (i % 2) { cordone(L, on(-1, -0.02, 1.02), s * 0.36, t.lastra, 200); cordone(L, on(1, 0.3, 0.7), s * 0.36, t.cornice, 215); }
    L.smusso(tondo(x + s, y, s * 0.17), 50, 235, s * 0.13, t.luce); L.luce(tondo(x + s, y, s * 0.13), 0.5);
  },
  vetta(L, x, y, s, i) {   // onde che corrono, col ricciolo
    const t = L.t, p = []; for (let a = 0; a <= 26; a++) { const u = a / 26, r = s * (0.12 + u * 0.55), b = PI * 0.15 + u * PI * 2.6; p.push([x + s * 0.12 + Math.cos(b) * r, y - s * 0.02 + Math.sin(b) * r]); } p.push([x - s * 0.75, y + s * 0.62], [x - s * 1.05, y + s * 0.7]);
    cordone(L, via(p), s * 0.24, t.cornice); cordone(L, via([[x - s, y + s * 0.74], [x + s, y + s * 0.74]]), s * 0.18, t.cornice, 180); L.smusso(tondo(x + s * 0.12, y, s * 0.15), 60, 230, s * 0.1, '#4a8f9c'); if (i % 2) L.luce(tondo(x + s * 0.12, y, s * 0.1), 0.35);
  },
};
/* fascia di fregio dentro un disegno: da x0 a x1, alta h, con due filetti */
export function fascia(L, tema, x0, x1, y, h) {
  const s0 = h * 0.4, n = Math.max(1, Math.round((x1 - x0) / (2 * s0))), s = (x1 - x0) / (2 * n);
  L.smusso(barra((x0 + x1) / 2, y, x1 - x0 + h * 0.16, h, 3), 60, 40, 3, L.t.fondo);
  for (const g of [L.h, L.a, L.e]) { g.save(); g.beginPath(); g.rect(x0, y - h / 2, x1 - x0, h); g.clip(); } for (let i = 0; i < n; i++) FREGI[tema](L, x0 + (i * 2 + 1) * s, y, Math.min(s, s0 * 1.04), i); for (const g of [L.h, L.a, L.e]) g.restore();
  for (const v of [-1, 1]) L.smusso(barra((x0 + x1) / 2, y + v * h * 0.5, x1 - x0 + h * 0.16, h * 0.13, 2), 40, 190, 3, L.t.cornice);
}

/* disegna f girata di a radianti attorno a x, y */
export function girata(L, x, y, a, f) { for (const g of [L.h, L.a, L.e]) { g.save(); g.translate(x, y); g.rotate(a); } f(); for (const g of [L.h, L.a, L.e]) g.restore(); }

export function bordo({ tema, t, G, add, std, mPietra, mMet, mLuce, alone, Lastra, cuoci, arco, fine = true }) {
  const usa = r => { for (const k in r) { r[k].wrapS = r[k].wrapT = THREE.RepeatWrapping; } return r; };
  /* fregio: 16 celle = 1024 × 128; si ripete lungo tutto il giro */
  const L = new Lastra(1024, 128, 220, t); L.h.fillStyle = g3(38); L.h.fillRect(0, 0, 1024, 128); L.a.fillStyle = t.fondo; L.a.fillRect(0, 0, 1024, 128);
  for (let i = -1; i <= 8; i++) FREGI[tema](L, i * 128 + 64, 64, 60, (i + 8) % 8);
  const rf = usa(cuoci(L, 4)), mFregio = std({ ...rf, emissive: 0xffffff, emissiveIntensity: 1.1, normalScale: new THREE.Vector2(1.2, 1.2) }, 0.5, 0.3);
  /* fianco: pannelli incassati e triglifi */
  const F = new Lastra(512, 128, 220, t); F.h.fillStyle = g3(95); F.h.fillRect(0, 0, 512, 128); F.a.fillStyle = t.lastra; F.a.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 2; i++) { const x = i * 256; F.smusso(barra(x + 96, 64, 168, 96, 5), 40, 165, 8, t.cornice); F.smusso(barra(x + 96, 64, 144, 72, 3), 165, 55, 7, t.fondo); F.smusso(rombo(x + 96, 64, 52, 26), 55, 200, 14, t.cornice); F.luce(rombo(x + 96, 64, 22, 10), 0.5); for (const d of [198, 218, 238]) F.smusso(barra(x + d, 64, 14, 112, 6), 40, 200, 6, t.cornice); }
  const rs = usa(cuoci(F, 3.4)), mFianco = std({ ...rs, emissive: 0xffffff, emissiveIntensity: 0.9 }, 0.6, 0.25);

  /* giro del campo: fianchi ad arco, davanti e dietro dritti */
  const Z = 3.17, P = []; for (let i = 0; i <= 26; i++) { const z = -Z + i / 26 * 2 * Z; P.push([arco(z) - 0.03, z]); } for (let i = 1; i < 10; i++) P.push([(arco(Z) - 0.03) * (1 - i / 5), Z]); for (let i = 0; i <= 26; i++) { const z = Z - i / 26 * 2 * Z; P.push([-arco(z) + 0.03, z]); } for (let i = 1; i < 10; i++) P.push([-(arco(Z) - 0.03) * (1 - i / 5), -Z]);
  const n = P.length, verso = P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), N1 = [u[1] / lu, -u[0] / lu], N2 = [v[1] / lv, -v[0] / lv], m = [N1[0] + N2[0], N1[1] + N2[1]], k = 2 / (m[0] ** 2 + m[1] ** 2); return [m[0] * k, m[1] * k]; });
  const lung = [0]; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; lung.push(lung[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const tot = lung[n];
  /* passa un profilo [quanto in fuori, y] lungo il giro; volte = quante volte si ripete il disegno */
  const passa = (prof, mat, volte) => { const p = [], N = [], uv = []; let T = 0; const tt = prof.map((q, i) => i ? T += Math.hypot(q[0] - prof[i - 1][0], q[1] - prof[i - 1][1]) : 0);
    for (let j = 0; j < prof.length - 1; j++) { const [o0, y0] = prof[j], [o1, y1] = prof[j + 1], l = Math.hypot(o1 - o0, y1 - y0), no = -(y1 - y0) / l, ny = (o1 - o0) / l;
      for (let i = 0; i < n; i++) { const k = (i + 1) % n, A = P[i], B = P[k], a = verso[i], b = verso[k], v = (Q, d, o, y) => [Q[0] + d[0] * o, y, Q[1] + d[1] * o], q = [v(A, a, o0, y0), v(B, b, o0, y0), v(B, b, o1, y1), v(A, a, o1, y1)], c = (d, l = Math.hypot(...d)) => [d[0] / l * no, ny, d[1] / l * no], ab = Math.atan2(B[1] - A[1], B[0] - A[0]), sg = [Math.sin(ab), -Math.cos(ab)], w = Math.hypot(...a) > 1.05 ? sg : a, z = Math.hypot(...b) > 1.05 ? sg : b, m = [c(w), c(z), c(z), c(w)], u0 = lung[i] / tot * volte, u1 = lung[i + 1] / tot * volte, U = [[u0, 1 - tt[j] / T], [u1, 1 - tt[j] / T], [u1, 1 - tt[j + 1] / T], [u0, 1 - tt[j + 1] / T]];
        for (const e of [0, 1, 2, 0, 2, 3]) { p.push(...q[e]); N.push(...m[e]); uv.push(...U[e]); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return add(g, mat); };
  passa([[0, -0.03], [0, 0.035], [0.012, 0.056], [0.035, 0.06], [0.055, 0.048], [0.06, 0.03]], mMet, 30);
  passa([[0.06, 0.03], [0.066, 0.03], [0.24, 0.1]].slice(1), mFregio, 20);
  passa([[0.24, 0.09], [0.24, 0.135], [0.25, 0.155], [0.272, 0.165], [0.3, 0.155], [0.312, 0.13], [0.312, 0.09], [0.29, 0.075]], mMet, 30);
  passa([[0.29, 0.075], [0.29, -0.3]], mFianco, 22); passa([[0.29, -0.3], [0.33, -0.31], [0.33, -0.36], [0.36, -0.4], [0.36, -0.56]], mMet, 30);

  /* punto sul giro a distanza d: posizione, direzione in fuori */
  const su = d => { d = (d % tot + tot) % tot; let i = 0; while (lung[i + 1] < d) i++; const k = (d - lung[i]) / (lung[i + 1] - lung[i]), A = P[i], B = P[(i + 1) % n], x = A[0] + (B[0] - A[0]) * k, z = A[1] + (B[1] - A[1]) * k, a = Math.atan2(B[1] - A[1], B[0] - A[0]); return { x, z, nx: Math.sin(a), nz: -Math.cos(a), a }; };
  const O = new THREE.Object3D(), tanti = (g, m, l) => { const q = new THREE.InstancedMesh(g, m, l.length); l.forEach(([x, y, z, ry = 0, s = 1, rx = 0, rz = 0], i) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz, 'YXZ'); O.scale.setScalar(s); O.updateMatrix(); q.setMatrixAt(i, O.matrix); }); q.frustumCulled = false; G.add(q); return q; };
  // perle sul cordone di fuori
  { const passo = fine ? 0.1 : 0.15, m = Math.round(tot / passo), l = []; for (let i = 0; i < m; i++) { const q = su(i / m * tot); l.push([q.x + q.nx * 0.276, 0.163, q.z + q.nz * 0.276, 0, i % 5 ? 1 : 1.55]); } tanti(new THREE.SphereGeometry(0.02, 8, 5, 0, 6.2832, 0, 1.7), mMet, l); }

  /* staffe: abbracciano la cornice, con la gemma del tema */
  const posti = [], giroX = arco(Z) - 0.03; for (const v of [-1, 1]) { for (const z of [-2.1, -1.05, 0, 1.05, 2.1]) { const a = Math.atan2(arco(z + 0.05) - arco(z - 0.05), 0.1); posti.push([v * (arco(z) - 0.03), z, v > 0 ? a : PI - a, z === 0]); } for (const x of [-3, -1.5, 0, 1.5, 3]) posti.push([x, v * Z, v > 0 ? -PI / 2 : PI / 2, x === 0]); }
  const sagoma = new THREE.Shape([[-0.03, -0.05], [-0.03, 0.07], [0, 0.1], [0.06, 0.1], [0.22, 0.185], [0.3, 0.2], [0.36, 0.17], [0.375, 0.05], [0.34, -0.06], [0.34, -0.3], [0.4, -0.4], [0.4, -0.55], [0.2, -0.55], [0.1, -0.05]].map(v => new THREE.Vector2(...v)));
  const gStaffa = l => { const g = new THREE.ExtrudeGeometry(sagoma, { depth: l, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.018, bevelSegments: 2 }); g.translate(0, 0, -l / 2); return g; };
  tanti(gStaffa(0.13), mMet, posti.filter(p => !p[3]).map(([x, z, r]) => [x, 0, z, r])); tanti(gStaffa(0.05), mPietra, posti.filter(p => !p[3]).flatMap(([x, z, r]) => [-1, 1].map(v => [x + Math.sin(r) * v * 0.115, -0.018, z + Math.cos(r) * v * 0.115, r])));
  tanti(gStaffa(0.34), mMet, posti.filter(p => p[3]).map(([x, z, r]) => [x, 0.01, z, r])); tanti(gStaffa(0.07), mPietra, posti.filter(p => p[3]).flatMap(([x, z, r]) => [-1, 1].map(v => [x + Math.sin(r) * v * 0.23, 0, z + Math.cos(r) * v * 0.23, r])));
  const GEMME = { acciaio: () => new THREE.BoxGeometry(0.15, 0.03, 0.05), ossidiana: () => new THREE.OctahedronGeometry(0.052).scale(1.5, 0.8, 0.8), giada: () => new THREE.SphereGeometry(0.045, 14, 8), brace: () => new THREE.ConeGeometry(0.045, 0.09, 4), ghiaccio: () => new THREE.CylinderGeometry(0.028, 0.055, 0.05, 6), avorio: () => new THREE.ConeGeometry(0.06, 0.06, 4), foresta: () => new THREE.SphereGeometry(0.042, 12, 8), vetta: () => new THREE.OctahedronGeometry(0.05) };
  const col = { giada: '#1f9a6c', ghiaccio: '#bdeeff', avorio: '#ffcf5a', vetta: '#4fa6b8', ossidiana: '#8a45e0', foresta: t.luce, brace: t.luce, acciaio: t.luce }[tema], mGemma = std({ color: col, emissive: col, emissiveIntensity: { brace: 1.1, acciaio: 1, foresta: 0.8 }[tema] || 0.45, flatShading: tema !== 'giada' && tema !== 'foresta' }, 0.15, 0.15);
  tanti(GEMME[tema](), mGemma, posti.map(([x, z, r, c]) => [x + Math.cos(r) * 0.15, 0.16 + (c ? 0.02 : 0), z - Math.sin(r) * 0.15, r, c ? 1.7 : 1, 0, 0.45]));

  /* angoli: base ottagonale a gradini, anello acceso e oggetto del tema */
  const ottag = (r0, r1, h, m, y, p) => { const c = add(new THREE.CylinderGeometry(r0, r1, h, 8), m, 0, y, 0, p); c.rotation.y = PI / 8; return c; };
  for (const v of [-1, 1]) for (const w of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(v * (giroX + 0.13), 0, w * (Z + 0.12)); G.add(p); p.rotation.y = Math.atan2(v, w);
    ottag(0.36, 0.4, 0.2, mPietra, -0.46, p); ottag(0.3, 0.33, 0.4, mPietra, -0.18, p); ottag(0.36, 0.31, 0.07, mMet, 0.04, p); ottag(0.36, 0.36, 0.05, mMet, 0.1, p); ottag(0.29, 0.33, 0.07, mPietra, 0.155, p); ottag(0.24, 0.25, 0.04, mMet, 0.205, p);
    add(new THREE.TorusGeometry(0.265, 0.012, 6, 32).rotateX(PI / 2), mLuce, 0, 0.196, 0, p); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; add(new THREE.SphereGeometry(0.024, 8, 6), mMet, Math.cos(a) * 0.33, 0.128, Math.sin(a) * 0.33, p); }
    const o = new THREE.Group(); o.position.y = 0.22; p.add(o); ANGOLI[tema](o, { add, mMet, mPietra, mLuce, mGemma, alone, v: v * w });
  }

  /* fuori dalla cornice: punte, schegge, ghiaccioli, rampicanti */
  // tre per ogni campata, simmetriche tra una staffa e l'altra
  const tra = []; for (const v of [-1, 1]) { for (const z of [-1.575, -0.525, 0.525, 1.575]) for (const d of [-0.26, 0, 0.26]) { const w = z + d, a = Math.atan2(arco(w + 0.05) - arco(w - 0.05), 0.1), r = v > 0 ? a : PI - a; tra.push({ x: v * (arco(w) - 0.03), z: w, nx: Math.cos(r), nz: -Math.sin(r), a: -r + PI / 2 }); } for (const x of [-3.75, -2.25, -0.75, 0.75, 2.25, 3.75]) for (const d of Math.abs(x) > 3 ? [-0.2, 0.05] : [-0.4, 0, 0.4]) tra.push({ x: x + d, z: v * Z, nx: 0, nz: v, a: 0 }); }
  const fuori = (g, m, o, y, k = () => 1, rz = -PI / 2) => tanti(g, m, tra.map((q, i) => [q.x + q.nx * o, y, q.z + q.nz * o, Math.atan2(-q.nz, q.nx), k(i), 0, rz]));
  if (tema === 'acciaio') fuori(new THREE.ConeGeometry(0.06, 0.24, 4).scale(1, 1, 0.55), mMet, 0.42, 0.1);
  if (tema === 'brace') { fuori(new THREE.ConeGeometry(0.055, 0.3, 6), mMet, 0.43, 0.09, () => 1, -PI / 2 + 0.45); }
  if (tema === 'ossidiana') for (const [d, r, h] of [[0.36, -0.75, 0.3], [0.3, -0.35, 0.2]]) fuori(new THREE.CylinderGeometry(0, 0.05, h, 5), mGemma, d, 0.16, i => 0.7 + (i * 7 % 5) * 0.12, r);
  if (tema === 'ghiaccio') { for (const [k, h] of [[0, 0.34], [0.12, 0.22], [-0.1, 0.17]]) tanti(new THREE.ConeGeometry(0.035, h, 5).rotateX(PI).translate(0, -h / 2, 0), mGemma, tra.map((q, i) => [q.x + q.nx * 0.31 + Math.cos(q.a) * k, 0.1, q.z + q.nz * 0.31 + Math.sin(q.a) * k, 0, 0.8 + (i % 3) * 0.2])); fuori(new THREE.ConeGeometry(0.045, 0.22, 5), mGemma, 0.33, 0.2, i => 0.7 + (i % 4) * 0.15, -0.5); }
  if (tema === 'avorio' || tema === 'giada' || tema === 'vetta') { const m = Math.round(tot / 0.12), l = []; for (let i = 0; i < m; i++) { const q = su((i + 0.5) / m * tot); l.push([q.x + q.nx * 0.31, 0.04, q.z + q.nz * 0.31, Math.atan2(-q.nz, q.nx)]); } tanti(new THREE.BoxGeometry(0.05, 0.065, 0.062), mMet, l); }   // dentelli sotto il cordone
  if (tema === 'foresta') { const mR = std({ color: '#3b3324' }, 0.95, 0); for (const [f, r, giri] of [[0, 0.03, 38], [PI, 0.02, 38], [1.6, 0.014, 57]]) { const pt = []; for (let i = 0; i < 260; i++) { const q = su(i / 260 * tot), a = i / 260 * PI * 2 * giri + f, k = 0.28 + Math.cos(a) * 0.075; pt.push(new THREE.Vector3(q.x + q.nx * k, 0.12 + Math.sin(a) * 0.075, q.z + q.nz * k)); } add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt, true), fine ? 620 : 380, r, 5, true), mR); } }
}

/* oggetto sopra ogni angolo: alto meno di mezza carta, così non copre le caselle */
const ANGOLI = {
  acciaio(o, { add, mMet, mLuce, mPietra }) { add(new THREE.ConeGeometry(0.12, 0.42, 4), mMet, 0, 0.24, 0, o); add(new THREE.CylinderGeometry(0.15, 0.18, 0.06, 4), mPietra, 0, 0.03, 0, o); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, c = add(new THREE.ConeGeometry(0.035, 0.22, 4), mMet, Math.cos(a) * 0.17, 0.1, Math.sin(a) * 0.17, o); c.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); } add(new THREE.TorusGeometry(0.1, 0.012, 6, 20).rotateX(PI / 2), mLuce, 0, 0.14, 0, o); },
  ossidiana(o, { add, mGemma, alone }) { for (let i = 0; i < 7; i++) { const a = i * 1.05, h = i ? 0.16 + (i * 3 % 4) * 0.05 : 0.4, r = i ? 0.035 : 0.065, g = new THREE.Group(); add(new THREE.CylinderGeometry(r, r * 0.75, h, 6), mGemma, 0, h / 2, 0, g); add(new THREE.ConeGeometry(r, r * 1.8, 6), mGemma, 0, h + r * 0.9, 0, g); g.position.set(i ? Math.cos(a) * 0.08 : 0, 0, i ? Math.sin(a) * 0.08 : 0); if (i) g.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); o.add(g); } alone(0, 0.2, 0, 0.9, 0.22, o); },
  giada(o, { add, mMet, mGemma, alone }) { add(new THREE.SphereGeometry(0.14, 22, 14), mGemma, 0, 0.17, 0, o); add(new THREE.CylinderGeometry(0.1, 0.16, 0.06, 20), mMet, 0, 0.03, 0, o); for (let i = 0; i < 4; i++) { const m = add(new THREE.TorusGeometry(0.155, 0.014, 6, 16, 2), mMet, 0, 0.17, 0, o); m.rotation.set(0, i * PI / 2, -1); } add(new THREE.SphereGeometry(0.03, 10, 8), mMet, 0, 0.33, 0, o); alone(0, 0.17, 0, 0.7, 0.18, o); },
  brace(o, { add, mMet, mLuce, alone }) { add(new THREE.CylinderGeometry(0.18, 0.09, 0.13, 10), mMet, 0, 0.09, 0, o); add(new THREE.TorusGeometry(0.175, 0.02, 6, 20).rotateX(PI / 2), mMet, 0, 0.155, 0, o); add(new THREE.CircleGeometry(0.165, 16).rotateX(-PI / 2), mLuce, 0, 0.15, 0, o); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, c = add(new THREE.ConeGeometry(0.03, 0.22, 6), mMet, Math.cos(a) * 0.2, 0.2, Math.sin(a) * 0.2, o); c.rotation.set(-Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35); } alone(0, 0.24, 0, 0.85, 0.45, o); },
  ghiaccio(o, { add, mGemma, alone }) { for (let i = 0; i < 7; i++) { const a = i * 1.05, h = i ? 0.2 + (i % 3) * 0.06 : 0.5, c = add(new THREE.ConeGeometry(i ? 0.045 : 0.085, h, 5), mGemma, i ? Math.cos(a) * 0.12 : 0, h / 2, i ? Math.sin(a) * 0.12 : 0, o); if (i) c.rotation.set(Math.sin(a) * 0.4, a, -Math.cos(a) * 0.4); } alone(0, 0.2, 0, 0.8, 0.16, o); },
  avorio(o, { add, mMet, mPietra, mLuce }) { add(new THREE.LatheGeometry([[0.0001, 0], [0.13, 0], [0.13, 0.03], [0.06, 0.06], [0.055, 0.1], [0.13, 0.16], [0.17, 0.25], [0.15, 0.31], [0.18, 0.335], [0.12, 0.345], [0.0001, 0.33]].map(v => new THREE.Vector2(...v)), 24), mMet, 0, 0, 0, o); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; add(new THREE.SphereGeometry(0.035, 8, 6).scale(0.6, 2, 0.6), mPietra, Math.cos(a) * 0.145, 0.22, Math.sin(a) * 0.145, o); } add(new THREE.ConeGeometry(0.1, 0.12, 4), mLuce, 0, 0.4, 0, o); },
  foresta(o, { add, mPietra, mMet, mGemma, alone }) { add(new THREE.DodecahedronGeometry(0.15), mPietra, 0, 0.07, 0, o); for (const [x, z, h, r] of [[0.02, 0.02, 0.36, 0.11], [-0.13, 0.06, 0.2, 0.065], [0.13, -0.05, 0.24, 0.07], [0.05, 0.16, 0.13, 0.045]]) { add(new THREE.CylinderGeometry(r * 0.2, r * 0.32, h, 8), mMet, x, h / 2, z, o); add(new THREE.SphereGeometry(r, 16, 7, 0, PI * 2, 0, PI / 2).scale(1, 0.75, 1), mGemma, x, h - 0.01, z, o); } alone(0, 0.3, 0, 0.8, 0.16, o); },
  vetta(o, { add, mMet, mPietra, mGemma, v }) { add(new THREE.CylinderGeometry(0.13, 0.15, 0.2, 10), mPietra, 0, 0.1, 0, o); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; add(new THREE.CylinderGeometry(0.014, 0.016, 0.2, 5), mMet, Math.cos(a) * 0.14, 0.1, Math.sin(a) * 0.14, o); } add(new THREE.BoxGeometry(0.34, 0.05, 0.34), mMet, 0, 0.225, 0, o); const c = add(new THREE.OctahedronGeometry(0.09), mGemma, 0, 0.36, 0, o); c.scale.y = 1.35; c.rotation.y = v; },
};

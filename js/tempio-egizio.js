/* ============================================================
   Duelist Lab 3D · DETTAGLI EGIZI DEL TEMPIO (li chiama tempio3d.js)
   - colonne e fregi di pietra coi geroglifici scavati, pannelli con le divinità sulle pareti, targhe d'oro e smalto,
     occhio di Horus in rilievo 3D, papiro dipinto coi bordi colorati e le pieghe
   - i geroglifici e il calcolo del rilievo stanno in tempio-glifi.js
   egizio({ P, env, std, add, box, cil, tornio, schiera, luceM, TX, anim }) → { colonna, fregio, oro, … } materiali e funzioni per montare i pezzi
   ============================================================ */
import { glifo, inciso, sporge, scolpisci, solido } from './tempio-glifi.js';
const T = window.THREE, PI = Math.PI;
const SMALTI = ['#17483a', '#8a3a1a', '#1c1a18', '#b98a2c'];   // verde, corniola, nero, ocra
const FILA = ['falco', 'acqua', 'ankh', 'canna', 'occhio', 'scarabeo', 'piuma', 'gufo', 'bocca', 'djed', 'avvoltoio', 'was', 'ibis', 'sole', 'loto', 'cobra2', 'mano', 'pulcino', 'nodo', 'sciacallo', 'braccio', 'papiro'];
const gr = v => `rgb(${v},${v},${v})`;

export function egizio({ P, env, std, add, box, cil, tornio, schiera, luceM, TX, anim }) {
  let sd = 19; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const tieni = (n, r) => { for (const k in r) TX[n + k] = r[k]; return r; };   // le trame si buttano via insieme alla stanza
  const oro = new T.MeshStandardMaterial({ color: P.met, metalness: 0.88, roughness: 0.34, envMap: env, envMapIntensity: 0.9, emissive: P.met, emissiveIntensity: 0.03 });
  /* ebano: legno quasi nero, venature per il lungo, pori e qualche graffio; lucidato a cera */
  const vene = (g, w, h, col, n) => { sd = 61; for (let i = 0; i < n; i++) { const y = rnd() * h, a = 2 + rnd() * 9, f = 1 + (rnd() * 3 | 0), p = rnd() * 6.3; g.strokeStyle = col(i); g.lineWidth = 0.6 + rnd() * 2.6; for (const d of [-h, 0, h]) { g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + d + Math.sin(x / w * 6.2832 * f + p) * a + Math.sin(x / w * 12.566 + p * 2) * a * 0.3); g.stroke(); } } };
  const rE = tieni('eba', scolpisci(1024, 512, { ripeti: true, forza: 1.5, ombra: 0.6, grana: 0.02,
    colore(g, w, h) { g.fillStyle = '#33200f'; g.fillRect(0, 0, w, h); vene(g, w, h, i => i % 4 ? `rgba(8,4,2,${0.18 + rnd() * 0.4})` : `rgba(122,74,34,${0.12 + rnd() * 0.3})`, 260); },
    alto(g, w, h) { g.fillStyle = gr(140); g.fillRect(0, 0, w, h); vene(g, w, h, i => `rgba(${i % 3 ? '40,40,40' : '210,210,210'},.3)`, 170); for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(20,20,20,.45)'; g.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 22, 1.2); } } }));
  const ebano = std('#c9b7a6', { ...rE, roughness: 0.46, metalness: 0.04, envMap: env, envMapIntensity: 0.3 });
  const linea = new T.Color(P.luce).lerp(new T.Color(P.met), 0.32), css = c => '#' + c.getHexString();
  /* pietra chiara con macchie, graffi e granelli: si tinge col materiale */
  const base = (g, w, h, c = '#b9b3a8') => { sd = 19; g.fillStyle = c; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 120, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${i % 3 ? '40,28,16' : '255,236,200'},${0.1 + rnd() * 0.2})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < w * h / 160; i++) { g.fillStyle = `rgba(${rnd() < 0.55 ? '0,0,0' : '255,255,255'},${rnd() * 0.13})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } };
  const crepe = (g, w, h, n, v) => { sd = 43; for (let i = 0; i < n; i++) { let x = rnd() * w, y = rnd() * h; const a = rnd() * 6.3; for (let k = 0; k < 14; k++) { g.strokeStyle = gr(v); g.lineWidth = Math.max(0.8, 4 - k * 0.25); g.beginPath(); g.moveTo(x, y); g.lineTo(x += Math.cos(a) * 12 + (rnd() - 0.5) * 20, y += Math.sin(a) * 12 + (rnd() - 0.5) * 20); g.stroke(); } } };
  /* bordo a scaletta: blocchetti alternati, come nelle tombe dipinte */
  const scaletta = (g, x, y, w, h, n, col) => { const oriz = w > h, L = (oriz ? w : h) / n; for (let i = 0; i < n; i++) { g.fillStyle = col(i); if (oriz) g.fillRect(x + i * L + 1.5, y, L - 3, h); else g.fillRect(x, y + i * L + 1.5, w, L - 3); } };
  /* ali spiegate: file di penne che partono dalla spalla; col(fila, i) dà la tinta o l'altezza */
  const ali = (g, x, y, W, H, col) => { for (const v of [-1, 1]) for (let f = 2; f >= 0; f--) { const n = 9 + f * 3; for (let i = n - 1; i >= 0; i--) { const u = (i + 0.5) / n, L = H * (0.34 + f * 0.3) * (0.62 + 0.5 * Math.sin(u * 2.5)), lw = W / n * 0.98; g.save(); g.translate(x + v * u * W, y - Math.sin(u * PI) * H * 0.16); g.rotate(-v * (0.05 + u * u * 0.75)); g.fillStyle = col(f, i); g.beginPath(); g.roundRect(-lw / 2 + 1, 0, lw - 2.5, L, [2, 2, lw / 2, lw / 2]); g.fill(); g.restore(); } } };

  /* ---- colonna: fasce di geroglifici grandi, cartigli, strisce e petali di loto in basso ---- */
  const FA = [[150, 0], [430, 5], [710, 11]];
  const segniCol = (g, f) => FA.forEach(([y, o]) => { for (let c = 0; c < 8; c++) f(FILA[(c + o) % FILA.length], 64 + c * 128, y); });
  const rc = tieni('col', scolpisci(1024, 1024, { ripeti: true, forza: 3.4, ombra: 1.15,
    colore(g, w, h) { base(g, w, h); for (const y of [290, 570, 850]) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, y, w, 5); } },
    alto(g, w, h) { g.fillStyle = gr(150); g.fillRect(0, 0, w, h); crepe(g, w, h, 9, 70);
      for (const y of [290, 570, 850]) { g.fillStyle = gr(40); g.fillRect(0, y, w, 6); }
      for (const [y] of FA) for (const v of [-1, 1]) { for (const [d, l, c] of [[84, 15, 205], [100, 5, 60], [68, 4, 60]]) { g.fillStyle = gr(c); g.fillRect(0, y + v * d - l / 2, w, l); } scaletta(g, 0, y + v * 84 - 5, w, 10, 64, i => gr(i % 2 ? 235 : 150)); }
      segniCol(g, (n, x, y) => inciso(g, n, x, y, 108, 150, { largo: 104 })); for (const [y] of FA) for (let c = 0; c < 8; c++) { g.fillStyle = gr(70); g.fillRect(c * 128 - 2, y - 62, 4, 124); }
      // tra una fascia e l'altra: righe di segni piccoli; in fondo i petali
      for (const [y, o] of [[272, 3], [318, 9], [552, 14], [598, 7]]) for (let c = 0; c < 20; c++) inciso(g, FILA[(c * 5 + o) % FILA.length], 26 + c * 51.2, y + (y % 100 > 60 ? -4 : 4), 30, 150, { largo: 40 });
      for (let r = 0; r < 2; r++) for (let c = 0; c <= 16; c++) { const x = c * 64 + r * 32, y = 1024; for (const [k, v] of [[0, 60], [5, 215], [12, 165]]) { g.fillStyle = gr(v); g.beginPath(); g.moveTo(x - 32 + k, y); g.quadraticCurveTo(x - 30 + k, y - 90 + r * 50, x, y - 165 + r * 60 + k * 2); g.quadraticCurveTo(x + 30 - k, y - 90 + r * 50, x + 32 - k, y); g.fill(); } } },
    luce(g) { const c = css(linea); segniCol(g, (n, x, y) => { g.fillStyle = c; g.globalAlpha = 0.75; glifo(g, n, x, y, 108, 'linee', { largo: 104 }); }); g.globalAlpha = 1; } }));
  const colonna = std(new T.Color(P.pietra).multiplyScalar(1.8), { ...rc, normalScale: new T.Vector2(1.1, 1.1), roughness: 0.82, emissive: '#fff', emissiveIntensity: 0.5 });

  /* ---- fregio: striscia di geroglifici tra due cordoni ---- */
  const N = 18, segniFr = (g, f) => { for (let i = 0; i < N; i++) f(FILA[(i * 7 + 2) % FILA.length], (i + 0.5) * 1536 / N, 80); };
  const rf = tieni('fre', scolpisci(1536, 160, { ripeti: true, forza: 3,
    colore: (g, w, h) => base(g, w, h),
    alto(g, w, h) { g.fillStyle = gr(145); g.fillRect(0, 0, w, h); for (const y of [10, 150]) { g.fillStyle = gr(210); g.fillRect(0, y - 8, w, 16); scaletta(g, 0, y - 5, w, 10, 96, i => gr(i % 2 ? 245 : 130)); } for (const y of [23, 137]) { g.fillStyle = gr(60); g.fillRect(0, y - 2, w, 4); } segniFr(g, (n, x, y) => inciso(g, n, x, y, 88, 145, { largo: 74 })); },
    luce(g) { g.fillStyle = css(linea); g.globalAlpha = 0.7; segniFr(g, (n, x, y) => glifo(g, n, x, y, 88, 'linee', { largo: 74 })); } }));
  const fregio = std(new T.Color(P.pietra).multiplyScalar(1.9), { ...rf, roughness: 0.8, emissive: '#fff', emissiveIntensity: 0.4 });
  /* striscia lunga w e alta h appoggiata a una parete (i segni non si deformano: si vede solo il pezzo che ci sta) */
  const striscia = (p, w, h, x, y, z, o) => { const g = new T.PlaneGeometry(w, h), u = g.attributes.uv, k = w / h * 160 / 1536; for (let i = 0; i < 4; i++) u.setX(i, 0.5 / N + (u.getX(i) - 0.5) * k + 0.5); return add(p, g, fregio, x, y, z, o); };

  /* ---- pannelli sulle pareti: una divinità scavata, cartigli e colonne di segni ---- */
  const dei = {}, dio = n => dei[n] || (dei[n] = (() => {
    const testo = (g, f) => { for (const [x, o] of [[70, 0], [442, 9]]) for (let i = 0; i < 9; i++) f(FILA[(i * 5 + o + n.length) % FILA.length], x, 150 + i * 58, 42, 48); };
    const r = tieni(n, scolpisci(512, 704, { forza: 3.6, ombra: 1.2, colore: (g, w, h) => base(g, w, h),
      alto(g, w, h) { g.fillStyle = gr(75); g.fillRect(0, 0, w, h); g.fillStyle = gr(215); g.fillRect(10, 10, w - 20, h - 20); g.fillStyle = gr(110); g.fillRect(24, 24, w - 48, h - 48); g.fillStyle = gr(150); g.fillRect(30, 30, w - 60, h - 60); crepe(g, w, h, 4, 80);
        for (let i = 0; i < 9; i++) inciso(g, 'stella', 60 + i * 49, 66, 34, 150); g.fillStyle = gr(60); g.fillRect(36, 96, w - 72, 5); g.fillRect(36, h - 58, w - 72, 5); scaletta(g, 36, h - 50, w - 72, 16, 26, i => gr(i % 2 ? 200 : 110));
        for (const x of [100, 412]) { g.fillStyle = gr(70); g.fillRect(x - 2, 104, 4, h - 166); } inciso(g, n, 256, 400, 400, 150, { largo: 290 }); inciso(g, 'soleali', 256, 148, 76, 150); testo(g, (s, x, y, a, l) => inciso(g, s, x, y, a, 150, { largo: l })); },
      luce(g) { g.fillStyle = css(linea); g.globalAlpha = 0.55; glifo(g, n, 256, 400, 400, 'linee', { largo: 290 }); g.globalAlpha = 0.3; testo(g, (s, x, y, a, l) => glifo(g, s, x, y, a, 'linee', { largo: l })); } }));
    return std(new T.Color(P.pietra).multiplyScalar(1.7), { ...r, roughness: 0.85, emissive: '#fff', emissiveIntensity: 0.3 });
  })());
  function pannello(p, n, x, y, z, ry, w = 1.6, pietra) { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); const h = w * 704 / 512; add(g, new T.PlaneGeometry(w, h), dio(n), 0, 0, 0.055); box(g, pietra, w + 0.16, h + 0.16, 0.1, 0, 0, 0); box(g, pietra, w + 0.34, 0.12, 0.2, 0, h / 2 + 0.13, 0.03); return g; }

  /* ---- targhe d'oro e smalto (scrigno) ---- */
  const mOro = (g, w, h) => { const q = g.createLinearGradient(0, 0, w * 0.4, h); q.addColorStop(0, '#f3c75a'); q.addColorStop(0.5, '#d79a2b'); q.addColorStop(1, '#b67a1c'); g.fillStyle = q; g.fillRect(0, 0, w, h); sd = 77; for (let i = 0; i < 60; i++) { const x = rnd() * w, y = rnd() * h, r = 10 + rnd() * 70, d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, `rgba(${i % 2 ? '90,44,8' : '255,232,160'},.2)`); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2); } };
  const targa = (nome, w, h, figure, o = {}) => { const c = o.cornice || 34, fig = f => figure(f, w, h);
    const r = tieni(nome, scolpisci(w, h, { forza: 3.2, ombra: 1, grana: 0.012,
      colore(g) { mOro(g, w, h); for (const [x, y, a, b, n] of [[8, 8, w - 16, c - 16, w / 26 | 0], [8, h - c + 8, w - 16, c - 16, w / 26 | 0], [8, c, c - 16, h - 2 * c, h / 26 | 0], [w - c + 8, c, c - 16, h - 2 * c, h / 26 | 0]]) scaletta(g, x, y, a, b, n, i => i % 2 ? '#e2ab3c' : SMALTI[(i >> 1) % 3]);
        g.fillStyle = o.fondo || P.tappeto; g.fillRect(c + 4, c + 4, w - 2 * c - 8, h - 2 * c - 8); g.save(); g.beginPath(); g.rect(c + 4, c + 4, w - 2 * c - 8, h - 2 * c - 8); g.clip();
        fig({ glifo: (n, x, y, a, k) => { g.fillStyle = g.strokeStyle = '#e8b140'; glifo(g, n, x, y, a, 'bordo', { ...k, lw: a * 0.04 }); g.fillStyle = '#d39a2e'; glifo(g, n, x, y, a, 'sagoma', k); g.fillStyle = '#6a3c0c'; glifo(g, n, x, y, a, 'linee', k); }, ali: (x, y, W, H) => ali(g, x, y, W, H, (f, i) => ['#e0a838', i % 3 === 2 ? '#8a3a1a' : '#1f5a47', i % 2 ? '#d9a035' : '#b98a2c'][f]), riga: (x, y, a, b) => { g.fillStyle = '#e2ab3c'; g.fillRect(x, y, a, b); } }); g.restore(); },
      alto(g) { g.fillStyle = gr(170); g.fillRect(0, 0, w, h); for (const [x, y, a, b, n] of [[8, 8, w - 16, c - 16, w / 26 | 0], [8, h - c + 8, w - 16, c - 16, w / 26 | 0], [8, c, c - 16, h - 2 * c, h / 26 | 0], [w - c + 8, c, c - 16, h - 2 * c, h / 26 | 0]]) scaletta(g, x, y, a, b, n, i => gr(i % 2 ? 215 : 120)); g.fillStyle = gr(60); g.fillRect(c, c, w - 2 * c, h - 2 * c); g.save(); g.beginPath(); g.rect(c, c, w - 2 * c, h - 2 * c); g.clip();
        fig({ glifo: (n, x, y, a, k) => sporge(g, n, x, y, a, 75, k), ali: (x, y, W, H) => ali(g, x, y, W, H, (f, i) => gr(200 - f * 36 + (i % 2) * 10)), riga: (x, y, a, b) => { g.fillStyle = gr(200); g.fillRect(x, y, a, b); } }); g.restore(); } }));
    return std(new T.Color('#fff').multiplyScalar(o.scuro || 1), { ...r, metalness: 0.62, roughness: 0.36, envMap: env, envMapIntensity: 1.15 * (o.scuro || 1), emissive: '#fff', emissiveMap: r.map, emissiveIntensity: 0.05 }); };

  /* ---- occhio di Horus in rilievo: smalto che brilla e linee d'oro. m = materiale dello smalto (chi chiama lo fa pulsare) ---- */
  function gioiello(p, n, h, mSotto, mSopra = oro, sp = 0.05, riga = 0.022) { const [a, b] = solido(n, h, sp, riga), g = new T.Group(); add(g, a, mSotto, 0, 0, 0); add(g, b, mSopra, 0, 0, 0); p.add(g); return g; }

  /* ---- papiro dipinto: fibre, macchie, bordi colorati, colonne di segni e grandi figure sbiadite; in verticale si ripete ---- */
  const papiro = b => tieni('papiro' + b, scolpisci(1024, 1024, { ripeti: true, forza: 2, ombra: 0.7, grana: 0.05, liscio: 1,
    colore(g, w, h) { sd = 31 + b * 8;
      const lat = (y, v) => 10 + 5 * Math.sin(y / h * PI * 2 * (5 + v)) + 4 * Math.sin(y / h * PI * 2 * (17 + v * 4)) + 3 * Math.sin(y / h * PI * 2 * 43) + 2 * Math.sin(y / h * PI * 2 * 71);
      g.beginPath(); for (let y = 0; y <= h; y += 3) g.lineTo(lat(y, 0), y); for (let y = h; y >= 0; y -= 3) g.lineTo(w - lat(y, 1), y); g.closePath(); g.clip();
      g.fillStyle = '#c4a873'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1300; i++) { g.fillStyle = i % 2 ? `rgba(92,62,24,${0.03 + rnd() * 0.08})` : `rgba(246,224,170,${0.03 + rnd() * 0.09})`; const L = 200 + rnd() * 800; g.fillRect(rnd() * w - 100, rnd() * h, L, 1 + rnd() * 2.4); }
      for (let i = 0; i < 700; i++) { g.fillStyle = i % 2 ? 'rgba(92,62,24,.055)' : 'rgba(246,224,170,.06)'; const L = 100 + rnd() * 400, y = rnd() * (h - L); g.fillRect(rnd() * w, y, 1 + rnd() * 3, L); }
      for (let i = 0; i < 26; i++) { const x = rnd() * w, y = 110 + rnd() * (h - 220), q = 26 + rnd() * 84, d = g.createRadialGradient(x, y, q * 0.2, x, y, q); d.addColorStop(0, 'rgba(84,48,14,.10)'); d.addColorStop(0.82, 'rgba(84,48,14,.17)'); d.addColorStop(1, 'rgba(84,48,14,0)'); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2); }
      // grandi figure sbiadite dietro ai deck
      const F = [['anubi', 300, 160], ['thot', 724, 160], ['soleali', 512, 170], ['scarabeo', 512, 430], ['iside', 290, 470], ['ra', 734, 470], ['barca', 512, 690], ['faraone', 290, 800], ['horus', 734, 800], ['occhio', 512, 910]], TI = ['#7a2c16', '#27574a', '#8a6014', '#234a5e'];
      F.forEach(([n, x, y], i) => { const a = i % 5 < 2 || i > 6 && i < 9 || n === 'iside' || n === 'ra' ? 250 : 150, o = { largo: 230, sp: x > 512 ? 1 : 1 }; g.globalAlpha = 0.17; g.fillStyle = TI[(i + b) % 4]; glifo(g, n, x, y, a, 'sagoma', o); g.globalAlpha = 0.34; g.fillStyle = '#3a200c'; glifo(g, n, x, y, a, 'linee', o); }); g.globalAlpha = 1;
      for (const v of [0, 1]) { const m = v ? w : 0, s = v ? -1 : 1, X = (a, l) => v ? w - a - l : a;
        g.fillStyle = '#4a2a10'; for (const a of [30, 66, 70, 128]) g.fillRect(X(a, 2.5), 0, 2.5, h); scaletta(g, X(35, 28), 0, 28, h, 32, i => ['#8c3218', '#d8b866', '#1f5a4c', '#d8b866', '#2a4a6a', '#d8b866', '#a8741a', '#d8b866'][i % 8]);
        g.fillStyle = 'rgba(52,28,10,.82)'; for (let i = 0; i < 20; i++) glifo(g, FILA[(i * 3 + v * 8 + b * 5) % FILA.length], m + s * 99, 26 + i * 51.2, 36, 'linee', { largo: 42 });
        const d = g.createLinearGradient(m, 0, m + s * 54, 0); d.addColorStop(0, 'rgba(48,26,6,.72)'); d.addColorStop(1, 'rgba(48,26,6,0)'); g.fillStyle = d; g.fillRect(v ? w - 54 : 0, 0, 54, h); } },
    alto(g, w, h) { sd = 57 + b; g.fillStyle = gr(140); g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.09)`; g.fillRect(rnd() * w - 60, rnd() * h, 120 + rnd() * 500, 1.5 + rnd() * 2); } for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.05)`; g.fillRect(rnd() * w, rnd() * h, 2, 120 + rnd() * 200); }
      for (const y of [90, 340, 610, 850]) { const q = g.createLinearGradient(0, y - 16, 0, y + 16); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.42, 'rgba(255,255,255,.3)'); q.addColorStop(0.5, 'rgba(0,0,0,.42)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, y - 16, w, 32); } crepe(g, w, h, 5, 90); } }));
  /* pomello d'oro in fondo alle aste del papiro: girato al tornio, coi solchi */
  const gPomo = tornio([[0.0001, 0], [0.075, 0.005], [0.085, 0.03], [0.06, 0.045], [0.04, 0.06], [0.036, 0.09], [0.062, 0.105], [0.082, 0.14], [0.078, 0.18], [0.045, 0.215], [0.0001, 0.225]], 32, 8, 0.1);

  return { oro, ebano, colonna, fregio, striscia, pannello, targa, gioiello, papiro, gPomo, solido };
}

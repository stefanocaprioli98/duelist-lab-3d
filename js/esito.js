/* ============================================================
   Duelist Lab 3D · VITTORIA / SCONFITTA, attaccata all'azzeramento dei Life Points
   Un'unica sequenza, senza stacchi:
   1) i Life Points rimasti compaiono grandi al centro e precipitano a 0, sempre più rossi e tremanti
   2) lo 0 si crepa ed esplode
   3) le sue schegge tornano indietro e si ricompongono nella parola, che si salda con un colpo di luce
   4) Vittoria: metallo dorato, raggi e braci che salgono. Sconfitta: metallo rosso che si spacca e crolla in cenere
   La usano sia il finale normale (vista.js) sia le scene dei colpi finali (finali.js).
   creaEsito(tela, { tipo: 'won' | 'lost' | 'pari', lp, calmo }) → { misura(), disegna(t) }: tutto dipende solo dal tempo t
   ============================================================ */
export const DURATA = 5.8, ZERO = 1.5, SCOPPIO = 1.82, SALDA = 2.62, USCITA = 5.05;
const PAROLA = { won: 'VITTORIA', lost: 'SCONFITTA', pari: 'PAREGGIO' };
const TINTE = {
  won: { m: ['#fffef2', '#ffe08a', '#f2a51f', '#7d3f00', '#ffb52e', '#ffeeb0', '#b86c0c'], lato: '#3a1c00', bordo: '#160a00', luce: '255,186,74', caldo: '255,240,205' },
  lost: { m: ['#ffeceb', '#ff7d74', '#d81a30', '#3a0006', '#b50f26', '#ff6a5e', '#4d000a'], lato: '#200004', bordo: '#0a0002', luce: '255,44,58', caldo: '255,205,195' },
  pari: { m: ['#ffffff', '#dfe8f4', '#93a4ba', '#2c3645', '#8b9db5', '#eaf2fb', '#4a586b'], lato: '#141b26', bordo: '#05080d', luce: '150,190,255', caldo: '235,244,255' } };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sg = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const out = k => 1 - (1 - k) ** 3, inn = k => k * k * k, colpo = (t, a, d) => t < a ? 0 : Math.max(0, 1 - (t - a) / d) ** 2;
const semi = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const SPAZIO = 0.095;   // aria tra una lettera e l'altra, in parti del corpo
const FONT = '"Chakra Petch","Arial Narrow",sans-serif';

/* La scritta si disegna più grande del necessario e si rimpicciolisce: i bordi restano lisci anche sugli schermi da PC
   (un punto per pixel). W, H e cy sono nelle misure dello schermo: si disegna sempre con drawImage(c, x, y, W, H) */
function metallo(testo, corpo, C, op) { const n = corpo > 260 ? 1.5 : 2, m = fondi(testo, corpo * n, C, op); return { c: m.c, viso: m.viso, W: m.W / n, H: m.H / n, cy: m.cy / n }; }
/* raggi di luce calcolati punto per punto: profilo morbido in ogni direzione, niente bordi da ingrandire. Al centro sono
   spenti (lì c'è la scritta) e si consumano prima dei bordi. Una grana leggerissima evita le fasce di colore */
function luce(C, seme, quanti) {
  const n = 640, M = 4096, r = semi(seme), forza = new Float32Array(M), lungo = new Float32Array(M).fill(0.3);
  for (let i = 0; i < quanti; i++) {
    const a = (i + r() * 0.9) / quanti * M, l = M / 6.283 * (0.032 + r() ** 2 * 0.075), f = 0.25 + r() * 0.6, R = 0.5 + r() * 0.5;
    for (let k = -Math.ceil(l * 3.2); k <= l * 3.2; k++) { const j = (Math.round(a + k) % M + M) % M, w = f * Math.exp(-(k * k) / (l * l)); lungo[j] = (lungo[j] * (forza[j] + 0.02) + R * w) / (forza[j] + 0.02 + w); forza[j] += w; }
  }
  const c = tela(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), D = im.data, A = C.luce.split(',').map(Number), B = C.caldo.split(',').map(Number);
  for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o += 4) {
    const X = (x + 0.5) / n * 2 - 1, Y = (y + 0.5) / n * 2 - 1, q = Math.sqrt(X * X + Y * Y); if (q >= 1) continue;
    const u = (Math.atan2(Y, X) / 6.28318530718 + 1) * M, j = Math.floor(u), k = u - j, a = j % M, b = (a + 1) % M, L = lungo[a] * (1 - k) + lungo[b] * k, v = q / L; if (v >= 1) continue;
    const e = Math.min(1, q / 0.16), luc = (forza[a] * (1 - k) + forza[b] * k) * (1 - v) ** 1.7 * e * e * (3 - 2 * e), t = Math.max(0, 1 - q * 2.4);
    for (let h = 0; h < 3; h++) D[o + h] = A[h] + (B[h] - A[h]) * t;
    D[o + 3] = Math.min(255, luc * 200 + Math.random() - 0.5);
  }
  g.putImageData(im, 0, 0); return c;
}

/* scritta di metallo in rilievo: facce lucide con l'orizzonte riflesso, spessore, bordo scuro. arco: le lettere crescono verso i lati */
function fondi(testo, corpo, C, { arco = 0, alto = 1, crepe = 0, seme = 3 } = {}) {
  const m0 = tela(1, 1).getContext('2d'); m0.font = `700 ${corpo}px ${FONT}`;
  const sp = corpo * SPAZIO, larghi = [...testo].map(c => m0.measureText(c).width + sp), w = larghi.reduce((a, b) => a + b, -sp), pad = corpo * 0.42;
  const W = w + pad * 2, h0 = corpo * 1.15, r = semi(seme * 97 + 11), scrivi = (g, fn) => { let x = pad; [...testo].forEach((c, i) => { g[fn](c, x, h0 * 0.53); x += larghi[i]; }); };
  const piano = tela(W, h0), g = piano.getContext('2d'); g.font = m0.font; g.textBaseline = 'middle';
  const y0 = h0 * 0.53 - corpo * 0.38, y1 = h0 * 0.53 + corpo * 0.36, q = g.createLinearGradient(0, y0, 0, y1);
  [0, 0.2, 0.46, 0.52, 0.6, 0.84, 1].forEach((k, i) => q.addColorStop(k, C.m[i])); g.fillStyle = q; scrivi(g, 'fillText');
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 150; i++) { g.strokeStyle = r() > 0.5 ? `rgba(255,255,255,${r() * 0.09})` : `rgba(0,0,0,${r() * 0.1})`; g.lineWidth = Math.max(0.6, corpo * 0.006 * r()); const x = r() * W, y = r() * h0, l = corpo * (0.1 + r() * 0.5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * 0.12); g.stroke(); }
  g.lineWidth = corpo * 0.034; const f = g.createLinearGradient(0, y0, 0, y1); f.addColorStop(0, 'rgba(255,255,255,.95)'); f.addColorStop(0.5, 'rgba(255,255,255,.25)'); f.addColorStop(1, 'rgba(0,0,0,.55)'); g.strokeStyle = f; scrivi(g, 'strokeText');
  for (let i = 0; i < crepe; i++) { let x = pad + r() * w, y = r() > 0.5 ? y0 : y1, a = (y === y0 ? 1.57 : -1.57) + (r() - 0.5); const p = [[x, y]]; for (let k = 0; k < 7; k++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * corpo * 0.12; y += Math.sin(a) * corpo * 0.12; p.push([x, y]); }
    for (const [c, l, d] of [['rgba(0,0,0,.85)', 0.022, 0], ['rgba(255,220,200,.45)', 0.008, corpo * 0.012]]) { g.strokeStyle = c; g.lineWidth = corpo * l; g.beginPath(); p.forEach(([a1, b1], k) => g[k ? 'lineTo' : 'moveTo'](a1 + d, b1 + d)); g.stroke(); } }
  /* arco: colonna per colonna, più alte ai lati */
  const kx = x => alto * (1 + arco * (Math.abs(x / W * 2 - 1) ** 1.8)), sp3 = Math.round(corpo * 0.085), H = h0 * alto * (1 + arco) + sp3 + pad * 0.3;
  const curva = tela(W, H), gc = curva.getContext('2d'), cy = (H - sp3) / 2;
  if (arco || alto !== 1) for (let x = 0; x < W; x++) { const k = kx(x); gc.drawImage(piano, x, 0, 1, h0, x, cy - h0 * k / 2, 1, h0 * k); } else gc.drawImage(piano, 0, cy - h0 / 2);
  const tinta = c => { const t = tela(W, H), a = t.getContext('2d'); a.drawImage(curva, 0, 0); a.globalCompositeOperation = 'source-in'; a.fillStyle = c; a.fillRect(0, 0, W, H); return t; };
  const esce = tela(W, H), ge = esce.getContext('2d'), nero = tinta(C.bordo), lato = tinta(C.lato), b = corpo * 0.03;
  for (let i = 0; i < 24; i++) for (const y of [0, sp3]) ge.drawImage(nero, Math.cos(i / 24 * 6.283) * b, Math.sin(i / 24 * 6.283) * b + y);
  for (let i = sp3; i > 0; i--) ge.drawImage(i > sp3 - 2 ? nero : lato, 0, i);
  ge.drawImage(curva, 0, 0);
  return { c: esce, viso: curva, W, H, cy };
}

export function creaEsito(cv, { tipo = 'won', lp = 8000, calmo = false } = {}) {
  const g = cv.getContext('2d'), C = TINTE[tipo], parola = PAROLA[tipo], bianco = TINTE.pari;
  let W = 0, H = 0, d = 1, P = null, Z = null, Zc = null, pezzi = [], corpoN = 0, riga = null;
  const scint = (() => { const c = tela(64, 64), q = c.getContext('2d'), s = q.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, `rgba(${C.caldo},1)`); s.addColorStop(0.25, `rgba(${C.luce},.75)`); s.addColorStop(1, `rgba(${C.luce},0)`); q.fillStyle = s; q.fillRect(0, 0, 64, 64); return c; })();
  const fasci = [luce(C, 77, 17), luce(C, 191, 11)];
  const r0 = semi(41), braci = Array.from({ length: 70 }, () => Array.from({ length: 7 }, r0)), detriti = Array.from({ length: 54 }, () => Array.from({ length: 7 }, r0));

  function misura() {
    const q = cv.getBoundingClientRect(), w = q.width || innerWidth, h = q.height || innerHeight;
    d = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3e6 / (w * h))); W = cv.width = Math.round(w * d); H = cv.height = Math.round(h * d); g.imageSmoothingQuality = 'high';
    const dritto = h > w, largo = Math.min(W * (dritto ? 0.97 : 0.8), H * 1.75), prova = tela(1, 1).getContext('2d'); prova.font = `700 100px ${FONT}`;
    const corpo = largo / (prova.measureText(parola).width / 100 + parola.length * SPAZIO + 0.55);
    P = metallo(parola, corpo, C, { arco: 0.2, alto: dritto ? 1.45 : 1.1, crepe: tipo === 'lost' ? 16 : 0 });
    corpoN = Math.min(W * 0.3, H * 0.34); Z = metallo('0', corpoN * 1.15, bianco, { alto: 1.1, seme: 5 }); Zc = metallo('0', corpoN * 1.15, bianco, { alto: 1.1, crepe: 11, seme: 5 });
    /* la parola divisa in schegge irregolari: griglia con i nodi spostati */
    const nx = 17, ny = 4, r = semi(29), N = (i, j) => nodi[j * (nx + 1) + i], nodi = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) nodi.push([(i + (i && i < nx ? (r() - 0.5) * 0.8 : 0)) / nx * P.W, (j + (j && j < ny ? (r() - 0.5) * 0.7 : 0)) / ny * P.H]);
    pezzi = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = [N(i, j), N(i + 1, j), N(i + 1, j + 1), N(i, j + 1)], x = p.reduce((a, b) => a + b[0], 0) / 4, y = p.reduce((a, b) => a + b[1], 0) / 4, a = r() * 6.283; pezzi.push({ p, x, y, dx: Math.cos(a), dy: Math.sin(a), f: 0.35 + r() * 0.75, g: (r() - 0.5) * 9, a: r(), b: r() }); }
    riga = tela(P.W, P.H);
  }
  const alone = (x, y, rx, ry, a) => { if (a <= 0.004) return; g.globalAlpha = Math.min(1, a); g.drawImage(scint, x - rx, y - ry, rx * 2, ry * 2); };
  const onda = (x, y, k, R, a) => { if (k <= 0 || k >= 1) return; const e = R * out(k), s = g.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [p, f] of [[0, 0], [0.72 + k * 0.12, 0], [0.93, 0.35], [0.985, 1], [1, 0]]) s.addColorStop(p, `rgba(${f === 1 ? C.caldo : C.luce},${f})`); g.save(); g.globalAlpha = (1 - k) ** 1.4 * a; g.translate(x, y); g.scale(e, e * 0.5); g.fillStyle = s; g.fillRect(-1, -1, 2, 2); g.restore(); };
  const scheggia = (q, x, y, rot, s, a) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.scale(s, s); g.beginPath(); q.p.forEach(([a1, b1], i) => g[i ? 'lineTo' : 'moveTo'](a1 - q.x, b1 - q.y)); g.closePath(); g.clip(); g.drawImage(P.c, -q.x, -q.y, P.W, P.H); g.restore(); };

  function disegna(t) {
    if (!P) misura();
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); if (t < 0 || t >= DURATA) return;
    const via = sg(t, USCITA, DURATA), cx = W / 2, cy = H * 0.48, px = cx - P.W / 2, py = cy - P.cy;
    /* fondo che si scurisce ai bordi: la luce resta sulla scritta */
    { const a = sg(t, 0, 0.5) * (1 - via), s = g.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(W, H) * 0.55); s.addColorStop(0, `rgba(0,0,0,${0.5 * a})`); s.addColorStop(0.45, `rgba(0,0,0,${0.45 * a})`); s.addColorStop(1, `rgba(0,0,0,${0.86 * a})`); g.fillStyle = s; g.fillRect(0, 0, W, H); }
    const forza = calmo ? 0.3 : 1, tr = (calmo ? 0 : 1) * d * (t < SCOPPIO ? 9 * inn(sg(t, 0.3, ZERO)) : 16 * colpo(t, SCOPPIO, 0.5) + 20 * colpo(t, SALDA, 0.45)), w = Math.floor(t * 45);
    g.save(); g.translate(Math.sin(w * 12.9) * tr, Math.cos(w * 7.3) * tr);

    if (t < SCOPPIO) {   /* 1 · i Life Points precipitano */
      const e = sg(t, 0, 0.28), k = sg(t, 0.3, ZERO), n = Math.round(lp * (1 - k * k * (3 - 2 * k))), z = (calmo ? 1 : mix(2.1, 1, out(e))) * (1 + 0.18 * inn(k)), rosso = inn(k);
      g.globalCompositeOperation = 'lighter'; alone(cx, cy, corpoN * (2.2 + rosso), corpoN * (1.1 + rosso * 0.6), (0.18 + 0.5 * rosso) * e);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = e; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `700 ${corpoN * 0.17}px ${FONT}`; g.fillStyle = '#eef2ff'; g.shadowColor = '#000'; g.shadowBlur = 10 * d; if ('letterSpacing' in g) g.letterSpacing = corpoN * 0.06 + 'px';
      g.globalAlpha = e * (1 - sg(t, ZERO, ZERO + 0.12)); g.fillText('LIFE POINTS', cx + corpoN * 0.03, cy - corpoN * 0.74); if ('letterSpacing' in g) g.letterSpacing = '0px'; g.shadowBlur = 0;
      g.translate(cx, cy); g.globalAlpha = e;
      if (n > 0) {
        g.scale(z, z * 1.1); g.font = `700 ${corpoN}px ${FONT}`; g.lineJoin = 'round'; const s = String(n);
        /* scia verticale: le cifre corrono verso il basso */
        if (!calmo && k > 0 && k < 1) for (let i = 3; i > 0; i--) { g.globalAlpha = e * 0.13; g.fillStyle = `rgb(${C.luce})`; g.fillText(s, 0, -i * corpoN * 0.075 * Math.sin(k * 3.14)); }
        g.globalAlpha = e; g.lineWidth = corpoN * 0.07; g.strokeStyle = '#07060a'; g.strokeText(s, 0, corpoN * 0.035); g.fillStyle = '#23222c'; g.fillText(s, 0, corpoN * 0.05);
        const q = g.createLinearGradient(0, -corpoN * 0.38, 0, corpoN * 0.38), R = (a, b) => `rgb(${mix(a, 255, rosso * 0.6) | 0},${mix(a, b, rosso) | 0},${mix(a + 6, b, rosso) | 0})`; q.addColorStop(0, '#fff'); q.addColorStop(0.45, R(205, 120)); q.addColorStop(0.53, R(90, 10)); q.addColorStop(0.62, R(165, 60)); q.addColorStop(1, '#fff'); g.fillStyle = q; g.fillText(s, 0, 0);
      } else {   /* lo 0 si crepa */
        const c = sg(t, ZERO, SCOPPIO), zz = 1.18 * (1 + 0.16 * colpo(t, ZERO, 0.25) + 0.1 * inn(c)); g.scale(zz, zz); g.drawImage(Z.c, -Z.W / 2, -Z.cy, Z.W, Z.H); g.globalAlpha = sg(c, 0.1, 0.45); g.drawImage(Zc.c, -Zc.W / 2, -Zc.cy, Zc.W, Zc.H);
        g.globalCompositeOperation = 'lighter'; alone(0, 0, corpoN * 0.9, corpoN * 0.9, inn(c) * 1.2);
      }
      g.restore();
    } else {
      /* luce dietro alla parola */
      const v = sg(t, SCOPPIO, SCOPPIO + 0.5) * (1 - via), nasce = sg(t, SALDA - 0.05, SALDA + 0.35), Rg = Math.hypot(W, H) * 0.62;
      g.globalCompositeOperation = 'lighter';
      /* due ventagli che girano piano in versi opposti e respirano: la luce esce da dietro la scritta */
      if (nasce > 0) fasci.forEach((im, i) => { const e = Rg * (i ? 0.82 : 1) * (0.55 + 0.45 * out(nasce)); g.save(); g.translate(cx, cy); g.rotate((calmo ? 0 : t) * (i ? -0.035 : 0.045) * (tipo === 'lost' ? 0.5 : 1)); g.globalAlpha = nasce * (1 - via) * (tipo === 'lost' ? 0.42 : 0.55) * (0.88 + (calmo ? 0 : 0.12) * Math.sin(t * 1.7 + i * 2.6)) + 0.3 * colpo(t, SALDA, 0.9) * (1 - via); g.drawImage(im, -e, -e, e * 2, e * 2); g.restore(); });
      alone(cx, cy, P.W * 0.62, P.H * 0.95, (0.3 + 0.55 * colpo(t, SALDA, 0.8)) * v);
      alone(cx, cy, corpoN * 3 * (0.4 + out(sg(t, SCOPPIO, SCOPPIO + 0.35))), corpoN * 2.6 * (0.4 + out(sg(t, SCOPPIO, SCOPPIO + 0.35))), colpo(t, SCOPPIO, 0.55) * forza);
      onda(cx, cy, sg(t, SCOPPIO, SCOPPIO + 0.7), W * 0.62, 0.9 * forza); onda(cx, cy, sg(t, SALDA, SALDA + 0.9), W * 0.95, forza); onda(cx, cy, sg(t, SALDA + 0.12, SALDA + 0.9), W * 0.6, 0.6 * forza);
      g.globalCompositeOperation = 'source-over';
      /* detriti dello 0 che volano via */
      const kd = t - SCOPPIO; if (!calmo && kd < 1.6) for (const q of detriti) { const a = q[0] * 6.283, f = out(cl(kd / 1.4)) * W * (0.2 + q[1] * 0.6), x = cx + Math.cos(a) * f, y = cy + Math.sin(a) * f * 0.75 + kd * kd * H * 0.16, s = corpoN * (0.02 + q[2] ** 2 * 0.1); g.save(); g.globalAlpha = 1 - sg(kd, 0.9, 1.6); g.translate(x, y); g.rotate(q[3] * 6 + kd * (q[4] - 0.5) * 16); g.fillStyle = q[5] > 0.55 ? '#f4f6fb' : q[5] > 0.25 ? '#8d93a1' : '#2a2a34'; g.beginPath(); g.moveTo(-s, -s * 0.5); g.lineTo(s, -s * q[6]); g.lineTo(s * (q[4] - 0.3), s); g.fill(); g.restore(); }
      /* 3 · le schegge si ricompongono nella parola */
      if (calmo) { g.globalAlpha = sg(t, SCOPPIO, SALDA) * (1 - via); g.drawImage(P.c, px, py, P.W, P.H); }
      else if (t < SALDA) {
        for (const q of pezzi) {
          const u = sg(t, SCOPPIO + q.a * 0.05, SALDA - 0.02 - q.b * 0.12), e = out(cl(u / 0.5)), r = inn(cl((u - 0.32) / 0.68)), ex = cx + q.dx * q.f * W * 0.42 * e, ey = cy + q.dy * q.f * Math.min(H * 0.34, W * 0.6) * e, x = mix(ex, px + q.x, r), y = mix(ey, py + q.y, r);
          scheggia(q, x, y, q.g * (1 - r) * (0.4 + e * 0.6), mix(0.45, 1, r), 1); g.globalCompositeOperation = 'lighter'; alone(x, y, corpoN * 0.16, corpoN * 0.16, 0.55 * (1 - r * 0.6)); g.globalCompositeOperation = 'source-over'; }
      } else {
        const z = 1 + 0.22 * colpo(t, SALDA, 0.3) + 0.012 * (t - SALDA) + (tipo === 'lost' ? 0 : 0.14 * inn(via)), rotta = tipo === 'lost' ? sg(t, SALDA + 0.75, SALDA + 0.95) : 0;
        g.translate(cx, cy); g.scale(z, z); g.translate(-cx, -cy);
        if (rotta > 0) for (const q of pezzi) {   /* sconfitta: la parola si spacca, poi crolla */
          const c = Math.max(0, t - USCITA + 0.25 - q.a * 0.45), s = rotta * corpoN; scheggia(q, px + q.x + (q.dx * 0.018 + (q.x / P.W - 0.5) * 0.09) * s, py + q.y + (q.dy * 0.022 + q.a * 0.03) * s + c * c * H * 0.9, q.g * (0.006 * rotta + c * 0.25), 1, 1 - via * via); }
        else { g.globalAlpha = 1 - via; g.drawImage(P.c, px, py, P.W, P.H); }
        /* riflesso che scorre sul metallo */
        for (const a of [SALDA + 0.3, SALDA + 1.55]) { const k = sg(t, a, a + 0.7); if (k <= 0 || k >= 1 || tipo === 'lost' && a > SALDA + 1) continue; const q = riga.getContext('2d'), x = mix(-0.2, 1.2, k) * P.W, l = P.H * 0.35; q.globalCompositeOperation = 'copy'; q.drawImage(P.viso, 0, 0, P.W, P.H); q.globalCompositeOperation = 'source-in'; const s = q.createLinearGradient(x - l, 0, x + l, P.H * 0.35); s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(0.5, 'rgba(255,255,255,.95)'); s.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = s; q.fillRect(0, 0, P.W, P.H); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.85 * (1 - via); g.drawImage(riga, px, py); g.globalCompositeOperation = 'source-over'; }
        /* appena saldata è incandescente */
        const inc = colpo(t, SALDA, 0.7); if (inc > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = inc; g.drawImage(P.viso, px, py, P.W, P.H); g.globalAlpha = 1; }
      }
      g.restore(); g.globalCompositeOperation = 'lighter';
      /* lama di luce orizzontale, braci o cenere */
      alone(cx, cy, W * (0.4 + 0.5 * out(sg(t, SALDA, SALDA + 0.3))), H * 0.014 + H * 0.03 * colpo(t, SALDA, 0.5), (colpo(t, SALDA, 1.1) * 1.3 + 0.12 * nasce) * (1 - via));
      const kb = t - SALDA + 0.1; if (kb > 0) for (const q of braci) { const vita = 1.3 + q[2] * 1.8, a = (kb + q[3] * vita) % vita, f = a / vita, giu = tipo === 'lost', s = d * (1.5 + q[4] ** 3 * 9), x = cx + (q[0] - 0.5) * W * 1.05 + Math.sin(t * (1 + q[5] * 2) + q[6] * 6) * 14 * d, y = giu ? cy - P.H * 0.5 + (q[1] * 0.8 + f * 0.7) * H * 0.6 : cy + P.H * 0.6 + (q[1] * 0.35 - f * (0.5 + q[1] * 0.4)) * H * 0.75; alone(x, y, s, s, Math.sin(f * 3.14) * 0.95 * sg(kb, 0, 0.3) * (1 - via)); }
    }
    /* lampi */
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; const l = (colpo(t, SCOPPIO, 0.28) * 0.75 + colpo(t, SALDA, 0.32) * 0.8) * (calmo ? 0 : 1); if (l > 0.01) { g.fillStyle = `rgba(${C.caldo},${Math.min(0.9, l)})`; g.fillRect(0, 0, W, H); }
  }
  return { misura, disegna };
}

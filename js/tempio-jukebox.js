/* ============================================================
   Duelist Lab 3D · TEMPIO · JUKEBOX (stanza delle Impostazioni, sotto gli ingranaggi)
   - mobile ad arco d'ebano e oro con tubi di luce, Occhio del Millennio, disco solare e cobra; in facciata un papiro lungo teso tra due rulli
   - spartito(): pagina manoscritta disegnata qui (canto e pianoforte, musica inventata), geroglifici al posto delle parole
   - jukebox(g, H) → { g, posa(dt, suona, bassi) }: mentre la musica suona il papiro sale, i rulli girano e la luce verde lampeggia sui bassi. Il pannello è in jukebox.js
   ============================================================ */
import { G as GLIFI } from './tempio-glifi.js';
const T = window.THREE, PI = Math.PI;

function spartito(c, w, h) {
  let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, j = a => (rn() - 0.5) * a, INK = '#171d2e', SEGNO = '#7d1d0c';
  // carta: beige, fibre, macchie d'età
  c.fillStyle = '#d3b27a'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${i % 2 ? '104,72,36' : '255,240,205'},${0.04 + rn() * 0.09})`; if (i % 3) c.fillRect(rn() * w, rn() * h, 50 + rn() * 220, 1 + rn()); else c.fillRect(rn() * w, rn() * h, 1 + rn(), 30 + rn() * 130); }
  for (let i = 0; i < 24; i++) { const x = rn() * w, y = rn() * h, q = 20 + rn() * 100, l = c.createRadialGradient(x, y, 0, x, y, q); l.addColorStop(0, `rgba(108,66,24,${rn() * 0.26})`); l.addColorStop(1, 'rgba(108,66,24,0)'); c.fillStyle = l; c.fillRect(x - q, y - q, q * 2, q * 2); }
  const SIS = 5, P0 = h * 0.975 / SIS, st = P0 / 26.6, x0 = w * 0.045, x1 = w * 0.965;
  c.lineCap = c.lineJoin = 'round';
  const lin = (a, b, d, e, l) => { c.strokeStyle = INK; c.lineWidth = l * st; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + d) / 2 + j(st * 0.2), (b + e) / 2 + j(st * 0.2), d, e); c.stroke(); };
  const testa = (x, y, vuota) => { c.save(); c.translate(x + j(st * 0.14), y + j(st * 0.14)); c.rotate(-0.4 + j(0.3)); c.beginPath(); c.ellipse(0, 0, st * (0.72 + j(0.12)), st * (0.52 + j(0.1)), 0, 0, 7); if (vuota) { c.strokeStyle = INK; c.lineWidth = st * 0.26; c.stroke(); } else { c.fillStyle = INK; c.fill(); } c.restore(); };
  const tagli = (x, y, y0) => { for (let t = y0 - st; t >= y - st * 0.3; t -= st) lin(x - st * 1.1, t, x + st * 1.1, t + j(2), 0.16); for (let t = y0 + st * 5; t <= y + st * 0.3; t += st) lin(x - st * 1.1, t, x + st * 1.1, t + j(2), 0.16); };
  const segno = (x, y) => { if (rn() < 0.5) { lin(x, y - st * 1.7, x, y + st * 0.6, 0.18); c.lineWidth = st * 0.22; c.beginPath(); c.ellipse(x + st * 0.35, y + st * 0.1, st * 0.36, st * 0.48, 0.5, 0, 7); c.stroke(); } else { for (const d of [-0.24, 0.24]) lin(x + d * st, y - st * 0.95, x + d * st, y + st * 0.95, 0.15); for (const d of [-0.32, 0.32]) lin(x - st * 0.55, y + d * st + st * 0.14, x + st * 0.55, y + d * st - st * 0.14, 0.26); } };
  // legatura a pennarello: sottile ai capi, grossa in mezzo
  const lega = (a, b, d, e, su) => { c.fillStyle = 'rgba(36,46,74,.86)'; const m = (a + d) / 2, y = (b + e) / 2 + su * st; c.beginPath(); c.moveTo(a, b); c.bezierCurveTo(a + (m - a) * 0.5, y, d - (d - m) * 0.5, y, d, e); c.bezierCurveTo(d - (d - m) * 0.5, y + st * 0.62, a + (m - a) * 0.5, y + st * 0.62, a, b); c.fill(); };
  const via = (p, x, y) => { c.save(); c.translate(x, y); c.scale(st, st); c.strokeStyle = INK; c.lineWidth = 0.3; c.stroke(new Path2D(p)); c.restore(); };
  const violino = (x, y0) => via('M0 .1C-.7-.3-.6-1.2.2-1.2C1.3-1.2 1.4.9.1.95C-1.6 1-1.9-1.1-.7-2.2C.2-3 .9-3.8.7-4.9C.5-5.6-.1-5-.05-4L.5 2C.6 3-.7 3.1-.8 2.3', x, y0 + st * 3);
  const basso = (x, y0) => { via('M-.8.1C-.8-1.2 1.1-1.3 1.1.2C1.1 1.5.1 2.3-1 2.8M1.75-.5L1.8-.45M1.75.5L1.8.55', x, y0 + st); testa(x - st * 0.7, y0 + st); };
  const glifo = (n, x, y, a) => { c.save(); c.translate(x, y); const k = a / GLIFI[n][1]; c.rotate(j(0.12)); c.scale(k, k); const p = new Path2D(GLIFI[n][2]); c.fillStyle = c.strokeStyle = SEGNO; c.lineWidth = 3; c.fill(p); c.stroke(p); c.restore(); };
  const scritta = (t, x, y, a) => { c.fillStyle = INK; c.font = `italic 700 ${a * st}px Georgia, "Times New Roman", serif`; c.fillText(t, x, y); };
  /* note di una battuta: L = [[posizioni in mezzi spazi dalla riga in alto], …]; tr = travi (0 = gambi sciolti), vuota = minime */
  function note(x, dx, y0, L, su, tr, vuota) {
    const v = su ? -1 : 1, P = L.map((q, i) => ({ x: x + i * dx + j(st * 0.5), y: q.map(k => y0 + k * st / 2) })), n = P.length;
    for (const p of P) for (const y of p.y) { testa(p.x, y, vuota); tagli(p.x, y, y0); }
    const orlo = p => su ? Math.min(...p.y) : Math.max(...p.y), capo = p => su ? Math.max(...p.y) : Math.min(...p.y), g = p => p.x - v * st * 0.6;
    if (!tr || n < 2) { for (const p of P) { const y = orlo(p) + v * st * 3.1; lin(g(p), capo(p), g(p), y, 0.24); if (!vuota && rn() < 0.4) lin(g(p), y, g(p) + st * 0.9, y - v * st * 1.3, 0.3); } return; }
    const a = P[0], b = P[n - 1], k = Math.max(-0.3, Math.min(0.3, (orlo(b) - orlo(a)) / (b.x - a.x))); let q = su ? 1e9 : -1e9;
    for (const p of P) { const y = orlo(p) + v * st * 2.7 - (p.x - a.x) * k; q = su ? Math.min(q, y) : Math.max(q, y); }
    const Y = u => q + (u - a.x) * k; for (const p of P) lin(g(p), capo(p), g(p), Y(p.x), 0.24);
    for (let t = 0; t < tr; t++) lin(g(a), Y(a.x) - v * t * st * 0.85, g(b), Y(b.x) - v * t * st * 0.85 + j(st * 0.3), 0.5);
  }
  const PAROLE = ['ankh', 'gufo', 'canna', 'acqua', 'falco', 'bocca', 'piuma', 'scarabeo', 'pulcino', 'loto', 'mano', 'ibis', 'sole', 'djed', 'leone', 'cobra2'];
  let par = 0;
  for (let s = 0; s < SIS; s++) {
    const y1 = h * 0.012 + P0 * s + st * 3.2, y2 = y1 + st * 9.2, y3 = y2 + st * 8.6;
    for (const y of [y1, y2, y3]) for (let i = 0; i < 5; i++) lin(x0, y + i * st + j(2), x1, y + i * st + j(2), 0.17);
    lin(x0, y1, x0, y3 + st * 4, 0.24); c.strokeStyle = INK; c.lineWidth = st * 0.42; const m = (y2 + y3 + st * 4) / 2, e = x0 - st * 0.5;
    c.beginPath(); c.moveTo(e, y2); c.bezierCurveTo(e - st * 1.5, y2 + st * 2, e + st * 0.4, m - st * 2, e - st * 1.1, m); c.bezierCurveTo(e + st * 0.4, m + st * 2, e - st * 1.5, y3 + st * 2, e, y3 + st * 4); c.stroke();
    violino(x0 + st * 2, y1); violino(x0 + st * 2, y2); basso(x0 + st * 2, y3);
    for (const [y, o] of [[y1, 0], [y2, 0], [y3, 2]]) [4, 1, 5].forEach((q, i) => { const x = x0 + st * (4.3 + i * 0.95), Y = y + (q + o) * st / 2; lin(x, Y - st * 1.6, x, Y + st * 0.5, 0.18); c.lineWidth = st * 0.22; c.beginPath(); c.ellipse(x + st * 0.32, Y, st * 0.34, st * 0.46, 0.5, 0, 7); c.stroke(); });
    const N = 6 - s % 2, xa = x0 + st * 7.6; let x = xa; const pesi = [...Array(N)].map(() => 0.8 + rn() * 0.5), tot = pesi.reduce((a, b) => a + b, 0);
    for (let b = 0; b < N; b++) {
      const L = (x1 - xa) * pesi[b] / tot, dentro = L - st * 2.2, xn = x + st * 1.6, f = x + L, tipo = (s * 5 + b * 3 + (s > 1 ? 1 : 0)) % 6, qv = () => 1 + Math.floor(rn() * 6);
      lin(f, y1, f + j(3), y1 + st * 4, 0.24); lin(f, y2, f + j(3), y3 + st * 4, 0.24);
      // canto e sue parole (geroglifici)
      if (tipo === 1 || tipo === 4) { note(xn + dentro * 0.2, dentro * 0.5, y1, tipo === 1 ? [[qv()]] : [[qv()], [qv()]], rn() < 0.5, 0, tipo === 1); if (tipo === 1 && b < N - 1) lega(xn + dentro * 0.3, y1 - st * 0.4, f + st * 3, y1 - st * 0.2, -2.2); }
      else { const n = tipo === 5 ? 6 : 4, a = [...Array(n)].map(() => [qv()]), dx = dentro / n; for (let i = 0; i < n; i += 2) note(xn + i * dx, dx, y1, a.slice(i, i + 2), (i + b) % 4 < 2, rn() < 0.8 ? 1 : 2); if (rn() < 0.6) segno(xn - st * 1.1, y1 + st * 2); }
      const np = Math.max(2, Math.round(dentro / (st * 2.7))); for (let i = 0; i < np; i++) glifo(PAROLE[par++ % PAROLE.length], xn + (i + 0.2) * dentro / np, y1 + st * 6.4 + j(st * 0.3), st * (GLIFI[PAROLE[(par - 1) % PAROLE.length]][1] < 50 ? 0.75 : 1.8));
      // mano destra: accordi pieni ribattuti, terzine, minime legate
      const base = 1 + Math.floor(rn() * 3);
      if (tipo === 5 || tipo === 2 || tipo === 0) { const n = tipo === 5 ? 6 : tipo === 2 ? 4 : 5, a = [...Array(n)].map((_, i) => { const q = base + Math.round(j(3)); return tipo === 0 && i % 2 ? [q] : [q, q + 2, q + 4, q + 7]; }); note(xn, dentro / n, y2, a, true, tipo === 5 ? 2 : 1); segno(xn - st * 1.2, y2 + st * 3); }
      else if (tipo === 1) { note(xn + dentro * 0.15, 1, y2, [[base, base + 3, base + 5]], false, 0, true); lega(xn + dentro * 0.25, y2 + st * 4.6, f + st * 2, y2 + st * 4.6, 1.6); }
      else { note(xn, dentro / 5, y2, [[7], [5, 3], [2]], false, 1); note(xn + dentro * 0.6, dentro / 5, y2, [[4, 6], [1, 3]], true, 1); }
      if ((s + b) % 3 === 0) scritta(['p', 'mf', 'cresc.', 'mp', 'f'][(s * 2 + b) % 5], xn, y2 + st * 6.7, 2.1);
      // mano sinistra: ottave gravi e arpeggi che salgono
      if (tipo % 3 === 1) { note(xn + st * 0.5, 1, y3, [[9, 11, 13]], false, 0); note(xn + dentro * 0.5, dentro * 0.28, y3, [[2, 5], [1, 4]], true, 0); }
      else { const n = tipo === 5 ? 6 : 5; note(xn, dentro / n, y3, [...Array(n)].map((_, i) => i ? [Math.round(8 - i * 8 / n + j(1.5))] : [10, 12]), tipo % 2 === 0, 1); if (tipo === 3) lega(xn, y3 - st * 1, xn + dentro * 0.9, y3 - st * 2.6, -2); }
      x = f;
    }
    if (s === SIS - 1) lin(x1 - st * 0.8, y1, x1 - st * 0.8, y3 + st * 4, 0.24);
  }
}

/* Occhio del Millennio: sfera d'oro, due palpebre in rilievo che si allungano ai lati, bulbo d'oro nel buio con iride e pupilla (r = raggio) */
function occhioMillennio(p, oro, r) {
  const o = new T.Group(), nero = new T.MeshBasicMaterial({ color: 0, side: T.DoubleSide, transparent: true }), V = (x, y, z) => new T.Vector3(x, y, z), m = (geo, mat, x = 0, y = 0, z = 0) => { const q = new T.Mesh(geo, mat); q.position.set(x, y, z); if (mat === nero) q.renderOrder = 5; o.add(q); return q; };   // il nero si disegna dopo gli aloni, se no lo schiariscono
  o.scale.setScalar(r); p.add(o);
  m(new T.SphereGeometry(1, 40, 28), oro).scale.z = 0.55;
  const s = new T.Shape(); s.moveTo(-0.8, 0); s.lineTo(-0.36, 0.38); s.lineTo(0, 0.55); s.lineTo(0.36, 0.38); s.lineTo(0.8, 0); s.lineTo(0.36, -0.38); s.lineTo(0, -0.55); s.lineTo(-0.36, -0.38); s.closePath(); m(new T.ShapeGeometry(s, 20), nero, 0, 0, 0.57);
  m(new T.SphereGeometry(0.31, 28, 20), oro, 0, 0, 0.5); m(new T.TorusGeometry(0.155, 0.03, 10, 32), oro, 0, 0, 0.785); m(new T.CircleGeometry(0.135, 28), nero, 0, 0, 0.815);
  for (const v of [1, -1]) {   // palpebra di sopra e di sotto, con un solco scuro lungo il bordo esterno
    const c = (d, z) => new T.CatmullRomCurve3([[-1.02, 0.12, 0.3], [-0.68, 0.15, 0.5], [-0.36, 0.38, 0.6], [0, 0.55, 0.62], [0.36, 0.38, 0.6], [0.68, 0.15, 0.5], [1.02, 0.12, 0.3]].map(([x, y, q]) => V(x, v * (y + d), q + z)));
    m(new T.TubeGeometry(c(0, 0), 48, 0.115, 12), oro); m(new T.TubeGeometry(c(0.125, -0.02), 48, 0.022, 6), nero);
    for (const e of [-1, 1]) m(new T.SphereGeometry(0.115, 16, 12), oro, e * 1.02, v * 0.12, 0.3);
  }
  return o;
}

export function jukebox(g, { E, std, box, add, cil, tornio, luceM, alone, tela, TX, env, pietra }) {
  const j = new T.Group(), oro = E.oro, R = 0.56, H = 0.82, F = 0.216, r = R - 0.16; j.scale.setScalar(0.98); j.position.set(0, 0, 0.98); g.add(j);   // R = raggio dell'arco, H = altezza dei fianchi, F = facciata
  const legno = new T.MeshStandardMaterial({ color: '#2a120a', roughness: 0.28, metalness: 0.25, envMap: env, envMapIntensity: 0.9 });
  const lapis = std('#0f3a86', { roughness: 0.3, emissive: '#0b2c78', emissiveIntensity: 0.7 });
  box(j, pietra(1.1), 1.36, 0.1, 0.66, 0, 0.05, 0); box(j, oro, 1.26, 0.03, 0.6, 0, 0.115, 0); box(j, legno, 1.2, 0.09, 0.54, 0, 0.17, 0);
  const c = new T.Group(); c.position.y = 0.21; j.add(c);
  // cassa ad arco e tubi: due bordi d'oro, luce d'ambra e, all'interno, una luce verde uniforme, che si accende un poco di più sui bassi
  const VERDE = ['#d9b95a', '#86912c', '#38561a', '#101c08'];   // vetro acceso da dentro: cuore, corpo, bordo, contorno
  TX.jukVetro = tela(128, 128, (q, w) => {   // come si vede il tubo secondo l'angolo: chiaro di fronte, scuro ai bordi, un riflesso di candela in alto
    const l = q.createRadialGradient(w * 0.5, w * 0.5, 0, w * 0.5, w * 0.5, w * 0.5); VERDE.forEach((k, i) => l.addColorStop([0, 0.34, 0.74, 1][i], k)); q.fillStyle = l; q.fillRect(0, 0, w, w);
    const r = q.createRadialGradient(w * 0.36, w * 0.3, 0, w * 0.36, w * 0.3, w * 0.13); r.addColorStop(0, 'rgba(255,232,170,.6)'); r.addColorStop(1, 'rgba(255,244,214,0)'); q.fillStyle = r; q.fillRect(0, 0, w, w); });
  const s = new T.Shape(); s.moveTo(-R, 0); s.lineTo(-R, H); s.absarc(0, H, R, PI, 0, true); s.lineTo(R, 0); s.closePath(); add(c, new T.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 2, curveSegments: 36 }), legno, 0, 0, -0.2);
  class Giro extends T.Curve { constructor(q, y0) { super(); this.q = q; this.y0 = y0; } getPoint(t) { const { q, y0 } = this, L = H - y0, A = PI * q, u = t * (2 * L + A); if (u < L) return new T.Vector3(-q, y0 + u, 0); if (u < L + A) { const b = PI - (u - L) / q; return new T.Vector3(Math.cos(b) * q, H + Math.sin(b) * q, 0); } return new T.Vector3(q, H - (u - L - A), 0); } }
  const tubo = (q, y0, gr, m, z) => add(c, new T.TubeGeometry(new Giro(q, y0), 80, gr, 10), m, 0, 0, z), ambra = luceM('#ffa63a', 0.6), verde = new T.MeshMatcapMaterial({ matcap: TX.jukVetro }), A0 = ambra.color.clone(), B0 = verde.color.clone();
  tubo(R - 0.012, 0, 0.02, oro, F); tubo(R - 0.145, 0, 0.014, oro, F); tubo(R - 0.055, 0.02, 0.026, ambra, F + 0.012); tubo(R - 0.108, 0.02, 0.021, verde, F + 0.012);
  for (const v of [-1, 1]) for (const y of [0.02, 0.36, H]) box(c, oro, 0.15, 0.035, 0.07, v * (R - 0.078), y, F);
  // fondo della facciata: legno scuro coi raggi, e in alto la lunetta illuminata con lo scarabeo
  TX.jukFondo = tela(256, 512, (q, w, h) => { q.fillStyle = '#120603'; q.fillRect(0, 0, w, h); const l = q.createRadialGradient(w / 2, h * 0.34, 8, w / 2, h * 0.34, h * 0.42); l.addColorStop(0, '#e08a34'); l.addColorStop(0.5, '#7a3a0e'); l.addColorStop(1, '#1a0903'); q.fillStyle = l; q.fillRect(0, 0, w, h);
    q.strokeStyle = 'rgba(20,8,3,.55)'; q.lineWidth = 5; for (let i = 0; i < 40; i++) { const b = i / 40 * PI * 2; q.beginPath(); q.moveTo(w / 2 + Math.cos(b) * 34, h * 0.34 + Math.sin(b) * 34); q.lineTo(w / 2 + Math.cos(b) * 560, h * 0.34 + Math.sin(b) * 560); q.stroke(); } });
  const f = new T.Shape(); f.moveTo(-r, 0); f.lineTo(-r, H); f.absarc(0, H, r, PI, 0, true); f.lineTo(r, 0); f.closePath();
  const fg = new T.ShapeGeometry(f, 36), fp = fg.attributes.position, uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, fp.getX(i) / r / 2 + 0.5, fp.getY(i) / (H + r)); add(c, fg, new T.MeshBasicMaterial({ map: TX.jukFondo }), 0, 0, F + 0.001);
  box(c, oro, r * 2 + 0.02, 0.025, 0.04, 0, 0.022, F); occhioMillennio(c, oro, 0.118).position.set(0, H + 0.262, F + 0.03);
  // papiro lungo teso tra il rullo in alto e quello in basso: lo spartito sale piano
  const W = 0.62, L = 0.83, p = new T.Group(); p.position.set(0, 0.49, F + 0.06); c.add(p);
  const tx = TX.spartito = tela(1536, Math.round(1536 * L / W), spartito); tx.anisotropy = 8; tx.wrapT = T.RepeatWrapping;
  const foglio = new T.PlaneGeometry(W, L, 1, 40), a = foglio.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, 0.018 * Math.cos(a.getY(i) / L * PI * 3) + 0.012); foglio.computeVertexNormals();
  add(p, foglio, new T.MeshStandardMaterial({ color: '#e4d6c2', map: tx, roughness: 0.88, emissive: '#fff', emissiveMap: tx, emissiveIntensity: 0.2 }));
  TX.jukRullo = tela(128, 32, (q, w, h) => { q.fillStyle = '#b98f4c'; q.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { q.fillStyle = `rgba(70,40,12,${0.1 + (i % 5) * 0.07})`; q.fillRect(i * 5 + (i % 3), 0, 1 + i % 2, h); } });
  const carta = std('#fff', { map: TX.jukRullo, roughness: 0.85 }), rulli = [-1, 1].map(v => { const b = new T.Group(), q = new T.Group(); b.position.set(0, v * (L / 2 + 0.012), 0.012); b.rotation.z = PI / 2; p.add(b); b.add(q); cil(q, carta, 0.034, 0.034, W * 0.99, 0, 0, 0, 20); cil(q, oro, 0.014, 0.014, W + 0.12, 0, 0, 0, 12);
    for (const e of [-1, 1]) { cil(q, oro, 0.038, 0.038, 0.018, 0, e * (W / 2 + 0.008), 0, 20); add(q, new T.SphereGeometry(0.026, 16, 12), oro, 0, e * (W / 2 + 0.055), 0); add(q, new T.TorusGeometry(0.02, 0.006, 8, 20), lapis, 0, e * (W / 2 + 0.03), 0, [PI / 2, 0, 0]); } return q; });
  // cresta: disco solare tra due cobra
  const cr = new T.Group(); cr.position.set(0, H + R + 0.09, 0.05); c.add(cr); add(cr, new T.SphereGeometry(0.085, 28, 20), luceM('#ff8a2a', 0.95)).scale.z = 0.5; add(cr, new T.TorusGeometry(0.1, 0.014, 10, 40), oro);
  for (const v of [-1, 1]) { const o = E.gioiello(cr, 'cobra2', 0.27, lapis, oro, 0.04, 0.025); o.position.set(v * 0.2, -0.055, 0); if (v > 0) o.scale.x = -1; }
  // due colonnine di papiro
  const col = tornio([[0.05, 0], [0.055, 0.03], [0.036, 0.06], [0.042, 0.4], [0.034, 0.78], [0.04, 0.8], [0.075, 0.92], [0.07, 0.94], [0.0001, 0.94]], 28, 8, 0.12);
  for (const v of [-1, 1]) { const q = new T.Group(); q.position.set(v * (R + 0.075), 0, 0.12); c.add(q); add(q, col, oro); for (const y of [0.72, 0.76]) add(q, new T.TorusGeometry(0.038, 0.007, 8, 24), lapis, 0, y, 0, [PI / 2, 0, 0]); }
  alone(c, '#ff9a3a', 1.7, 0, 0.75, F + 0.05, 0.1);
  // bagliore verde sul muro dietro e sulla facciata: leggero sempre, un po' di più ai colpi di basso
  const lampi = [[2.9, 0.75, -0.24, 0.26], [1.5, 1.0, F + 0.07, 0.06]].map(([s, y, z, a]) => { const q = alone(c, '#a8a83a', s, 0, y, z, 0); return { q, a }; });
  let lampo = 0, liv = 0;   // lampo = fino a 1 al colpo, poi cala; liv = livello dei bassi addolcito
  let v = 0, t = 0;   // v = velocità del papiro (0…1): parte e si ferma piano
  return { g: j, posa(dt, suona, bassi) {
    v += ((suona ? 1 : 0) - v) * Math.min(1, dt * 2.5); t += dt;
    if (v > 0.002) { const x = dt * v * 0.012; tx.offset.y = (tx.offset.y - x + 1) % 1; for (const q of rulli) q.rotation.y += x * L / 0.034; }
    // in pausa le luci si abbassano
    ambra.color.copy(A0).multiplyScalar(0.75 + v * (0.25 + Math.sin(t * 2.2) * 0.14));
    const b = dt && suona && bassi ? bassi(dt) : null; lampo = b && b.colpo ? Math.max(lampo, 0.55 + b.colpo * 0.45) : lampo * Math.exp(-dt * 4.5); liv += ((b ? b.livello : 0) - liv) * Math.min(1, dt * 9);
    // verde sempre acceso; al colpo sale di poco
    const base = b || lampo > 0.01 ? 0.72 + liv * 0.12 : 0.8; verde.color.setRGB(B0.r * (base + lampo * 0.4), B0.g * (base + lampo * 0.4), B0.b * (base + lampo * 0.4));
    for (const { q, a } of lampi) { q.material.opacity = a * (0.4 + lampo * 0.6); }
   
  } };
}

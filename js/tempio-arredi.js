/* ============================================================
   Duelist Lab 3D · ARREDI DEL TEMPIO (li chiama tempio3d.js)
   - Teschio scolpito: orbite, naso, zigomi, denti e mandibola veri, ombre nelle cavità già colorate sui vertici
   - Oggetti della stanza delle Impostazioni: ossa, vasi canopi, catene, ragnatele, macerie, monete, papiri
   ============================================================ */
const T = window.THREE;
const { abs, min, max, sin, cos, PI, sqrt } = Math, hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c);   // molto più svelto di Math.hypot
let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const grumo = (x, y, z) => sin(x * 3.1 + sin(y * 2.3)) * sin(y * 3.7 + sin(z * 2.9)) * sin(z * 3.3 + sin(x * 2.7));   // rumore morbido

/* ---- teschio: forma descritta con distanze (unione e scavo di ellissoidi e capsule), poi «avvolta» con una rete di punti ---- */
const el = (x, y, z, a, b, c) => { const k = hypot(x / a, y / b, z / c), q = hypot(x / a / a, y / b / b, z / c / c); return q < 1e-6 ? -min(a, b, c) : k * (k - 1) / q; };
const cap = (x, y, z, ax, ay, az, bx, by, bz, r) => { const dx = bx - ax, dy = by - ay, dz = bz - az, h = max(0, min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz))); return hypot(x - ax - dx * h, y - ay - dy * h, z - az - dz * h) - r; };
const un = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; }, via = (a, b, k) => -un(-a, b, k);
const dente = (x, y, z, w, h) => { const a = abs(x) - w * 0.4, b = abs(y) - h * 0.66, c = abs(z) - 0.02, q = w * 0.48; return sqrt(max(a, 0) ** 2 + max(b, 0) ** 2 + max(c, 0) ** 2) + min(max(a, b, c), 0) - q; };
const DENTI = [[0.055, 0.052, 0.1], [0.155, 0.046, 0.092], [0.243, 0.046, 0.1], [0.315, 0.05, 0.08], [0.365, 0.055, 0.075]].map(([x, w, h]) => [x * 0.93, 0.46 + 0.35 * sqrt(max(0, 1 - (x / 0.43) ** 2)), w * 0.95, h]);
function dTeschio(x, y, z) {   // x sempre >= 0: la faccia è simmetrica
  let d = el(x, y - 0.36, z + 0.2, 0.71, 0.7, 0.9);
  d = un(d, el(x, y - 0.3, z - 0.32, 0.56, 0.52, 0.46), 0.2);
  d = un(d, el(x, y + 0.3, z - 0.12, 0.34, 0.3, 0.46), 0.15); d = un(d, el(x - 0.46, y + 0.02, z + 0.12, 0.2, 0.24, 0.3), 0.14);   // base del cranio e osso dell'orecchio
  d = un(d, el(x - 0.3, y + 0.1, z - 0.36, 0.24, 0.24, 0.2), 0.1);   // fondo dell'orbita
  d = via(d, el(x - 0.86, y - 0.12, z - 0.42, 0.22, 0.32, 0.36), 0.16);                 // tempie
  d = un(d, cap(x, y, z, 0.1, 0.07, 0.74, 0.46, 0.08, 0.56, 0.07), 0.16);              // arcata delle sopracciglia
  d = un(d, cap(x, y, z, 0, 0.06, 0.74, 0, -0.17, 0.87, 0.06), 0.1);                   // osso del naso
  d = un(d, el(x, y + 0.5, z - 0.5, 0.36, 0.27, 0.33), 0.16);                          // mascella
  d = un(d, cap(x, y, z, 0.28, -0.38, 0.64, 0.55, -0.27, 0.46, 0.085), 0.12);           // zigomo
  d = un(d, cap(x, y, z, 0.52, 0.06, 0.5, 0.57, -0.22, 0.46, 0.05), 0.1);
  d = un(d, cap(x, y, z, 0.6, -0.25, 0.42, 0.69, -0.2, -0.12, 0.05), 0.06);            // arco che va all'orecchio
  d = via(d, el(x - 0.56, y + 0.52, z - 0.36, 0.15, 0.2, 0.26), 0.1);                   // incavo sotto lo zigomo
  const c = 0.96, s = 0.28, ox = x - 0.31, oy = y + 0.13;
  d = via(d, el(ox * c - oy * s, ox * s + oy * c, z - 0.86, 0.2, 0.17, 0.44), 0.06);   // orbite
  d = via(d, el(x - 0.065, y + 0.4, z - 0.92, 0.075, 0.115, 0.34), 0.03); d = via(d, el(x, y + 0.29, z - 0.94, 0.06, 0.12, 0.3), 0.04);   // naso
  // mandibola
  let m = un(el(x, y + 1.05, z - 0.6, 0.25, 0.13, 0.17), cap(x, y, z, 0.16, -1.04, 0.62, 0.5, -0.86, 0.08, 0.1), 0.12);
  m = un(m, el(x - 0.535, y + 0.6, z - 0.03 - (y + 0.6) * 0.12, 0.065, 0.36, 0.19), 0.1); m = un(m, el(x, y + 0.93, z - 0.52, 0.34, 0.1, 0.29), 0.1);
  d = un(d, m, 0.03);
  for (const [tx, tz, w, h] of DENTI) { d = un(d, dente(x - tx, y + 0.7, z - tz, w, h), 0.008); d = un(d, dente(x - tx * 0.94, y + 0.885, z - tz + 0.03, w * 0.94, h * 0.85), 0.008); }
  return d + grumo(x * 2, y * 2, z * 2) * 0.008 + grumo(x * 6 + 1, y * 6, z * 6) * 0.004;
}
let geo = null;
export function teschioGeo() {   // larghezza ~0.26, base a y 0, faccia verso +z
  if (geo) return geo.clone();
  // rete di superficie: un punto per ogni cubetto attraversato, poi portato esattamente sulla superficie. Si calcola mezza testa, l'altra è a specchio
  const E = 0.039, X0 = -E * 1.5, Y0 = -1.24, Z0 = -1.16, nx = 22, ny = 61, nz = 56, V = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k), id = new Map();
  const cal = (i, j, k) => dTeschio(abs(X0 + i * E), Y0 + j * E, Z0 + k * E);   // prima un punto ogni 3: lontano dalla superficie basta quello
  for (let k = 0; k < nz; k += 3) for (let j = 0; j < ny; j += 3) for (let i = 0; i < nx; i += 3) { const d = cal(i, j, k), lon = abs(d) > E * 6; for (let c = k; c < min(nz, k + 3); c++) for (let b = j; b < min(ny, j + 3); b++) for (let a = i; a < min(nx, i + 3); a++) V[at(a, b, c)] = lon || a === i && b === j && c === k ? d : cal(a, b, c); }
  const P = [], N = [], C = [], U = [], I = [], S = 0.18, osso = [0.6, 0.47, 0.29], scuro = [0.05, 0.028, 0.015], avorio = [0.66, 0.52, 0.3], f = (a, b, c) => dTeschio(abs(a), b, c);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, sx = 0, sy = 0, sz = 0; const v = (a, b, c) => V[at(i + a, j + b, k + c)];
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (const [p, q, g] of [[v(0, a, b), v(1, a, b), t => [t, a, b]], [v(a, 0, b), v(a, 1, b), t => [a, t, b]], [v(a, b, 0), v(a, b, 1), t => [a, b, t]]]) if (p < 0 !== q < 0) { const o = g(p / (p - q)); n++; sx += o[0]; sy += o[1]; sz += o[2]; }
    if (!n) continue;
    let x = X0 + (i + sx / n) * E, y = Y0 + (j + sy / n) * E, z = Z0 + (k + sz / n) * E, gx, gy, gz; const e = 0.01;
    for (let w = 0; w < 2; w++) { const p1 = f(x + e, y - e, z - e), p2 = f(x - e, y - e, z + e), p3 = f(x - e, y + e, z - e), p4 = f(x + e, y + e, z + e); gx = p1 - p2 - p3 + p4; gy = p3 - p1 - p2 + p4; gz = p2 - p1 - p3 + p4; const l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (!w) { const d = max(-E, min(E, f(x, y, z))) * 0.8; x -= gx * d; y -= gy * d; z -= gz * d; } }
    let ao = 1; for (const q of [0.05, 0.12, 0.24, 0.4]) ao -= max(0, q - f(x + gx * q, y + gy * q, z + gz * q)) * 0.38 / sqrt(q);
    const X = abs(x), li = (a, b, q) => max(0, min(1, (q - a) / (b - a))), orb = 1 - li(0.85, 1.15, hypot((X - 0.31) / 0.2, (y + 0.13) / 0.18)), na = 1 - li(0.8, 1.2, hypot(X / 0.13, (y + 0.36) / 0.17)), giu = max(orb * li(0.72, 0.5, z), na * li(0.84, 0.7, z)) * (z > 0 ? 1 : 0);
    const c = max(0, min(1, ao * 1.3 - 0.2)) * (1 - giu * 0.93), b = z > 0.6 && y < -0.62 && y > -0.96 ? avorio : osso, sp = 1 + grumo(x * 3, y * 3 + 2, z * 3) * 0.16 - max(0, -gy) * 0.2;
    id.set(at(i, j, k), P.length / 3); P.push(x * S, (y + 1.19) * S, z * S); N.push(gx, gy, gz); C.push(...[0, 1, 2].map(a => (scuro[a] + (b[a] - scuro[a]) * c) * sp)); U.push(0.5 + Math.atan2(x, z) / PI / 2, 0.5 + Math.asin(max(-1, min(1, (y + 0.1) / hypot(x, y + 0.1, z)))) / PI);
  }
  const quad = (a, b, c, d, su) => { const q = [a, b, c, d].map(v => id.get(v)); if (q.some(v => v === undefined)) return; su ? I.push(q[0], q[1], q[2], q[0], q[2], q[3]) : I.push(q[0], q[2], q[1], q[0], q[3], q[2]); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v = V[at(i, j, k)] < 0; if (v !== V[at(i + 1, j, k)] < 0) quad(at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k), v);
    if (i > 1) { if (v !== V[at(i, j + 1, k)] < 0) quad(at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1), v); if (v !== V[at(i, j, k + 1)] < 0) quad(at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k), v); }
  }
  // metà a specchio
  const n = P.length / 3, m = I.length; for (let i = 0; i < n; i++) { P.push(-P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); N.push(-N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); C.push(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]); U.push(1 - U[i * 2], U[i * 2 + 1]); } for (let i = 0; i < m; i += 3) I.push(I[i] + n, I[i + 2] + n, I[i + 1] + n);
  geo = new T.BufferGeometry(); geo.setIndex(I); for (const [n, a, k] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) geo.setAttribute(n, new T.BufferAttribute(new Float32Array(a), k));
  return geo.clone();
}
/* pelle dell'osso: suture del cranio, crepe, macchie e pori */
export function teschioTex(tela) {
  return tela(1024, 512, (g, w, h) => {
    sd = 23; g.fillStyle = '#e2e2e2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const x = rnd() * w, y = rnd() * h, r = 14 + rnd() * 60, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rnd() < 0.6 ? '86,60,30' : '255,255,255'},${rnd() * 0.24})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${rnd() < 0.7 ? '40,26,12' : '255,255,255'},${rnd() * 0.24})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.6, 1 + rnd() * 1.6); }
    const riga = (x, y, dx, dy, n, z, lw) => { g.lineWidth = lw; g.strokeStyle = 'rgba(30,18,8,.72)'; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) { x += dx + (rnd() - 0.5) * z; y += dy + (rnd() - 0.5) * z; g.lineTo(x, y); } g.stroke(); };
    riga(330, 96, -5, 2.5, 30, 9, 1.2); riga(694, 96, 5, 2.5, 30, 9, 1.2); riga(512, 6, 0, 5, 22, 8, 1.6); riga(60, 190, 5, -1.6, 40, 9, 1.6); riga(964, 190, -5, -1.6, 40, 9, 1.6);   // suture
    riga(566, 120, 2.6, -4.4, 16, 6, 2.2); riga(590, 78, 5, 1.4, 9, 6, 1.4); riga(440, 128, -3, -3, 9, 6, 1.4); for (let i = 0; i < 12; i++) riga(rnd() * w, rnd() * h, (rnd() - 0.5) * 6, 3, 6, 6, 0.8);   // crepe
  });
}

/* ---- arredi della stanza degli ingranaggi. H = attrezzi di tempio3d.js ---- */
export function arredi(g, { tela, TX, std, box, add, cil, tornio, schiera, teschi, candele, alone, K, pietra, P, a, anim, env }) {
  const O = new T.Object3D(), oro = new T.MeshStandardMaterial({ color: P.met, metalness: 0.9, roughness: 0.38, envMap: env, envMapIntensity: 1.1 }), ferro = new T.MeshStandardMaterial({ color: '#4a3a2c', metalness: 0.85, roughness: 0.55, envMap: env, envMapIntensity: 1 });
  /* oggetti sparsi: [x, y, z, grandezza, girox, giroy, giroz] */
  const semina = (geo, m, L) => { const q = new T.InstancedMesh(geo, m, L.length); L.forEach(([x, y, z, s = 1, rx = 0, ry = 0, rz = 0], i) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.setScalar(s); O.updateMatrix(); q.setMatrixAt(i, O.matrix); }); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; g.add(q); return q; };
  // ombra morbida sotto ogni oggetto: lo «appoggia» davvero a terra
  TX.ombra = tela(64, 64, (c, w) => { const q = c.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(0,0,0,.95)'); q.addColorStop(0.5, 'rgba(0,0,0,.6)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.clearRect(0, 0, w, w); c.fillStyle = q; c.fillRect(0, 0, w, w); });
  const mOmbra = new T.MeshBasicMaterial({ map: TX.ombra, transparent: true, depthWrite: false, opacity: 0.85 }), ombre = L => { const q = semina(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), mOmbra, L.map(([x, y, z, s]) => [x, y + 0.006, z, s])); q.castShadow = q.receiveShadow = false; q.renderOrder = 1; };
  const S = 0.3, F = 0;   // quote: gradino e pavimento della stanza

  // teschi: due di guardia sul gradino, un mucchio per lato davanti
  const TE = [[-1.05, S, 0.38, 1.12, 0.32], [1.04, S, 0.38, 1.12, -0.36], [-1.12, F, 1.0, 1.35, 0.5], [-0.74, F, 1.16, 1.15, 0.12], [1.2, F, 1.02, 1.35, -0.45], [-0.96, F + 0.3, 1.02, 1.05, 0.62]];
  teschi(g, TE); ombre(TE.map(([x, y, z, s], i) => [x, i === 5 ? F : y, z + 0.02, 0.56 * s]));
  // ossa lunghe
  const osso = new T.LatheGeometry([[0.0001, -0.26], [0.03, -0.255], [0.042, -0.235], [0.036, -0.205], [0.021, -0.16], [0.016, -0.05], [0.017, 0.06], [0.022, 0.16], [0.036, 0.205], [0.043, 0.235], [0.03, 0.255], [0.0001, 0.26]].map(v => new T.Vector2(...v)), 12), ap = osso.attributes.position;
  for (let i = 0; i < ap.count; i++) { const y = ap.getY(i), k = abs(y) > 0.2 ? 1 : 0; ap.setX(i, ap.getX(i) * (1 + k * 0.55)); ap.setY(i, y - k * Math.sign(y) * max(0, 0.03 - abs(ap.getX(i))) * 0.7); ap.setZ(i, ap.getZ(i) + (1 - (y / 0.26) ** 2) * 0.02); } osso.computeVertexNormals();
  const mOsso = std('#8f7850', { map: TX.osso, bumpMap: TX.osso, bumpScale: 0.004, roughness: 0.62 });
  semina(osso, mOsso, [[-0.6, F + 0.04, 1.4, 1, PI / 2, 0, 1.1], [-1.2, F + 0.04, 1.42, 1.05, PI / 2, 0, -0.9], [-0.98, F + 0.09, 1.38, 0.95, PI / 2 - 0.12, 0, 0.5], [0.78, F + 0.04, 1.3, 1, PI / 2, 0, -1.2], [1.14, F + 0.04, 1.44, 1.05, PI / 2, 0, 0.8], [0.98, F + 0.1, 1.38, 0.9, PI / 2 + 0.1, 0, -0.3], [-0.62, S + 0.04, 0.5, 0.8, PI / 2, 0, 1.3], [0.7, S + 0.04, 0.5, 0.8, PI / 2, 0, -1.4]]);

  // vasi canopi: corpo d'alabastro coi geroglifici, coperchio a testa di sciacallo
  TX.vaso = tela(512, 512, (c, w, h) => { sd = 61; const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#c2ab7e'); q.addColorStop(1, '#8a7148'); c.fillStyle = q; c.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { c.strokeStyle = `rgba(${i % 2 ? '255,240,205' : '92,62,30'},${0.08 + rnd() * 0.16})`; c.lineWidth = 2 + rnd() * 9; let y = rnd() * h; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += 32) c.lineTo(x, y + sin(x * 0.0123 * (1 + i % 2)) * 14); c.stroke(); }
    c.strokeStyle = 'rgba(46,26,10,.85)'; c.lineWidth = 4; for (const y of [120, 132, 380, 392]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.font = '64px serif'; for (let k = 0; k < 8; k++) { const x = 32 + k * 64; c.strokeRect(x - 22, 146, 44, 220); for (let r = 0; r < 4; r++) { const y = 172 + r * 54, f = (k * 3 + r * 5) % 5; c.beginPath(); if (f === 0) c.arc(x, y, 12, 0, 7); else if (f === 1) { c.moveTo(x - 14, y + 12); c.lineTo(x, y - 14); c.lineTo(x + 14, y + 12); c.closePath(); } else if (f === 2) for (const v of [-9, 0, 9]) { c.moveTo(x - 14, y + v); c.lineTo(x - 5, y + v - 5); c.lineTo(x + 5, y + v + 3); c.lineTo(x + 14, y + v - 3); } else if (f === 3) { c.ellipse(x, y - 8, 6, 9, 0, 0, 7); c.moveTo(x, y + 1); c.lineTo(x, y + 17); c.moveTo(x - 10, y + 5); c.lineTo(x + 10, y + 5); } else { c.moveTo(x - 15, y); c.quadraticCurveTo(x, y - 15, x + 15, y); c.quadraticCurveTo(x, y + 12, x - 15, y); c.moveTo(x + 4, y); c.arc(x, y, 4, 0, 7); } c.stroke(); } } });
  const mVaso = std('#b8ab90', { map: TX.vaso, bumpMap: TX.vaso, bumpScale: 0.006, roughness: 0.42 }), corpo = new T.LatheGeometry([[0.0001, 0], [0.12, 0], [0.135, 0.02], [0.17, 0.16], [0.19, 0.3], [0.18, 0.4], [0.135, 0.46], [0.13, 0.48], [0.0001, 0.48]].map(v => new T.Vector2(...v)), 36), nero = std('#17130f', { roughness: 0.38 });
  const VA = [[-1.42, S, 0.0, 1.15, 0.5], [1.42, S, 0.0, 1.15, -0.5], [0.86, F, 0.98, 0.85, -0.25]]; ombre(VA.map(([x, y, z, s]) => [x, y, z, 0.6 * s])); schiera(g, corpo, mVaso, VA);
  for (const [x, y, z, s, ry] of VA) { const v = new T.Group(); v.position.set(x, y + 0.48 * s, z); v.scale.setScalar(s); v.rotation.y = ry; g.add(v);
    add(v, new T.TorusGeometry(0.128, 0.014, 8, 32), oro, 0, 0.005, 0, [PI / 2, 0, 0]);
    add(v, tornio([[0.12, 0], [0.13, 0.05], [0.115, 0.13], [0.085, 0.22], [0.0001, 0.27]], 24, 6, 0.06), nero); const muso = add(v, new T.SphereGeometry(0.05, 16, 12), nero, 0, 0.165, 0.12); muso.scale.set(0.72, 0.62, 2); add(v, new T.SphereGeometry(0.018, 10, 8), nero, 0, 0.18, 0.215);
    for (const q of [-1, 1]) { const o = add(v, new T.ConeGeometry(0.036, 0.2, 10), nero, q * 0.052, 0.32, -0.01, [-0.05, 0, -q * 0.14]); o.scale.z = 0.5; const oc = add(v, new T.SphereGeometry(0.014, 10, 8), oro, q * 0.055, 0.2, 0.088); oc.scale.set(1.5, 0.7, 0.8); add(v, new T.BoxGeometry(0.035, 0.17, 0.05), oro, q * 0.115, 0.07, 0.03, [0, 0, q * 0.1]); } }

  // catene con lanterne di ferro, dondolano appena
  const anello = new T.TorusGeometry(0.03, 0.009, 7, 14); anello.scale(0.72, 1.25, 1);
  for (const v of [-1, 1]) { const c = new T.Group(), n = 14, L = 0.058 * n; c.position.set(v * 1.42, 3.42, 0.12); g.add(c);
    const q = new T.InstancedMesh(anello, ferro, n); for (let i = 0; i < n; i++) { O.position.set(0, -i * 0.058, 0); O.rotation.set(0, i % 2 * PI / 2, 0); O.scale.setScalar(1); O.updateMatrix(); q.setMatrixAt(i, O.matrix); } q.frustumCulled = false; c.add(q);
    const l = new T.Group(); l.position.y = -L; c.add(l); add(l, new T.ConeGeometry(0.13, 0.1, 8, 1, true), ferro, 0, -0.03, 0); cil(l, ferro, 0.115, 0.1, 0.025, 0, -0.36, 0, 8); cil(l, ferro, 0.12, 0.12, 0.018, 0, -0.085, 0, 8); for (let i = 0; i < 8; i++) { const b = i / 8 * PI * 2 + PI / 8; cil(l, ferro, 0.006, 0.006, 0.27, cos(b) * 0.105, -0.22, sin(b) * 0.105, 6); }
    candele(l, [[0, -0.345, 0, 0.12]]); alone(l, P.f1, 1.1, 0, -0.16, 0, 0.35); anim.push(t => { c.rotation.z = sin(t * 0.7 + v) * 0.035; c.rotation.x = sin(t * 0.53 + v * 2) * 0.02; }); }

  // ragnatele negli angoli della cornice e tra vaso e muro
  TX.tela = tela(512, 512, (c, w) => { sd = 77; c.clearRect(0, 0, w, w); c.lineCap = 'round'; const R = []; for (let i = 0; i <= 8; i++) { const b = i / 8 * PI / 2, l = 390 + rnd() * 110; R.push([cos(b), sin(b), l]); c.strokeStyle = 'rgba(235,228,210,.75)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(b) * l, sin(b) * l); c.stroke(); }
    for (let k = 1; k < 15; k++) for (let i = 0; i < 8; i++) { if (rnd() < k * 0.018) continue; const q = k / 15 * (0.94 + rnd() * 0.08), [x, y, l] = R[i], [x2, y2, l2] = R[i + 1], m = (l + l2) / 2 * q * 0.86, xm = (x + x2) / 2 * m, ym = (y + y2) / 2 * m; c.strokeStyle = `rgba(235,228,210,${0.3 + rnd() * 0.35})`; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x * l * q, y * l * q); c.quadraticCurveTo(xm, ym, x2 * l2 * q, y2 * l2 * q); c.stroke(); } });
  const mTela = new T.MeshBasicMaterial({ map: TX.tela, color: '#8a7a5c', transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide });
  for (const [x, y, z, s, sx, sy] of [[-1.91, 3.46, -0.05, 0.95, 1, 1], [1.91, 3.46, -0.05, 0.8, -1, 1], [-1.91, 0.31, -0.02, 0.6, 1, -1], [1.91, 0.31, -0.02, 0.66, -1, -1]]) { const m = add(g, new T.PlaneGeometry(1, 1).translate(0.5, -0.5, 0), mTela, x, y, z); m.scale.set(s * sx, s * sy, 1); m.renderOrder = 2; }

  // macerie, monete, ruote dentate cadute, papiri
  const sasso = new T.IcosahedronGeometry(0.1, 1), sp = sasso.attributes.position; for (let i = 0; i < sp.count; i++) { const k = 1 + grumo(sp.getX(i) * 22, sp.getY(i) * 22, sp.getZ(i) * 22) * 0.55; sp.setXYZ(i, sp.getX(i) * k * 1.2, sp.getY(i) * k * 0.7, sp.getZ(i) * k); } sasso.computeVertexNormals();
  sd = 5; const MA = []; for (let i = 0; i < 70; i++) { const v = i % 2 ? 1 : -1, q = rnd(); MA.push([v * (0.42 + sqrt(rnd()) * 1.5), F + 0.012, 0.72 + rnd() * 1.1, 0.12 + q * q * q * 0.95, rnd() * 6, rnd() * 6, rnd() * 6]); } semina(sasso, pietra(1.05), MA); ombre(MA.filter(v => v[3] > 0.3).map(v => [v[0], F, v[2], v[3] * 0.36]));
  const MO = []; for (let i = 0; i < 46; i++) { const v = i % 3 ? 1 : -1, b = rnd() * 6.28, r = rnd() * rnd() * 0.5; MO.push([v * 0.5 + cos(b) * r, F + 0.008 + (r < 0.12 ? rnd() * 0.05 : 0), 1.3 + sin(b) * r * 0.7, 1, (rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 0.5]); } semina(new T.CylinderGeometry(0.034, 0.034, 0.008, 18), oro, MO);
  TX.rotolo = tela(256, 64, (c, w, h) => { sd = 9; c.fillStyle = '#b39259'; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(${i % 2 ? '70,44,16' : '240,214,150'},.16)`; c.fillRect(rnd() * w, rnd() * h, 20 + rnd() * 50, 1); } });
  const mRot = std('#c4b48e', { map: TX.rotolo, roughness: 0.9 }); semina(new T.CylinderGeometry(0.045, 0.045, 0.46, 18), mRot, [[0.42, S + 0.05, 0.46, 1, 0, 0.2, PI / 2 - 0.02], [0.4, S + 0.05, 0.34, 0.95, 0, -0.1, PI / 2], [0.42, S + 0.125, 0.4, 0.9, 0, 0.08, PI / 2]]); semina(new T.CylinderGeometry(0.047, 0.047, 0.03, 18), std('#5a1712', { roughness: 0.6 }), [[0.42, S + 0.05, 0.46, 1, 0, 0.2, PI / 2 - 0.02], [0.42, S + 0.125, 0.4, 0.9, 0, 0.08, PI / 2]]);
  return { oro, ferro, semina, ombre };
}

/* ============================================================
   Duelist Lab 3D · TERRENO VETTA ANTICA (terreno epico, lo chiama terreni.js)
   Rovine in cima a una montagna, sopra le nuvole, al tramonto.
   - Lastricato di arenaria con erba nei giunti; colonne scanalate a rocchi: intere col capitello corinzio, spezzate, cadute
   - Pilastri a blocchi, massi scolpiti, edera e ciuffi d'erba, frammenti di pietra sospesi
   - Tutto attorno: mare di nuvole con le montagne rosse sotto, fasci di sole, foschia, pulviscolo, foglie e petali nel vento
   - Colonne, foglie, ombre e massi sono ognuno un solo disegno ripetuto
   ============================================================ */
import { foglia, unisci, mat, spargi } from './terreno-marmo.js';
import { dado, filo, sassoGeo, tornio, tubo } from './terreni-kit.js';
const THREE = window.THREE, PI = Math.PI, TAU = PI * 2;
const SUOLO = -0.55, LX = 10.2, Z0 = -9.2, Z1 = 7;   // bordo della terrazza
const CIELO = '#9db9d3';
let sd = 9; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

/* fusto scanalato alto 1: 20 scanalature a spigolo vivo, giunti tra i rocchi, schegge mancanti; rotta = cima spezzata in pendenza */
function fustoRovina(rotta, seme, righe = 26, k = 5) {
  const r = dado(seme), n = 20, N = n * k, P = [], U = [], I = [], giunti = [0.27, 0.53, 0.79], buchi = Array.from({ length: 13 }, () => [r() * TAU, r(), 0.1 + r() * 0.22, 0.02 + r() * 0.045]), punte = Array.from({ length: 11 }, () => (r() - 0.5) * 0.15);
  const cima = a => { if (!rotta) return 1; const q = a / TAU * 11, i = q | 0, f = q - i; return 0.86 + 0.13 * Math.cos(a - 0.8) + punte[i % 11] * (1 - f) + punte[(i + 1) % 11] * f; };
  const raggio = (a, i, y) => { const f = i % k / k, sc = Math.sin(f * PI) ** 0.8; let R = (0.5 - 0.075 * y ** 1.7) * (1 - 0.13 * sc); for (const g of giunti) R -= 0.022 * Math.exp(-(((y - g) / 0.006) ** 2)); for (const [b, h, l, p] of buchi) { const d = Math.atan2(Math.sin(a - b), Math.cos(a - b)) * 0.5, e = (y - h) * 2.4; R -= p * Math.max(0, 1 - (d * d + e * e) / (l * l)) ** 0.5; } return R; };
  const ys = Array.from({ length: righe + 1 }, (_, j) => j / righe); for (const g of giunti) ys.push(g - 0.007, g, g + 0.007); ys.sort((a, b) => a - b);
  for (const y0 of ys) for (let i = 0; i <= N; i++) { const a = i / N * TAU, y = y0 * cima(a % TAU), R = raggio(a, i % N, y); P.push(Math.cos(a) * R, y, Math.sin(a) * R); U.push(i / N * 3, y * 2.5); }
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const out = [[g]];
  // roccia viva dentro la rottura
  const Q = [], W = [], V = [], M = 44, liv = [1, 0.72, 0.4, 0]; for (let j = 0; j < 3; j++) for (let i = 0; i < M; i++) { const p = (q, w) => { const a = (q % M) / M * TAU, l = liv[w], R = 0.43 * l; return [Math.cos(a) * R, cima(a) * l + (rotta ? 0.8 : 1) * (1 - l) - (rotta && l > 0 && l < 1 ? 0.05 + 0.09 * Math.abs(Math.sin(a * 5 + w * 2)) : 0) - 0.002, Math.sin(a) * R]; }, a = p(i, j), b = p(i + 1, j), c = p(i, j + 1), d = p(i + 1, j + 1); for (const v of [a, c, b, b, c, d]) { Q.push(...v); W.push(0, 0); } }
  const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); t.setAttribute('uv', new THREE.Float32BufferAttribute(W, 2)); t.computeVertexNormals(); out.push([t]); return unisci(out);
}
/* capitello corinzio consumato: campana, due giri di foglie d'acanto, volute, abaco scheggiato */
function capitello(poco) {
  const l = [[tornio([[0.41, -0.05], [0.47, -0.03], [0.47, 0.01], [0.41, 0.03], [0.42, 0.24], [0.48, 0.42], [0.56, 0.52], [0.0001, 0.52]], 36)]];
  for (const [n, y, h, w, p, r, f] of [[10, 0.03, 0.3, 0.25, 0.16, 0.41, 0], [10, 0.09, 0.45, 0.24, 0.2, 0.42, PI / 10]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + f; l.push([poco ? foglia(h, w, p, 2, 4) : foglia(h, w, p), mat(Math.sin(a) * r, y, Math.cos(a) * r, 0, a)]); if (!poco) l.push([tubo([[0, 0, 0.005], [0, h * 0.5, p * 0.2 + 0.012], [0, h * 0.72, p * 0.45 + 0.012]], 0.012, 6, 5), mat(Math.sin(a) * r, y, Math.cos(a) * r, 0, a)]); }
  for (let i = 0; i < 4; i++) { const pt = [[0, 0.18, 0.44]]; for (let k = 0; k <= 20; k++) { const u = k / 20, b = u * PI * 3, r = 0.105 * (1 - u * 0.78); pt.push([0, 0.43 + Math.cos(b) * r, 0.62 + Math.sin(b) * r]); } for (const x of [-0.035, 0.035]) l.push([tubo(pt, 0.034, poco ? 16 : 30, poco ? 4 : 6), mat(0, 0, 0, 0, PI / 4 + i * PI / 2).multiply(mat(x, 0, 0))]); }
  const s = new THREE.Shape(), q = 0.66; s.moveTo(-q, -q + 0.1); s.lineTo(-q + 0.1, -q); s.quadraticCurveTo(0, -q + 0.24, q - 0.1, -q); s.lineTo(q, -q + 0.1); s.quadraticCurveTo(q - 0.24, 0, q, q - 0.1); s.lineTo(q - 0.1, q); s.quadraticCurveTo(0, q - 0.24, -q + 0.1, q); s.lineTo(-q, q - 0.1); s.quadraticCurveTo(-q + 0.24, 0, -q, -q + 0.1); l.push([new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 8 }).rotateX(-PI / 2), mat(0, 0.54)]); for (let i = 0; i < 4; i++) l.push([sassoGeo(i + 5, poco ? 1 : 2), mat(Math.sin(i * PI / 2) * 0.47, 0.59, Math.cos(i * PI / 2) * 0.47, 0, 0, 0, 0.09)]); return unisci(l);
}
/* scatola con la grana della pietra sempre della stessa misura (non stirata sui lati lunghi) */
function scatola(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), u = g.attributes.uv, D = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < 24; i++) { const [a, b] = D[i >> 2]; u.setXY(i, u.getX(i) * a * 0.6, u.getY(i) * b * 0.6); } return g;
}

const NUVOLE_F = `uniform sampler2D n; uniform float T; uniform vec3 cielo; varying vec2 p;
void main(){ vec2 u = p * .018; float w = texture2D(n, u * .7 + T * .0015).r;
  float r = texture2D(n, u + w * .25 + vec2(T * .004, T * .0015)).r * .65 + texture2D(n, u * 2.7 - vec2(T * .005, 0.) + w * .2).r * .35;
  float m = texture2D(n, p * .03 + .3).r, k = texture2D(n, p * .11).r;
  vec3 terra = mix(vec3(.36, .22, .19), vec3(.60, .38, .30), smoothstep(.3, .75, m * .7 + k * .35));
  vec3 col = mix(terra, mix(vec3(.52, .58, .72), vec3(.98, .88, .76), smoothstep(.42, .72, r + (r - texture2D(n, u + w * .25 + vec2(T * .004 + .012, T * .0015 - .012)).r) * 1.6)), smoothstep(.36, .56, r));
  gl_FragColor = vec4(mix(col, cielo * .72 + vec3(.26, .14, .04), smoothstep(12., 25.5, length(p))), 1.); }`;
const FOSCHIA_F = `uniform sampler2D n; uniform float T, forza; varying vec2 p;
void main(){ vec2 u = p * .03; float w = texture2D(n, u * .8 - T * .003).r;
  float r = texture2D(n, u + w * .3 + vec2(T * .012, T * .003) + forza).r * .65 + texture2D(n, u * 2.2 + vec2(T * .017, -T * .005)).r * .35;
  float bordo = smoothstep(4.6, 9.5, max(abs(p.x), abs(p.y + 1.) * 1.1)); vec2 q = abs(p) - vec2(4.4, 3.3);
  float al = smoothstep(.46, .78, r) * forza * mix(.35, 1., bordo) * smoothstep(-.1, 1.2, max(q.x, q.y)) * smoothstep(20., 13., length(p));
  gl_FragColor = vec4(vec3(.80, .83, .86), al); }`;

export function creaVetta({ arena, Lastra, rett, cuoci, fondi, rumoreTex, LAGO_V, TEMI, K }, { modern, U, effetti, leggero, sobrio = false }) {
  const t = TEMI.vetta, A = arena('vetta', U, modern, K, sobrio), G = new THREE.Group(), FX = new THREE.Group(), T0 = { value: 3 }, H0 = { value: 800 }, butta = [];
  A.pavimento.visible = false; G.add(A.group, FX); A.group.traverse(o => { if (o.material) o.material.fog = false; });
  const uni = o => ({ n: { value: rumoreTex() }, T: T0, H: H0, cielo: { value: new THREE.Color(CIELO) }, ...o });
  const add = (g, m, x = 0, y = 0, z = 0, p = G) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
  const std = (o, r = 0.9) => new THREE.MeshStandardMaterial({ roughness: r, metalness: 0, fog: false, ...o });

  // lastricato: file di mattoni sfalsate, ognuno di una tinta un po' diversa
  const S = 1024, L = new Lastra(S, S, 128, t); sd = 21; L.h.fillStyle = 'rgb(50,50,50)'; L.h.fillRect(0, 0, S, S); L.a.fillStyle = '#3c3a20'; L.a.fillRect(0, 0, S, S);
  for (let r = 0; r < 10; r++) { const h = S / 10, w = S / 5; for (let i = -1; i < 5; i++) { const j = (i + 5) % 5, x = (i + 0.5 + (r % 2) * 0.5) * w, y = (r + 0.5) * h; sd = 900 + j * 17 + r * 131; rnd(); L.smusso(rett(x, y, w - 8, h - 8, 9), 50, 95 + (j * 7 + r * 11) % 30, 9, [t.lastra, sobrio ? 0.97 + ((j * 3 + r * 5) % 7) * 0.02 : 0.78 + ((j * 3 + r * 5) % 7) * 0.09]); if (!sobrio && (j * 3 + r) % 4 === 0) { const p = [[x - w * 0.3 + rnd() * 60, y - h / 2]]; for (let k = 0; k < 5; k++) p.push([p[k][0] + (rnd() - 0.4) * 30, p[k][1] + h / 5]); L.incidi(g => { g.beginPath(); p.forEach(v => g.lineTo(...v)); }, 2.5, 55); } } }
  // erba e muschio nei giunti
  sd = 77; for (let i = 0; i < (sobrio ? 500 : 2600); i++) { const r = rnd() * 10 | 0, oriz = rnd() < 0.7, x = oriz ? rnd() * S : ((rnd() * 5 | 0) + (r % 2) * 0.5) * S / 5, y = oriz ? r * S / 10 : (r + rnd()) * S / 10; if (Math.sin(x * 0.0123 * TAU / 2) * Math.sin(y * 0.0123 * PI + 1) < -0.1) continue; const q = 34 + rnd() * 46; L.a.fillStyle = `rgba(${q * 0.95 | 0},${q * 1.35 | 0},${q * 0.4 | 0},.8)`; L.a.beginPath(); L.a.ellipse(x + (rnd() - 0.5) * 9, y + (rnd() - 0.5) * 9, 1.5 + rnd() * 5, 1.5 + rnd() * 3, rnd() * 3, 0, 7); L.a.fill(); }
  const pv = cuoci(L, sobrio ? 1.3 : 2.6); for (const k in pv) { pv[k].wrapS = pv[k].wrapT = THREE.RepeatWrapping; } pv.emissiveMap.dispose(); delete pv.emissiveMap; pv.map.repeat.set(LX * 2 / 4.4, (Z1 - Z0) / 4.4); pv.normalMap.repeat.copy(pv.map.repeat); for (const k of ['metalnessMap', 'roughnessMap']) pv[k].repeat.copy(pv.map.repeat); butta.push(pv.map, pv.normalMap, pv.metalnessMap);
  add(new THREE.PlaneGeometry(LX * 2, Z1 - Z0).rotateX(-Math.PI / 2), std({ ...pv, color: sobrio ? '#a8977c' : '#ffe8c8' }), 0, SUOLO, (Z0 + Z1) / 2);

  const chiaro = K.mRoccia({ tinta: 1.05, kSotto: 0, sopra: ['#75803a', 0.3], rilievo: 0.8 }), marmo = K.mRoccia({ tinta: 1.15, kSotto: 0, sopra: ['#75803a', 0.22], rilievo: 0.4, scala: 0.3, lati: THREE.DoubleSide });
  // bordo della terrazza, muro sotto e roccia rossa
  const muro = new THREE.Group(); G.add(muro);
  const roccia = K.mRoccia({ pietra: 'fondo', tinta: 1.1, kSotto: 0, sopra: ['#8a4030', 0.85], rilievo: 1.8 }), W = LX * 2;
  add(scatola(W + 0.5, 0.34, 0.5), chiaro, 0, SUOLO - 0.05, Z0, muro);
  for (const s of [-1, 1]) { add(scatola(0.5, 0.34, Z1 - Z0), chiaro, s * LX, SUOLO - 0.05, (Z0 + Z1) / 2, muro); add(scatola(LX - 1.6, 0.34, 0.5), chiaro, s * (LX + 1.6) / 2, SUOLO - 0.05, Z1, muro); add(scatola(0.3, 0.8, 3), chiaro, s * 1.75, SUOLO - 0.95, Z1 + 1.5, muro).rotation.x = 0.64; }
  add(scatola(W, 1.5, Z1 - Z0), chiaro, 0, SUOLO - 0.78, (Z0 + Z1) / 2, muro); add(scatola(W + 1.4, 2.2, Z1 - Z0 + 1.4), roccia, 0, SUOLO - 2.65, (Z0 + Z1) / 2, muro);
  const scale = K.mRoccia({ tinta: 1.1, kSotto: 0 }); for (let i = 0; i < 9; i++) add(scatola(3.2, 0.3, 0.34), scale, 0, SUOLO - 0.3 - i * 0.24, Z1 + 0.17 + i * 0.32, muro);   // gradinata
  // pilastri quadrati col capitello, a blocchi
  for (const [x, z, h, ry] of [[-8.7, -5.4, 3.6, 0], [8.6, -7.2, 3.9, 0], [-6.1, -7.6, 4.1, 0]]) { const g = new THREE.Group(); g.position.set(x, SUOLO, z); g.rotation.y = ry; muro.add(g); const n = 4; for (let i = 0; i < n; i++) { const b = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(v => new THREE.Vector2(...v))), { depth: h / n - 0.09, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }).rotateX(-PI / 2); add(b, chiaro, 0, h / n * i + 0.045, 0, g).rotation.y = (i % 2 - 0.5) * 0.05; add(scatola(0.62, h / n - 0.34, 0.05), marmo, 0, h / n * (i + 0.5), 0.54, g); } add(scatola(1.45, 0.16, 1.3), chiaro, 0, h + 0.08, 0, g); add(scatola(1.75, 0.3, 1.45), chiaro, 0.1, h + 0.32, 0, g); for (let i = 0; i < 6; i++) add(scatola(0.16, 0.13, 0.06), roccia, -0.6 + i * 0.28, h + 0.32, 0.74, g); }
  fondi(muro);

  // colonne: [x, z, altezza, larghezza]. Alte ai lati e dietro (al centro resta il viale), mozziconi bassi davanti
  const COLONNE = [[-6.7, -3.2, 3.6, 1], [6.8, -3, 3.8, 1], [-8.4, -1.2, 3.1, 1.05], [8.5, -1.4, 3.4, 1.05], [-7.3, 3.1, 2.7, 1.1], [7.5, 3, 2.9, 1.1], [8.9, 1.2, 3.2, 1], [-9, 1.4, 2.9, 1], [-9, 4.9, 2.2, 1.1], [9, 4.8, 2.5, 1.1],
    [-2.5, -5.3, 1.9, 0.85], [2.5, -5.2, 2.2, 0.85], [-4.5, -5.4, 2.6, 0.9], [4.6, -5.5, 2.4, 0.9], [-3.2, -7.4, 3, 0.9], [3.3, -7.3, 3.2, 0.9], [6.5, -5.9, 3.3, 0.95], [-3.3, 4.75, 0.55, 0.8], [3.35, 4.7, 0.7, 0.8], [-5.6, 5.3, 1.1, 0.95], [5.7, 5.4, 0.9, 0.95]].filter(([x, z]) => !sobrio || Math.abs(x) > 6 || z < -7);   // telefoni: solo ai lati e sul fondo
  const O = new THREE.Object3D(), ripeti = (g, m, l, f) => { const o = new THREE.InstancedMesh(g, m, l.length); l.forEach((v, i) => { O.position.set(0, 0, 0); O.rotation.set(0, 0, 0); O.scale.setScalar(1); f(v, i); O.updateMatrix(); o.setMatrixAt(i, O.matrix); }); o.frustumCulled = false; G.add(o); return o; };
  const intera = ([, , h]) => h >= 3.1, asta = f => COLONNE.map((c, i) => [c, i]).filter(([c]) => f(c)), pianta = ([[x, z, h, w], i]) => { const m = mat(x, SUOLO + 0.36, z, 0, i * 1.7, (i % 3 - 1) * 0.012); return m.scale(new THREE.Vector3(w, h, w)); }, V3 = (x, y, z, w) => mat(x, y, z, 0, 0, 0, w);
  spargi(G, fustoRovina(false, 7, leggero ? 7 : 20, leggero ? 3 : 5), marmo, asta(intera).map(pianta)); spargi(G, fustoRovina(true, 9, leggero ? 7 : 20, leggero ? 3 : 5), marmo, asta((c, i) => !intera(c)).filter((_, i) => i % 2).map(pianta)); spargi(G, fustoRovina(true, 23, leggero ? 7 : 20, leggero ? 3 : 5), marmo, asta(c => !intera(c)).filter((_, i) => !(i % 2)).map(pianta));
  spargi(G, capitello(leggero), marmo, asta(intera).map(([[x, z, h, w], i]) => mat(x, SUOLO + 0.34 + h, z, 0, i * 0.02, (i % 3 - 1) * 0.012, w * 0.98)));
  // base attica: plinto, toro, gola, toro
  spargi(G, unisci([[new THREE.ExtrudeGeometry(new THREE.Shape([[-0.66, -0.66], [0.66, -0.66], [0.66, 0.66], [-0.66, 0.66]].map(v => new THREE.Vector2(...v))), { depth: 0.09, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }).rotateX(-PI / 2), mat(0, 0.02)], [tornio([[0.6, 0.13], [0.665, 0.15], [0.69, 0.19], [0.665, 0.23], [0.6, 0.25], [0.55, 0.26], [0.53, 0.3], [0.56, 0.32], [0.59, 0.34], [0.585, 0.38], [0.54, 0.4], [0.44, 0.41]], 40)]]), marmo, COLONNE.map(([x, z, , w], i) => mat(x, SUOLO, z, 0, i * 0.3, 0, w)));
  // rocchi e capitelli caduti
  if (!sobrio) { const roc = unisci([[tornio([[0.0001, 0], [0.43, 0], [0.46, 0.03], [0.45, 0.85], [0.42, 0.88], [0.0001, 0.88]], 20)]]), giu = (x, z, a, y = 0.4) => mat(x, SUOLO + y, z, 0, a, PI / 2 - 0.04); spargi(G, fustoRovina(true, 41, 7, 4), marmo, [[-8, 6, 0.4, 1.9], [8.2, 6.1, -0.5, 1.6], [0.4, -7.2, 0.25, 1.7]].map(([x, z, a, l]) => giu(x, z, a).scale(new THREE.Vector3(0.95, l, 0.95)))); spargi(G, roc, marmo, [giu(-6.9, 5.9, 1.9), mat(7.1, SUOLO, -4.6, 0, 0.3, 0.02), giu(6.6, 5.3, 1.2)]); spargi(G, capitello(leggero), marmo, [mat(-6.6, SUOLO + 0.3, -4.9, 0.5, 1, 2.6, 0.9), mat(7, SUOLO + 0.36, 4.3, 0.3, 0.4, -1.9, 0.85)]); }
  // edera che sale sulle colonne ed erba ai piedi
  const ed = [], er = [], st = [], q = dado(63); COLONNE.forEach(([x, z, h, w], c) => { if (c % 3 !== 2) for (let v = 0; v < 2; v++) { let a = c * 2 + v * 2.6 + 0.6, y = 0.1; const p = []; const alt = h * (0.45 + q() * 0.4); while (y < alt) { const R = (0.5 - 0.075 * (y / h) ** 1.7) * w + 0.01; p.push([x + Math.cos(a) * R, SUOLO + 0.36 + y, z + Math.sin(a) * R]); for (let k = 0; k < (leggero ? 2 : 4); k++) { const b = a + (q() - 0.5) * 0.5; ed.push(mat(x + Math.cos(b) * R, SUOLO + 0.36 + y + (q() - 0.5) * 0.16, z + Math.sin(b) * R, 0.5 + q() * 0.7, PI / 2 - b + (q() - 0.5), (q() - 0.5) * 2, 0.7 + q() * 0.8)); } a += (q() - 0.35) * 0.3; y += 0.13; } if (p.length > 2) st.push([tubo(p, 0.016, p.length * 2, 5)]); } for (let k = 0; k < (leggero ? 10 : 24); k++) { const a = q() * TAU, r = (0.72 + q() * 0.35) * w; er.push(mat(x + Math.cos(a) * r, SUOLO, z + Math.sin(a) * r, 0.1 + q() * 0.5, q() * TAU, 0, 0.5 + q() * 0.7)); } }); for (let k = 0; k < (sobrio ? 0 : K.quante(420)); k++) { const x = (q() - 0.5) * 19, z = Z0 + 0.4 + q() * (Z1 - Z0 - 0.8); if (Math.abs(x) < 5.3 && Math.abs(z) < 4 || Math.hypot(Math.abs(x) - 5.72, z - 0.4) < 1.4) continue; const g = 0.44, zz = Z0 + Math.round((z - Z0) / g) * g; er.push(mat(x, SUOLO, zz, 0.1 + q() * 0.5, q() * TAU, 0, 0.3 + q() * 0.5)); }
  const verde = (c, e) => K.tieni(new THREE.MeshStandardMaterial({ color: c, emissive: e, roughness: 0.75, side: THREE.DoubleSide, fog: false })); spargi(G, foglia(0.13, 0.12, 0.03, 2, 2), verde('#56752e', '#141f08'), ed); spargi(G, filo(0.3, 0.032, 0.14), verde('#8d9440', '#22240a'), er); if (st.length) add(unisci(st), verde('#4a3a22', '#120c04'));
  // ombre: macchie allungate dalla parte opposta al sole
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g2 = cv.getContext('2d'), gr = g2.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(30,24,20,.72)'); gr.addColorStop(0.55, 'rgba(30,24,20,.5)'); gr.addColorStop(1, 'rgba(30,24,20,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64); const ot = new THREE.CanvasTexture(cv); butta.push(ot);
  const ombre = [...COLONNE, [-5.72, 0.9, 1.2, 1.5], [5.72, -0.1, 1.2, 1.5], [-8.7, -5.4, 3.6, 1.2], [8.6, -7.2, 3.9, 1.2], [-6.1, -7.6, 4.1, 1.2]];
  ripeti(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ot, transparent: true, depthWrite: false, fog: false }), ombre, ([x, z, h, w], i) => { const l = 1.5 * w + h * 0.5; O.position.set(x - l * 0.17, SUOLO + 0.012 + i * 0.0004, z - l * 0.3); O.rotation.y = 0.46; O.scale.set(1.75 * w, 1, l * 1.35); }).renderOrder = 1;
  add(new THREE.PlaneGeometry(12.4, 9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ot, transparent: true, depthWrite: false, fog: false }), -0.2, SUOLO + 0.01, -0.3).renderOrder = 1;
  // massi e schegge cadute
  const massi = []; sd = 33; while (!sobrio && massi.length < 34) { const x = (rnd() - 0.5) * 19, z = Z0 + 0.6 + rnd() * (Z1 - Z0 - 1.2); if (Math.abs(x) < 5.2 && Math.abs(z) < 4.1 || Math.hypot(Math.abs(x) - 5.72, z - 0.4) < 1.5) continue; massi.push([x, z, 0.07 + rnd() ** 3 * 0.32]); }
  if (massi.length) ripeti(sassoGeo(14, leggero ? 2 : 4), chiaro, massi, ([x, z, s], i) => { O.position.set(x, SUOLO + s * 0.3, z); O.rotation.set(i, i * 2, i * 3); O.scale.setScalar(s); });

  // cielo e mare di nuvole
  add(new THREE.SphereGeometry(27, 20, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: uni(), vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 cielo; varying vec2 u; void main(){ vec3 s = mix(cielo, vec3(.22, .40, .68), smoothstep(.5, .82, u.y)); s = s * .72 + vec3(.30, .16, .05) * exp(-pow((u.y - .5) * 9., 2.)) ; gl_FragColor = vec4(s, 1.); }' })).renderOrder = -5;
  add(new THREE.PlaneGeometry(70, 70).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: uni(), vertexShader: LAGO_V, fragmentShader: NUVOLE_F }), 0, SUOLO - 3.2, 0);
  if (effetti) {
    for (const [y, f] of sobrio ? [] : leggero ? [[0.25, 0.75]] : [[-0.1, 0.6], [0.7, 0.55]]) add(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: uni({ forza: { value: f } }), vertexShader: LAGO_V, fragmentShader: FOSCHIA_F, transparent: true, depthWrite: false }), 0, y, 0, FX).renderOrder = 3;
    for (const [x, z, r] of [[-6.4, -3.6, -0.42], [-1.6, -5.4, -0.38], [3.4, -5.8, -0.42], [7.4, -0.6, -0.4], [-8.4, 2.4, -0.4]]) K.fascio(FX, x, z, r, { w: 2.3, h: 9, k: 0.2, col: '#ffd9a0' });
    K.punti(FX, K.sparse(170, SUOLO + 0.2, 1.2), { tipo: 2, taglia: 0.05, b: '#ffd98a', c: '#fff2cc' }); const e = dado(9), vento = k => Array.from({ length: K.quante(k) }, () => [(e() - 0.5) * 15, SUOLO + 0.3 + e() * 2.6, (e() - 0.5) * 13, e(), 9 + e() * 5, -0.7, 2 + e() * 2, 6 + e() * 5]);
    K.punti(FX, vento(70), { tipo: 5, forma: 3, taglia: 0.15, copre: true, b: '#c8772a', c: '#f0c26a' }); K.punti(FX, vento(46), { tipo: 5, forma: 3, taglia: 0.11, copre: true, b: '#e8a8a0', c: '#fff0e4' }); K.punti(FX, vento(120), { tipo: 5, taglia: 0.045, b: '#ffe0a8', c: '#ffffff', forza: 0.6 }); K.punti(FX, K.sparse(40, SUOLO + 0.3, 1.4, 5), { tipo: 2, forma: 1, taglia: 0.15, b: '#ffdf9a', c: '#ffffff', forza: 0.65 });
  }
  // pietre sospese con le schegge di cristallo
  const sosp = [[-7.9, 0.3, 1.3, 0.42], [8.2, -4.5, 2, 0.5], [-3.9, -6.6, 2.3, 0.4], [7.6, 1.3, 1.2, 0.34], [0.9, -8, 1.9, 0.5], [-8.4, -3.6, 2.1, 0.36]].slice(0, sobrio ? 0 : 6), so = new THREE.InstancedMesh(sassoGeo(22, leggero ? 3 : 5), chiaro, sosp.length), cr = new THREE.InstancedMesh(K.grappolo(5, { h: 0.9, r: 0.3, medi: 4, piccoli: 8, spess: 0.15 }).translate(0, 0.6, 0), K.cri, sosp.length); for (const m of [so, cr]) { m.frustumCulled = false; FX.add(m); } const libra = T => { sosp.forEach(([x, z, y, s], i) => { O.position.set(x, y + Math.sin(T * 0.6 + i * 2) * 0.12, z); O.rotation.set(Math.sin(T * 0.3 + i) * 0.12, T * 0.08 + i, Math.cos(T * 0.27 + i) * 0.12); O.scale.setScalar(s); O.updateMatrix(); so.setMatrixAt(i, O.matrix); cr.setMatrixAt(i, O.matrix); }); so.instanceMatrix.needsUpdate = cr.instanceMatrix.needsUpdate = true; }; libra(0);
  return { group: G,
    anim(T, H, k) { const on = effetti && k > 0; FX.visible = on; T0.value = on ? T : 3; H0.value = H; K.T.value = on ? T : 3; K.H.value = H; A.anim(on ? T : 3); if (on) { libra(T); for (const [g, n] of K.parti) g.setDrawRange(0, Math.round(n * k)); } },
    dispose() { G.remove(A.group); A.dispose(); G.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); butta.forEach(x => x.dispose()); } };
}

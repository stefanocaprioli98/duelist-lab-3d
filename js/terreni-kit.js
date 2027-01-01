/* ============================================================
   Duelist Lab 3D · KIT DEI TERRENI EPICI (lo usano terreni.js, terreni-scenari.js, terreno-foresta.js, terreno-vetta.js)
   Materiali e forme in comune, tutti disegnati dal codice (nessun file da scaricare):
   - PIETRE: due pietre vere per tema (lastra e fondo), ripetibili ai bordi: acciaio damascato, ossidiana, giada, basalto, ghiaccio, sasso col muschio, arenaria
   - riflessi: il cielo del tema come immagine riflessa da metallo, pietra lucida e cristalli
   - cristalli: prismi irregolari con la punta sfaccettata; dentro si vedono vene e luce che cambiano con lo sguardo, spigoli accesi
   - roccia: sasso scolpito, con la pietra del tema da ogni lato, crepe accese, neve o muschio sopra e luce del lago da sotto
   - particelle con una forma (punto, stella, fiocco, foglia, bolla, scintilla), fuochi, fulmini, fasci di luce
   ============================================================ */
import { reticolo, unisci, mat, spargi, FUOCO_V, FUOCO_F } from './terreno-marmo.js';
const THREE = window.THREE, PI = Math.PI, TAU = PI * 2;
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const ss = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export const dado = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
let sd = 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

/* ---------- pietre ----------
   base/nube = i due toni, vena = colore delle vene, kv = quanto si vedono, fili = vene sottili, bande = strati (quanti, forza),
   pori = buchini, macchia = [colore, soglia, morbidezza] (muschio, neve, iridescenza) */
const PIETRE = {
  acciaio:   { lastra: { base: '#34486c', nube: '#4c638c', vena: '#8fa9d6', kv: 0.2, bande: [9, 0.3], fili: 0.05 }, fondo: { base: '#141c2c', nube: '#22304a', vena: '#5a78a8', kv: 0.16, bande: [7, 0.28], fili: 0.08 } },
  ossidiana: { lastra: { base: '#1d1430', nube: '#382659', vena: '#a779ee', kv: 0.5, bande: [3, 0.45], fili: 0.35, macchia: ['#5b3a99', 0.62, 0.2] }, fondo: { base: '#0b0714', nube: '#1a1129', vena: '#7a4fc4', kv: 0.4, bande: [4, 0.3], fili: 0.3 } },
  giada:     { lastra: { base: '#123d31', nube: '#2b6e57', vena: '#9fe0bd', kv: 0.42, bande: [2, 0.25], fili: 0.3, macchia: ['#0b2a22', 0.6, 0.25] }, fondo: { base: '#081a16', nube: '#123429', vena: '#4f9c7d', kv: 0.35, bande: [2, 0.2], fili: 0.25 } },
  brace:     { lastra: { base: '#2b211f', nube: '#483833', vena: '#120b0a', kv: 0.75, bande: [2, 0.12], fili: 0.7, pori: 0.6, macchia: ['#5a3527', 0.68, 0.2] }, fondo: { base: '#140d0c', nube: '#271b18', vena: '#050303', kv: 0.7, bande: [2, 0.1], fili: 0.6, pori: 0.5 } },
  ghiaccio:  { lastra: { base: '#3f6f88', nube: '#6f9fb4', vena: '#e8fbff', kv: 0.55, bande: [2, 0.18], fili: 0.65, bolle: 0.5, macchia: ['#a9cfdd', 0.63, 0.2] }, fondo: { base: '#142a38', nube: '#25485c', vena: '#a9dff2', kv: 0.5, bande: [2, 0.15], fili: 0.55, bolle: 0.4 } },
  foresta:   { lastra: { base: '#2b3230', nube: '#444c45', vena: '#141a16', kv: 0.6, bande: [2, 0.15], fili: 0.45, pori: 0.4, macchia: ['#36552a', 0.52, 0.16] }, fondo: { base: '#151a17', nube: '#252c26', vena: '#080b09', kv: 0.6, bande: [2, 0.12], fili: 0.4, pori: 0.4, macchia: ['#24401d', 0.5, 0.14] } },
  vetta:     { lastra: { base: '#83714a', nube: '#a8946a', vena: '#5d4a30', kv: 0.35, bande: [6, 0.4], fili: 0.25, pori: 0.22, macchia: ['#b8a67c', 0.62, 0.2] }, fondo: { base: '#574a30', nube: '#766541', vena: '#3a2e1c', kv: 0.35, bande: [6, 0.35], fili: 0.25, pori: 0.22 } },
};
/* quanto è liscia la pietra, quanto è metallo la cornice, grana del rilievo, forza dei riflessi */
export const SUPERFICIE = {
  acciaio: { liscia: 0.42, metallo: 0.85, lucido: 0.3, grana: 0.06, env: 0.75, pietraMetallo: 0.35 }, ossidiana: { liscia: 0.2, metallo: 0.65, lucido: 0.28, grana: 0.03, env: 0.7 }, giada: { liscia: 0.26, metallo: 0.88, lucido: 0.3, grana: 0.03, env: 0.42 },
  brace: { liscia: 0.68, metallo: 0.75, lucido: 0.4, grana: 0.12, env: 0.7 }, ghiaccio: { liscia: 0.2, metallo: 0.25, lucido: 0.24, grana: 0.05, env: 0.32 }, foresta: { liscia: 0.85, metallo: 0.35, lucido: 0.5, grana: 0.15, env: 0.45 }, vetta: { liscia: 0.85, metallo: 0.3, lucido: 0.5, grana: 0.12, env: 0.22 },
};
const LATO = 512; let ULTIMA = null;   // si tiene in memoria solo il tema in uso
export function pietre(tema) {
  if (ULTIMA && ULTIMA.tema === tema) return ULTIMA;
  const fai = (p, seme) => {
    sd = seme; const n3 = reticolo(3, rnd), n6 = reticolo(6, rnd), n13 = reticolo(13, rnd), n29 = reticolo(29, rnd), n90 = reticolo(90, rnd), m4 = reticolo(4, rnd);
    const c = document.createElement('canvas'); c.width = c.height = LATO; const g = c.getContext('2d'), im = g.createImageData(LATO, LATO), d = im.data, B = rgb(p.base), N = rgb(p.nube), W = rgb(p.vena), M = p.macchia && rgb(p.macchia[0]);
    for (let y = 0, i = 0; y < LATO; y++) for (let x = 0; x < LATO; x++, i += 4) {
      const u = x / LATO, v = y / LATO, a6 = n6(u, v), a13 = n13(u, v), a29 = n29(u, v), w = n3(u, v) * 0.24 + a6 * 0.12 + a13 * 0.05 + a29 * 0.018, w2 = n6(v, u) * 0.12 + n13(v, u) * 0.06, pres = ss(-0.3, 0.5, m4(u, v));
      const banda = Math.sin((v * p.bande[0] + u + w * p.bande[0] * 0.9) * TAU) * p.bande[1], nb = Math.max(0, Math.min(1, 0.5 + a6 * 0.32 + a13 * 0.22 + a29 * 0.12 + n90(u, v) * 0.09 + banda));
      const a = Math.abs(Math.sin((u + v * 2 + w * 1.6) * PI)), b = Math.abs(Math.sin((u * 3 - v + w2 * 2.6) * PI)), e = Math.abs(Math.sin((u * 2 + v * 5 + w * 2.6 + w2) * PI));
      const vena = ((1 - ss(0, 0.3, a)) * 0.3 + (1 - ss(0.003, 0.03 + 0.05 * pres, a)) * 0.8) * (0.3 + 0.7 * pres) * p.kv, filo = ((1 - ss(0.003, 0.028, b)) + (1 - ss(0.003, 0.035, e)) * pres) * p.fili * ss(-0.2, 0.5, a13);
      const k = Math.min(1, vena + filo), poro = p.pori ? 1 - p.pori * ss(0.42, 0.62, n90(v, u)) * 0.7 : 1, bol = p.bolle ? p.bolle * ss(0.6, 0.72, n90(v, u)) * ss(0, 0.5, a6) : 0, mk = M ? ss(p.macchia[1] - p.macchia[2], p.macchia[1] + p.macchia[2], 0.5 + m4(v, u) * 0.45 + a13 * 0.22 + a29 * 0.16) : 0;
      for (let q = 0; q < 3; q++) { let z = B[q] + (N[q] - B[q]) * nb; if (M) z += (M[q] * (0.7 + 0.6 * nb) - z) * mk * 0.85; z += (W[q] - z) * k; d[i + q] = (z + (235 - z) * bol) * poro; } d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return c;
  };
  const P = PIETRE[tema]; return ULTIMA = { tema, lastra: fai(P.lastra, 77), fondo: fai(P.fondo, 1234) };
}
/* colore del tema → pezzo di pietra vera, ogni volta preso da un punto diverso (fisso = per le texture ripetute) */
export function tintaPietra(g, tema, t, col, fisso) {
  const c = col === t.lastra ? 'lastra' : col === t.fondo ? 'fondo' : null; if (!c) return col;
  const p = g.createPattern(pietre(tema)[c], 'repeat'); if (!fisso) p.setTransform(new DOMMatrix().translateSelf(rnd() * LATO, rnd() * LATO).rotateSelf((rnd() * 4 | 0) * 90 + (rnd() - 0.5) * 24)); return p;
}

/* ---------- geometrie ---------- */
/* filo d'erba o fogliolina di felce: striscia che si stringe e si piega, 5 triangoli (ce ne sono migliaia) */
export function filo(h, w, p) {
  const P = [], I = [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]; for (const [y, k] of [[0, 0.6], [0.35, 1], [0.7, 0.65]]) P.push(-w / 2 * k, h * y, p * y * y, w / 2 * k, h * y, p * y * y); P.push(0, h, p);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(14), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/* un cristallo alto 1 e largo circa 1 alla spalla: n facce diverse tra loro, punta spostata con facce lunghe e corte che si alternano.
   uv.x va da 0 a 1 su ogni faccia (serve ad accendere gli spigoli), uv.y dalla base alla punta */
function cristalloGeo(seme, n = 6) {
  const r = dado(seme), P = [], N = [], U = [], ang = Array.from({ length: n }, (_, i) => (i + (r() - 0.5) * 0.45) / n * TAU), lar = ang.map(() => 0.82 + r() * 0.3), sp = ang.map((_, i) => 0.66 + (i % 2 ? 0.12 : -0.05) + (r() - 0.5) * 0.09), ap = [(r() - 0.5) * 0.35, 1, (r() - 0.5) * 0.35];
  const pt = (i, k, y) => [Math.cos(ang[i]) * lar[i] * k, y, Math.sin(ang[i]) * lar[i] * k], A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const tri = (a, b, c, ua, ub, uc) => { A.set(...a); B.set(...b).sub(A); C.set(...c).sub(A); B.cross(C).normalize(); P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) N.push(B.x, B.y, B.z); U.push(...ua, ...ub, ...uc); };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = pt(i, 0.78, 0), b = pt(j, 0.78, 0), c = pt(i, 1, sp[i]), d = pt(j, 1, sp[j]);
    tri(a, c, b, [0, 0], [0, sp[i]], [1, 0]); tri(b, c, d, [1, 0], [0, sp[i]], [1, sp[j]]);
    // smusso tra corpo e punta: una faccetta in più, poi la faccia che sale alla cima
    const k = 0.62 + r() * 0.16, e = c.map((v, q) => v + (ap[q] - v) * (1 - k)), f = d.map((v, q) => v + (ap[q] - v) * (1 - k)); for (const [m, q] of [[e, i], [f, j]]) { m[0] *= 1.13; m[2] *= 1.13; }
    tri(c, e, d, [0, sp[i]], [0, e[1]], [1, sp[j]]); tri(d, e, f, [1, sp[j]], [0, e[1]], [1, f[1]]); tri(e, ap, f, [0, e[1]], [0.5, 1], [1, f[1]]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
}
/* sasso scolpito: palla deformata e poi tagliata da piani, con gli spigoli appena consumati */
export function sassoGeo(seme, det = 5) {
  const r = dado(seme), g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, v = new THREE.Vector3(), piani = Array.from({ length: 11 }, () => { const n = new THREE.Vector3(r() - 0.5, (r() - 0.5) * 0.9, r() - 0.5).normalize(); return [n, 0.6 + r() * 0.26]; }), f = [r() * 6, r() * 6, r() * 6];
  const per = new Map(), id = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); v.multiplyScalar(0.94 + 0.1 * Math.sin(v.x * 3.1 + f[0]) * Math.sin(v.z * 2.7 + f[1]) + 0.05 * Math.sin(v.y * 6 + v.x * 5 + f[2])); for (const [n, d] of piani) { const k = v.dot(n) - d; if (k > 0) v.addScaledVector(n, -k * 0.93); } v.y *= 0.82; p.setXYZ(i, v.x, v.y, v.z);
    const c = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`; if (!per.has(c)) per.set(c, new THREE.Vector3()); id.push(per.get(c));
  }
  g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < p.count; i++) id[i].add(v.fromBufferAttribute(N, i)); for (let i = 0; i < p.count; i++) { v.copy(id[i]).normalize(); N.setXYZ(i, v.x, v.y, v.z); } return g;
}
/* tubo lungo una serie di punti */
export const tubo = (pt, r, seg = 24, lati = 7, chiuso = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt.map(q => new THREE.Vector3(...q)), chiuso), seg, r, lati, chiuso);
export const tornio = (l, n = 32) => new THREE.LatheGeometry(l.map(v => new THREE.Vector2(...v)), n);

/* ---------- shader ---------- */
const TESTA_V = 'varying vec3 vWp, vWn, vPl, vNl; varying vec2 vCu;\n', CODA_V = `#include <project_vertex>
  { vec4 wq = vec4(transformed, 1.); vec3 nq = objectNormal; vPl = transformed; vNl = objectNormal; vCu = uv;
  #ifdef USE_INSTANCING
    float sc = length(instanceMatrix[1].xyz); vPl = transformed * vec3(length(instanceMatrix[0].xyz), sc, length(instanceMatrix[2].xyz)) + float(gl_InstanceID) * vec3(1.37, .73, 2.11); wq = instanceMatrix * wq; nq = mat3(instanceMatrix) * nq;
  #endif
  wq = modelMatrix * wq; vWp = wq.xyz; vWn = normalize(mat3(modelMatrix) * nq);
  #ifndef USE_INSTANCING
    vPl = vWp; vNl = vWn;
  #endif
  }`;
/* particelle. tipo: 0 sale a spirale, 1 cade, 2 lucciole, 3 getto che ricade, 4 gira attorno al campo, 5 portata dal vento. forma: 0 punto, 1 stella, 2 fiocco, 3 foglia, 4 bolla, 5 scintilla allungata */
const PULV_V = `attribute vec4 seme, moto; uniform float T, H, taglia, TIPO, FORMA, grav; varying float al, cal, giro, gira;
void main(){ vec3 p = seme.xyz; float f = fract(T / moto.w + seme.w), k = seme.w; cal = fract(k * 7.31); giro = T * (.4 + cal) * (cal > .5 ? 1. : -1.) + k * 40.; gira = sin(T * (1. + cal * 1.6) + k * 70.);
  if (TIPO > 4.5) { p += moto.xyz * (f - .5); p.y += sin(T * .9 + k * 50.) * .3; al = smoothstep(0., .12, f) * smoothstep(1., .85, f); }
  else if (TIPO > 3.5) { float a = seme.x + T * moto.x; float r = seme.y * (1. + .06 * sin(T * .4 + k * 30.)); p = vec3(cos(a) * r * 1.18, seme.z + sin(T * .6 + k * 44.) * .25 + f * moto.y, sin(a) * r); al = (.55 + .45 * sin(T * 2.4 + k * 90.)) * smoothstep(0., .1, f) * smoothstep(1., .8, f); }
  else if (TIPO > 2.5) { float t = f * moto.w; p += moto.xyz * t; p.y -= grav * t * t * .5; al = smoothstep(0., .05, f) * (1. - f * f); giro = 1.5708 - atan(moto.y - grav * t, moto.x); }
  else if (TIPO < .5) { p.y += f * 4.8; p.x += sin(T * .8 + k * 40.) * .4 + moto.x * f; p.z += cos(T * .6 + k * 60.) * .35; al = smoothstep(0., .12, f) * smoothstep(1., .5, f) * (.6 + .4 * sin(T * 6. + k * 90.)); }
  else if (TIPO < 1.5) { p.y += (1. - f) * 6.; p.x += sin(T * .6 + k * 30.) * .55 + f * 1.2; p.z += cos(T * .4 + k * 50.) * .45; al = smoothstep(0., .1, f) * smoothstep(1., .9, f); }
  else { p += vec3(sin(T * .33 + k * 40.), sin(T * .5 + k * 70.) * .45 + .5, cos(T * .27 + k * 55.)) * .9; al = pow(.5 + .5 * sin(T * 1.3 + k * 80.), 2.); }
  // sopra le carte quasi spariscono: conta dove cade la particella sullo schermo, cioè il punto del campo che le sta dietro
  vec3 cam = cameraPosition, r = cam + (p - cam) * (cam.y / max(.1, cam.y - p.y)); al *= 1. - .87 * smoothstep(4.7, 4., abs(r.x)) * smoothstep(3.7, 3.1, abs(r.z));
  vec4 m = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = taglia * 1.9 * (.55 + cal) * H * .5 * projectionMatrix[1][1] / max(-m.z, 7.5); }`;
const PULV_F = `uniform vec3 b, c; uniform float forza, FORMA; varying float al, cal, giro, gira;
void main(){ vec2 q = (gl_PointCoord - .5) * 2.; float cs = cos(giro), sn = sin(giro), a = 0.; vec3 col = mix(b, c, cal); float d = length(q); if (d > 1.) discard;
  if (FORMA > 4.5) { q = mat2(cs, -sn, sn, cs) * q; a = smoothstep(.22, 0., abs(q.x)) * smoothstep(1., .1, abs(q.y)); col = mix(col, vec3(1., .95, .8), a * a * .6); }
  else if (FORMA > 3.5) { a = smoothstep(.62, .8, d) * smoothstep(.98, .84, d) * .8 + smoothstep(.3, 0., length(q - vec2(-.32, -.34))) * .9 + .06; }
  else if (FORMA > 2.5) { q = mat2(cs, -sn, sn, cs) * q; q.x /= .18 + .82 * abs(gira); float w = .42 * (1. - q.y * q.y); a = smoothstep(w, w - .1, abs(q.x)); col *= (.65 + .5 * abs(gira)) * (1. - .45 * smoothstep(.06, 0., abs(q.x))); }
  else if (FORMA > 1.5) { q = mat2(cs, -sn, sn, cs) * q; float an = atan(q.y, q.x), s = abs(mod(an + .5236, 1.0472) - .5236); vec2 r = vec2(cos(s), sin(s)) * d; a = smoothstep(.075, .02, r.y) * step(r.x, .92); a = max(a, smoothstep(.07, .02, abs(r.y - (r.x - .42) * .8)) * step(.42, r.x) * step(r.x, .72)); a = a * .9 + smoothstep(.8, 0., d) * .16; }
  else if (FORMA > .5) { vec2 s = abs(q); a = smoothstep(.09, 0., s.x * s.y * 9.) * smoothstep(1., .1, d) * .8 + smoothstep(.35, 0., d); }
  else { float g = smoothstep(1., 0., d); a = g * g * .5 + smoothstep(.4, 0., d); }
#ifdef COPRE
  gl_FragColor = vec4(col, a * al * forza);
#else
  gl_FragColor = vec4(col * a * al * forza, 1.);
#endif
}`;
const FULM_F = `uniform sampler2D n; uniform float T, fase; uniform vec3 b, c; varying vec2 u;
void main(){ float k = T * .21 + fase, g = floor(k), f = fract(k), al = smoothstep(.0, .012, f) * smoothstep(.09, .02, f) + smoothstep(.1, .11, f) * smoothstep(.2, .12, f) * .6; if (al < .01) discard;
  float s = fract(g * .371 + fase * 3.7), x = (u.x - .5) * 2., y = u.y; float o = (texture2D(n, vec2(y * .16 + s, s * 7.)).r - .5) * 1.3 + (texture2D(n, vec2(y * .7 + s, s * 3.)).r - .5) * .35; o *= smoothstep(0., .2, y);
  float d = abs(x - o), l = .018 / (d + .012) * .35 + smoothstep(.02, 0., d) * 1.4; float o2 = o + (y - .62) * -.9 + (texture2D(n, vec2(y * .5 + s + .4, .2)).r - .5) * .5; l += y < .62 ? smoothstep(.016, 0., abs(x - o2)) * .8 * smoothstep(.1, .5, y) : 0.;
  l *= smoothstep(1., .75, abs(x)) * smoothstep(0., .04, y) * smoothstep(1., .92, y); gl_FragColor = vec4(mix(b, c, min(1., l)) * l * al, 1.); }`;
const PIANO_V = 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

/* ---------- il kit di un terreno ---------- */
/* sobrio = versione sgombra (Grafica enhanced spenta): pochi puntini, niente stelle, fiocchi, scintille, fulmini e fasci di luce, aloni tenui */
export function creaKit(tema, t, { rumoreTex, leggero, sobrio = false }) {
  const S = SUPERFICIE[tema], C = h => new THREE.Color(h), T = { value: 0 }, H = { value: 800 }, n = rumoreTex(), butta = [], parti = [], tieni = o => { butta.push(o); return o; };
  /* cielo riflesso: alto chiaro, orizzonte acceso del colore del tema, sotto buio; finestre di luce per i lampi sul metallo */
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128), mix = (a, b, k) => `rgb(${rgb(a).map((v, i) => v + (rgb(b)[i] - v) * k | 0)})`;
  for (const [k, v] of [[0, mix(t.cornice, '#ffffff', 0.55)], [0.2, mix(t.cornice, '#ffffff', 0.2)], [0.38, mix(t.cielo, t.cornice, 0.55)], [0.47, mix(t.luce, '#ffffff', 0.25)], [0.52, t.luce], [0.6, mix(t.cielo, t.luce, 0.25)], [1, t.cielo]]) q.addColorStop(k, v); g.fillStyle = q; g.fillRect(0, 0, 256, 128);
  g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 7; i++) g.fillRect(i * 37 + 6, 16 + (i % 3) * 5, 5 + (i % 2) * 8, 32); g.fillStyle = t.luce; for (let i = 0; i < 5; i++) g.fillRect(i * 52 + 24, 40, 12, 20);
  const env = tieni(new THREE.CanvasTexture(c)); env.mapping = THREE.EquirectangularReflectionMapping;
  let texP = {}; const pieTex = k => texP[k] || (texP[k] = (() => { const x = tieni(new THREE.CanvasTexture(pietre(tema)[k])); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; return x; })());
  const uni = o => ({ n: { value: n }, T, H, ...o });

  /* cristallo: profondo = colore dentro, cuore = luce, bordo = spigoli */
  const mCristallo = (o = {}) => {
    const { profondo = '#2a0f66', cuore = '#9b4dff', bordo = '#f0d8ff', forza = 1, colore = '#6a34c0' } = o;
    const m = new THREE.MeshStandardMaterial({ color: colore, emissive: profondo, emissiveIntensity: 0.55, roughness: 0.09, metalness: 0.05, envMap: env, envMapIntensity: 0.85 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, uni({ cu: { value: C(cuore) }, bo: { value: C(bordo) }, pr: { value: C(profondo) }, fz: { value: forza } }));
      s.vertexShader = TESTA_V + s.vertexShader.replace('#include <project_vertex>', CODA_V);
      s.fragmentShader = 'uniform sampler2D n; uniform float T, fz; uniform vec3 cu, bo, pr; ' + TESTA_V + s.fragmentShader.replace('#include <emissivemap_fragment>', `
  { vec3 V = normalize(vViewPosition); float nv = clamp(dot(normal, V), 0., 1.), fr = pow(1. - nv, 2.2); vec2 q = vCu, off = V.xy / max(.35, V.z); float id = dot(floor(vNl * 9.), vec3(.37, .71, .19)), h = q.y;
    // tre piani dentro il cristallo, sempre più in fondo: velature, fratture, nucleo
    float a = texture2D(n, vec2(q.x * .16, h * .3) + id + off * .035).r, d = texture2D(n, vec2(q.x * .3, h * .22) + id * 1.7 + off * .09).r, e = texture2D(n, vec2(q.x * .1 + .4, h * .55) - off * .16 + id).r;
    float fratt = smoothstep(.028, 0., abs(a - .5)) * .8 + smoothstep(.016, 0., abs(d - .47)) * .6, nube = smoothstep(.35, .8, d * .6 + e * .5), nucleo = smoothstep(.75, .0, abs(q.x - .5 + off.x * .22 + (e - .5) * .5)) * nv;
    vec2 fw = fwidth(q); float lato = min(q.x, 1. - q.x), sp = smoothstep(fw.x * 1.6 + .012, 0., lato) * .8 + smoothstep(.12, 0., lato) * .22, punta = smoothstep(.55, 1., h), striscia = .85 + .15 * sin(h * 70. + a * 16.);
    float faccia = .55 + .75 * fract(id * 3.17);   // ogni faccia un po' più chiara o più scura
    diffuseColor.rgb *= faccia * (.45 + .8 * nube) * striscia;
    vec3 luce = pr * (.5 + nube) + cu * (nucleo * (.35 + .75 * nube) * (.75 + .4 * punta) + fratt * .5 + (1. - h) * .12) * faccia + bo * (sp * (.45 + .5 * punta) + fr * .38 + fratt * .18);
    float bri = smoothstep(.80, .9, texture2D(n, q * vec2(1.3, 2.1) + id + off * .5 + T * .004).r); luce += bo * bri * 1.4;
    totalEmissiveRadiance = luce * fz * (.92 + .08 * sin(T * .9 + vWp.x * 1.7 + vWp.z)); }`);
    }; m.customProgramCacheKey = () => 'cristallo'; return tieni(m);
  };
  /* roccia e muratura: tinta = moltiplica la pietra; sotto = luce del lago; crepe = quanto brillano; sopra = [colore, quanto] di neve o muschio */
  const mRoccia = (o = {}) => {
    const { pietra = 'lastra', tinta = 1, sotto = t.luce, kSotto = 0.5, crepe = 0, sopra = null, scala = 0.42, rilievo = 1, ruvida = Math.max(0.35, S.liscia + 0.15), metallo = 0, lati = THREE.FrontSide } = o;
    const m = new THREE.MeshStandardMaterial({ color: C(pietra === 'fondo' ? t.fondo : t.lastra).multiplyScalar(tinta), roughness: ruvida, metalness: metallo, envMap: env, envMapIntensity: S.env * 0.7, side: lati });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, uni({ pie: { value: pieTex(pietra) }, so: { value: C(sotto) }, lu: { value: C(t.luce) }, co: { value: C(sopra ? sopra[0] : '#ffffff') }, P1: { value: new THREE.Vector4(kSotto, crepe, sopra ? sopra[1] : 0, scala) }, P2: { value: new THREE.Vector2(tinta, rilievo) } }));
      s.vertexShader = TESTA_V + s.vertexShader.replace('#include <project_vertex>', CODA_V);
      // sul telefono la pietra si legge da un lato solo (quello più rivolto a chi guarda), con i passaggi sfumati a puntini: un terzo delle letture
      s.fragmentShader = `${leggero ? '#define LEGGERO\n' : ''}uniform sampler2D n, pie; uniform float T; uniform vec3 so, lu, co; uniform vec4 P1; uniform vec2 P2; ${TESTA_V}
float ALT(vec2 q){ return texture2D(n, q * .34).r * .6 + texture2D(n, q * 1.15).r * .28; }
vec3 tb; float g1, g2, g3, cop; 
#ifdef LEGGERO
vec2 UL; float RT(float k){ return texture2D(n, UL * k).r; }
#else
float RT(float k){ return texture2D(n, vPl.zy * k).r * tb.x + texture2D(n, vPl.xz * k).r * tb.y + texture2D(n, vPl.xy * k).r * tb.z; }
#endif
` + s.fragmentShader.replace('#include <map_fragment>', `
  tb = pow(abs(normalize(vNl)), vec3(5.)); tb /= tb.x + tb.y + tb.z;
#ifdef LEGGERO
  float dz = (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) * .3; UL = tb.x + dz > max(tb.y, tb.z) ? vPl.zy : tb.y > tb.z ? vPl.xz : vPl.xy;
#endif
  g1 = RT(.09); g2 = RT(.34); g3 = RT(1.15);
#ifdef LEGGERO
  vec3 pz = texture2D(pie, UL * P1.w).rgb;
#else
  vec3 pz = texture2D(pie, vPl.zy * P1.w).rgb * tb.x + texture2D(pie, vPl.xz * P1.w).rgb * tb.y + texture2D(pie, vPl.xy * P1.w).rgb * tb.z;
#endif
  diffuseColor.rgb = pz * P2.x * (.55 + .55 * g2 + .45 * g3); cop = P1.z * smoothstep(.35, .7, vWn.y + (g2 - .5) * .9 + (g3 - .5) * .35); diffuseColor.rgb = mix(diffuseColor.rgb, co * (.6 + .7 * g3), cop);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + (g3 - .5) * .35 + cop * .3, .05, 1.);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { // pendenza misurata lungo la faccia (tre letture) e poi portata sullo schermo: liscia, senza i quadretti che darebbe dFdx sull'altezza
    float mx = max(tb.x, max(tb.y, tb.z)), e = max(.012, length(fwidth(vPl))); vec2 U; vec3 A = vec3(1., 0., 0.), B = vec3(0., 1., 0.); if (tb.x == mx) { U = vPl.zy; A = vec3(0., 0., 1.); } else if (tb.y == mx) { U = vPl.xz; B = vec3(0., 0., 1.); } else U = vPl.xy;
    float h0 = ALT(U); vec3 gl = (A * (ALT(U + vec2(e, 0.)) - h0) + B * (ALT(U + vec2(0., e)) - h0)) / e * .16 * P2.y * smoothstep(.42, .62, mx);
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float de = dot(sx, r1); vec3 gr = sign(de) * (dot(gl, dFdx(vPl)) * r1 + dot(gl, dFdy(vPl)) * r2); normal = normalize(abs(de) * normal - gr); }`)
        .replace('#include <emissivemap_fragment>', `{ float gi = clamp(.6 - .6 * vWn.y, 0., 1.), ba = exp(-max(vWp.y + .95, 0.) * 1.5), fr = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.);
  float cr = smoothstep(.03, 0., abs(g2 - .5)) * smoothstep(.42, .62, g1); totalEmissiveRadiance += so * gi * ba * P1.x * (.6 + .6 * g2) + lu * cr * P1.y * (.65 + .35 * sin(T * 1.3 + vWp.x * 2. + vWp.z)) * (1. - cop) + so * fr * .1 * P1.x; }`);
    }; m.customProgramCacheKey = () => leggero ? 'roccia-l' : 'roccia'; return tieni(m);
  };
  const mMetallo = (o = {}) => tieni(new THREE.MeshStandardMaterial({ color: t.cornice, roughness: S.lucido, metalness: Math.max(0.75, S.metallo), envMap: env, envMapIntensity: S.env * 1.3, ...o }));

  /* geometrie dei cristalli, condivise */
  let forme = null; const cristalli = () => forme || (forme = [[5, 6], [17, 6], [43, 7], [91, 5]].map(([s, k]) => cristalloGeo(s, k)));
  /* grappolo: [geometria, matrice] di un cristallo grande, qualcuno medio e tanti piccoli attorno. r = raggio della base, h = altezza del più alto */
  const grappolo = (seme, { h = 2, r = 0.5, medi = 5, piccoli = 14, spess = 0.135 } = {}) => {
    const d = dado(seme), l = [], O = new THREE.Object3D(), metti = (ds, al, lar, incl, a) => { O.position.set(Math.cos(a) * ds, -0.04 * h, Math.sin(a) * ds); O.rotation.set(0, 0, 0); O.quaternion.setFromAxisAngle(new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)), incl).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), d() * 6)); O.scale.set(lar, al, lar); O.updateMatrix(); l.push([cristalli()[d() * 4 | 0].clone(), O.matrix.clone()]); };
    metti(0, h, h * spess, 0.1 + d() * 0.08, d() * TAU); for (let i = 0; i < medi; i++) { const a = (i + d() * 0.6) / medi * TAU; metti(r * (0.3 + d() * 0.2), h * (0.42 + d() * 0.3), h * spess * (0.5 + d() * 0.25), 0.22 + d() * 0.32, a); }
    for (let i = 0; i < piccoli; i++) { const a = d() * TAU, k = 0.45 + d() * 0.6; metti(r * k, h * (0.1 + d() * 0.2), h * spess * (0.2 + d() * 0.25), 0.3 + k * 0.6 * d() + 0.1, a); } return unisci(l);
  };
  /* particelle: ogni gruppo è un disegno solo. lista = [x, y, z, fase, vx, vy, vz, vita] */
  const punti = (G, lista, { tipo = 0, forma = 0, taglia = 0.07, forza = 1, grav = 0, b = t.luce, c = '#ffffff', copre = false } = {}) => {
    if (sobrio) { if (forma || tipo > 2) return null; lista = lista.slice(0, Math.ceil(lista.length * 0.3)); forza *= 0.6; }
    sd = 77; for (let i = lista.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [lista[i], lista[j]] = [lista[j], lista[i]]; }
    const N = lista.length, A = new Float32Array(N * 4), B = new Float32Array(N * 4); lista.forEach((v, i) => { A.set(v.slice(0, 4), i * 4); B.set(v.slice(4), i * 4); });
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); ge.setAttribute('seme', new THREE.BufferAttribute(A, 4)); ge.setAttribute('moto', new THREE.BufferAttribute(B, 4));
    const m = new THREE.Points(ge, new THREE.ShaderMaterial({ defines: copre ? { COPRE: 1 } : {}, uniforms: uni({ taglia: { value: taglia }, TIPO: { value: tipo }, FORMA: { value: forma }, forza: { value: forza }, grav: { value: grav }, b: { value: C(b) }, c: { value: C(c) } }), vertexShader: PULV_V, fragmentShader: PULV_F, transparent: true, depthWrite: false, blending: copre ? THREE.NormalBlending : THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 5; G.add(m); parti.push([ge, N]); return m;
  };
  /* quante: ridotte sul telefono */
  const quante = k => Math.round(k * (leggero ? 0.55 : 1));
  /* nuvola di particelle sparse attorno al campo */
  const sparse = (k, y0, y1, seme = 31) => { const d = dado(seme); return Array.from({ length: quante(k) }, () => [(d() - 0.5) * 18, y0 + d() * (y1 - y0), (d() - 0.5) * 14.5, d(), (d() - 0.5) * 1.5, 0, 0, 6 + d() * 7]); };
  const fuochi = (G, lista) => { const pf = new THREE.InstancedBufferGeometry(), pp = new THREE.PlaneGeometry(1, 1); pf.index = pp.index; pf.setAttribute('position', pp.attributes.position); pf.setAttribute('uv', pp.attributes.uv); pf.setAttribute('posto', new THREE.InstancedBufferAttribute(new Float32Array(lista.flat()), 4)); pf.instanceCount = lista.length; const m = new THREE.Mesh(pf, new THREE.ShaderMaterial({ uniforms: uni(), vertexShader: FUOCO_V, fragmentShader: FUOCO_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 4; G.add(m); return m; };
  const piano = (G, frag, w, h, x, y, z, ry, u = {}, rz = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: uni(u), vertexShader: PIANO_V, fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.position.set(x, y, z); m.rotation.set(0, ry, rz); m.renderOrder = 4; G.add(m); return m; };
  const fulmine = (G, x, z, fase, h = 6.5, b = t.luce) => sobrio ? null : piano(G, FULM_F, 2.6, h, x, -0.95 + h / 2, z, 0, { fase: { value: fase }, b: { value: C(b) }, c: { value: C('#ffffff') } });
  const fascio = (G, x, z, r, { w = 1.8, h = 8, y = 2.2, col = t.luce, k = 0.16 } = {}) => sobrio ? null : piano(G, 'uniform sampler2D n; uniform float T, k; uniform vec3 b; varying vec2 u; void main(){ float s = texture2D(n, vec2(u.x * .3 + T * .006, .3)).r; float al = pow(sin(u.x * 3.1416), 2.) * smoothstep(0., .4, u.y) * smoothstep(1., .5, u.y) * (.35 + 1.3 * s); gl_FragColor = vec4(b * al * k, 1.); }', w, h, x, y, z, 0, { b: { value: C(col) }, k: { value: k } }, r);
  /* alone morbido */
  const mk = document.createElement('canvas'); mk.width = mk.height = 128; const g2 = mk.getContext('2d'), gr = g2.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.42)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 128, 128); const alTex = tieni(new THREE.CanvasTexture(mk));
  const alone = (G, x, y, z, s, k, col = t.luce) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: alTex, color: col, opacity: sobrio ? k * 0.35 : k, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); m.scale.setScalar(s); G.add(m); return m; };
  return { alone, tema, t, S, C, T, H, env, leggero, sobrio, parti, tieni, uni, pieTex, mCristallo, mRoccia, mMetallo, cristalli, grappolo, punti, quante, sparse, fuochi, piano, fulmine, fascio, unisci, mat, spargi,
    dispose() { butta.forEach(x => x.dispose()); if (forme) forme.forEach(x => x.dispose()); } };
}

/* ---------- specchio (stile RTX): la scena vista da sotto il pelo dell'acqua, ridisegnata in piccolo un fotogramma sì e uno no.
   Si attacca al piano (mesh) alla quota y; il suo materiale usa spec (immagine), mS (dove leggerla), kS (0 = spento) ---------- */
export const SPECCHIO_U = () => ({ spec: { value: null }, mS: { value: new THREE.Matrix4() }, kS: { value: 0 } });
export function specchio(mesh, y, leggero) {
  const u = mesh.material.uniforms, rt = new THREE.WebGLRenderTarget(4, 4, { generateMipmaps: false }), cam = new THREE.PerspectiveCamera(), d = new THREE.Vector2(), v = new THREE.Vector3(), dir = new THREE.Vector3(), piano = new THREE.Plane(), pc = new THREE.Vector4(), q = new THREE.Vector4(), N = new THREE.Vector3(0, 1, 0), P0 = new THREE.Vector3(0, y, 0), B = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  let acceso = false, dentro = false, n = 0, occhio = null; u.spec.value = rt.texture;
  mesh.onBeforeRender = (R, scena, c) => {
    if (!acceso || dentro || !c.isPerspectiveCamera) return; if (occhio === c && n++ % 2) return; occhio = c;
    R.getDrawingBufferSize(d); const w = Math.min(leggero ? 420 : 960, d.x >> 1), h = Math.max(4, Math.round(w * d.y / d.x)); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    // telecamera specchiata sotto il piano
    c.updateMatrixWorld(); v.setFromMatrixPosition(c.matrixWorld); if (v.y <= y + 0.05) return; dir.set(0, 0, -1).transformDirection(c.matrixWorld); cam.up.set(0, 1, 0).transformDirection(c.matrixWorld); cam.up.y *= -1; cam.position.set(v.x, 2 * y - v.y, v.z); cam.lookAt(v.x + dir.x, cam.position.y - dir.y, v.z + dir.z); cam.near = c.near; cam.far = c.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(c.projectionMatrix);
    u.mS.value.copy(B).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // si taglia tutto quello che sta sotto il pelo dell'acqua (piano vicino obliquo)
    piano.setFromNormalAndCoplanarPoint(N, P0).applyMatrix4(cam.matrixWorldInverse); pc.set(piano.normal.x, piano.normal.y, piano.normal.z, piano.constant); const e = cam.projectionMatrix.elements; q.set((Math.sign(pc.x) + e[8]) / e[0], (Math.sign(pc.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); pc.multiplyScalar(2 / pc.dot(q)); e[2] = pc.x; e[6] = pc.y; e[10] = pc.z + 1; e[14] = pc.w;
    const prima = R.getRenderTarget(), om = R.shadowMap.autoUpdate; dentro = true; mesh.visible = false; R.shadowMap.autoUpdate = false; R.setRenderTarget(rt); R.clear(); R.render(scena, cam); R.setRenderTarget(prima); R.shadowMap.autoUpdate = om; mesh.visible = true; dentro = false;
  };
  return { accendi(si, forza = 1) { acceso = si; u.kS.value = si ? forza : 0; }, dispose() { rt.dispose(); } };
}

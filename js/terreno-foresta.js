/* ============================================================
   Duelist Lab 3D · FORESTA OSCURA (terreno epico, le parti proprie; la chiama terreni.js)
   - Alberi contorti con la corteccia in rilievo e il muschio, chiome di foglie: 3 forme ripetute, un disegno solo per forma
   - Funghi con lamelle e puntini accesi, felci, erba, rampicanti; raggi di luna, occhi che si aprono nel buio
   - Particelle: lucciole, spore che salgono dai funghi, foglie che cadono, sciami di fuochi fatui
   ============================================================ */
import { filo } from './terreni-kit.js';
import { fungo } from './terreni-scenari.js';
import { unisci, mat, spargi } from './terreno-marmo.js';
const THREE = window.THREE;
let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* tronco e rami: tubi a 6 lati che si storcono e si dividono; restituisce la forma e le punte dove mettere le foglie */
function albero(seme) {
  sd = seme; const P = [], N = [], punte = [];
  const ramo = (da, dir, lun, r0, liv) => {
    const L = liv ? 6 : 12, n = liv ? 3 : 9; let c = da.clone(), d = dir.clone(), prima = null;
    for (let i = 0; i <= n; i++) {
      const r = Math.max(0.008, r0 * (1 - i / n * 0.72) * (liv || i ? 1 : 1.7)), u = V(1, 0, 0).cross(d).normalize(), w = d.clone().cross(u), giro = [];
      if (u.lengthSq() < 0.1) u.set(0, 0, 1);
      for (let k = 0; k < L; k++) { const a = k / L * Math.PI * 2, m = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); giro.push([c.clone().addScaledVector(m, r * (liv ? 1 : 0.86 + 0.3 * Math.abs(Math.sin(k * 1.57 + i * 0.35)))), m]); }
      if (prima) for (let k = 0; k < L; k++) { const a = prima[k], b = prima[(k + 1) % L], e = giro[k], f = giro[(k + 1) % L]; for (const [p, q] of [a, b, e, b, f, e]) { P.push(p.x, p.y, p.z); N.push(q.x, q.y, q.z); } }
      prima = giro;
      if (i === n) break;
      if (liv < 2 && (liv ? i > 0 : i > 2)) for (let k = 0; k < (liv ? 1 : 2); k++) { const a = rnd() * 6.28; ramo(c, V(Math.cos(a), 0.35 + rnd() * 0.6, Math.sin(a)).normalize(), lun * (liv ? 0.55 : 0.42) * (0.7 + rnd() * 0.5), r * 0.55, liv + 1); }
      d.add(V((rnd() - 0.5) * 0.5, liv ? 0.12 : 0.1, (rnd() - 0.5) * 0.5)).normalize(); c = c.clone().addScaledVector(d, lun / n);
    }
    if (liv) punte.push(c);
  };
  ramo(V(0, 0, 0), V(0, 1, 0), 1, 0.055, 0);
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + rnd(); ramo(V(0, 0.07, 0), V(Math.cos(a), -0.32, Math.sin(a)).normalize(), 0.2, 0.03, 2); punte.pop(); }   // radici
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); return { g, punte };
}
/* ciuffo di foglie: ogni foglia ha la nervatura e una tinta sua */
function foglieTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); sd = 17;
  for (let i = 0; i < 210; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 104, l = 34 + rnd() * 46 + i * 0.12; g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(rnd() * 6.28); g.fillStyle = `rgb(${l * (0.5 + rnd() * 0.25) | 0},${l | 0},${l * 0.5 | 0})`; g.beginPath(); g.moveTo(-17, 0); g.quadraticCurveTo(-2, -9, 17, 0); g.quadraticCurveTo(-2, 9, -17, 0); g.fill(); g.strokeStyle = `rgba(${l * 1.4 | 0},${l * 1.7 | 0},${l | 0},.7)`; g.lineWidth = 1; g.beginPath(); g.moveTo(-15, 0); g.lineTo(15, 0); g.stroke(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

/* aggiunge la foresta al gruppo G. LIV = quota del suolo; restituisce il movimento e cosa buttare alla fine */
export function foresta(G, { LIV, K, tenda, leggero }) {
  // [x, z, altezza]: fitti e alti sul fondo e ai lati, davanti solo piante basse, per non coprire le carte
  const POSTI = [[-7.4, -3.7, 6.2], [7.5, -3.9, 6.6], [-4.3, -6.3, 6], [4.5, -6.5, 6.3], [-1.4, -7.6, 6.8], [1.9, -7.9, 6.4], [-9.3, -0.9, 6], [9.4, -1.2, 6.2], [-8.7, 3.2, 4.6], [8.8, 3, 4.8], [-6.4, -8.4, 7.4], [6.7, -8.7, 7.2], [-10.6, -5.2, 7], [10.7, -5.6, 7.2], [0.2, -10.4, 8], [-3.4, -10.9, 7.8], [3.8, -11, 8], [-11.6, 1.8, 6], [11.6, 1.5, 6], [-8.6, -11.5, 8.4], [8.9, -11.6, 8.4]].filter(([x, z]) => !K.sobrio || Math.abs(x) > 7 || z < -8);   // telefoni: niente rami dietro la mano dell'avversario
  const forme = [3, 29, 71].map(albero), O = new THREE.Object3D(), tex = foglieTex(), tinta = new THREE.Color();
  const mTronco = K.mRoccia({ pietra: 'fondo', tinta: K.sobrio ? 1.2 : 1.9, sopra: [K.sobrio ? '#2c4520' : '#4a7029', 0.8], scala: 0.9, rilievo: 3, kSotto: 0.5, sotto: '#3f8a5a', ruvida: 0.9 }), mFoglie = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8, emissive: '#0a2214', emissiveIntensity: 0.6 });
  const F = [];
  forme.forEach(({ g, punte }, k) => {
    const L = POSTI.filter((_, i) => i % 3 === k), m = new THREE.InstancedMesh(g, mTronco, L.length); sd = 40 + k;
    L.forEach(([x, z, h], i) => {
      O.position.set(x, LIV - 0.1, z); O.rotation.set((rnd() - 0.5) * 0.12, rnd() * 6.28, (rnd() - 0.5) * 0.12); O.scale.set(h * 1.25, h, h * 1.25); O.updateMatrix(); m.setMatrixAt(i, O.matrix); const lu = Math.max(0.35, 1 - Math.max(0, -z - 4) * 0.09);   // più lontano, più nero
      punte.forEach((p, j) => { if (leggero && j % 2) return; const q = p.clone().applyMatrix4(O.matrix); for (let v = 0; v < (leggero ? 1 : 3); v++) F.push([q.x + (rnd() - 0.5) * 0.5, q.y + (rnd() - 0.4) * 0.4, q.z + (rnd() - 0.5) * 0.5, h * (0.13 + rnd() * 0.1), lu * (0.7 + rnd() * 0.5)]); });
    });
    m.frustumCulled = false; G.add(m);
  });
  const fo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mFoglie, F.length);
  F.forEach(([x, y, z, s, l], i) => { O.position.set(x, y, z); O.rotation.set(rnd() * 1.2 - 0.6, rnd() * 6.28, rnd() * 6.28); O.scale.setScalar(s); O.updateMatrix(); fo.setMatrixAt(i, O.matrix); fo.setColorAt(i, tinta.setScalar(l)); }); fo.frustumCulled = false; G.add(fo);

  if (K.sobrio) { K.punti(G, K.sparse(230, LIV + 0.4, 1), { tipo: 2, taglia: 0.07, b: '#8dff6a', c: '#ffef9a' }); return { anim() {}, dispose() { tex.dispose(); } }; }   // telefoni: alberi e poche lucciole

  // funghi luminosi: un materiale per colore, tre forme per gruppo
  const CO = ['#5dffc0', '#7dff5a', '#58c8ff'], std = o => new THREE.MeshStandardMaterial({ roughness: 0.4, ...o }), luci = [], spore = []; sd = 91; const gambo = std({ color: '#c6d6bd', emissive: '#28503a', emissiveIntensity: 0.9 }), P = CO.map(() => ({ H: [], L: [] })), g0 = [], n0 = [];
  [[-6.6, -2.9], [6.6, -3], [-3.5, -5.3], [3.6, -5.4], [-7.7, 2.6], [7.8, 2.3], [0.3, -6.1], [-5.6, 4.9], [5.5, 5], [-2.2, 5.6], [2.6, 5.5], [-8.9, 0.9], [9, 0.6], [-6.3, -5.2], [6.4, -5.5]].forEach(([x, z], i) => {
    const c = i % 3; for (let k = 0; k < 7; k++) { const a = rnd() * 6.28, r = k ? 0.16 + rnd() * 0.46 : 0, h = k ? 0.14 + rnd() * 0.32 : 0.52 + rnd() * 0.25; fungo({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, y: LIV, h, r: 0.05 + h * 0.3, q: (rnd() - 0.5) * 0.3, G: g0, H: P[c].H, L: P[c].L, N: n0, fine: !leggero && k < 3 }); }
    luci.push([K.alone(G, x, LIV + 0.4, z, 2.1, 0.42, CO[c]), i]); K.alone(G, x, LIV + 0.06, z + 0.2, 1.7, 0.22, CO[c]); for (let k = 0; k < K.quante(16); k++) { const a = rnd() * 6.28, r = rnd() * 0.5; spore.push([x + Math.cos(a) * r, LIV + 0.4, z + Math.sin(a) * r, rnd(), (rnd() - 0.5) * 0.3, 0.25 + rnd() * 0.35, (rnd() - 0.5) * 0.3, 3 + rnd() * 3]); }
  });
  const pezzo = (l, m) => { if (l.length) G.add(new THREE.Mesh(unisci(l), m)); }; pezzo(g0, gambo); pezzo(n0, new THREE.MeshBasicMaterial({ color: '#e4ffd8' })); P.forEach(({ H, L }, i) => { pezzo(H, std({ color: CO[i], emissive: CO[i], emissiveIntensity: 0.45, envMap: K.env, envMapIntensity: 0.4 })); pezzo(L, new THREE.MeshBasicMaterial({ color: CO[i] })); });

  // sottobosco: felci ed erba (non troppo vicino al campo)
  const libero = (x, z) => !(Math.abs(x) < 5.35 && Math.abs(z) < 3.95) && Math.hypot(Math.abs(x) - 5.72, z - 0.4) > 1.45, erba = [], felci = []; sd = 57; let g = 0;
  while (erba.length < K.quante(1500) && g++ < 9000) { const x = (rnd() - 0.5) * 20, z = (rnd() - 0.5) * 15; if (!libero(x, z) || Math.sin(x * 1.3 + 2) * Math.sin(z * 1.1) < -0.15) continue; erba.push(mat(x, LIV - 0.02, z, 0.1 + rnd() * 0.5, rnd() * 6.28, 0, 0.6 + rnd() * 0.9)); }
  g = 0; while (felci.length < K.quante(46) * 9 && g++ < 900) { const x = (rnd() - 0.5) * 19, z = (rnd() - 0.5) * 14.5; if (!libero(x, z) || z > 4 && Math.abs(x) < 4) continue; const s = 0.6 + rnd() * 0.7, f = rnd() * 6; for (let i = 0; i < 9; i++) felci.push(mat(x, LIV, z, 0.35 + rnd() * 0.25, f + i / 9 * 6.28, 0, s * (0.8 + rnd() * 0.3))); }
  const fronda = []; for (let i = 1; i < 12; i++) { const v = i / 12, y = 0.72 * v - 0.28 * v ** 3, z = 0.5 * v ** 2; for (const s of [-1, 1]) fronda.push([filo(0.2 * (1 - v * 0.75), 0.05, 0.02), mat(0, y, z, 0.3, 0, s * -1.25)]); } fronda.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.34, 0.12], [0, 0.44, 0.5]].map(v => V(...v))), 5, 0.007, 3)]);
  spargi(G, filo(0.36, 0.035, 0.16), std({ color: '#4a8a38', emissive: '#0d2a12', roughness: 0.75, side: THREE.DoubleSide }), erba); spargi(G, unisci(fronda), std({ color: '#3f8a45', emissive: '#0c2c18', roughness: 0.7, side: THREE.DoubleSide }), felci);

  // raggi di luna tra i rami
  for (const [x, z, r] of [[-6.2, -4.6, -0.32], [-0.6, -6.8, -0.28], [5.4, -5.2, -0.34], [-8.6, 0.6, -0.3], [8.2, 0.2, -0.3]]) K.fascio(G, x, z, r, { w: 2.2, k: 0.24, col: '#7fb4ff' });
  // lucciole, spore, foglie, fuochi fatui
  K.punti(G, K.sparse(230, LIV + 0.4, 1), { tipo: 2, taglia: 0.085, b: '#8dff6a', c: '#ffef9a' }); K.punti(G, spore, { tipo: 3, taglia: 0.05, b: '#7dffb0', c: '#d8fff0' }); K.punti(G, K.sparse(60, LIV, 0, 8), { tipo: 1, forma: 3, taglia: 0.15, copre: true, b: '#4a5a22', c: '#8a5a24', forza: 0.95 }); K.punti(G, K.sparse(36, LIV + 0.3, 0.8, 12), { tipo: 2, forma: 1, taglia: 0.19, b: '#a8ff7a', c: '#ffffff', forza: 0.7 });
  const fat = []; for (let q = 0; q < 4; q++) for (let k = 0; k < 16; k++) fat.push([q * 1.6 - (rnd() + rnd() * k / 16) * 0.05, 6.6 + q * 0.7 + (rnd() - 0.5) * 0.3, LIV + 0.7 + q * 0.25 + (rnd() - 0.5) * 0.24, rnd(), 0.16, 0, 0, 1e6]); K.punti(G, fat, { tipo: 4, taglia: 0.13, forza: 0.55, b: '#58ffd0', c: '#c8fff0' });
  // occhi nel buio: si aprono ogni tanto
  const occhi = [[-5.6, 0.7, -6.9], [2.9, 1, -7.4], [-9, 0.5, -2.6], [8.6, 0.8, -3], [0.7, 0.5, -8.6]].map(([x, y, z], i) => [[-0.11, 0.11].map(d => K.alone(G, x + d, y, z, 0.2, 1, i % 2 ? '#ffb02e' : '#ff5a3a')), i]);
  return {
    anim(T) { for (const [l, i] of luci) l.material.opacity = 0.34 + Math.sin(T * 0.9 + i * 1.7) * 0.12; for (const [q, i] of occhi) { const c = (T * 0.11 + i * 0.37) % 1, a = c < 0.45 ? Math.min(1, c * 14, (0.45 - c) * 14) * (Math.abs(c - 0.24) < 0.008 ? 0 : 1) : 0; q.forEach(s => { s.visible = a > 0.01; s.scale.set(0.2, 0.17 * a, 1); }); } },
    dispose() { tex.dispose(); },
  };
}

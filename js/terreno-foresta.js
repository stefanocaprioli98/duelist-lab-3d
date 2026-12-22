/* ============================================================
   Duelist Lab 3D · FORESTA OSCURA (terreno sperimentale, le parti proprie; la chiama terreni.js)
   - Alberi spogli e contorti con ciuffi di foglie scure: 3 forme ripetute, un disegno solo per forma
   - Funghi che brillano ai piedi dei tronchi, raggi di luna, occhi che si aprono nel buio
   ============================================================ */
const THREE = window.THREE;
let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* tronco e rami: tubi a 6 lati che si storcono e si dividono; restituisce la forma e le punte dove mettere le foglie */
function albero(seme) {
  sd = seme; const P = [], N = [], punte = [];
  const ramo = (da, dir, lun, r0, liv) => {
    const L = 6, n = liv ? 3 : 6; let c = da.clone(), d = dir.clone(), prima = null;
    for (let i = 0; i <= n; i++) {
      const r = Math.max(0.008, r0 * (1 - i / n * 0.72) * (liv || i ? 1 : 1.7)), u = V(1, 0, 0).cross(d).normalize(), w = d.clone().cross(u), giro = [];
      if (u.lengthSq() < 0.1) u.set(0, 0, 1);
      for (let k = 0; k < L; k++) { const a = k / L * Math.PI * 2, m = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); giro.push([c.clone().addScaledVector(m, r * (liv ? 1 : 0.85 + 0.3 * Math.abs(Math.sin(k * 2.1 + i)))), m]); }
      if (prima) for (let k = 0; k < L; k++) { const a = prima[k], b = prima[(k + 1) % L], e = giro[k], f = giro[(k + 1) % L]; for (const [p, q] of [a, b, e, b, f, e]) { P.push(p.x, p.y, p.z); N.push(q.x, q.y, q.z); } }
      prima = giro;
      if (i === n) break;
      if (liv < 2 && (liv ? i > 0 : i > 1)) for (let k = 0; k < (liv ? 1 : 2); k++) { const a = rnd() * 6.28; ramo(c, V(Math.cos(a), 0.35 + rnd() * 0.6, Math.sin(a)).normalize(), lun * (liv ? 0.55 : 0.42) * (0.7 + rnd() * 0.5), r * 0.55, liv + 1); }
      d.add(V((rnd() - 0.5) * 0.5, liv ? 0.12 : 0.1, (rnd() - 0.5) * 0.5)).normalize(); c = c.clone().addScaledVector(d, lun / n);
    }
    if (liv) punte.push(c);
  };
  ramo(V(0, 0, 0), V(0, 1, 0), 1, 0.055, 0);
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + rnd(); ramo(V(0, 0.07, 0), V(Math.cos(a), -0.32, Math.sin(a)).normalize(), 0.2, 0.03, 2); punte.pop(); }   // radici
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); return { g, punte };
}
function foglieTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); sd = 17;
  for (let i = 0; i < 150; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 52, l = 26 + rnd() * 30; g.fillStyle = `rgb(${l * 0.55 | 0},${l | 0},${l * 0.62 | 0})`; g.save(); g.translate(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); g.rotate(rnd() * 6.28); g.beginPath(); g.ellipse(0, 0, 8, 3.2, 0, 0, 7); g.fill(); g.restore(); }
  return new THREE.CanvasTexture(c);
}

/* aggiunge la foresta al gruppo G. LIV = quota del suolo; restituisce il movimento e cosa buttare alla fine */
export function foresta(G, { LIV, morbido, tenda, leggero }) {
  // [x, z, altezza]: fitti e alti sul fondo e ai lati, davanti solo ceppi bassi, per non coprire le carte
  const POSTI = [[-7.4, -3.7, 6.2], [7.5, -3.9, 6.6], [-4.3, -6.3, 6], [4.5, -6.5, 6.3], [-1.4, -7.6, 6.8], [1.9, -7.9, 6.4], [-9.3, -0.9, 6], [9.4, -1.2, 6.2], [-8.7, 3.2, 4.6], [8.8, 3, 4.8], [-6.4, -8.4, 7.4], [6.7, -8.7, 7.2], [-10.6, -5.2, 7], [10.7, -5.6, 7.2], [0.2, -10.4, 8], [-3.4, -10.9, 7.8], [3.8, -11, 8], [-11.6, 1.8, 6], [11.6, 1.5, 6], [-8.6, -11.5, 8.4], [8.9, -11.6, 8.4]];
  const forme = [3, 29, 71].map(albero), O = new THREE.Object3D(), tex = foglieTex(), tinta = new THREE.Color();
  const mTronco = new THREE.MeshStandardMaterial({ color: '#2a241d', roughness: 0.95, metalness: 0, emissive: '#0b1410', emissiveIntensity: 0.6 }), mFoglie = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1, emissive: '#06140c', emissiveIntensity: 0.6 });
  const F = [];
  forme.forEach(({ g, punte }, k) => {
    const L = POSTI.filter((_, i) => i % 3 === k), m = new THREE.InstancedMesh(g, mTronco, L.length); sd = 40 + k;
    L.forEach(([x, z, h], i) => {
      O.position.set(x, LIV - 0.1, z); O.rotation.set((rnd() - 0.5) * 0.12, rnd() * 6.28, (rnd() - 0.5) * 0.12); O.scale.set(h * 1.25, h, h * 1.25); O.updateMatrix(); m.setMatrixAt(i, O.matrix);
      m.setColorAt(i, tinta.setScalar(Math.max(0.35, 1 - Math.max(0, -z - 4) * 0.09)));   // più lontano, più nero
      punte.forEach((p, j) => { if (leggero && j % 2) return; const q = p.clone().applyMatrix4(O.matrix); F.push([q.x, q.y, q.z, h * (0.13 + rnd() * 0.1), tinta.r]); });
    });
    m.frustumCulled = false; G.add(m);
  });
  const fo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mFoglie, F.length);
  F.forEach(([x, y, z, s, l], i) => { O.position.set(x, y, z); O.rotation.set(rnd() * 1.2 - 0.6, rnd() * 6.28, rnd() * 6.28); O.scale.setScalar(s); O.updateMatrix(); fo.setMatrixAt(i, O.matrix); fo.setColorAt(i, tinta.setScalar(l)); }); fo.frustumCulled = false; G.add(fo);

  // funghi luminosi
  const CO = ['#5dffc0', '#7dff5a', '#58c8ff'], gambi = [], cap = []; sd = 91;
  const alone = (x, y, z, s, c, k) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: morbido(), color: c, opacity: k, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); q.position.set(x, y, z); q.scale.setScalar(s); G.add(q); return q; };
  const luci = [];
  [[-6.6, -2.9], [6.6, -3], [-3.5, -5.3], [3.6, -5.4], [-7.7, 2.6], [7.8, 2.3], [0.3, -6.1], [-5.6, 4.9], [5.5, 5], [-2.2, 5.6], [2.6, 5.5]].forEach(([x, z], i) => {
    const c = CO[i % 3]; for (let k = 0; k < 6; k++) { const a = rnd() * 6.28, r = 0.1 + rnd() * 0.42, h = 0.16 + rnd() * 0.34, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; gambi.push([px, pz, h]); cap.push([px, pz, h, 0.07 + h * 0.24, c]); }
    luci.push([alone(x, LIV + 0.35, z, 1.9, c, 0.42), i]);
  });
  const mg = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.018, 0.03, 1, 6).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#9fb8a4', emissive: '#3a6a55', roughness: 0.6 }), gambi.length); gambi.forEach(([x, z, h], i) => { O.position.set(x, LIV, z); O.rotation.set(0, 0, 0); O.scale.set(1, h, 1); O.updateMatrix(); mg.setMatrixAt(i, O.matrix); });
  const mc = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 6, 0, 6.2832, 0, 1.6), new THREE.MeshBasicMaterial(), cap.length); cap.forEach(([x, z, h, r, c], i) => { O.position.set(x, LIV + h - r * 0.15, z); O.scale.set(r, r * 0.8, r); O.updateMatrix(); mc.setMatrixAt(i, O.matrix); mc.setColorAt(i, tinta.set(c)); });
  for (const m of [mg, mc]) { m.frustumCulled = false; G.add(m); }

  // raggi di luna tra i rami
  for (const [x, z, r] of [[-6.2, -4.6, -0.32], [-0.6, -6.8, -0.28], [5.4, -5.2, -0.34]]) tenda('uniform float T; varying vec2 u; void main(){ float al = pow(sin(u.x * 3.1416), 2.) * smoothstep(0., .4, u.y) * smoothstep(1., .55, u.y); gl_FragColor = vec4(vec3(.45, .68, 1.) * al * (.17 + .05 * sin(T * .5 + u.x * 7.)), 1.); }', 1.9, 8, x, 2.4, z, 0, r);
  // occhi nel buio: si aprono ogni tanto
  const occhi = [[-5.6, 0.7, -6.9], [2.9, 1, -7.4], [-9, 0.5, -2.6], [8.6, 0.8, -3], [0.7, 0.5, -8.6]].map(([x, y, z], i) => { const q = [-0.11, 0.11].map(d => { const s = alone(x + d, y, z, 0.2, i % 2 ? '#ffb02e' : '#ff5a3a', 1); return s; }); return [q, i]; });
  return {
    anim(T) { for (const [l, i] of luci) l.material.opacity = 0.34 + Math.sin(T * 0.9 + i * 1.7) * 0.12; for (const [q, i] of occhi) { const c = (T * 0.11 + i * 0.37) % 1, a = c < 0.45 ? Math.min(1, c * 14, (0.45 - c) * 14) * (Math.abs(c - 0.24) < 0.008 ? 0 : 1) : 0; q.forEach(s => { s.visible = a > 0.01; s.scale.set(0.2, 0.17 * a, 1); }); } },
    dispose() { tex.dispose(); },
  };
}

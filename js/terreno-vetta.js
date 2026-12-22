/* ============================================================
   Duelist Lab 3D · TERRENO VETTA ANTICA (terreno sperimentale, lo chiama terreni.js)
   Rovine in cima a una montagna, sopra le nuvole.
   - Lastricato di mattoni color sabbia, colonne scanalate spezzate, pilastri quadrati con capitello, massi, gradinata
   - Ombre lunghe finte (macchie morbide a terra): non costano come quelle vere
   - Tutto attorno: mare di nuvole con le montagne rosse sotto, foschia che passa, pulviscolo dorato
   - Leggero: colonne, ombre e massi sono ognuno un solo disegno ripetuto
   ============================================================ */
const THREE = window.THREE;
const SUOLO = -0.55, LX = 10.2, Z0 = -9.2, Z1 = 7;   // bordo della terrazza
const CIELO = '#9db9d3';
let sd = 9; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

/* colonna alta 1 con 14 scanalature e la cima rotta a schegge */
function colonna() {
  const P = [], U = [], C = [], n = 14, k = 4, N = n * k, r = i => 0.5 - 0.075 * Math.abs(Math.sin(i / k * Math.PI)) ** 0.7; sd = 9;
  // la rottura è in pendenza, con spigoli irregolari ogni due scanalature
  const punte = Array.from({ length: 7 }, (_, i) => 0.8 + 0.12 * Math.cos(i / 7 * 6.28) + (rnd() - 0.5) * 0.16), cima = i => { const q = (i % N) / 8, a = q | 0, f = q - a; return punte[a % 7] * (1 - f) + punte[(a + 1) % 7] * f; };
  const p = (i, y, q = 1) => { const a = i / N * 6.28319, R = r(i % N) * q; return [Math.cos(a) * R, y, Math.sin(a) * R, i / N * 3, y * 2.5]; };
  const tri = (l, ...v) => v.forEach(([x, y, z, u, w]) => { P.push(x, y, z); U.push(u, w); C.push(l, l, l * 0.97); });
  const blocchi = Array.from({ length: 7 }, (_, i) => { const a = (i + 0.5) / 7 * 6.28, R = 0.16 + rnd() * 0.12; return [Math.cos(a) * R, 0.72 + rnd() * 0.2, Math.sin(a) * R, 0.5, 0.5]; });
  for (let i = 0; i < N; i++) {
    const a = p(i, 0, 1.06), b = p(i + 1, 0, 1.06), c = p(i, cima(i)), d = p(i + 1, cima(i + 1)), e = blocchi[i / 8 | 0]; tri(0.86, a, c, b); tri(0.86, b, c, d); tri(1.15, c, e, d);   // fusto e roccia viva, più chiara
    if (i % 8 === 7) { const f = blocchi[((i / 8 | 0) + 1) % 7]; tri(1.1, d, e, f); tri(1.2, e, [0, 0.7, 0, 0.3, 0.3], f); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3)); g.computeVertexNormals(); return g;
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
  vec3 col = mix(terra, mix(vec3(.60, .68, .77), vec3(.80, .83, .86), smoothstep(.45, .75, r)), smoothstep(.36, .56, r));
  gl_FragColor = vec4(mix(col, cielo, smoothstep(14., 32., length(p))), 1.); }`;
const FOSCHIA_F = `uniform sampler2D n; uniform float T, forza; varying vec2 p;
void main(){ vec2 u = p * .03; float w = texture2D(n, u * .8 - T * .003).r;
  float r = texture2D(n, u + w * .3 + vec2(T * .012, T * .003) + forza).r * .65 + texture2D(n, u * 2.2 + vec2(T * .017, -T * .005)).r * .35;
  float bordo = smoothstep(4.6, 9.5, max(abs(p.x), abs(p.y + 1.) * 1.1)); vec2 q = abs(p) - vec2(4.4, 3.3);
  float al = smoothstep(.46, .78, r) * forza * mix(.35, 1., bordo) * smoothstep(-.1, 1.2, max(q.x, q.y)) * smoothstep(20., 13., length(p));
  gl_FragColor = vec4(vec3(.80, .83, .86), al); }`;

export function creaVetta({ arena, Lastra, rett, cuoci, pietra, fondi, rumoreTex, LAGO_V, PART_V, PART_F, TEMI }, { modern, U, effetti, leggero }) {
  const t = TEMI.vetta, A = arena('vetta', U, modern), G = new THREE.Group(), FX = new THREE.Group(), T0 = { value: 3 }, H0 = { value: 800 }, butta = [];
  A.pavimento.visible = false; G.add(A.group, FX); A.group.traverse(o => { if (o.material) o.material.fog = false; });
  const uni = o => ({ n: { value: rumoreTex() }, T: T0, H: H0, cielo: { value: new THREE.Color(CIELO) }, ...o });
  const add = (g, m, x = 0, y = 0, z = 0, p = G) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
  const std = (o, r = 0.9) => new THREE.MeshStandardMaterial({ roughness: r, metalness: 0, fog: false, ...o });

  // lastricato: file di mattoni sfalsate, ognuno di una tinta un po' diversa
  const S = 1024, L = new Lastra(S, S, 128, t); sd = 21; L.h.fillStyle = 'rgb(50,50,50)'; L.h.fillRect(0, 0, S, S); L.a.fillStyle = '#4d4530'; L.a.fillRect(0, 0, S, S);
  const TINTE = ['#a08c58', '#ab9660', '#968250', '#b29d68', '#9b8654'];
  for (let r = 0; r < 10; r++) { const h = S / 10, w = S / 5; for (let i = -1; i < 5; i++) { L.smusso(rett((i + 0.5 + (r % 2) * 0.5) * w, (r + 0.5) * h, w - 7, h - 7, 9), 50, 95 + ((i + 5) % 5 * 7 + r * 11) % 26, 8, TINTE[((i + 5) % 5 + r * 2) % 5]); } }
  const pv = cuoci(L, 2.6); for (const k in pv) { pv[k].wrapS = pv[k].wrapT = THREE.RepeatWrapping; } pv.emissiveMap.dispose(); delete pv.emissiveMap; pv.map.repeat.set(LX * 2 / 4.4, (Z1 - Z0) / 4.4); pv.normalMap.repeat.copy(pv.map.repeat); butta.push(pv.map, pv.normalMap);
  add(new THREE.PlaneGeometry(LX * 2, Z1 - Z0).rotateX(-Math.PI / 2), std(pv), 0, SUOLO, (Z0 + Z1) / 2);

  const px = pietra(t, '#c2ab72', 256); butta.push(px.map, px.normalMap); const marmo = std({ ...px, side: THREE.DoubleSide }, 0.85), chiaro = std({ ...px, color: 0xffffff }, 0.85);
  // bordo della terrazza, muro sotto e roccia rossa
  const muro = new THREE.Group(); G.add(muro);
  const roccia = std({ map: px.map, normalMap: px.normalMap, color: '#b0584a' }, 1), W = LX * 2;
  add(scatola(W + 0.5, 0.34, 0.5), chiaro, 0, SUOLO - 0.05, Z0, muro);
  for (const s of [-1, 1]) { add(scatola(0.5, 0.34, Z1 - Z0), chiaro, s * LX, SUOLO - 0.05, (Z0 + Z1) / 2, muro); add(scatola(LX - 1.6, 0.34, 0.5), chiaro, s * (LX + 1.6) / 2, SUOLO - 0.05, Z1, muro); add(scatola(0.3, 0.8, 3), chiaro, s * 1.75, SUOLO - 0.95, Z1 + 1.5, muro).rotation.x = 0.64; }
  add(scatola(W, 1.5, Z1 - Z0), chiaro, 0, SUOLO - 0.78, (Z0 + Z1) / 2, muro); add(scatola(W + 1.4, 2.2, Z1 - Z0 + 1.4), roccia, 0, SUOLO - 2.65, (Z0 + Z1) / 2, muro);
  const scale = std({ color: '#77736e' }, 0.8); for (let i = 0; i < 9; i++) add(scatola(3.2, 0.3, 0.34), scale, 0, SUOLO - 0.3 - i * 0.24, Z1 + 0.17 + i * 0.32, muro);   // gradinata
  // pilastri quadrati col capitello, a blocchi
  for (const [x, z, h, ry] of [[-8.7, -5.4, 3.6, 0], [8.6, -7.2, 3.9, 0], [-6.1, -7.6, 4.1, 0]]) { const g = new THREE.Group(); g.position.set(x, SUOLO, z); g.rotation.y = ry; muro.add(g); const n = 4; for (let i = 0; i < n; i++) add(scatola(1.05 - (i & 1) * 0.04, h / n - 0.03, 1.05 - (i & 1) * 0.04), chiaro, 0, h / n * (i + 0.5), 0, g); add(scatola(1.45, 0.16, 1.3), chiaro, 0, h + 0.08, 0, g); add(scatola(1.75, 0.3, 1.45), chiaro, 0.1, h + 0.32, 0, g); for (let i = 0; i < 6; i++) add(scatola(0.16, 0.13, 0.06), roccia, -0.6 + i * 0.28, h + 0.32, 0.74, g); }
  fondi(muro);

  // colonne: [x, z, altezza, larghezza]. Alte ai lati e dietro (al centro resta il viale), mozziconi bassi davanti
  const COLONNE = [[-6.7, -3.2, 3.6, 1], [6.8, -3, 3.8, 1], [-8.4, -1.2, 3.1, 1.05], [8.5, -1.4, 3.4, 1.05], [-7.3, 3.1, 2.7, 1.1], [7.5, 3, 2.9, 1.1], [8.9, 1.2, 3.2, 1], [-9, 1.4, 2.9, 1], [-9, 4.9, 2.2, 1.1], [9, 4.8, 2.5, 1.1],
    [-2.5, -5.3, 1.9, 0.85], [2.5, -5.2, 2.2, 0.85], [-4.5, -5.4, 2.6, 0.9], [4.6, -5.5, 2.4, 0.9], [-3.2, -7.4, 3, 0.9], [3.3, -7.3, 3.2, 0.9], [6.5, -5.9, 3.3, 0.95], [-3.3, 4.75, 0.55, 0.8], [3.35, 4.7, 0.7, 0.8], [-5.6, 5.3, 1.1, 0.95], [5.7, 5.4, 0.9, 0.95]];
  const O = new THREE.Object3D(), ripeti = (g, m, l, f) => { const o = new THREE.InstancedMesh(g, m, l.length); l.forEach((v, i) => { O.position.set(0, 0, 0); O.rotation.set(0, 0, 0); O.scale.setScalar(1); f(v, i); O.updateMatrix(); o.setMatrixAt(i, O.matrix); }); o.frustumCulled = false; G.add(o); return o; };
  ripeti(colonna(), std({ map: px.map, normalMap: px.normalMap, side: THREE.DoubleSide, vertexColors: true }, 0.85), COLONNE, ([x, z, h, w], i) => { O.position.set(x, SUOLO + 0.2, z); O.rotation.set(0, i * 1.7, (i % 3 - 1) * 0.012); O.scale.set(w, h, w); });
  ripeti(new THREE.LatheGeometry([[0.72, 0], [0.72, 0.1], [0.69, 0.13], [0.62, 0.15], [0.62, 0.2], [0.56, 0.25], [0.5, 0.26]].map(v => new THREE.Vector2(...v)), 26), marmo, COLONNE, ([x, z, , w]) => { O.position.set(x, SUOLO, z); O.scale.set(w, 1, w); });
  // ombre: macchie allungate dalla parte opposta al sole
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g2 = cv.getContext('2d'), gr = g2.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(30,24,20,.72)'); gr.addColorStop(0.55, 'rgba(30,24,20,.5)'); gr.addColorStop(1, 'rgba(30,24,20,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64); const ot = new THREE.CanvasTexture(cv); butta.push(ot);
  const ombre = [...COLONNE, [-5.72, 0.9, 1.2, 1.5], [5.72, -0.1, 1.2, 1.5], [-8.7, -5.4, 3.6, 1.2], [8.6, -7.2, 3.9, 1.2], [-6.1, -7.6, 4.1, 1.2]];
  ripeti(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ot, transparent: true, depthWrite: false, fog: false }), ombre, ([x, z, h, w], i) => { const l = 1.5 * w + h * 0.5; O.position.set(x - l * 0.17, SUOLO + 0.012 + i * 0.0004, z - l * 0.3); O.rotation.y = 0.46; O.scale.set(1.75 * w, 1, l * 1.35); }).renderOrder = 1;
  add(new THREE.PlaneGeometry(12.4, 9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: ot, transparent: true, depthWrite: false, fog: false }), -0.2, SUOLO + 0.01, -0.3).renderOrder = 1;
  // massi e schegge cadute
  const mg = new THREE.IcosahedronGeometry(1, 1), mp = mg.attributes.position; for (let i = 0; i < mp.count; i++) { const k = 0.75 + 0.35 * Math.abs(Math.sin(mp.getX(i) * 12.9 + mp.getY(i) * 78.2 + mp.getZ(i) * 37.7)); mp.setXYZ(i, mp.getX(i) * k, mp.getY(i) * k * 0.7, mp.getZ(i) * k); } mg.computeVertexNormals();
  const massi = []; sd = 33; while (massi.length < 34) { const x = (rnd() - 0.5) * 19, z = Z0 + 0.6 + rnd() * (Z1 - Z0 - 1.2); if (Math.abs(x) < 5.2 && Math.abs(z) < 4.1 || Math.hypot(Math.abs(x) - 5.72, z - 0.4) < 1.5) continue; massi.push([x, z, 0.07 + rnd() ** 3 * 0.32]); }
  ripeti(mg, chiaro, massi, ([x, z, s], i) => { O.position.set(x, SUOLO + s * 0.3, z); O.rotation.set(i, i * 2, i * 3); O.scale.setScalar(s); });

  // cielo e mare di nuvole
  add(new THREE.SphereGeometry(27, 20, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: uni(), vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 cielo; varying vec2 u; void main(){ gl_FragColor = vec4(mix(cielo, vec3(.30, .47, .70), smoothstep(.5, .8, u.y)), 1.); }' })).renderOrder = -5;
  add(new THREE.PlaneGeometry(70, 70).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: uni(), vertexShader: LAGO_V, fragmentShader: NUVOLE_F }), 0, SUOLO - 3.2, 0);
  let gp = null, NP = 0;
  if (effetti) {
    for (const [y, f] of leggero ? [[0.25, 0.75]] : [[-0.1, 0.6], [0.7, 0.55]]) add(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: uni({ forza: { value: f } }), vertexShader: LAGO_V, fragmentShader: FOSCHIA_F, transparent: true, depthWrite: false }), 0, y, 0, FX).renderOrder = 3;
    NP = leggero ? 70 : 130; const a = new Float32Array(NP * 4), b = new Float32Array(NP * 4); for (let i = 0; i < NP; i++) { a.set([(rnd() - 0.5) * 18, SUOLO + 0.3 + rnd() * 1.5, (rnd() - 0.5) * 14, rnd()], i * 4); b.set([0, 0, 0, 8], i * 4); }
    gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3)); gp.setAttribute('seme', new THREE.BufferAttribute(a, 4)); gp.setAttribute('moto', new THREE.BufferAttribute(b, 4));
    const m = new THREE.Points(gp, new THREE.ShaderMaterial({ uniforms: uni({ taglia: { value: 0.05 }, TIPO: { value: 2 }, forza: { value: 0.9 }, grav: { value: 0 }, b: { value: new THREE.Color('#ffd98a') }, c: { value: new THREE.Color('#fff2cc') } }), vertexShader: PART_V, fragmentShader: PART_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.frustumCulled = false; m.renderOrder = 5; FX.add(m);
  }
  return { group: G,
    anim(T, H, k) { const on = effetti && k > 0; FX.visible = on; T0.value = on ? T : 3; H0.value = H; A.anim(on ? T : 3); if (gp && on) gp.setDrawRange(0, Math.round(NP * k)); },
    dispose() { G.remove(A.group); A.dispose(); G.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); butta.forEach(x => x.dispose()); } };
}

/* BOZZA natalizia: ?natale=a|b|c */
const T = window.THREE;
export const STILE = (new URLSearchParams(location.search).get('natale') || '').slice(0, 1);
let s0 = 3; const rnd = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
const LUCI = { a: ['#ffd27a', '#fff0c8', '#ffb84a'], b: ['#ff3a2e', '#3dff7a', '#ffd23a', '#4aa8ff', '#ff7ad0'], c: ['#9fe8ff', '#ffffff', '#6fb8ff'] };
export const PAL = {
  b: { lam: '#ffe2c0', pietra: '#3a2320', met: '#f0b53a', luce: '#ffd9a0', amb: '#5a2a28', ambk: 0.36, cielo: '#0a0304', forza: 0.75, neon: 1.1, tappeto: '#2a0709', f1: '#ff8a2e', f2: '#ffe9a8', acc: ['#ffc23a', '#ffd95e', '#ff9d2a', '#ffcf7a'] },
  c: { lam: '#cfeaff', pietra: '#3a4a5c', met: '#b9d3e8', luce: '#cfe9ff', amb: '#3f6a92', ambk: 0.5, cielo: '#040a14', forza: 0.75, neon: 1.1, tappeto: '#0a1a2c', f1: '#58b8ff', f2: '#e8fbff', acc: ['#8fdcff', '#c8f0ff', '#7fc8ff', '#b8e4ff'] },
};
const std = (c, o) => new T.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
const O = new T.Object3D();
const inst = (p, g, m, L, col) => { const k = new T.InstancedMesh(g, m, L.length); L.forEach((f, i) => { O.position.set(0, 0, 0); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); f(O); O.updateMatrix(); k.setMatrixAt(i, O.matrix); if (col) k.setColorAt(i, col(i)); }); k.frustumCulled = false; k.castShadow = !m.isMeshBasicMaterial; k.receiveShadow = k.castShadow; p.add(k); return k; };
let alone = null; const tAlone = () => { if (alone) return alone; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.3, '#555'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return alone = new T.CanvasTexture(c); };

export function kit(st, env, anim, duello) {
  const luci = LUCI[st] || LUCI.b, neveM = std(duello ? '#b9cfe4' : st === 'c' ? '#b4c6d8' : '#c4c8d2', { roughness: 0.95, emissive: st === 'c' ? '#5f8fc0' : '#8fa4c8', emissiveIntensity: duello ? 0.1 : 0.12 });
  const oro = std(st === 'c' ? '#d6e6f4' : '#e8b03c', { metalness: 0.75, roughness: 0.28, envMap: env || null, emissive: st === 'c' ? '#3a5a78' : '#6a4508', emissiveIntensity: 0.35 });
  const rosso = std(st === 'c' ? '#2f6fb0' : '#c21722', { roughness: 0.55, emissive: st === 'c' ? '#0c2a4a' : '#4a0306', emissiveIntensity: 0.7 });
  const bulbo = new T.SphereGeometry(1, 10, 8);
  // bulbi accesi a gruppi: ogni colore lampeggia piano per conto suo
  function bulbi(p, P, r) {
    luci.forEach((c, n) => { const L = P.filter((_, i) => i % luci.length === n); if (!L.length) return; const base = new T.Color(c), m = new T.MeshBasicMaterial({ color: base.clone() });
      inst(p, bulbo, m, L.map(v => o => { o.position.copy(v); o.scale.setScalar(duello ? r * 1.5 : r); }));
      const pg = new T.BufferGeometry().setFromPoints(L), pm = new T.PointsMaterial({ map: tAlone(), color: c, size: r * (duello ? 9 : 8), transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false }), pt = new T.Points(pg, pm); pt.frustumCulled = false; p.add(pt);
      anim.push(t => { const k = 0.75 + 0.35 * Math.sin(t * 1.6 + n * 2.1); m.color.copy(base).multiplyScalar(k * (duello ? 1 : 1.5)); pm.opacity = 0.5 * k; }); });
  }
  /* coltre di neve morbida, con il bordo che scende irregolare */
  function neve(p, w, d, h, x, y, z, giu = 0.05) {
    const g = new T.PlaneGeometry(w, d, Math.max(8, w * 22 | 0), Math.max(6, d * 14 | 0)).rotateX(-Math.PI / 2), a = g.attributes.position, f = rnd() * 9;
    for (let i = 0; i < a.count; i++) { const X = a.getX(i), Z = a.getZ(i), u = Math.abs(X) / (w / 2), v = Math.abs(Z) / (d / 2), e = Math.max(u ** 14, v ** 5), n = 0.72 + 0.28 * Math.sin(X * 6.3 + f) * Math.cos(Z * 5 + X * 2.1 + f);
      const bordo = v > 0.98 ? 1 : 0; a.setY(i, h * Math.sqrt(Math.max(0, 1 - e)) * n - bordo * giu * (0.35 + 0.65 * Math.abs(Math.sin(X * 7 + f) * Math.cos(X * 3.1 + f)))); }
    g.computeVertexNormals(); const m = new T.Mesh(g, neveM); m.position.set(x, y, z); m.receiveShadow = true; p.add(m); return m;
  }
  /* mucchio di neve tondo e irregolare, che muore a terra */
  function cumulo(p, x, y, z, r, h) {
    const N = 40, A = 12, pos = [0, h, 0], ix = [], f = rnd() * 9, on = a => 0.8 + 0.13 * Math.sin(a * 3 + f) + 0.08 * Math.sin(a * 5 + f * 2);
    for (let i = 1; i <= A; i++) for (let j = 0; j < N; j++) { const a = j / N * 6.2832, k = i / A, q = r * k * on(a); pos.push(Math.cos(a) * q * 1.25, h * (1 - k * k) ** 1.1 * (1 + 0.16 * Math.sin(a * 4 + k * 5 + f)) - (i === A ? 0.05 : 0), Math.sin(a) * q * 0.8); }
    for (let j = 0; j < N; j++) { const n = (j + 1) % N; ix.push(0, 1 + n, 1 + j); for (let i = 0; i < A - 1; i++) { const a = 1 + i * N + j, b = 1 + i * N + n; ix.push(a, b, a + N, b, b + N, a + N); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new T.Mesh(g, neveM); m.position.set(x, y, z); m.receiveShadow = true; p.add(m);
  }
  const ago = new T.ConeGeometry(0.16, 1, 4).translate(0, 0.5, 0), verde = std('#fff', { roughness: 0.85, emissive: st === 'c' ? '#12303a' : '#06240f', emissiveIntensity: 0.7 });
  const V = (c, k) => new T.Color(c).multiplyScalar(k), vb = st === 'c' ? '#6f9db0' : '#1f6b34';
  /* festone di abete fra più punti: aghi, luci e, se rosso, fiocchi */
  function festone(p, pts, o = {}) {
    const c = new T.CatmullRomCurve3(pts.map(v => new T.Vector3(...v))), l = c.getLength(), r = o.r || 0.06, n = l * (o.fitto || 260) * 0.06 / r | 0, L = [];
    for (let i = 0; i < n; i++) { const q = c.getPointAt(i / n), tg = c.getTangentAt(i / n), a = rnd() * 6.28, s = r * (0.8 + rnd() * 0.7); const dir = new T.Vector3(Math.cos(a), Math.sin(a), Math.sin(a * 2) * 0.4).addScaledVector(tg, 0.9 * (rnd() < 0.5 ? 1 : -1)).normalize(); L.push(x => { x.position.copy(q); x.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir); x.scale.set(r * 0.9, s * 1.35, r * 0.9); }); }
    inst(p, ago, verde, L, () => V(vb, 0.6 + rnd() * 0.8));
    if (st !== 'b' || o.neve) { const N = []; for (let i = 0; i < n * 0.16; i++) { const q = c.getPointAt(rnd()); N.push(x => { x.position.set(q.x + (rnd() - 0.5) * r, q.y + r * 0.75, q.z + (rnd() - 0.4) * r); x.scale.set(r * 0.5, r * 0.22, r * 0.4); }); } inst(p, bulbo, neveM, N); }
    const B = [], nb = Math.round(l / (o.passo || 0.13)); for (let i = 0; i <= nb; i++) { const q = c.getPointAt(Math.min(1, i / nb)); B.push(new T.Vector3(q.x, q.y + Math.sin(i * 2.4) * r * 0.7, q.z + r * 1.05)); } bulbi(p, B, r * 0.27);
    return c;
  }
  function fiocco(p, x, y, z, s = 0.1, m = rosso) {
    const g = new T.Group(); g.position.set(x, y, z); g.scale.setScalar(s); p.add(g); const t = new T.TorusGeometry(0.55, 0.2, 8, 20);
    for (const v of [-1, 1]) { const a = new T.Mesh(t, m); a.scale.set(1, 0.62, 0.9); a.position.x = v * 0.6; a.rotation.z = v * 0.35; g.add(a); const b = new T.Mesh(new T.BoxGeometry(0.34, 1.5, 0.1), m); b.position.set(v * 0.4, -0.85, 0); b.rotation.z = v * 0.35; g.add(b); }
    const n = new T.Mesh(bulbo, m); n.scale.setScalar(0.3); g.add(n); return g;
  }
  function albero(p, x, y, z, h, o = {}) {
    const g = new T.Group(); g.position.set(x, y, z); p.add(g); const R = h * 0.3, L = [], N = [], B = [], PAL = [], giri = o.leggero ? 13 : 20;
    for (let k = 0; k < giri; k++) { const f = k / (giri - 1), yy = h * (0.12 + f * 0.82), r = R * (1 - f) ** 0.9 + h * 0.012, n = Math.max(6, 46 * (1 - f) * (o.leggero ? 0.7 : 1) | 0);
      for (let i = 0; i < n; i++) { const a = i / n * 6.283 + k * 0.7 + rnd() * 0.2, l = r * (0.85 + rnd() * 0.3), giu = -0.32 - 0.25 * (1 - f) + rnd() * 0.16, d = new T.Vector3(Math.cos(a), giu, Math.sin(a)).normalize();
        L.push(q => { q.position.set(0, yy, 0); q.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); q.scale.set(h * 0.1 * (1 - f * 0.55), l * 1.05, h * 0.1 * (1 - f * 0.55)); });
        if (rnd() < (st === 'b' && !o.neve ? 0.1 : 0.26)) N.push(q => { const w = 0.7 + rnd() * 0.25; q.position.set(d.x * l * w, yy + d.y * l * w + h * 0.018, d.z * l * w); q.scale.set(h * 0.034, h * 0.013, h * 0.034); });
        if (rnd() < 0.2) B.push(new T.Vector3(d.x * l * 1.03, yy + d.y * l, d.z * l * 1.03)); else if (rnd() < 0.13) PAL.push(new T.Vector3(d.x * l, yy + d.y * l - h * 0.02, d.z * l)); } }
    inst(g, ago, verde, L, () => V(vb, 0.55 + rnd() * 0.85)); inst(g, bulbo, neveM, N); bulbi(g, B, h * 0.0095);
    inst(g, bulbo, oro, PAL.filter((_, i) => i % 2).map(v => q => { q.position.copy(v); q.scale.setScalar(h * 0.023); })); inst(g, bulbo, rosso, PAL.filter((_, i) => i % 2 === 0).map(v => q => { q.position.copy(v); q.scale.setScalar(h * 0.023); }));
    const tr = new T.Mesh(new T.CylinderGeometry(h * 0.03, h * 0.045, h * 0.2, 10), std('#3a2414')); tr.position.y = h * 0.08; g.add(tr);
    const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + Math.PI / 2, r = i % 2 ? 0.4 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const st1 = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.12, bevelSegments: 1 }), new T.MeshBasicMaterial({ color: new T.Color(st === 'c' ? '#d8f4ff' : '#ffd45a').multiplyScalar(duello ? 1 : 1.3) })); st1.scale.setScalar(h * 0.05); st1.position.y = h * 1.0; g.add(st1);
    const al = new T.Sprite(new T.SpriteMaterial({ map: tAlone(), color: luci[0] === '#ff3a2e' ? '#ffc860' : luci[0], transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false })); al.position.y = h * 1.02; al.scale.setScalar(h * 0.34); g.add(al); return g;
  }
  function regalo(p, x, y, z, w, h, c, ry = 0, n = oro) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); const b = new T.Mesh(new T.BoxGeometry(w, h, w), std(c, { roughness: 0.5, emissive: c, emissiveIntensity: 0.12 })); b.position.y = h / 2; b.castShadow = b.receiveShadow = true; g.add(b);
    for (const q of [[w * 0.16, w * 1.02], [w * 1.02, w * 0.16]]) { const f = new T.Mesh(new T.BoxGeometry(q[0], h * 1.02, q[1]), n); f.position.y = h / 2; g.add(f); }
    const f = fiocco(g, 0, h * 1.02 + w * 0.12, 0, w * 0.27, n); f.rotation.x = -0.3; return g;
  }
  /* cappello di Babbo Natale: base larga 2, punta che cade di lato */
  function cappello(p, x, y, z, s, rz = 0) {
    const g = new T.Group(); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.z = rz; p.add(g);
    const c = new T.CatmullRomCurve3([[0, 0, 0], [0, 0.7, 0], [0.18, 1.3, 0], [0.65, 1.6, 0], [1.15, 1.35, 0]].map(v => new T.Vector3(...v))), N = 24, M = 22, pos = [], ix = [], fr = c.computeFrenetFrames(N);
    for (let i = 0; i <= N; i++) { const q = c.getPointAt(i / N), r = 0.95 * (1 - i / N) ** 0.75 + 0.06; for (let j = 0; j <= M; j++) { const a = j / M * 6.2832, v = fr.normals[i].clone().multiplyScalar(Math.cos(a) * r).addScaledVector(fr.binormals[i], Math.sin(a) * r).add(q); pos.push(v.x, v.y, v.z); if (i < N && j < M) { const k = i * (M + 1) + j; ix.push(k, k + 1, k + M + 1, k + 1, k + M + 2, k + M + 1); } } }
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gg.setIndex(ix); gg.computeVertexNormals(); const st2 = std('#d01824', { roughness: 0.8, side: T.DoubleSide, emissive: '#5a0408', emissiveIntensity: 0.6 }); g.add(new T.Mesh(gg, st2));
    const pelo = std('#ffffff', { roughness: 1, emissive: '#9aa0b0', emissiveIntensity: 0.3 }), P = []; for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283; P.push(q => { q.position.set(Math.cos(a) * 1, (rnd() - 0.5) * 0.14, Math.sin(a) * 1); q.scale.setScalar(0.2 + rnd() * 0.05); }); } inst(g, bulbo, pelo, P);
    const pp = new T.Mesh(bulbo, pelo); pp.scale.setScalar(0.27); pp.position.set(1.18, 1.25, 0); g.add(pp); return g;
  }
  function nevicata(p, n, [w, h, d], [x, y, z], px) {
    const a = new Float32Array(n * 3), b = new Float32Array(n); for (let i = 0; i < n; i++) { a.set([x + (rnd() - 0.5) * w, rnd() * h, z + (rnd() - 0.5) * d], i * 3); b[i] = rnd(); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('k', new T.BufferAttribute(b, 1)); const u = { t: { value: 0 }, px: { value: px } };
    const m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute float k;uniform float t,px;varying float o;void main(){vec3 p=position;p.y=${y.toFixed(2)}+mod(p.y-t*(.22+k*.3),${h.toFixed(2)});p.x+=sin(t*.6+k*40.)*.16;p.z+=cos(t*.5+k*23.)*.12;vec4 m=viewMatrix*modelMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(px*(.5+k)/-m.z,px*.35);o=.45+.55*k;}`, fragmentShader: 'varying float o;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.93,.96,1.,smoothstep(1.,.25,d)*o);}' });
    const q = new T.Points(g, m); q.frustumCulled = false; q.renderOrder = 5; p.add(q); anim.push(t => { u.t.value = t + 20; }); return q;
  }
  function ghiaccioli(p, x0, x1, y, z, n, l) { const m = std('#cfeeff', { roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.85, envMap: env || null, emissive: '#3f8fc0', emissiveIntensity: 0.5 }), g = new T.ConeGeometry(1, 1, 7).rotateX(Math.PI).translate(0, -0.5, 0); const L = []; for (let i = 0; i < n; i++) { const k = l * (0.3 + rnd() ** 2 * 0.9); L.push(q => { q.position.set(x0 + (x1 - x0) * (i + rnd() * 0.7) / n, y, z + rnd() * 0.02); q.scale.set(0.012 + k * 0.05, k, 0.012 + k * 0.05); }); } inst(p, g, m, L.map(f => q => { f(q); })).rotation.set(0, 0, 0); }
  return { cumulo, neve, festone, fiocco, albero, regalo, cappello, nevicata, ghiaccioli, neveM, bulbi };
}

export function tempio({ stanze, anim, env, W, scr }) {
  const st = STILE, K = kit(st, env, anim), [q, , d, o] = stanze; window.__NK = K;
  K.nevicata(W, st === 'b' ? 900 : 1500, [22, 7, 22], [0, 0, 0], innerHeight * devicePixelRatio * 0.03);
  // Gioca. altare a gradini, stele, tavolo (alto 1.1, largo 3 circa)
  const onda = (x0, x1, n, y, z, giu) => { const P = []; for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const f = (i + k / 6) / n; P.push([x0 + (x1 - x0) * f, y - giu * Math.sin(k / 6 * Math.PI), z]); } P.push([x1, y, z]); return P; };
  if (st !== 'b') { K.neve(q, 3.4, 0.5, 0.09, 0, 1.91, -2.58, 0.09); K.neve(q, 3.6, 0.36, 0.07, 0, 1.46, -2.13, 0.09); K.neve(q, 2.2, 0.3, 0.11, 0, 3.58, -2.82, 0.07); K.neve(q, 3.2, 0.12, 0.05, 0, 1.13, 1.17, 0.09); K.neve(q, 3.2, 0.12, 0.05, 0, 1.13, -1.17, 0.03); }
  const f1 = onda(-1.5, 1.5, 4, 1.03, 1.25, st === 'c' ? 0.12 : 0.17);
  K.festone(q, f1, { r: 0.05, passo: 0.085 }); if (st !== 'c') for (let i = 0; i <= 4; i++) K.fiocco(q, -1.5 + i * 0.75, 1.02, 1.33, 0.07);
  K.festone(q, onda(-1.15, 1.15, 2, 3.52, -2.66, 0.2), { r: 0.07, passo: 0.12 }); if (st !== 'c') for (const x of [-1.15, 0, 1.15]) K.fiocco(q, x, 3.54, -2.56, 0.12);
  K.cappello(q, 0.02, 2.3, -2.5, 0.155, -0.12);
  if (st === 'c') { K.ghiaccioli(q, -1.5, 1.5, 0.93, 1.2, 44, 0.34); K.ghiaccioli(q, -1.1, 1.1, 3.5, -2.62, 26, 0.35); K.ghiaccioli(q, -1.7, 1.7, 1.42, -1.98, 36, 0.24); }
  const nA = st === 'b' ? [[-1.85, -1.5, 2.5], [1.85, -1.5, 2.5]] : [[-1.95, -1.6, 2.1], [1.95, -1.6, 2.3]]; nA.forEach(([x, z, h]) => K.albero(q, x, 0.05, z, h));
  const G = st === 'c' ? ['#2f6fb0', '#8fb8dc', '#e8f2fa', '#1f4a80'] : ['#b01420', '#14603a', '#c89a34', '#7a0f1a'];
  [[0.72, 0.55, 0.36, 0.3, 0, 0.3], [0.36, 0.75, 0.24, 0.2, 1, -0.3], [0.86, 0.95, 0.22, 0.17, 2, 0.5], [-1.0, 0.95, 0.24, 0.2, 1, -0.25], [0.14, 0.45, 0.26, 0.3, 1, 0.2]].slice(0, st === 'a' ? 5 : 5).forEach(([x, z, w, h, c, r]) => K.regalo(q, x, 0.02, z, w, h, G[c], r));
  // Deck: scrigno; Impostazioni: ingranaggi
  if (st !== 'b') { K.neve(d, 3.32, 0.24, 0.05, 0, 0.4, 0.09, 0.07); K.neve(o, 4.2, 0.3, 0.07, 0, 0.49, -0.75, 0.08); }
  for (const x of [-2.0, 2.0]) K.albero(d, x, 0.05, -1.7, 2.7);
  K.festone(d, onda(-1.02, 1.02, 3, 1.22, -0.17, 0.16), { r: 0.05, passo: 0.085 }); for (const x of [-1.02, -0.34, 0.34, 1.02]) K.fiocco(d, x, 1.22, -0.08, 0.075);
  [[-0.42, 0.38, 0.22, 0.2, 0, 0.3], [0.38, 0.38, 0.24, 0.17, 1, -0.3], [0.04, 0.42, 0.16, 0.14, 0, 0.1]].forEach(([x, z, w, h, c, r]) => K.regalo(d, x, 0.19, z, w, h, G[c], r));
  K.festone(o, onda(-1.9, 1.9, 3, 3.62, -0.95, 0.3), { r: 0.08, passo: 0.13 }); for (const x of [-0.63, 0.63]) K.fiocco(o, x, 3.62, -0.82, 0.13);
}

export function duello(G, anim) {
  const st = STILE, K = kit(st, null, anim, true), g = new T.Group(); G.add(g);
  for (const [x, z, h] of [[-3.3, -5.1, 2.3], [3.3, -5.1, 2.5], [-5.4, -4.4, 2.8], [5.4, -4.4, 2.6], [-6, 4.6, 1.7], [6, 4.6, 1.8], [-3.9, 4.75, 1.2], [3.9, 4.75, 1.25]]) K.albero(g, x, -0.95, z, h, { leggero: true, neve: true });
  const onda = (n, z, y, giu) => { const P = []; for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) P.push([-4.3 + 8.6 * (i + k / 6) / n, y - giu * Math.sin(k / 6 * Math.PI), z]); P.push([4.3, y, z]); return P; };
  K.festone(g, onda(6, -3.42, 0.2, 0.1), { r: 0.085, passo: 0.17, fitto: 200, neve: true }); K.festone(g, onda(6, 3.62, 0.05, 0.12), { r: 0.085, passo: 0.17, fitto: 200, neve: true });
  if (st !== 'c') for (const x of [-4.3, -2.87, -1.43, 0, 1.43, 2.87, 4.3]) { K.fiocco(g, x, 0.12, 3.76, 0.13).rotation.x = -0.9; K.fiocco(g, x, 0.27, -3.3, 0.13).rotation.x = -0.9; }
  const C = st === 'c' ? ['#2f6fb0', '#8fb8dc', '#e8f2fa'] : ['#b01420', '#14603a', '#c89a34'];
  [[-2.9, 4.6, 0.45, 0.35, 0, 0.3], [-2.35, 4.9, 0.32, 0.28, 1, -0.4], [2.8, 4.65, 0.48, 0.34, 1, -0.2], [2.25, 4.95, 0.3, 0.26, 2, 0.4], [-2.3, -4.6, 0.42, 0.4, 2, 0.2], [2.35, -4.6, 0.46, 0.34, 0, -0.3]].forEach(([x, z, w, h, c, r]) => K.regalo(g, x, -0.8, z, w, h, C[c], r));
  for (const [x, z, r] of [[-3, 4.75, 1.25], [3, 4.75, 1.25], [-3.1, -4.95, 1.35], [3.1, -4.95, 1.4], [-5.6, 4.6, 1.5], [5.6, 4.6, 1.5], [-5.3, -4.5, 1.5], [5.3, -4.5, 1.5], [0, -5.4, 0.8], [0.5, 5, 0.7]]) K.cumulo(g, x, -0.97, z, r, 0.26);
  K.nevicata(g, 500, [16, 5, 14], [0, -0.8, 0], innerHeight * devicePixelRatio * 0.075);
}
export function gatto(testa) { if (STILE) kit(STILE, null, []).cappello(testa, -0.008, 0.043, 0, 0.021).rotation.set(0, -1.2, 0.1); }
/* pagina: neve sul bordo dei pannelli, tasto rosso, ghirlanda in testa */
export function pagina() {
  if (!STILE) return; document.documentElement.dataset.natale = STILE;
  const cap = c => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='180' height='26' viewBox='0 0 180 26' preserveAspectRatio='none'><path fill='${c}' d='M-3 8H0Q22 0 45 6T90 5T135 7T180 8H183V14H180C172 14 171 23 165 23S158 15 150 15S141 19 135 19S127 14 118 14S108 25 101 25S94 15 86 15S76 20 70 20S62 14 53 14S42 24 36 24S28 15 20 15S8 19 0 14H-3Z'/></svg>`)}")`;
  const s = document.createElement('style'), v = { a: ['#fff', '#ffcb52', '#1c1204'], b: ['#fff', '#c41a26', '#fff'], c: ['#eaf6ff', '#9fdcff', '#06182a'] }[STILE];
  s.textContent = `#menu .hpage[data-page=play]{overflow:visible!important}#menu .hpage[data-page=play]::before,.tabbar::after{content:'';position:absolute;left:14px;right:14px;top:-9px;height:20px;background:${cap(v[0])} 0 0/140px 20px repeat-x;filter:drop-shadow(0 2px 2px rgba(0,0,0,.35));pointer-events:none;z-index:3;border-radius:12px 12px 0 0}
.tabbar{overflow:visible!important}.tabbar::after{top:-7px;height:15px;background-size:110px 15px}
#menu.home .hpage #play.btn{background:${v[1]}!important;color:${v[2]}!important}
.home-top .logo{position:relative}`;
  document.head.append(s);
  if (STILE === 'b') document.head.append(Object.assign(document.createElement('style'), { textContent: `[data-theme=tempio]{--line:rgba(240,181,58,.4)!important;--panel:rgba(40,8,12,.92)!important}#menu .hpage[data-page=play],.tabbar{background:rgba(44,8,13,.88)!important}#menu .tabbar::before{background:#1c5a34!important;opacity:1}` }));
  if (STILE === 'c') document.head.append(Object.assign(document.createElement('style'), { textContent: `[data-theme=tempio]{--acc:#9fdcff!important;--line:rgba(160,215,255,.4)!important;--panel:rgba(8,22,38,.92)!important}#menu .hpage[data-page=play],.tabbar{background:rgba(9,24,42,.86)!important;border-color:rgba(160,215,255,.5)!important}#menu .tabbar::before{background:#24527a!important;opacity:1}.logo{background:linear-gradient(90deg,#fff,#9fdcff)!important;-webkit-background-clip:text!important;background-clip:text!important}` }));
}

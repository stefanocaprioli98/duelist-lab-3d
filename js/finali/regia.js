/* ============================================================
   Duelist Lab 3D · COLPI FINALI, il motore delle scene (lo chiama js/finali.js)
   - Tutto dipende solo dal tempo t: telecamera, blocchi, particelle, luci. Le scene si provano a un istante preciso
   - Il campo vero (terreni.js) tagliato in blocchi, con le carte vere del duello appoggiate sopra
   - Passata finale: alone, messa a fuoco, foschia, riflessi della lente, bianco e nero fotografico
   dati = { faccia, dorso, mostro, campo: [{ x, z, ry, img, dorso }], modern, buio() }: immagini e carte del duello in corso
   ============================================================ */
import * as Terreni from '../terreni.js';
const THREE = window.THREE;

export const creaRegia = (cv, ov, dati) => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sg = (t, a, b) => cl((t - a) / (b - a)), lin = k => k, out = k => 1 - (1 - k) ** 3, inn = k => k * k * k, io = k => k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
  const mix = (a, b, k) => a + (b - a) * k, colpo = (t, a, d) => t < a ? 0 : Math.max(0, 1 - (t - a) / d) ** 2;   // sale di scatto e si spegne
  const semi = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  /* tempo rallentato: [da, a, velocità] */
  const lento = (t, l) => { let r = t; for (const [a, b, v] of l) r -= (cl(t, a, b) - a) * (1 - v); return r; };

  const g = ov.getContext('2d');
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  R.outputEncoding = THREE.LinearEncoding; R.autoClear = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 400);
  const emi = new THREE.HemisphereLight(0xbfd0ff, 0x201418, 0.7), sole = new THREE.DirectionalLight(0xffffff, 1.1), p1 = new THREE.PointLight(0xffffff, 0, 30, 1.6), p2 = new THREE.PointLight(0xffffff, 0, 60, 1.4);
  sole.position.set(4, 9, 6); scene.add(emi, sole, p1, p2);
  let W = 1280, H = 720, leggero = false, sobrio = false, calmo = false, scala = 1;

  /* ---------- passata finale: alone, sfocatura radiale, inchiostro da anime, taglio dello schermo ---------- */
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qs.add(quad); quad.frustumCulled = false;
  const VQ = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const RT = o => new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, ...o });
  let A = RT({ samples: 4 }), C0 = RT(), C1 = RT(), B = [0, 1, 2].map(() => [RT(), RT()]);
  A.depthTexture = new THREE.DepthTexture(8, 8, THREE.UnsignedIntType);
  const mBr = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: VQ, fragmentShader: 'uniform sampler2D t; varying vec2 v; void main(){ vec3 c = min(texture2D(t, v).rgb, 8.); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.75, 1.5, l), 1.); }' });
  const mBl = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: VQ, fragmentShader: 'uniform sampler2D t; uniform vec2 d; varying vec2 v; void main(){ vec3 c = texture2D(t, v).rgb * .227; c += (texture2D(t, v + d * 1.385).rgb + texture2D(t, v - d * 1.385).rgb) * .316; c += (texture2D(t, v + d * 3.23).rgb + texture2D(t, v - d * 3.23).rgb) * .07; gl_FragColor = vec4(c, 1.); }' });
  const U = { t: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, uT: { value: 0 }, asp: { value: 1.7 }, rad: { value: new THREE.Vector3(0.5, 0.5, 0) }, ca: { value: 0 }, ink: { value: 0 }, inv: { value: 0 }, gray: { value: 0 }, luce: { value: new THREE.Vector4(1, 1, 1, 0) }, buio: { value: 0 }, tg: { value: new THREE.Vector4(0, 0, 0, 0) }, tgc: { value: new THREE.Color('#ff2040') }, tin: { value: new THREE.Color('#fff') }, bloom: { value: 1 }, esp: { value: 1 }, dp: { value: null }, sf: { value: null }, fuoco: { value: 5 }, aper: { value: 0 }, fos: { value: new THREE.Vector4(0, 0, 0, 0) }, noir: { value: 0 }, stria: { value: 0 }, striC: { value: new THREE.Color() } };
  const mFin = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VQ, fragmentShader: `
    uniform sampler2D t, b0, b1, b2, dp, sf; uniform float fuoco, aper, noir, stria; uniform vec4 fos; uniform vec3 striC; uniform float uT, asp, ca, ink, inv, gray, buio, bloom, esp; uniform vec3 rad, tgc, tin; uniform vec4 luce, tg; varying vec2 v;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 u = v; float gap = 0., luc = 0.;
      if (tg.y + tg.z > 0.) { vec2 p = (u - .5) * vec2(asp, 1.), dir = vec2(cos(tg.x), sin(tg.x)), n = vec2(-dir.y, dir.x); float d = dot(p, n), s = sign(d); gap = 1. - step(tg.y, abs(d)); p -= n * s * tg.y; p -= dir * s * tg.z; u = p / vec2(asp, 1.) + .5; u = 1. - abs(1. - abs(u)); luc = smoothstep(tg.y * 2.6, tg.y, abs(d)) * (1. - gap); }
      vec2 d = u - rad.xy; vec3 c = vec3(0.); float j = h(gl_FragCoord.xy + uT);
      if (rad.z > .001 || ca > .0005) { for (int i = 0; i < 10; i++) { float k = (float(i) + j) / 10. * rad.z; vec2 q = u - d * k; c.r += texture2D(t, q - d * ca).r; c.g += texture2D(t, q).g; c.b += texture2D(t, q + d * ca).b; } c /= 10.; } else c = texture2D(t, u).rgb;
      if (aper + fos.a > 0.) { float e = texture2D(dp, u).r, z = .05 * 400. / (400. - e * 399.95); float cc = smoothstep(.14, 1., clamp(abs(z - fuoco) / max(z, .3) * aper, 0., 1.)); vec3 s2 = vec3(0.); if (cc > .01) { for (int i = 0; i < 6; i++) { float a = float(i) * 1.047 + j * 1.; s2 += texture2D(sf, u + vec2(cos(a) / asp, sin(a)) * .007 * cc).rgb; } c = mix(c, s2 / 6., cc); } if (e < .99999) c = mix(c, fos.rgb, fos.a * smoothstep(12., 38., z)); }
      if (stria > 0.) { vec3 s3 = vec3(0.); for (int i = -6; i <= 6; i++) { float k = float(i) / 6.; s3 += texture2D(b2, u + vec2(k * .26, 0.)).rgb * (1. - abs(k)); } c += s3 / 6. * striC * stria; }
      c += (texture2D(b0, u).rgb * .55 + texture2D(b1, u).rgb * .6 + texture2D(b2, u).rgb * .75) * bloom;
      c *= tin * esp;
      c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); c = pow(max(c, 0.), vec3(1. / 1.3));
      float l = dot(c, vec3(.3, .59, .11));
      c = mix(c, vec3(l), gray); if (noir > 0.) { float q = smoothstep(.05, .82, l); c = mix(c, vec3(1., .985, .955) * q * q * (1.6 - .6 * q), noir); }
      c = mix(c, vec3(smoothstep(.42, .5, l + (h(floor(gl_FragCoord.xy / 2.)) - .5) * .08)), ink); c = mix(c, 1. - c, inv);
      c *= 1. - .55 * pow(length((v - .5) * vec2(1.15, 1.)) * 1.25, 2.6) * (1. - ink);
      c += tgc * luc * luc * .9; if (gap > .5) c = vec3(1., .96, .97);
      c = mix(c, luce.rgb, luce.a) * (1. - buio); c += (j - .5) * .035;
      gl_FragColor = vec4(c, 1.);
    }` });
  const pass = (m, rt) => { quad.material = m; R.setRenderTarget(rt); R.render(qs, qc); };
  function misura() {
    const r = cv.parentElement.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, leggero ? 1.25 : 1.75, Math.sqrt(2.6e6 / Math.max(1, r.width * r.height))) * scala;
    W = Math.max(2, Math.round(r.width * dpr)); H = Math.max(2, Math.round(r.height * dpr));
    R.setPixelRatio(1); R.setSize(W, H, false); ov.width = W; ov.height = H; A.setSize(W, H); C0.setSize(W >> 2, H >> 2); C1.setSize(W >> 2, H >> 2);
    B.forEach((q, i) => q.forEach(x => x.setSize(W >> (i + 1) + 0, H >> (i + 1) + 0))); U.asp.value = W / H;
  }
  function disegna(t) {
    U.uT.value = t; R.setRenderTarget(A); R.render(scene, cam);
    let src = A.texture;
    B.forEach(([a, b], i) => { if (!i) { mBr.uniforms.t.value = src; pass(mBr, a); src = a.texture; } const w = a.width, h = a.height; mBl.uniforms.t.value = src; mBl.uniforms.d.value.set((i ? 2 : 1.3) / w, 0); pass(mBl, b); mBl.uniforms.t.value = b.texture; mBl.uniforms.d.value.set(0, (i ? 2 : 1.3) / h); pass(mBl, a); src = a.texture; });
    if (U.aper.value > 0) { src = A.texture; for (const k of [0.6, 0.8, 1, 1.4]) { mBl.uniforms.t.value = src; mBl.uniforms.d.value.set(k / C0.width, 0); pass(mBl, C1); mBl.uniforms.t.value = C1.texture; mBl.uniforms.d.value.set(0, k / C0.height); pass(mBl, C0); src = C0.texture; } U.sf.value = C0.texture; }
    U.dp.value = A.depthTexture; U.t.value = A.texture; U.b0.value = B[0][0].texture; U.b1.value = B[1][0].texture; U.b2.value = B[2][0].texture; pass(mFin, null);
  }
  /* valori di riposo, prima di ogni fotogramma */
  function azzera() {
    U.rad.value.set(0.5, 0.5, 0); U.ca.value = U.ink.value = U.inv.value = U.gray.value = U.buio.value = 0; U.luce.value.set(1, 1, 1, 0); U.tg.value.set(0, 0, 0, 0); U.tin.value.setRGB(1, 1, 1); U.bloom.value = 1; U.aper.value = U.noir.value = U.stria.value = 0; U.fos.value.set(0, 0, 0, 0); U.striC.value.setRGB(1, 0.72, 0.42);
    emi.intensity = 0.7; sole.intensity = 1.1; p1.intensity = p2.intensity = 0; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H);
  }
  const lampo = (k, c = [1, 1, 1]) => { if (k > U.luce.value.w) U.luce.value.set(...c, cl(calmo ? k * 0.35 : k)); };
  /* telecamera a inquadrature: [inizio, da, guarda, campo, a, guarda, campo, curva, rollio, rollio] */
  const shot = (t, l, scossa = 0) => {
    let i = 0; while (i < l.length - 1 && t >= l[i + 1][0]) i++;
    const [t0, a, b, f, a2 = a, b2 = b, f2 = f, e = io, r0 = 0, r1 = r0] = l[i], t1 = i < l.length - 1 ? l[i + 1][0] : t0 + 4, k = e(sg(t, t0, t1)), m = (p, q) => V(mix(p[0], q[0], k), mix(p[1], q[1], k), mix(p[2], q[2], k));
    const P = m(a, a2), L = m(b, b2), q = scossa * (calmo ? 0.35 : 1), w = Math.floor(t * 40);
    const n = s => { const r = Math.sin(w * 127.1 + s * 311.7) * 43758.5453; return (r - Math.floor(r) - 0.5) * 2; };
    P.add(V(n(1), n(2), n(3)).multiplyScalar(q)); L.add(V(n(4), n(5), n(6)).multiplyScalar(q * 0.7)); U.fuoco.value = P.distanceTo(L);
    const stretto = W / H < 1.2 ? 1.42 : 1; cam.fov = Math.min(100, mix(f, f2, k) * stretto); cam.aspect = W / H; cam.up.set(0, 1, 0); cam.position.copy(P); cam.lookAt(L); cam.rotateZ(mix(r0, r1, k) + n(7) * q * 0.04); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  };
  /* orologio di scena: [istante di scena, durata vera, velocità]; reale() fa il conto inverso */
  const orologio = (T, l) => { let t = T; for (const [a, d, v] of l) if (t > a) { const r = t - a; t = a + (r < d ? r * v : r - d * (1 - v)); } return t; };
  const reale = (s, l) => { let r = s; for (const [a, d, v] of l) if (s >= a + d * v) r += d * (1 - v); else if (s > a) r += (s - a) * (1 / v - 1); return r; };
  const sospeso = (t, l) => l.findIndex(([a, d, v]) => t >= a && t < a + d * v);
  /* obiettivo: fuoco sul soggetto inquadrato, foschia, riflessi della lente; no = bianco e nero fotografico con la sua esposizione */
  const film = ({ ap = 0.5, f = 0, fos, stria = 0.5, tinta, no = 0, esp = 0.35 }) => { if (f) U.fuoco.value = f; U.aper.value = ap; if (fos) U.fos.value.set(...fos); U.stria.value = stria; if (tinta) U.striC.value.setRGB(...tinta); if (no > 0) { U.noir.value = no; U.esp.value *= mix(1, esp, no); U.bloom.value = mix(1, 0.55, no); U.stria.value = mix(stria, 0.3, no); U.luce.value.w *= mix(1, 0.4, no); } };
  /* chiusura: i Life Points scendono a zero, poi si va a nero */
  /* fine della scena: il conto dei Life Points e la parola li disegna js/esito.js (lo guida finali.js), qui solo il nero finale */
  const chiusura = () => { U.buio.value = dati.buio ? dati.buio() : 0; };
  const proietta = v => { const p = v.clone().project(cam); return [p.x / 2 + 0.5, p.y / 2 + 0.5]; };
  const radiale = (v, k) => { const [x, y] = proietta(v); U.rad.value.set(cl(x, -0.3, 1.3), cl(y, -0.3, 1.3), calmo ? k * 0.4 : k); };

  /* ---------- particelle: posizione calcolata dalla scheda grafica in base al tempo ---------- */
  const NO = 'float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x), mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x), f.y); } float fb(vec2 p){ return n2(p)*.5+n2(p*2.1+7.)*.27+n2(p*4.3+3.)*.15+n2(p*8.7)*.08; }';
  /* modo: 0 scoppio, 1 converge, 2 sale nell'aria, 3 fumo, 4 fontana */
  function polveri(modo, n, colA, colB, taglia, seme = 3) {
    if (leggero) n = n * 0.45 | 0;
    const r = semi(seme * 977 + 1), a = new Float32Array(n * 4), b = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) { a[i] = r(); b[i] = r(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('a', new THREE.BufferAttribute(a, 4)); geo.setAttribute('b', new THREE.BufferAttribute(b, 4));
    const u = { t: { value: 0 }, dur: { value: 1 }, o: { value: V(0, 0, 0) }, f: { value: V(1, 1, 1) }, gr: { value: 0 }, cA: { value: new THREE.Color(colA).convertSRGBToLinear() }, cB: { value: new THREE.Color(colB).convertSRGBToLinear() }, s: { value: taglia }, px: { value: 1 }, k: { value: 1 } };
    const m = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: modo === 3 ? THREE.NormalBlending : THREE.AdditiveBlending,
      vertexShader: `attribute vec4 a, b; uniform float t, dur, gr, s, px, k; uniform vec3 o, f, cA, cB; varying vec4 c; varying float sd;
      void main(){ vec3 p; float q, al; float th = a.x * 6.2832, cz = a.y * 2. - 1.; vec3 dir = vec3(cos(th) * sqrt(1. - cz * cz), cz, sin(th) * sqrt(1. - cz * cz)); sd = b.w;
      ${[`q = t / (dur * (.35 + .65 * b.x)); p = o + dir * f * (1. - exp(-3.2 * t)) * (.12 + .88 * a.z * a.z) ; p.y -= gr * t * t * (.4 + b.y); al = step(0., t) * step(q, 1.) * (1. - q) * (1. - q) * 1.6;`,
        `q = fract(t / dur + b.x); p = o + dir * f * (.25 + a.z) * pow(1. - q, 1.6); float an = q * 2.5; p.xz = o.xz + mat2(cos(an), -sin(an), sin(an), cos(an)) * (p.xz - o.xz); al = sin(q * 3.14159);`,
        `q = fract(b.x + t * (.4 + b.y) / dur); p = o + vec3((a.x - .5) * f.x, q * f.y, (a.y - .5) * f.z); p.x += sin(t * 1.7 + a.z * 40.) * .22; p.z += cos(t * 1.3 + a.w * 40.) * .22; al = sin(q * 3.14159) * (.5 + .5 * sin(t * 9. + a.w * 50.));`,
        `q = t / (dur * (.5 + .5 * b.x)); p = o + dir * f * (1. - exp(-1.5 * t)) * (.3 + .7 * a.z); p.y += t * .7 * b.y * f.y * .3; al = step(0., t) * step(q, 1.) * smoothstep(0., .12, q) * (1. - q) * .55;`,
        `float tt = t - b.x * dur * .55; float li = dur * .45 * (.6 + .4 * b.y); q = tt / li; vec3 ve = vec3(dir.x * f.x, f.y * (.45 + .55 * a.z), dir.z * f.z); p = o + ve * tt - vec3(0., gr * tt * tt, 0.); al = step(0., tt) * step(q, 1.) * (1. - q * q);`][modo]}
      vec4 w = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * w; float z = max(.1, -w.z);
      gl_PointSize = min(${modo === 3 ? '420.' : '30.'}, s * (.35 + b.z * 1.1) * px / z ${modo === 3 ? '* (.5 + q * 1.6)' : ''}); c = vec4(mix(cA, cB, ${modo === 1 || modo === 2 ? 'b.y' : 'cl(q)'.replace('cl(q)', 'clamp(q * 1.3, 0., 1.)')}), al * k * smoothstep(.1, 1.2, z)); }`,
      fragmentShader: modo === 3 ? `varying vec4 c; varying float sd; ${NO} void main(){ vec2 p = gl_PointCoord - .5; float d = length(p); float n = fb(p * 4. + sd * 30.); float a = smoothstep(.5, .1, d + (n - .5) * .35); gl_FragColor = vec4(c.rgb * (.55 + n * .8), a * c.a); }`
        : `varying vec4 c; varying float sd; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(0., 1. - d), 1.8); gl_FragColor = vec4(c.rgb * (1. + a * 1.6), a * c.a); }` }));
    m.frustumCulled = false; m.visible = false;
    m.va = (t, o, f, dur = 1, gr = 0, k = 1) => { m.visible = k > 0.001 && (modo === 1 || modo === 2 || (t >= 0 && t < dur * 1.6)); if (!m.visible) return; u.t.value = t; u.dur.value = dur; u.o.value.set(...o); u.f.value.set(...f); u.gr.value = gr; u.k.value = k; u.px.value = H * 0.9 / Math.tan(cam.fov * Math.PI / 360) / 2; };
    return m;
  }
  /* superfici luminose animate */
  const magia = (geo, frag, un = {}, o = {}) => { const u = { uT: { value: 0 }, uA: { value: 1 } }; for (const k in un) u[k] = { value: un[k] }; const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; varying vec3 N, E, P; void main(){ v = uv; P = position; vec4 w = modelViewMatrix * vec4(position, 1.); N = normalize(normalMatrix * normal); E = normalize(-w.xyz); gl_Position = projectionMatrix * w; }', fragmentShader: `uniform float uT, uA; ${Object.entries(un).map(([k, x]) => `uniform ${x.isColor ? 'vec3' : x.isTexture ? 'sampler2D' : 'float'} ${k};`).join('')} varying vec2 v; varying vec3 N, E, P; ${NO}\n${frag}`, ...o })); m.u = u; m.frustumCulled = false; return m; };
  const col = c => new THREE.Color(c);
  const alone = (() => { let t; return () => t || (t = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), q = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 16; i++) q.addColorStop(i / 16, `rgba(255,255,255,${((1 - i / 16) ** 3).toFixed(4)})`); x.fillStyle = q; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })()); })();
  const bagliore = c => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: alone(), color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); s.va = (p, d, k) => { s.visible = k > 0; s.position.set(...p); s.scale.setScalar(d); s.material.opacity = k; }; return s; };
  const onda = c => { const m = magia(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), 'uniform float w; void main(){ float d = length(v - .5) * 2.; float r = smoothstep(1. - w, 1., d) * smoothstep(1., .985, d); gl_FragColor = vec4(mix(C, vec3(1.), r * r) * r * uA * 2., 1.); }'.replace('uniform float w; ', ''), { C: col(c), w: 0.2 }); m.va = (t, dur, r, y = 0.1, x = 0, z = 0) => { const k = t / dur; m.visible = k > 0 && k < 1; m.scale.setScalar(0.01 + r * out(cl(k))); m.position.set(x, y, z); m.u.uA.value = (1 - cl(k)) ** 1.5; }; return m; };
  /* figura del mostro: si accende dal basso, può restare in sagoma */
  function figura(tela, alt, luce) {
    const tx = new THREE.CanvasTexture(tela); tx.anisotropy = 4;
    /* rilievo: la sagoma sfumata fa da altezza, così la luce le gira intorno */
    const ri = (() => { let a = tela; for (const n of [512, 128, 40, 128, 256]) { const c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(a, 0, 0, n, n); a = c; } return new THREE.CanvasTexture(a); })();
    const m = magia(new THREE.PlaneGeometry(alt, alt, 24, 24), 'void main(){ vec4 c = texture2D(m, v); float n = fb(v * vec2(9., 7.) - vec2(0., uT * 1.2)); float e = v.y - su * 1.35 + n * .35; float vis = 1. - smoothstep(-.02, .02, e); float bordo = smoothstep(-.14, 0., e) * vis * step(.001, 1. - su); vec3 q = c.rgb * c.rgb; float l = max(q.r, max(q.g, q.b)); q = mix(q * 1.35, q * smoothstep(.45, 1., l) * 1.6, sag); float al = texture2D(hm, v - vec2(.018, 0.)).a - texture2D(hm, v + vec2(.018, 0.)).a, be = texture2D(hm, v - vec2(0., .018)).a - texture2D(hm, v + vec2(0., .018)).a; float tr = fb(v * vec2(46., 60.)); vec3 no = normalize(vec3(al * -1. + (tr - .5) * .1, be * -1. + (fb(v * 52. + 9.) - .5) * .1, .2)); no.xy *= -1.; float kd = max(0., dot(no, normalize(vec3(-.55, .75, .45)))), kr = pow(1. - no.z, 1.6); q *= .42 + kd * 1.15 + (tr - .5) * .25; q += C * C * kr * max(0., no.y * .7 + .3) * .5 * (1. - sag * .4); q += C * bordo * 3.; float a = c.a * vis * uA; float st = fb(v * 20. + uT * .15) * .7 + fb(v * 70.) * .3; if (a < .01 || c.a < smoothstep(.3, .75, st) * .85 + .06) discard; q *= .85 / (1. + .45 * max(q.r, max(q.g, q.b))); q += C * smoothstep(.95, .25, c.a) * .35; gl_FragColor = vec4(q * gl, a); }', { m: tx, hm: ri, C: col(luce), su: 1, sag: 0, gl: 1 }, { blending: THREE.NormalBlending });
    m.onBeforeRender = (r, s, c) => { if (m.gira) { m.rotation.set(0, Math.atan2(c.position.x - m.position.x, c.position.z - m.position.z), m.rz); m.updateMatrixWorld(true); } };
    m.va = (p, o = {}) => { const { su = 1, sag = 0, gl = 1, a = 1, sc = 1, gira = true, rz = 0 } = o; m.visible = a > 0.003 && su > 0; m.position.set(...p); m.scale.setScalar(sc); m.gira = gira; m.rz = rz; m.u.su.value = su; m.u.sag.value = sag; m.u.gl.value = gl; m.u.uA.value = a; };
    return m;
  }

  /* ---------- il terreno vero del gioco, tagliato in blocchi ---------- */
  const PX = 8.4, PZ = 6.24, SP = 0.62;
  const ritaglia = (p, nx, nz, d) => { const r = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], x = a[0] * nx + a[1] * nz - d, y = b[0] * nx + b[1] * nz - d; if (x <= 0) r.push(a); if (x * y < 0) { const k = x / (x - y); r.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } } return r; };
  const RETT = [[-PX / 2, -PZ / 2], [PX / 2, -PZ / 2], [PX / 2, PZ / 2], [-PX / 2, PZ / 2]];
  const voronoi = semiP => semiP.map(([x, z], i) => { let p = RETT; semiP.forEach(([u, w], j) => { if (i !== j && p.length) { const nx = u - x, nz = w - z; p = ritaglia(p, nx, nz, (u * u + w * w - x * x - z * z) / 2); } }); return p; }).filter(p => p.length > 2);
  const fette = tagli => { let l = [RETT]; for (const [ang, d] of tagli) { const nx = -Math.sin(ang), nz = Math.cos(ang); l = l.flatMap(p => [ritaglia(p, nx, nz, d), ritaglia(p, -nx, -nz, -d)]).filter(p => p.length > 2); } return l; };
  function terreno(tema, pezzi, caldo) {
    const T = Terreni.crea(tema, { modern: dati.modern, U: leggero ? 150 : 220, effetti: true, leggero, sobrio, specchi: false }), [arena, amb] = T.group.children; T.group.remove(arena); arena.updateMatrixWorld(true);
    // le luci della scena sono più forti di quelle del duello: pietra e riflessi si abbassano, se no il campo sbianca
    if (!Terreni.TEMI[tema].marmo) { const visti = new Set(); T.group.add(arena); T.group.traverse(o => { const m = o.material; if (!m || !m.isMeshStandardMaterial || visti.has(m)) return; visti.add(m); m.color.multiplyScalar(0.62); m.envMapIntensity *= 0.45; }); T.group.remove(arena); }
    const celle = pezzi.map((p, i) => { let x = 0, z = 0; p.forEach(q => { x += q[0]; z += q[1]; }); return { i, p, c: V(x / p.length, 0, z / p.length), r: semi(i * 71 + 5)() }; });
    const ped = [[-6.1, 0.4], [6.1, 0.4]], nT = celle.length + ped.length; ped.forEach((q, j) => celle.push({ i: celle.length, ped: true, p: null, c: V(q[0], 0, q[1]), r: j }));
    const moti = new Float32Array(nT * 16), tx = new THREE.DataTexture(moti, 4, nT, THREE.RGBAFormat, THREE.FloatType); tx.needsUpdate = true;
    const cald = { value: 0 }, cC = { value: col(caldo) };
    const aggancia = (m, lato) => { m.onBeforeCompile = s => { s.uniforms.tC = { value: tx }; s.uniforms.cald = cald; s.uniforms.cC = cC;
      s.vertexShader = 'uniform sampler2D tC; attribute float cel; varying float vY;\n' + s.vertexShader.replace('#include <uv_vertex>', 'int ic = int(cel + .5); mat4 mC = mat4(texelFetch(tC, ivec2(0, ic), 0), texelFetch(tC, ivec2(1, ic), 0), texelFetch(tC, ivec2(2, ic), 0), texelFetch(tC, ivec2(3, ic), 0));\n#include <uv_vertex>').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = mat3(mC) * objectNormal;').replace('#include <begin_vertex>', 'vec3 transformed = (mC * vec4(position, 1.)).xyz; vY = position.y;');
      if (lato) s.fragmentShader = 'uniform float cald; uniform vec3 cC; varying float vY;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n float fo = clamp(-vY / ${SP.toFixed(2)}, 0., 1.); totalEmissiveRadiance += cC * cald * (.12 + fo * fo * 1.7);`); }; m.customProgramCacheKey = () => 'cel' + !!lato; return m; };
    const G = new THREE.Group(); G.add(...T.group.children);
    /* cima dei blocchi (disegno del campo) e fianchi di roccia */
    const campo = arena.children[0].material, cima = { p: [], u: [], n: [], c: [] }, lati = { p: [], n: [], c: [] };
    celle.forEach(q => { if (!q.p) return; const P = q.p; let ar = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; ar += a[0] * b[1] - b[0] * a[1]; }); const L = ar > 0 ? P.slice().reverse() : P; q.area = Math.abs(ar / 2); q.p = L;
      for (let i = 1; i < L.length - 1; i++) for (const a of [L[0], L[i], L[i + 1]]) { cima.p.push(a[0], 0, a[1]); cima.u.push(a[0] / PX + 0.5, 0.5 - a[1] / PZ); cima.n.push(0, 1, 0); cima.c.push(q.i); }
      const s = 0.86; L.forEach((a, i) => { const b = L[(i + 1) % L.length], ar2 = [q.c.x + (a[0] - q.c.x) * s, q.c.z + (a[1] - q.c.z) * s], br = [q.c.x + (b[0] - q.c.x) * s, q.c.z + (b[1] - q.c.z) * s], nx = a[1] - b[1], nz = b[0] - a[0], l = Math.hypot(nx, nz) || 1, h = SP * (0.75 + q.r * 0.6);
        for (const [x, y, z] of [[a[0], 0, a[1]], [ar2[0], -h, ar2[1]], [br[0], -h, br[1]], [a[0], 0, a[1]], [br[0], -h, br[1]], [b[0], 0, b[1]], [ar2[0], -h, ar2[1]], [q.c.x, -h * 1.25, q.c.z], [br[0], -h, br[1]]]) { lati.p.push(x, y, z); lati.n.push(nx / l, -0.15, nz / l); lati.c.push(q.i); } }); });
    const geo = o => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); if (o.u) q.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); q.setAttribute('cel', new THREE.Float32BufferAttribute(o.c, 1)); return q; };
    const add = (o, m) => { const k = new THREE.Mesh(geo(o), m); k.frustumCulled = false; G.add(k); return k; };
    add(cima, aggancia(campo.clone())); add(lati, aggancia(new THREE.MeshStandardMaterial({ color: col(Terreni.TEMI[tema].lastra).multiplyScalar(0.6), roughness: 0.9, flatShading: true, side: THREE.DoubleSide }), true));
    /* cornice e piedistalli: ogni triangolo segue il blocco più vicino */
    const per = new Map(), m4 = new THREE.Matrix4(), vv = V(0, 0, 0), nn = V(0, 0, 0), n3 = new THREE.Matrix3();
    const vicina = (x, z) => { if (Math.abs(x) > 5.05) return nT - 2 + (x > 0 ? 1 : 0); let b = 0, d = 1e9; for (const q of celle) if (!q.ped) { const e = (q.c.x - x) ** 2 + (q.c.z - z) ** 2; if (e < d) { d = e; b = q.i; } } return b; };
    arena.traverse(o => { if (!o.isMesh || o === arena.children[0] || o === T.pavimento || o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width >= 40 || o.geometry.type === 'BoxGeometry' && o.geometry.parameters.width > 9 || !o.material.isMeshStandardMaterial && !o.material.isMeshBasicMaterial) return;
      const ge = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = ge.attributes.position, N = ge.attributes.normal, UV = ge.attributes.uv; if (!per.has(o.material)) per.set(o.material, { p: [], n: [], u: [], c: [] }); const d = per.get(o.material);
      for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) { if (o.isInstancedMesh) { o.getMatrixAt(k, m4); m4.premultiply(o.matrixWorld); } else m4.copy(o.matrixWorld); n3.getNormalMatrix(m4);
        const lista = []; for (let i = 0; i < P.count; i += 3) { const t = []; for (let j = 0; j < 3; j++) { vv.fromBufferAttribute(P, i + j).applyMatrix4(m4); nn.fromBufferAttribute(N, i + j).applyMatrix3(n3).normalize(); t.push([vv.x, vv.y, vv.z, nn.x, nn.y, nn.z, UV ? UV.getX(i + j) : 0, UV ? UV.getY(i + j) : 0]); } lista.push([t, 0]); }
        while (lista.length) { const [t, liv] = lista.pop(); let mx = 0, mi = 0; for (let j = 0; j < 3; j++) { const a = t[j], b = t[(j + 1) % 3], q = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (q > mx) { mx = q; mi = j; } }
          const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cz = (t[0][2] + t[1][2] + t[2][2]) / 3;
          if (mx > 0.45 && liv < 7 && Math.abs(cx) < 5.05) { const a = t[mi], b = t[(mi + 1) % 3], c = t[(mi + 2) % 3], h = a.map((q, i) => (q + b[i]) / 2); lista.push([[a, h, c], liv + 1], [[h, b, c], liv + 1]); continue; }
          const ce = vicina(cx, cz); for (const q of t) { d.p.push(q[0], q[1], q[2]); d.n.push(q[3], q[4], q[5]); d.u.push(q[6], q[7]); d.c.push(ce); } } } });
    for (const [m, d] of per) if (d.p.length) add(d, aggancia(m.clone()));
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), O = V(0, 0, 0), T1 = new THREE.Matrix4();
    /* moto(cella, uscita): uscita = { x, y, z, rx, ry, rz, s } */
    const muovi = moto => { for (const q of celle) { const o = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1 }; if (moto) moto(q, o); M.compose(O.set(q.c.x + o.x, o.y, q.c.z + o.z), Q.setFromEuler(E.set(o.rx, o.ry, o.rz)), V(o.s, o.s, o.s)); T1.makeTranslation(-q.c.x, 0, -q.c.z); M.multiply(T1); M.toArray(moti, q.i * 16); q.m = q.m || new THREE.Matrix4(); q.m.copy(M); } tx.needsUpdate = true; };
    muovi();
    const zoccolo = []; G.traverse(o => { if (o.userData.zoccolo) zoccolo.push(o); });
    return { G, amb, celle, muovi, base: v => zoccolo.forEach(z => { z.visible = v; }), vicina, cald, anim: t => { if (T.anim) try { T.anim(t, H, leggero ? 0.4 : 1); } catch (e) { /* solo ambiente */ } }, cielo: Terreni.TEMI[tema].cielo };
  }
  /* le carte vere del duello appoggiate sul campo: seguono il blocco su cui stanno. att = la carta che attacca */
  const cGeo = new THREE.BoxGeometry(0.64, 0.016, 0.93);
  function carte(ter) {
    const G = new THREE.Group(), pronte = new Map(), foto = im => { if (!pronte.has(im)) { const t = new THREE.Texture(im); t.anisotropy = 4; t.needsUpdate = true; pronte.set(im, t); } return pronte.get(im); };
    const lato = (im, k) => new THREE.MeshStandardMaterial({ map: foto(im), roughness: 0.45, emissive: '#fff', emissiveMap: foto(im), emissiveIntensity: k });
    const b = new THREE.MeshStandardMaterial({ color: '#15131c' }), fa = lato(dati.faccia, 0.35), retri = new Map(), retro = im => { if (!retri.has(im)) retri.set(im, lato(im, 0.15)); return retri.get(im); }, re = retro(dati.dorso), l = [];
    for (const q of dati.campo) { const r = q.dorso ? retro(q.dorso) : re, f = q.img ? lato(q.img, 0.35) : r, m = new THREE.Mesh(cGeo, [b, b, f, r, b, b]); m.matrixAutoUpdate = false; m.frustumCulled = false; l.push({ m, L: new THREE.Matrix4().makeRotationY(q.ry).setPosition(q.x, 0.02, q.z), c: ter.celle[ter.vicina(q.x, q.z)] }); G.add(m); }
    const att = new THREE.Mesh(cGeo, [b, b, fa, re, b, b]); att.frustumCulled = false; G.add(att);
    return { G, att, l, segui() { for (const q of l) q.m.matrix.multiplyMatrices(q.c.m, q.L); }, posa: (p, rx = 0, ry = 0, rz = 0, s = 1) => { att.visible = s > 0; att.position.set(...p); att.rotation.set(rx, ry, rz, 'YXZ'); att.scale.setScalar(s || 1); } };
  }
  /* sassi e schegge sparsi: posizione calcolata in f(i, o) */
  function sassi(n, colore, luce, forma) {
    if (leggero) n = n * 0.5 | 0; const m = new THREE.InstancedMesh(forma || new THREE.DodecahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: colore, emissive: luce || '#000', emissiveIntensity: 1, roughness: 0.75, flatShading: true }), n); m.frustumCulled = false;
    const r = semi(n * 13 + 7), S0 = Array.from({ length: n }, () => [r(), r(), r(), r(), r(), r()]), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = V(0, 0, 0), D = V(0, 0, 0);
    m.va = f => { for (let i = 0; i < n; i++) { const o = { x: 0, y: -99, z: 0, rx: 0, ry: 0, rz: 0, s: 0.1 }; f(S0[i], o, i); M.compose(P.set(o.x, o.y, o.z), o.q || Q.setFromEuler(E.set(o.rx, o.ry, o.rz)), D.setScalar(o.s)); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; }; return m;
  }

  /* ---------- disegno sopra la scena: bande nere e testi ---------- */
  const FT = '"Chakra Petch","Arial Narrow",sans-serif', u = () => Math.min(W, H * 1.5) / 1000;
  const bande = k => { const h = H * (W > H ? 0.095 : 0.05) * io(cl(k)); g.fillStyle = '#000'; g.fillRect(0, 0, W, h); g.fillRect(0, H - h + 0.5, W, h + 1); };
  const testo = (s, x, y, px, colore, o = {}) => { g.save(); g.translate(x, y); if (o.r) g.rotate(o.r); if (o.sk) g.transform(1, 0, o.sk, 1, 0, 0); if (o.sc) g.scale(o.sc, o.sc); g.globalAlpha = o.a ?? 1; g.font = `${o.p || 800} ${px}px ${o.f || FT}`; g.textAlign = o.al || 'center'; g.textBaseline = 'middle'; const w = g.measureText(s).width, mx = o.max || W * 0.92; if (w > mx) g.scale(mx / w, mx / w); if (o.b) { g.lineWidth = o.b; g.strokeStyle = o.bc || '#000'; g.lineJoin = 'round'; g.strokeText(s, 0, 0); } g.fillStyle = colore; g.fillText(s, 0, 0); g.restore(); };
  return { V, cl, sg, lin, out, inn, io, back, mix, colpo, semi, lento, scene, cam, U, emi, sole, p1, p2, azzera, disegna, misura, lampo, shot, orologio, reale, sospeso, film, chiusura, radiale, proietta, polveri, magia, col, bagliore, onda, figura, terreno, voronoi, fette, carte, sassi, bande, testo,
    get W() { return W; }, get H() { return H; }, set leggero(v) { leggero = v; }, get leggero() { return leggero; }, set sobrio(v) { sobrio = v; }, set scala(v) { scala = v; }, get scala() { return scala; }, get calmo() { return calmo; }, set calmo(v) { calmo = v; }, PX, PZ, R,
    prepara() { R.compile(scene, cam); },
    /* a scena finita si libera tutta la memoria della scheda grafica */
    chiudi() { scene.traverse(o => { if (o.geometry) o.geometry.dispose(); }); R.dispose(); R.forceContextLoss(); } };
};

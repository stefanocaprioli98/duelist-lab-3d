/* ============================================================
   Duelist Lab 3D · TERRENO TOON (uno dei terreni sperimentali, lo chiama terreni.js)
   Il campo è un libro pop-up aperto in un prato da cartone animato.
   - Stile: colori piatti, contorni neri a inchiostro, ombre a gradini (cel shading), puntini da fumetto
   - Pochi colori: rosso, verde e crema (più il blu dell'acqua)
   - Dettagli: scatole regalo (ferme e che galleggiano) e bastoni di caramella a strisce
   - Zone: stella (mostri), saetta (Magie/Trappole), lapide (Cimitero), vortice (Bandite), faccina al centro
   - Attorno: fossato e cascate a strisce, alberi, funghi, fiori, nuvole che passano, stelline e bolle
   - Personaggi: una stella e una bomba con gli occhi che saltellano (schiaccia e allunga)
   - Leggero: tutto lo scenario fermo è un pezzo solo coi colori nei vertici, più un pezzo per i contorni
   ============================================================ */
const THREE = window.THREE;
const INK = '#1d1430', SUOLO = -0.6;
let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

/* ---------- la pagina del libro: disegno piatto ---------- */
function pagina({ PX, PZ, COL, ROW_M, ROW_S, SIDE_X }, U, modern) {
  const c = document.createElement('canvas'), W = c.width = Math.round(PX * U), H = c.height = Math.round(PZ * U), g = c.getContext('2d');
  const X = x => W / 2 + x * U, Z = z => H / 2 + z * U; sd = 5; g.lineJoin = g.lineCap = 'round';
  const inchiostro = (k = 0.035) => { g.strokeStyle = INK; g.lineWidth = k * U; g.stroke(); };
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, r); };
  const puntini = (x, y, w, h, col, passo) => { g.fillStyle = col; for (let r = 0, j = -h / 2; j < h / 2; r++, j += passo) { const s = passo * 0.36 * (0.5 + j / h); if (s > 0.4) for (let i = -w / 2 + (r % 2) * passo / 2; i < w / 2; i += passo) { g.beginPath(); g.arc(x + i, y + j, s, 0, 7); g.fill(); } } };
  // una carta sola color crema per tutte e due le pagine
  for (const s of [-1, 1]) {
    g.fillStyle = '#cdb384'; g.fillRect(0, s > 0 ? H / 2 : 0, W, H / 2);
    g.save(); g.beginPath(); g.rect(0, s > 0 ? H / 2 : 0, W, H / 2); g.clip(); g.fillStyle = '#d6be92';
    for (let i = 0; i < 28; i += 2) { const a = i / 28 * 6.2832; g.beginPath(); g.moveTo(W / 2, H / 2); g.arc(W / 2, H / 2, W, a, a + 6.2832 / 28); g.fill(); } g.restore();
  }
  g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); inchiostro(0.05);
  const stella = (x, y, R, k = 0.5, n = 5, rot = -Math.PI / 2) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? R * k : R, a = rot + i * Math.PI / n; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); };
  const casella = (cx, cz, w, h, base, chiaro, fig, lato, nome) => {
    g.save(); g.translate(X(cx), Z(cz)); g.rotate((rnd() - 0.5) * 0.035); w *= U; h *= U; const r = 0.13 * U;
    rr(0.035 * U, 0.045 * U, w, h, r); g.fillStyle = INK; g.fill();                       // ombra a inchiostro
    rr(0, 0, w, h, r); g.fillStyle = base; g.fill(); g.save(); g.clip(); puntini(0, 0, w, h, chiaro, 0.075 * U); g.restore();
    rr(0, 0, w - 0.13 * U, h - 0.13 * U, r * 0.7); g.strokeStyle = chiaro; g.lineWidth = 0.022 * U; g.stroke();
    rr(0, 0, w, h, r); inchiostro(0.042);
    g.beginPath(); g.moveTo(-w * 0.36, -h * 0.39); g.lineTo(-w * 0.12, -h * 0.39); g.moveTo(-w * 0.03, -h * 0.39); g.lineTo(0, -h * 0.39); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 0.035 * U; g.stroke();   // riflesso lucido
    if (lato < 0) g.rotate(Math.PI); fig();
    if (nome) { g.font = `700 ${0.13 * U}px "Chakra Petch",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 0.045 * U; g.strokeStyle = INK; g.strokeText(nome, 0, 0.36 * U); g.fillStyle = '#ffe9a8'; g.fillText(nome, 0, 0.36 * U); }
    g.restore();
  };
  const FIG = {
    stella(col) { return () => { stella(0, 0.02 * U, 0.27 * U, 0.52); g.fillStyle = col; g.fill(); inchiostro(); }; },
    saetta(col) { return () => { g.beginPath(); for (const [x, y] of [[0.07, -0.3], [-0.19, 0.05], [-0.03, 0.05], [-0.09, 0.3], [0.19, -0.07], [0.03, -0.07], [0.16, -0.3]]) g.lineTo(x * U, y * U); g.closePath(); g.fillStyle = col; g.fill(); inchiostro(); }; },
    lapide() { g.beginPath(); g.moveTo(-0.2 * U, 0.22 * U); g.lineTo(-0.2 * U, -0.1 * U); g.arc(0, -0.1 * U, 0.2 * U, Math.PI, 0); g.lineTo(0.2 * U, 0.22 * U); g.closePath(); g.fillStyle = '#8f8aa8'; g.fill(); inchiostro(); g.beginPath(); g.moveTo(-0.13 * U, -0.13 * U); g.lineTo(-0.05 * U, -0.05 * U); g.moveTo(-0.05 * U, -0.13 * U); g.lineTo(-0.13 * U, -0.05 * U); g.moveTo(0.05 * U, -0.13 * U); g.lineTo(0.13 * U, -0.05 * U); g.moveTo(0.13 * U, -0.13 * U); g.lineTo(0.05 * U, -0.05 * U); g.moveTo(-0.08 * U, 0.09 * U); g.lineTo(0.08 * U, 0.09 * U); inchiostro(0.028); },
    vortice() { g.beginPath(); for (let i = 0; i <= 70; i++) { const a = i * 0.25, r = 0.27 * U * i / 70; g.lineTo(Math.cos(a) * r, -0.04 * U + Math.sin(a) * r); } g.strokeStyle = INK; g.lineWidth = 0.1 * U; g.stroke(); g.strokeStyle = '#e4cf9c'; g.lineWidth = 0.045 * U; g.stroke(); },
    carte(n) { return () => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i - (n - 1) / 2) * 0.28); rr(0, -0.05 * U, 0.3 * U, 0.42 * U, 0.04 * U); g.fillStyle = i % 2 ? '#e4cf9c' : '#b23a48'; g.fill(); inchiostro(0.03); g.restore(); } }; },
    colline() { g.beginPath(); g.arc(0.08 * U, -0.12 * U, 0.12 * U, 0, 7); g.fillStyle = '#e8b84a'; g.fill(); inchiostro(0.03); g.beginPath(); g.moveTo(-0.3 * U, 0.2 * U); g.quadraticCurveTo(-0.15 * U, -0.2 * U, 0, 0.05 * U); g.quadraticCurveTo(0.13 * U, -0.1 * U, 0.3 * U, 0.2 * U); g.closePath(); g.fillStyle = '#46936f'; g.fill(); inchiostro(0.03); },
  };
  for (const s of [-1, 1]) {
    const [m, mc, p, pc] = ['#b23a48', '#c65560', '#2f7a5c', '#46936f'];   // pochi colori: rosso per i mostri, verde per Magie/Trappole, uguali per tutti e due
    for (let i = 0; i < 5; i++) { casella(COL(i), s * ROW_M, 1.07, 1.06, m, mc, FIG.stella(mc), s); casella(COL(i), s * ROW_S, 1.07, 1.06, p, pc, FIG.saetta(pc), s); }
    const [d, dc] = ['#4a4258', '#625973'];   // tutte le zone di lato dello stesso grigio viola
    casella(-SIDE_X * s, s * ROW_M, 0.76, 1.04, d, dc, FIG.colline, s, 'Terreno'); casella(-SIDE_X * s, s * ROW_S, 0.76, 1.04, d, dc, FIG.carte(3), s, 'Extra');
    casella(SIDE_X * s, s * ROW_S, 0.76, 1.04, d, dc, FIG.carte(1), s, 'Deck'); casella(SIDE_X * s, s * ROW_M, 0.76, 1.04, d, dc, FIG.lapide, s, 'Cimitero');
    casella(SIDE_X * s, 0, 0.76, 1.04, d, dc, FIG.vortice, s, 'Bandite');
  }
  const [m0, m1] = ['#b23a48', '#c65560'];
  if (modern) for (const i of [1, 3]) casella(COL(i), 0, 1.07, 1.06, m0, m1, FIG.stella('#e8b84a'), 1);
  // faccina al centro: sole che fa l'occhiolino
  g.save(); g.translate(X(0), Z(0)); stella(0, 0, 0.56 * U, 0.8, 12); g.fillStyle = '#e8823a'; g.fill(); inchiostro(0.045); g.beginPath(); g.arc(0, 0, 0.4 * U, 0, 7); g.fillStyle = '#f0bf45'; g.fill(); inchiostro(0.04);
  g.beginPath(); g.ellipse(-0.14 * U, -0.09 * U, 0.075 * U, 0.12 * U, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); inchiostro(0.026); g.beginPath(); g.ellipse(-0.12 * U, -0.06 * U, 0.038 * U, 0.065 * U, 0, 0, 7); g.fillStyle = INK; g.fill();
  g.beginPath(); g.arc(0.14 * U, -0.03 * U, 0.08 * U, Math.PI * 1.1, Math.PI * 1.9); inchiostro(0.035);
  g.beginPath(); g.moveTo(-0.2 * U, 0.09 * U); g.quadraticCurveTo(0, 0.17 * U, 0.2 * U, 0.09 * U); g.quadraticCurveTo(0.12 * U, 0.33 * U, 0, 0.32 * U); g.quadraticCurveTo(-0.12 * U, 0.33 * U, -0.2 * U, 0.09 * U); g.fillStyle = '#8c1f3a'; g.fill(); inchiostro(0.03);
  g.fillStyle = 'rgba(224,92,70,.6)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.28 * U, 0.08 * U, 0.055 * U, 0.035 * U, 0, 0, 7); g.fill(); } g.restore();
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}

/* ---------- pezzi colorati fusi insieme + contorno nero ---------- */
class Pezzi {
  constructor() { this.l = []; this.o = new THREE.Object3D(); }
  /* geo, colore, posizione, {r rotazione, s scala, c spessore del contorno} */
  metti(geo, col, x = 0, y = 0, z = 0, { r = [0, 0, 0], s = 1, c = 0.035 } = {}) {
    const o = this.o; o.position.set(x, y, z); o.rotation.set(...r); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.updateMatrix();
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(o.matrix); geo.dispose(); this.l.push([g, typeof col === 'function' ? col : new THREE.Color(col), c]); return this;
  }
  occhi(x, y, z, k = 1) { for (const s of [-1, 1]) { this.metti(new THREE.SphereGeometry(0.1, 12, 10), '#f4f1ea', x + s * 0.11 * k, y, z, { s: [k, 1.45 * k, 0.5 * k], c: 0.018 }); this.metti(new THREE.SphereGeometry(0.05, 10, 8), INK, x + s * 0.09 * k, y - 0.02 * k, z + 0.045 * k, { s: [k, 1.4 * k, 0.5 * k], c: 0 }); } return this; }
  gruppo(mat, ink) {
    const n = this.l.reduce((s, [g]) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 3), B = []; let i = 0;
    for (const [g, col, c] of this.l) {
      const p = g.attributes.position, q = g.attributes.normal, m = new Map(), key = j => `${p.getX(j).toFixed(3)},${p.getY(j).toFixed(3)},${p.getZ(j).toFixed(3)}`;
      P.set(p.array, i * 3); N.set(q.array, i * 3); for (let j = 0; j < p.count; j++) { const q = typeof col === 'function' ? col(j / 6 | 0) : col; K.set([q.r, q.g, q.b], (i + j) * 3); }   // col può essere una funzione: colore per quadratino (strisce)
      if (c) {   // contorno: la stessa forma gonfiata lungo le normali medie, disegnata a rovescio
        for (let j = 0; j < p.count; j++) { const k = key(j), v = m.get(k) || [0, 0, 0]; v[0] += q.getX(j); v[1] += q.getY(j); v[2] += q.getZ(j); m.set(k, v); }
        for (let j = 0; j < p.count; j++) { const v = m.get(key(j)), l = Math.hypot(...v) || 1; B.push(p.getX(j) + v[0] / l * c, p.getY(j) + v[1] / l * c, p.getZ(j) + v[2] / l * c); }
      }
      i += p.count; g.dispose();
    }
    const a = new THREE.BufferGeometry(), b = new THREE.BufferGeometry(), G = new THREE.Group();
    a.setAttribute('position', new THREE.BufferAttribute(P, 3)); a.setAttribute('normal', new THREE.BufferAttribute(N, 3)); a.setAttribute('color', new THREE.BufferAttribute(K, 3)); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B), 3));
    G.add(new THREE.Mesh(a, mat), new THREE.Mesh(b, ink)); return G;
  }
}
/* d = dettaglio: 2 per le forme grandi, 0-1 per quelle piccole (meno triangoli, la differenza non si vede) */
const palla = (r = 1, d = 2) => new THREE.IcosahedronGeometry(r, d), cil = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);

/* bastone di caramella: tubo piegato a gancio, strisce a spirale rosse e crema */
const ROSSO = new THREE.Color('#c8323f'), CREMA = new THREE.Color('#ece0c4');
function bastone(P, x, z, k, giro, pende) {
  const pt = [[0, 0], [0, 0.6], [0, 1.2]]; for (let i = 0; i <= 8; i++) { const a = Math.PI - i / 8 * Math.PI * 1.08; pt.push([0.32 + Math.cos(a) * 0.32, 1.35 + Math.sin(a) * 0.34]); }
  const cur = new THREE.CatmullRomCurve3(pt.map(([a, b]) => new THREE.Vector3(a, b, 0))), NT = 32, NR = 8, o = { r: [0, giro, pende], s: k };
  P.metti(new THREE.TubeGeometry(cur, NT, 0.115, NR, false), q => { const i = q / NR | 0, j = q % NR; return (i + j * 4 / NR) % 4 < 2 ? ROSSO : CREMA; }, x, SUOLO, z, o);
  const f = cur.getPoint(1).applyEuler(new THREE.Euler(...o.r)).multiplyScalar(k); P.metti(palla(0.115, 1), '#c8323f', x + f.x, SUOLO + f.y, z + f.z, { s: k });
}
/* scatola regalo: scatola, coperchio, nastro in croce e fiocco */
function regalo(col, nastro) {
  const P = new Pezzi(), B = (w, h, d, c, y, k = 0.03) => P.metti(new THREE.BoxGeometry(w, h, d), c, 0, y, 0, { c: k });
  B(0.7, 0.52, 0.7, col, 0.26); B(0.8, 0.17, 0.8, col, 0.58); B(0.17, 0.53, 0.72, nastro, 0.26, 0); B(0.72, 0.53, 0.17, nastro, 0.26, 0); B(0.18, 0.18, 0.82, nastro, 0.585, 0); B(0.82, 0.18, 0.18, nastro, 0.585, 0);
  for (const s of [-1, 1]) { P.metti(new THREE.TorusGeometry(0.13, 0.05, 5, 9), nastro, s * 0.15, 0.79, 0, { r: [0, 0.3 * s, s * 0.5], s: [1.15, 0.8, 1], c: 0.022 }); P.metti(new THREE.BoxGeometry(0.09, 0.05, 0.3), nastro, s * 0.12, 0.69, 0.2, { r: [0.25, s * 0.5, 0], c: 0.018 }); }
  return P.metti(palla(0.075, 1), nastro, 0, 0.76, 0, { c: 0.02 });
}

const PRATO_F = `uniform float T; varying vec2 p;
float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
float R(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
float L(float a, float b){ return 1. - smoothstep(b, b + .03, abs(a)); }
void main(){
  vec2 q = abs(p) - vec2(4.1, 2.95); float d = length(max(q, 0.)) - .55 + (R(p * .9) - .5) * .35;   // distanza dal libro
  float m = R(p * .55) * .7 + R(p * 1.6) * .3; vec3 col = mix(vec3(.36, .64, .30), vec3(.45, .73, .34), smoothstep(.5, .52, m));
  col = mix(col, vec3(.29, .55, .28), L(m - .5, .008));
  vec2 g = fract(p * 1.15) - .5, c = floor(p * 1.15); float f = h(c); vec2 e = g - (vec2(h(c + 3.), h(c + 7.)) - .5) * .4;   // ciuffi d'erba
  if (f > .62) col = mix(col, vec3(.2, .42, .24), (1. - smoothstep(.018, .034, abs(abs(e.x) - .05 - e.y * .35))) * step(abs(e.y), .08));
  // fossato: riva di sabbia, acqua a tinte piatte, onde bianche che scorrono
  float a = d - .15, b = 1.45 - d, w = min(a, b);
  col = mix(col, vec3(.90, .76, .47), smoothstep(-.2, -.17, w));
  vec3 acqua = mix(vec3(.16, .50, .78), vec3(.24, .62, .86), step(.5, R(p * 1.3 + vec2(T * .25, T * .1))));
  float o = R(p * vec2(2.2, 3.) + vec2(T * .35, sin(T * .5) * .3)); acqua = mix(acqua, vec3(.80, .93, .96), L(o - .62, .02));
  acqua = mix(acqua, vec3(.86, .96, .97), 1. - smoothstep(.10, .13, w + sin(T * 1.6 + p.x * 3. + p.y * 2.) * .035));
  col = mix(col, acqua, smoothstep(0., .02, w)); col = mix(col, vec3(.114, .078, .19), L(w, .02)); col = mix(col, vec3(.114, .078, .19), L(w + .185, .012));
  gl_FragColor = vec4(mix(col, vec3(.45, .74, .88), smoothstep(10., 17., length(p))), 1.);
}`;
const CASC_F = `uniform float T; varying vec2 u; void main(){ float x = u.x * 6., k = fract(sin(floor(x) * 12.99) * 437.5), y = u.y * 1.6 + T * (.75 + k * .4) + k; float s = step(.45, fract(y)) * step(.16, abs(fract(x) - .5) * -1. + .5);
  vec3 c = mix(vec3(.20, .56, .84), vec3(.80, .93, .97), s); c = mix(c, vec3(.30, .68, .90), step(.5, fract(x * .5)) * (1. - s)); float b = min(u.x, 1. - u.x); c = mix(vec3(.114, .078, .19), c, smoothstep(.02, .035, b)); gl_FragColor = vec4(c, 1.); }`;
const V = 'varying vec2 p; varying vec2 u; void main(){ u = uv; vec4 w = modelMatrix * vec4(position, 1.); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }';

export function creaToon(dove, { modern, U, effetti, leggero }) {
  const G = new THREE.Group(), VIVO = new THREE.Group(), T0 = { value: 0 }, H0 = { value: 800 }, butta = []; G.add(VIVO);
  const grad = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1); grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
  const mat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad, fog: false }), ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, fog: false }), tav = pagina(dove, U, modern); butta.push(grad, tav);
  const sh = (f, o = {}) => new THREE.ShaderMaterial({ uniforms: { T: T0 }, vertexShader: V, fragmentShader: f, ...o });
  const add = (g, m, x = 0, y = 0, z = 0, p = G) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
  add(new THREE.PlaneGeometry(dove.PX, dove.PZ).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tav, fog: false }));
  add(new THREE.PlaneGeometry(46, 46).rotateX(-Math.PI / 2), sh(PRATO_F), 0, SUOLO, 0);
  add(new THREE.SphereGeometry(27, 24, 14), sh('varying vec2 p; varying vec2 u; void main(){ float r = u.y + sin(p.x * .5) * .012 + sin(p.x * 1.3 + p.y) * .006; vec3 c = r > .62 ? vec3(.23, .50, .80) : r > .55 ? vec3(.33, .62, .86) : vec3(.45, .74, .88); gl_FragColor = vec4(c, 1.); }', { side: THREE.BackSide, depthWrite: false })).renderOrder = -5;

  /* il libro: copertina rossa, pagine, bordo di caramelle */
  const L = new Pezzi(), box = (w, h, d, r) => { const s = new THREE.Shape(), x = w / 2, y = d / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2); };
  L.metti(box(9.5, 0.2, 7.3, 0.35), '#c23a48', 0, SUOLO + 0.02, 0, { c: 0.05 }).metti(box(9.05, 0.35, 6.85, 0.2), '#e8d3a0', 0, SUOLO + 0.2, 0);
  const CAR = ['#c23a48', '#dcc58e'], caps = l => new THREE.CapsuleGeometry(0.15, l, 3, 8);
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) L.metti(caps(0.62), CAR[i % 2], -3.76 + i * 0.94, 0.01, s * 3.24, { r: [0, 0, Math.PI / 2] }); for (let i = 0; i < 7; i++) L.metti(caps(0.6), CAR[i % 2], s * 4.33, 0.01, -2.7 + i * 0.9, { r: [Math.PI / 2, 0, 0] }); }
  const base = L.gruppo(mat, ink); G.add(base);

  let punti = [], anima = null;
  if (effetti) {
    const S = new Pezzi(); sd = 77;
    // rupi con la cascata: due sul fondo, una per lato
    for (const [x, z, ry] of [[-2.7, -5.55, 0], [2.7, -5.55, 0], [-7.0, -1.9, Math.PI / 2], [7.0, 1.9, -Math.PI / 2]]) {
      const cs = Math.cos(ry), sn = Math.sin(ry), q = (a, y, b) => [x + a * cs + b * sn, y, z - a * sn + b * cs];
      for (const s of [-1, 1]) { S.metti(palla(), '#a9795a', ...q(s * 1.15, SUOLO + 0.75, -0.55), { s: [0.55, 1.35, 0.7] }); S.metti(palla(), '#5fae4a', ...q(s * 1.15, SUOLO + 1.95, -0.55), { s: [0.66, 0.34, 0.76] }); }
      S.metti(new THREE.BoxGeometry(1.9, 1.75, 0.8), '#8f6349', ...q(0, SUOLO + 0.87, -0.75), { r: [0, ry, 0] }).metti(palla(), '#6fbd55', ...q(0, SUOLO + 1.95, -1.1), { s: [1.05, 0.32, 0.55], r: [0, ry, 0] });
      const f = new THREE.PlaneGeometry(1, 1, 1, 18), p = f.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 - f.attributes.uv.getY(i), dd = k < 0.2 ? -0.75 + k * 2.5 : -0.25 + (k - 0.2) * 0.75, y = SUOLO + (k < 0.2 ? 1.85 : 1.85 - ((k - 0.2) / 0.8) ** 1.7 * 1.85); p.setXYZ(i, p.getX(i) * 1.35, y, dd); }
      add(f, sh(CASC_F, { side: THREE.DoubleSide }), x, 0, z, VIVO).rotation.y = ry;
      for (let i = -2; i <= 2; i++) S.metti(palla(1, 1), '#d9edf0', ...q(i * 0.3, SUOLO + 0.05, 0.45 + (i % 2) * 0.1), { s: 0.2 + (i & 1) * 0.06, c: 0.025 });   // schiuma
    }
    // alberi a palla, funghi, fiori, sassi: mai sopra il libro o nel fossato
    // bastoni di caramella: coppie incrociate tra le cascate, sulle rive e davanti
    for (const [x, z, k] of [[0, -5.5, 1.35], [-6.3, 3.9, 1.3], [6.4, -3.3, 1.3], [-2.7, 5.35, 0.85], [2.9, 5.35, 0.85]]) { bastone(S, x - 0.42 * k, z, k, 0, -0.32); bastone(S, x + 0.42 * k, z + 0.24, k, Math.PI, 0.32); }
    // regali fermi sulla riva
    for (const [x, z, k, g, v] of [[-1.05, -5.5, 0.9, 0.3, 0], [1.15, -5.45, 0.8, -0.4, 1], [-6.9, 1.9, 1.2, 0.5, 1], [6.9, -0.2 - 1.3, 1.1, -0.5, 0], [-7.3, 2.9, 0.9, -0.2, 0]]) for (const [a, col, c] of regalo(...v ? ['#3f8a62', '#ece0c4'] : ['#c23a48', '#ece0c4']).l) { const m = new THREE.Matrix4().makeRotationY(g).scale(new THREE.Vector3(k, k, k)).setPosition(x, SUOLO, z); a.applyMatrix4(m); S.l.push([a, col, c]); }
    const libero = (x, z) => ![[0, -5.5], [-6.3, 3.9], [6.4, -3.3], [-2.7, 5.35], [2.9, 5.35], [-7, 2.4], [6.9, -1.5]].some(([a, b]) => Math.hypot(x - a, z - b) < 1.5) && Math.hypot(Math.max(0, Math.abs(x) - 4.1), Math.max(0, Math.abs(z) - 2.95)) > 2.35 && !(Math.abs(Math.abs(x) - 2.7) < 1.9 && z < -4.6 && z > -7.4) && !(Math.abs(x) > 6 && Math.abs(z - Math.sign(x) * 1.9) < 1.9);
    const messi = [], posto = (r, ok) => { for (let i = 0; i < 80; i++) { const x = (rnd() - 0.5) * 21, z = (rnd() - 0.5) * 18; if (libero(x, z) && (!ok || ok(x, z)) && messi.every(m => Math.hypot(m[0] - x, m[1] - z) > r + m[2])) { messi.push([x, z, r]); return [x, z]; } } return null; };
    const VERDI = ['#4fa04a', '#3f9468'];
    for (let i = 0; i < 13; i++) { const a = posto(0.75, (x, z) => z < 4 || Math.abs(x) > 6); if (!a) continue; const k = 0.7 + rnd() * 0.5, col = VERDI[i % 2]; S.metti(cil(0.13, 0.19, 1), '#a0673f', a[0], SUOLO + 0.5 * k, a[1], { s: k }).metti(palla(0.62), col, a[0], SUOLO + 1.35 * k, a[1], { s: k }).metti(palla(0.4, 1), col, a[0] + 0.42 * k, SUOLO + 1.1 * k, a[1] + 0.2 * k, { s: k }).metti(palla(0.4, 1), col, a[0] - 0.42 * k, SUOLO + 1.15 * k, a[1] + 0.15 * k, { s: k }); }
    for (let i = 0; i < 9; i++) { const a = posto(0.45); if (!a) continue; const k = 0.7 + rnd() * 0.6; S.metti(cil(0.12, 0.17, 0.4), '#efe0bd', a[0], SUOLO + 0.2 * k, a[1], { s: k }).metti(new THREE.SphereGeometry(0.36, 12, 5, 0, 6.2832, 0, 1.6), '#c23a48', a[0], SUOLO + 0.36 * k, a[1], { s: k }); for (let j = 0; j < 4; j++) { const b = j * 1.57 + 0.5, e = j ? 0.8 : 0.1; S.metti(palla(0.07, 0), '#f3ead2', a[0] + Math.cos(b) * Math.sin(e) * 0.35 * k, SUOLO + (0.36 + Math.cos(e) * 0.35) * k, a[1] + Math.sin(b) * Math.sin(e) * 0.35 * k, { s: k, c: 0 }); } }
    for (let i = 0; i < 14; i++) { const a = posto(0.25); if (!a) continue; const col = '#e9e0cf'; for (let j = 0; j < 5; j++) { const b = j * 1.2566; S.metti(palla(0.1, 0), col, a[0] + Math.cos(b) * 0.13, SUOLO + 0.12, a[1] + Math.sin(b) * 0.13, { s: [1, 0.5, 1], c: 0.022 }); } S.metti(palla(0.08, 1), '#f0b23a', a[0], SUOLO + 0.17, a[1], { c: 0.015 }); }
    for (let i = 0; i < 7; i++) { const a = posto(0.4); if (a) S.metti(palla(0.36, 1), '#9a93ad', a[0], SUOLO + 0.1, a[1], { s: [1.2, 0.75, 1] }); }
    for (const [x, z] of [[-5.75, 0.9], [5.75, -0.1]]) S.metti(cil(0.72, 0.82, 0.42, 26), '#dcc58e', x, SUOLO + 0.21, z).metti(cil(0.6, 0.62, 0.1, 26), '#d8434f', x, SUOLO + 0.46, z);
    VIVO.add(S.gruppo(mat, ink));

    // personaggi
    const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.34 : 0.62, a = Math.PI / 2 + i * Math.PI / 5; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const stella = new Pezzi().metti(new THREE.ExtrudeGeometry(st, { depth: 0.12, bevelSize: 0.09, bevelThickness: 0.09, bevelSegments: 3 }), '#f0bb3c', 0, 0.68, -0.06).occhi(0, 0.76, 0.17, 1).metti(new THREE.TorusGeometry(0.1, 0.022, 6, 12, Math.PI), INK, 0, 0.58, 0.17, { r: [0, 0, Math.PI], c: 0 }).gruppo(mat, ink);
    const bomba = new Pezzi().metti(palla(0.52), '#4d4a72', 0, 0.55, 0).metti(cil(0.16, 0.18, 0.16), '#8f8aa8', 0, 1.08, 0).metti(cil(0.035, 0.035, 0.3, 8), '#e3cf9d', 0.05, 1.28, 0, { r: [0, 0, -0.35] }).occhi(0, 0.66, 0.46, 1.15).metti(cil(0.12, 0.14, 0.12), '#d8434f', -0.24, 0.05, 0.12).metti(cil(0.12, 0.14, 0.12), '#d8434f', 0.24, 0.05, 0.12).gruppo(mat, ink);
    const scin = new Pezzi().metti(new THREE.OctahedronGeometry(0.11), '#f3c04a', 0, 0, 0, { c: 0.03 }).gruppo(mat, ink); scin.position.set(0.11, 1.45, 0); bomba.add(scin);
    stella.position.set(-5.75, SUOLO + 0.5, 0.9); stella.rotation.y = 0.4; bomba.position.set(5.75, SUOLO + 0.5, -0.1); bomba.rotation.y = -0.4; VIVO.add(stella, bomba);
    // regali che galleggiano nel fossato
    const barche = [[-2.4, 4.25, 0.7, 0], [2.7, 4.3, 0.75, 1], [0.6, -4.35, 0.75, 0], [-5.3, -2.6, 0.8, 1], [5.35, 2.3, 0.8, 0]].map(([x, z, k, v]) => { const g = regalo(...v ? ['#3f8a62', '#ece0c4'] : ['#c23a48', '#ece0c4']).gruppo(mat, ink); g.position.set(x, SUOLO, z); g.scale.setScalar(k); VIVO.add(g); return g; });
    // nuvole: una forma sola ripetuta
    const nv = new Pezzi(); for (const [x, y, r] of [[0, 0, 0.5], [-0.55, -0.1, 0.36], [0.55, -0.1, 0.38], [-0.25, 0.2, 0.36], [0.28, 0.18, 0.34], [0.95, -0.2, 0.22], [-0.92, -0.2, 0.22]]) nv.metti(palla(r, 1), '#dfe9ee', x, y, 0); const nuv = nv.gruppo(mat, ink);
    const NN = [[-7, 1.5, -8.6, 1.1, 0.16], [2, 1.9, -9.4, 1.4, 0.11], [8, 1.3, -8.3, 0.9, 0.2], [-3, 0.4, 6.9, 0.8, 0.13], [6, 0.3, 7.4, 1, 0.1]], M = new THREE.Object3D(), inst = nuv.children.map(m => { const i = new THREE.InstancedMesh(m.geometry, m.material, NN.length); i.frustumCulled = false; VIVO.add(i); return i; });
    // stelline e bolle: ognuna un solo disegno
    const figura = f => { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = INK; g.translate(48, 48); f(g); const t = new THREE.CanvasTexture(c); butta.push(t); return t; };
    const PV = 'attribute vec4 seme; uniform float T, H, taglia; varying float a, r; void main(){ float f = fract(T / (6. + seme.w * 5.) + seme.w * 7.); vec3 p = seme.xyz; p.y += f * 3.4; p.x += sin(T * .9 + seme.w * 40.) * .3; a = smoothstep(0., .1, f) * smoothstep(1., .85, f); if (abs(p.x) < 4.1 && abs(p.z) < 3.2) a = 0.; r = sin(T * 1.5 + seme.w * 30.) * .5; vec4 m = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = taglia * (.6 + seme.w * .7) * a * H * .5 * projectionMatrix[1][1] / -m.z; }';
    const PF = 'uniform sampler2D t; varying float a, r; void main(){ if (a < .02) discard; vec2 q = gl_PointCoord - .5; q = mat2(cos(r), -sin(r), sin(r), cos(r)) * q + .5; vec4 c = texture2D(t, q); if (c.a < .05) discard; gl_FragColor = c; }';
    const sciame = (tex, N, taglia) => { const s = new Float32Array(N * 4); for (let i = 0; i < N; i++) { let x, z; do { x = (rnd() - 0.5) * 17; z = (rnd() - 0.5) * 14; } while (Math.abs(x) < 4.6 && Math.abs(z) < 3.6); s.set([x, SUOLO, z, rnd()], i * 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('seme', new THREE.BufferAttribute(s, 4)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { T: T0, H: H0, taglia: { value: taglia }, t: { value: tex } }, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 3; VIVO.add(m); punti.push([g, N]); };
    sciame(figura(g => { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 19 : 38, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = '#f0c040'; g.fill(); g.stroke(); }), leggero ? 16 : 30, 0.34);
    sciame(figura(g => { g.beginPath(); g.arc(0, 0, 36, 0, 7); g.fillStyle = 'rgba(150,215,235,.45)'; g.fill(); g.lineWidth = 6; g.stroke(); g.beginPath(); g.arc(-6, -6, 20, 3.3, 4.6); g.strokeStyle = '#f4fbfd'; g.lineWidth = 7; g.lineCap = 'round'; g.stroke(); }), leggero ? 12 : 24, 0.3);
    /* salto da cartone: si schiaccia a terra, si allunga in aria */
    const salto = (o, T, y0) => { const f = (T * 0.8) % 1, y = Math.max(0, Math.sin(f * Math.PI * 1.35)) * 0.5, giu = f > 0.74 ? Math.sin((f - 0.74) / 0.26 * Math.PI) : 0, k = 1 + y * 0.28 - giu * 0.26; o.position.y = y0 + y; o.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); o.rotation.z = Math.sin(T * 2.5) * 0.06; };
    anima = T => {
      salto(stella, T, SUOLO + 0.5); salto(bomba, T + 0.6, SUOLO + 0.5); scin.scale.setScalar(1 + Math.sin(T * 17) * 0.35); scin.rotation.set(T * 5, T * 7, 0);
      barche.forEach((g, i) => { g.position.y = SUOLO - 0.14 + Math.sin(T * 1.7 + i * 2) * 0.06; g.rotation.set(Math.sin(T * 1.3 + i) * 0.09, i * 1.3 + T * 0.12, Math.cos(T * 1.5 + i * 3) * 0.09); });
      NN.forEach(([x, y, z, s, v], i) => { M.position.set((x + T * v + 13 + 2600) % 26 - 13, y + Math.sin(T * 0.6 + i) * 0.1, z); M.scale.setScalar(s); M.updateMatrix(); inst.forEach(q => q.setMatrixAt(i, M.matrix)); }); inst.forEach(q => { q.instanceMatrix.needsUpdate = true; });
    };
  }
  return { group: G,
    anim(T, H, k) { const on = !!anima && k > 0; VIVO.visible = on; T0.value = on ? T : 3; H0.value = H; if (on) { for (const [g, n] of punti) g.setDrawRange(0, Math.round(n * k)); anima(T); } },
    dispose() { G.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); butta.forEach(t => t.dispose()); } };
}

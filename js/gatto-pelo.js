/* ============================================================
   Duelist Lab 3D · PELO E TESTA DEL GATTO (li usa tempio-gatto.js)
   - peloMat: pelo vero a strati. La stessa pelle è disegnata più volte, ogni volta un po' più in fuori; in ogni strato restano
     solo i puntini dei peli, sempre più sottili verso la punta e pettinati nel verso giusto
   - testaGeo: testa scolpita unendo forme morbide (cranio, guance, muso, mento, orbite) e trasformata in superficie all'avvio
   - orecchio: padiglione cavo, rosato e scuro dentro
   ============================================================ */
const T = window.THREE;
const { abs, min, max, sqrt, cos, sin, PI, pow, atan2, acos } = Math, lim = (v, a, b) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k, sfuma = (a, b, v) => { const k = lim((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

/* attributi della pelle: filo = (cos, sin attorno, posizione per il lungo in file di peli, peli per giro) · verso = dove va il pelo · cute = (lunghezza del pelo, 0 pelo nero … 1 pelle rosata) */
export function peloGeo(geo, strati) {
  const g = new T.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  g.setAttribute('strato', new T.InstancedBufferAttribute(new Float32Array(strati).map((_, i) => i / max(1, strati - 1)), 1)); g.instanceCount = strati; return g;
}
export function peloMat(luce, grande, lato = T.FrontSide) {
  const m = new T.MeshStandardMaterial({ color: '#0a0908', roughness: 0.8, metalness: 0, side: lato });
  m.onBeforeCompile = q => {
    q.uniforms.orlo = { value: luce }; q.uniforms.chiaro = { value: grande ? 0.5 : 0.42 }; q.uniforms.contorno = { value: grande ? 0.24 : 0.03 };
    q.vertexShader = 'attribute vec4 filo;attribute vec3 verso;attribute vec2 cute;attribute float strato;varying vec4 vFilo;varying vec2 vCute;varying float vStr;varying vec3 vVerso;\n' + q.vertexShader.replace('#include <begin_vertex>', `
      vFilo=filo;vCute=cute;vStr=strato;vVerso=normalize(normalMatrix*verso);
      vec3 transformed=position+(normal*strato*.75+verso*strato*strato*.95)*cute.x;`);
    q.fragmentShader = `uniform vec3 orlo;uniform float chiaro,contorno;varying vec4 vFilo;varying vec2 vCute;varying float vStr;varying vec3 vVerso;
      float caso(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n` + q.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      vec2 fg=vec2((atan(vFilo.y,vFilo.x)/6.2831853+.5)*vFilo.w,vFilo.z);vec2 ce=vec2(mod(floor(fg.x),max(1.,floor(vFilo.w+.5))),floor(fg.y));
      float ca=caso(ce),cb=caso(ce+17.3);
      if(vStr>.001){if(vCute.x<.0004)discard;vec2 d=fract(fg)-.5-(vec2(ca,cb)-.5)*.5;float alto=.45+.55*cb;if(vStr>alto||length(d*vec2(1.,.62))>.52*(1.-vStr/alto*.8))discard;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb*=mix(.28,1.25,vStr)*(.7+.6*ca);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.034,.017,.016),vCute.y*(1.-vStr));`)
      .replace('#include <output_fragment>', `
      vec3 oV=normalize(vViewPosition);float bordo=1.-clamp(abs(dot(oV,normal)),0.,1.);
      float seta=sqrt(max(0.,1.-pow(dot(normalize(vVerso),normalize(oV+vec3(0.,.9,.25))),2.)));   // riflesso lungo il pelo, come sulla seta
      float pieno=vCute.x<.0004?0.:1.;
      // candele: luce calda di lato e dall'alto, così muscoli e muso si leggono anche nel buio della stanza
      vec3 nP=normalize(normal);float cand=pow(clamp(dot(nP,normalize(vec3(.75,.5,.3)))*.7+.3,0.,1.),4.),front=clamp(dot(nP,normalize(vec3(-.35,.35,.85))),0.,1.);
      outgoingLight+=orlo*(.35+.65*vStr)*(.6+.7*ca)*(.03*cand+.0035*front)*(1.+2.*vCute.y);
      outgoingLight+=orlo*pieno*(.05*pow(bordo,2.6)*(.35+.65*vStr)+.016*pow(seta,14.)*(.3+vStr)*(.6+.8*cb));
      outgoingLight*=mix(chiaro,.8,vCute.y);   // resta un gatto nero
      outgoingLight+=orlo*pieno*contorno*(.25+.75*vStr)*pow(bordo,2.5)*(cand+.12);   // contorno acceso dalla candela
      #include <output_fragment>`);
  };
  return m;
}

/* ---- testa: forme morbide unite (coordinate in metri: x avanti, y su, z di lato) ---- */
export const OCCHIO = { x: 0.0365, y: 0.0085, z: 0.0238, r: 0.0128, fuori: 0.4 };   // centro, raggio e quanto guarda in fuori
const el = (x, y, z, a, b, c) => (p, q, r) => { const u = (p - x) / a, v = (q - y) / b, w = (r - z) / c, k = sqrt(u * u + v * v + w * w); if (k < 1e-4) return -min(a, b, c); const g = sqrt(u * u / a / a + v * v / b / b + w * w / c / c); return k * (k - 1) / g; };
const PEZZI = [   // [forma, morbidezza dell'unione]
  [el(-0.006, 0.009, 0, 0.05, 0.043, 0.045), 0], [el(0.02, 0.022, 0, 0.026, 0.021, 0.03), 0.012], [el(0.036, 0.007, 0, 0.03, 0.0165, 0.0125), 0.012],
  [el(0.004, -0.013, 0.027, 0.03, 0.026, 0.021), 0.014], [el(0.018, -0.024, 0, 0.034, 0.017, 0.025), 0.014], [el(0.0465, -0.0155, 0.0098, 0.0165, 0.0118, 0.0125), 0.007],
  [el(0.0435, -0.0285, 0, 0.0145, 0.0075, 0.0105), 0.005], [el(0.0585, -0.0045, 0, 0.0085, 0.0062, 0.0078), 0.005], [el(-0.036, -0.026, 0, 0.034, 0.04, 0.034), 0.02], [el(0.0325, 0.021, 0.021, 0.013, 0.006, 0.014), 0.008]];
function forma(x, y, z) {
  z = abs(z); let d = PEZZI[0][0](x, y, z);
  for (let i = 1; i < PEZZI.length; i++) { const [f, k] = PEZZI[i], e = f(x, y, z), h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * 0.25; }
  const o = OCCHIO, s = sqrt((x - o.x - 0.0025) ** 2 + (y - o.y) ** 2 + (z - o.z - 0.001) ** 2) - o.r * 0.97, h = max(0.004 - abs(-s - d), 0) / 0.004; d = max(d, -s) + h * h * 0.001;   // orbita
  const b = sqrt((x - 0.056) ** 2 * 0.12 + (y + 0.0225 + z * 0.22) ** 2) - 0.0011; if (x > 0.03 && z < 0.017) d = max(d, -b);   // taglio della bocca
  return d;
}
let pronta = null;
export function testaGeo() {
  if (pronta) return pronta;
  const A = [-0.074, -0.07, -0.056], s = 0.0029, nx = 52, ny = 45, nz = 40, F = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[at(i, j, k)] = forma(A[0] + i * s, A[1] + j * s, A[2] + k * s);
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], ind = [];
  const grad = p => { const e = 0.0006, f = forma; const n = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)], l = Math.hypot(...n) || 1; return n.map(v => v / l); };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {   // un punto per ogni cubetto attraversato dalla superficie
    let n = 0, c = [0, 0, 0];
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) { const p = [a & 1, a >> 1 & 1, a >> 2], q = [(a | b) & 1, (a | b) >> 1 & 1, (a | b) >> 2], u = F[at(i + p[0], j + p[1], k + p[2])], v = F[at(i + q[0], j + q[1], k + q[2])]; if (u < 0 !== v < 0) { const t = u / (u - v); for (let w = 0; w < 3; w++) c[w] += mix(p[w], q[w], t); n++; } }
    if (!n) continue;
    const p = [A[0] + (i + c[0] / n) * s, A[1] + (j + c[1] / n) * s, A[2] + (k + c[2] / n) * s];
    for (let r = 0; r < 2; r++) { const g = grad(p), d = lim(forma(...p), -s, s) * 0.8; for (let w = 0; w < 3; w++) p[w] -= g[w] * d; }
    id[at(i, j, k)] = P.length / 3; P.push(...p);
  }
  const D = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) for (let w = 0; w < 3; w++) {   // un quadrato per ogni spigolo attraversato
    const o = at(i, j, k), u = F[o] < 0; if (u === F[o + D[w]] < 0) continue;
    const b = D[(w + 1) % 3], c = D[(w + 2) % 3], q = [id[o], id[o - b], id[o - b - c], id[o - c]]; if (q.includes(-1)) continue;
    u ? ind.push(q[0], q[1], q[2], q[0], q[2], q[3]) : ind.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  const n = P.length / 3, nor = new Float32Array(n * 3), filo = new Float32Array(n * 4), verso = new Float32Array(n * 3), cute = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], g = grad([x, y, z]); nor.set(g, i * 3);
    const cx = x + 0.004, cy = y + 0.002, r = sqrt(cx * cx + cy * cy + z * z), gi = 190; filo.set([cy, z, acos(lim(cx / r, -1, 1)) * gi / 6.2 * 1.05, gi], i * 4);
    let v = [-1, y > 0 ? 0.15 : -0.25, z * 9]; const k = v[0] * g[0] + v[1] * g[1] + v[2] * g[2]; v = v.map((a, w) => a - g[w] * k); const l = Math.hypot(...v) || 1; verso.set(v.map(a => a / l), i * 3);   // dal naso verso la nuca
    const o = OCCHIO, oc = sqrt((x - o.x) ** 2 + (y - o.y) ** 2 + (abs(z) - o.z) ** 2), naso = sqrt((x - 0.0655) ** 2 + ((y + 0.0035) * 1.15) ** 2 + z * z);
    const nudo = 1 - sfuma(0.0058, 0.0078, naso), dietro = sfuma(0.045, -0.03, x);
    cute.set([(1 - nudo) * sfuma(0.0148, 0.02, oc) * mix(0.0016, 0.0075, dietro) + 0.0003, nudo], i * 2);
  }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('filo', new T.BufferAttribute(filo, 4)); geo.setAttribute('verso', new T.BufferAttribute(verso, 3)); geo.setAttribute('cute', new T.BufferAttribute(cute, 2)); geo.setIndex(ind);
  return pronta = geo;
}
/* orecchio: foglia curva e cava (s = 1 sinistro, -1 destro); dentro = la faccia interna */
export function orecchio(s, dentro) {
  const U = 12, V = 14, P = [], filo = [], verso = [], cute = [], ind = [], h = 0.056;
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const v = j / V, u = i / U * 2 - 1, la = 0.0265 * pow(1 - v, 0.72) * (1 + 0.16 * sin(v * PI)) + 0.0006, giro = u * mix(1.45, 0.9, v), q = dentro ? 0.88 : 1;
    P.push(-cos(giro) * la * 0.72 * q + (dentro ? 0.0012 : 0) + 0.006 - v * 0.006, v * h * (dentro ? 0.965 : 1), (sin(giro) * la / sin(mix(1.45, 0.9, v)) * q + v * v * 0.006) * s);
    filo.push(cos(u * 1.2), sin(u * 1.2), v * 17, 70); verso.push(0, 1, 0);
    const orlo = abs(u) > 0.75 ? 1 : 0; cute.push(dentro ? 0.0002 + (1 - v) * sfuma(0.5, 1, abs(u)) * 0.012 : 0.0022, dentro ? 0.75 * (1 - pow(abs(u), 3)) * (1 - v * 0.5) : 0);
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + 1, c = a + U + 1, d = c + 1; (s > 0) === !dentro ? ind.push(a, c, b, b, c, d) : ind.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('filo', new T.Float32BufferAttribute(filo, 4)); g.setAttribute('verso', new T.Float32BufferAttribute(verso, 3)); g.setAttribute('cute', new T.Float32BufferAttribute(cute, 2)); g.setIndex(ind); g.computeVertexNormals(); return g;
}
/* baffi: sottili, curvi, tre file per lato più due sopra gli occhi */
export function baffi() {
  const P = []; const pelo = (a, b, c) => { const N = 7; let q = a; for (let i = 1; i <= N; i++) { const t = i / N, p = [0, 1, 2].map(w => (1 - t) * (1 - t) * a[w] + 2 * t * (1 - t) * b[w] + t * t * c[w]); P.push(...q, ...p); q = p; } };
  for (const s of [-1, 1]) {
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const x = 0.055 - i * 0.0045, y = -0.0115 - r * 0.0035, z = 0.0165 + i * 0.0018, l = 0.045 + i * 0.008 - r * 0.004; pelo([x, y, z * s], [x + 0.004, y + 0.006 - r * 0.004, (z + l * 0.55) * s], [x - 0.014 - i * 0.004, y - 0.004 - r * 0.009 + (i % 2) * 0.004, (z + l) * s]); }
    for (let i = 0; i < 2; i++) pelo([0.04, 0.026, (0.019 + i * 0.004) * s], [0.048, 0.044, (0.026 + i * 0.006) * s], [0.036, 0.062 - i * 0.004, (0.036 + i * 0.01) * s]);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); return g;
}

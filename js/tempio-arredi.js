/* ============================================================
   Duelist Lab 3D · ARREDI DEL TEMPIO (li chiama tempio3d.js)
   - Teschio: modello di un cranio vero, con pelle d'osso antico (pori, macchie, crepe, suture) e ombre nelle cavità
   - Oggetti della stanza delle Impostazioni: ossa, vasi canopi, catene, macerie, monete, papiri
   ============================================================ */
const T = window.THREE;
const { abs, min, max, sin, cos, PI, sqrt } = Math, hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c);   // molto più svelto di Math.hypot
let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const grumo = (x, y, z) => sin(x * 3.1 + sin(y * 2.3)) * sin(y * 3.7 + sin(z * 2.9)) * sin(z * 3.3 + sin(x * 2.7));   // rumore morbido

/* ---- teschio: cranio umano vero (assets/modelli/teschio.bin, dal modello CC0 «Skull» di Vladimir Petkovic, Khronos glTF Sample Assets),
   alleggerito a 13.000 triangoli. File: n punti e n indici (uint32), posizioni (int16), indici (uint16), normali (int8), ombra nelle cavità (uint8 × 2) ---- */
const dati = {};
/* riempie la geometria quando il file è arrivato: larghezza ~0.29, base a y 0, faccia verso +z */
export const teschioGeo = pronto => modello('teschio', 1.42 * 0.26, pronto);
/* testa di Anubi dei vasi canopi (assets/modelli/anubi.bin, scolpita da tools/anubi.py): base a y 0, muso verso +z */
export const anubiGeo = pronto => modello('anubi', 0.45, pronto);
function modello(nome, scala, pronto) {
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3)); geo.setAttribute('ombra', new T.BufferAttribute(new Uint8Array(6), 2, true)); geo.setDrawRange(0, 0);
  dati[nome] = dati[nome] || fetch(new URL(`../assets/modelli/${nome}.bin`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(() => { dati[nome] = null; });
  dati[nome].then(b => {
    if (!b) return;
    const [n, m] = new Uint32Array(b, 0, 2), p = new Int16Array(b, 8, n * 3), a = 8 + n * 6, P = new Float32Array(n * 3), N = new Float32Array(n * 3), q = new Int8Array(b, a + m * 2, n * 3), K = scala / 32767;
    for (let i = 0; i < n * 3; i++) { P[i] = p[i] * K; N[i] = q[i] / 127; }
    geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(N, 3)); geo.setAttribute('ombra', new T.BufferAttribute(new Uint8Array(b, a + m * 2 + n * 3, n * 2), 2, true));
    geo.setIndex(new T.BufferAttribute(new Uint16Array(b, a, m), 1)); geo.setDrawRange(0, Infinity); geo.computeBoundingSphere(); pronto();
  });
  return geo;
}
/* grana dell'osso, senza bordi (si ripete): rosso = rilievo fine e pori, verde = macchie, blu = crepe */
export function teschioTex(tela) {
  const t = tela(512, 512, (g, w) => {
    sd = 23; g.fillStyle = 'rgb(150,120,255)'; g.fillRect(0, 0, w, w); const giro = f => { for (const x of [-w, 0, w]) for (const y of [-w, 0, w]) { g.save(); g.translate(x, y); f(); g.restore(); } };
    const mac = (n, r0, r1, c) => { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * w, r = r0 + rnd() * r1, k = c(); giro(() => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${k})`); q.addColorStop(1, `rgba(${k.replace(/[^,]+$/, '0')})`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }); } };
    g.globalCompositeOperation = 'source-over';
    mac(90, 30, 90, () => `150,${rnd() < 0.5 ? 10 : 240},255,${(0.15 + rnd() * 0.3).toFixed(2)}`); mac(260, 5, 22, () => `${rnd() < 0.5 ? 120 : 176},${rnd() < 0.6 ? 20 : 220},255,${(0.1 + rnd() * 0.3).toFixed(2)}`);
    mac(1500, 1.2, 2.6, () => `40,60,255,${(0.25 + rnd() * 0.6).toFixed(2)}`); mac(2600, 1, 3, () => `${rnd() < 0.5 ? 110 : 200},125,255,${(0.15 + rnd() * 0.25).toFixed(2)}`);   // pori e granelli
    g.globalCompositeOperation = 'multiply'; g.lineCap = 'round';
    const crepa = (x, y, a, n, lw) => { const L = [[x, y]]; for (let i = 0; i < n; i++) { a += (rnd() - 0.5) * 1.1; x += cos(a) * 9; y += sin(a) * 9; L.push([x, y]); if (n > 8 && rnd() < 0.16) crepa(x, y, a + (rnd() < 0.5 ? 1 : -1) * 0.9, 5, lw * 0.6); } giro(() => { for (let i = 1; i < L.length; i++) { g.strokeStyle = 'rgb(120,170,30)'; g.lineWidth = lw * (1 - i / L.length * 0.75); g.beginPath(); g.moveTo(...L[i - 1]); g.lineTo(...L[i]); g.stroke(); } }); };
    for (let i = 0; i < 6; i++) crepa(rnd() * w, rnd() * w, rnd() * 6.3, 16 + rnd() * 14, 2.2);
  });
  t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.LinearEncoding; t.anisotropy = 4; return t;
}
/* Anubi: pelle di basalto lucido, occhi d'oro con pupilla e trucco egizio, copricapo a righe d'oro e lapislazzuli, ombre nelle cavità.
   Tutto disegnato sulla forma (coordinate del modello), quindi i bordi restano netti anche da vicino */
export function anubiMat(std) {
  const m = std('#fff', { roughness: 0.34, metalness: 0 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 ombra;varying vec3 vO;varying vec2 vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;vA=ombra;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying vec2 vA;float gO,gS;float sg(float a,float b,float x){return smoothstep(a,b,x);}')
      .replace('#include <color_fragment>', `
float gx=abs(vO.x),gA=fwidth(vO.y)*1.2+.0004;
float a1=(length(vec2(vO.x/.058,(vO.y-.186)/.07))-1.)*.058,a2=max(gx-.024-.1*max(0.,.1-vO.y),vO.y-.17),ah=clamp(.5+.5*(a2-a1)/.03,0.,1.);
float ap=mix(a2,a1,ah)-.03*ah*(1.-ah);                                         // distanza dal bordo dell'apertura (la stessa di tools/anubi.py)
float st=vO.y>.236?sg(.45,.55,vA.y):max(sg(-.002,-.002+gA,ap),1.-step(.0,vO.z));
float ri=sin((vO.y-.0065)*241.66);                                             // righe del copricapo: seguono i rilievi del modello
float or=st*max(sg(-1.,1.,(ri-.1)/max(.12,fwidth(ri)*.9)),step(.0,vO.z)*(1.-sg(.006,.006+gA,ap)));
vec2 e=vec2(gx-.0375,vO.y-.2195-(gx-.0375)*.22);float fr=(1.-st)*step(.03,vO.z)*step(.012,gx);
float al=abs(e.y)/max(.0001,.0072*(1.-pow(abs(e.x)/.0155,2.)))+step(.0155,abs(e.x))*9.;   // mandorla
float iride=(1.-sg(.0034,.0034+gA,length(e+vec2(.001,0.))));
float coda=(1.-sg(.0011,.0011+gA,abs(vO.y-.2175-(gx-.05)*.12)))*step(.05,gx)*step(gx,.068);  // riga del trucco
float sop=(1.-sg(.0011,.0011+gA,abs(vO.y-.2355+pow((gx-.036)*9.,2.)*.06)))*step(.018,gx)*step(gx,.056);
float oc=fr*(1.-sg(.95,1.1,al)),tr=fr*max(max(coda,sop),(1.-sg(1.35,1.6,al)));
float cavo=(1.-st)*step(.262,vO.y)*(1.-vA.x);                                   // dentro le orecchie
gO=max(or,max(oc*(1.-iride),tr*(1.-oc)));gS=st;
vec3 co=mix(vec3(.016,.015,.018),vec3(.012,.035,.13),st);co=mix(co,vec3(.05,.022,.012),sg(.12,.5,cavo));co=mix(co,vec3(.86,.5,.12),gO);co=mix(co,vec3(.004),oc*iride);
diffuseColor.rgb*=co*mix(.35,1.,vA.x);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.34,.55,gS),.3,gO);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=gO*.75;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat bo=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.5)*(1.-gO)*vA.x;totalEmissiveRadiance+=vec3(.9,.45,.08)*gO*(.1+.35*oc)+vec3(.20,.115,.045)*bo;   // filo di luce sui bordi: il muso nero si stacca dal fondo');
  };
  m.extensions = { derivatives: true };
  return m;
}
/* osso antico: la grana arriva dai tre lati (così non si stira mai), sporco scuro nelle cavità, suture del cranio, denti più chiari e lucidi.
   Ogni teschio ha macchie sue (dipende da dove sta) */
export function teschioMat(std, tex) {
  const m = std('#fff', { roughness: 0.62 });
  m.onBeforeCompile = s => {
    s.uniforms.tO = { value: tex };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 ombra;varying vec3 vO,vNO;varying float vA,vS;').replace('#include <begin_vertex>', `#include <begin_vertex>
vO=position/1.42;vNO=normal;vA=ombra.x;
#ifdef USE_INSTANCING
vS=fract(instanceMatrix[3].x*3.17+instanceMatrix[3].z*1.93+instanceMatrix[3].y*.71);
#else
vS=.3;
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tO;varying vec3 vO,vNO;varying float vA,vS;float oH,oD;
vec3 tri(vec3 p,vec3 n){return texture2D(tO,p.zy).rgb*n.x+texture2D(tO,p.xz).rgb*n.y+texture2D(tO,p.xy).rgb*n.z;}`)
      .replace('#include <color_fragment>', `
vec3 oN=pow(abs(normalize(vNO)),vec3(4.));oN/=oN.x+oN.y+oN.z;vec3 oS=vec3(vS,vS*1.7,vS*2.3);
vec3 a=tri(vO*7.+oS,oN),b=tri(vO*19.+oS.zxy,oN),c=tri(vO*2.6+oS.yzx,oN);
oD=smoothstep(.06,.075,vO.z)*smoothstep(.044,.05,vO.y)*(1.-smoothstep(.066,.073,vO.y));
float z=(b.r-.5)*.02+(a.g-.5)*.012,zz=abs(fract((vO.x+a.g*.01)*95.)-.5)*.007,co=abs(vO.z-.012-abs(vO.x)*.25+z+zz),sa=abs(vO.x+z*.6+abs(fract(vO.z*95.)-.5)*.007);
float su=max((1.-smoothstep(.0004,.0014,co))*smoothstep(.165,.185,vO.y),(1.-smoothstep(.0004,.0014,sa))*step(vO.z,.012)*smoothstep(.16,.18,vO.y))*.8;
float cr=(1.-smoothstep(.35,.8,a.b))*(1.-oD)*.9,sp=vA*vA*(3.-2.*vA),ma=c.g*.6+a.g*.4;
vec3 q=mix(vec3(.16,.088,.034),vec3(.40,.285,.15),smoothstep(.22,.62,ma));q=mix(q,vec3(.52,.40,.235),smoothstep(.5,.85,ma)*.6);
q=mix(q,mix(vec3(.38,.27,.12),vec3(.56,.46,.28),smoothstep(.35,.6,a.g)),oD);
q*=.72+.56*b.r;q=mix(q,vec3(.075,.042,.02),max(cr,su)*.85);
q=mix(vec3(.012,.006,.003),q,smoothstep(.1,.9,sp+(a.g-.5)*.22));
diffuseColor.rgb*=q;oH=(b.r*.55+a.r*.45)*(1.-oD*.7)-max(cr,su)*.7;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor+(.5-oH)*.35,.3,oD);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),r1=cross(Y,normal),r2=cross(normal,X);float dt=dot(X,r1);vec2 dh=vec2(dFdx(oH),dFdy(oH))*.0032;normal=normalize(abs(dt)*normal-sign(dt)*(dh.x*r1+dh.y*r2));}`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directDiffuse*=mix(.25,1.,vA);reflectedLight.directSpecular*=vA*vA;reflectedLight.indirectDiffuse*=vA;reflectedLight.indirectSpecular*=vA*vA;');
  };
  return m;
}

/* ---- arredi della stanza degli ingranaggi. H = attrezzi di tempio3d.js ---- */
export function arredi(g, { tela, TX, std, box, add, cil, tornio, schiera, teschi, candele, alone, K, pietra, P, a, anim, env, ridisegna }) {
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
  const mOsso = teschioMat(std, TX.osso); osso.setAttribute('ombra', new T.BufferAttribute(new Uint8Array(ap.count * 2).map((_, i) => i % 2 ? 0 : 225), 2, true));   // stessa pelle dei teschi
  semina(osso, mOsso, [[-0.6, F + 0.04, 1.4, 1, PI / 2, 0, 1.1], [-1.2, F + 0.04, 1.42, 1.05, PI / 2, 0, -0.9], [-0.98, F + 0.09, 1.38, 0.95, PI / 2 - 0.12, 0, 0.5], [0.78, F + 0.04, 1.3, 1, PI / 2, 0, -1.2], [1.14, F + 0.04, 1.44, 1.05, PI / 2, 0, 0.8], [0.98, F + 0.1, 1.38, 0.9, PI / 2 + 0.1, 0, -0.3], [-0.62, S + 0.04, 0.5, 0.8, PI / 2, 0, 1.3], [0.7, S + 0.04, 0.5, 0.8, PI / 2, 0, -1.4]]);

  // vasi canopi: corpo d'alabastro coi geroglifici, coperchio con la testa di Anubi
  TX.vaso = tela(512, 512, (c, w, h) => { sd = 61; const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#c2ab7e'); q.addColorStop(1, '#8a7148'); c.fillStyle = q; c.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { c.strokeStyle = `rgba(${i % 2 ? '255,240,205' : '92,62,30'},${0.08 + rnd() * 0.16})`; c.lineWidth = 2 + rnd() * 9; let y = rnd() * h; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += 32) c.lineTo(x, y + sin(x * 0.0123 * (1 + i % 2)) * 14); c.stroke(); }
    c.strokeStyle = 'rgba(46,26,10,.85)'; c.lineWidth = 4; for (const y of [120, 132, 380, 392]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.font = '64px serif'; for (let k = 0; k < 8; k++) { const x = 32 + k * 64; c.strokeRect(x - 22, 146, 44, 220); for (let r = 0; r < 4; r++) { const y = 172 + r * 54, f = (k * 3 + r * 5) % 5; c.beginPath(); if (f === 0) c.arc(x, y, 12, 0, 7); else if (f === 1) { c.moveTo(x - 14, y + 12); c.lineTo(x, y - 14); c.lineTo(x + 14, y + 12); c.closePath(); } else if (f === 2) for (const v of [-9, 0, 9]) { c.moveTo(x - 14, y + v); c.lineTo(x - 5, y + v - 5); c.lineTo(x + 5, y + v + 3); c.lineTo(x + 14, y + v - 3); } else if (f === 3) { c.ellipse(x, y - 8, 6, 9, 0, 0, 7); c.moveTo(x, y + 1); c.lineTo(x, y + 17); c.moveTo(x - 10, y + 5); c.lineTo(x + 10, y + 5); } else { c.moveTo(x - 15, y); c.quadraticCurveTo(x, y - 15, x + 15, y); c.quadraticCurveTo(x, y + 12, x - 15, y); c.moveTo(x + 4, y); c.arc(x, y, 4, 0, 7); } c.stroke(); } } });
  const mVaso = std('#b8ab90', { map: TX.vaso, bumpMap: TX.vaso, bumpScale: 0.006, roughness: 0.42 }), corpo = new T.LatheGeometry([[0.0001, 0], [0.12, 0], [0.135, 0.02], [0.17, 0.16], [0.19, 0.3], [0.18, 0.4], [0.135, 0.46], [0.13, 0.48], [0.0001, 0.48]].map(v => new T.Vector2(...v)), 36);
  const testa = anubiGeo(ridisegna), mTesta = anubiMat(std);
  const VA = [[-1.42, S, 0.0, 1.15, 0.95], [1.42, S, 0.0, 1.15, -0.95], [0.86, F, 0.98, 0.85, -0.8]]; ombre(VA.map(([x, y, z, s]) => [x, y, z, 0.6 * s])); schiera(g, corpo, mVaso, VA);
  for (const [x, y, z, s, ry] of VA) { const v = new T.Group(); v.position.set(x, y + 0.48 * s, z); v.scale.setScalar(s); v.rotation.y = ry; g.add(v);
    add(v, new T.TorusGeometry(0.128, 0.014, 8, 32), oro, 0, 0.005, 0, [PI / 2, 0, 0]);
    add(v, testa, mTesta).frustumCulled = false; }

  // catene con lanterne di ferro, dondolano appena
  const anello = new T.TorusGeometry(0.03, 0.009, 7, 14); anello.scale(0.72, 1.25, 1);
  for (const v of [-1, 1]) { const c = new T.Group(), n = 14, L = 0.058 * n; c.position.set(v * 1.42, 3.42, 0.12); g.add(c);
    const q = new T.InstancedMesh(anello, ferro, n); for (let i = 0; i < n; i++) { O.position.set(0, -i * 0.058, 0); O.rotation.set(0, i % 2 * PI / 2, 0); O.scale.setScalar(1); O.updateMatrix(); q.setMatrixAt(i, O.matrix); } q.frustumCulled = false; c.add(q);
    const l = new T.Group(); l.position.y = -L; c.add(l); add(l, new T.ConeGeometry(0.13, 0.1, 8, 1, true), ferro, 0, -0.03, 0); cil(l, ferro, 0.115, 0.1, 0.025, 0, -0.36, 0, 8); cil(l, ferro, 0.12, 0.12, 0.018, 0, -0.085, 0, 8); for (let i = 0; i < 8; i++) { const b = i / 8 * PI * 2 + PI / 8; cil(l, ferro, 0.006, 0.006, 0.27, cos(b) * 0.105, -0.22, sin(b) * 0.105, 6); }
    candele(l, [[0, -0.345, 0, 0.12]]); alone(l, P.f1, 1.1, 0, -0.16, 0, 0.35); anim.push(t => { c.rotation.z = sin(t * 0.7 + v) * 0.035; c.rotation.x = sin(t * 0.53 + v * 2) * 0.02; }); }

  // macerie, monete, ruote dentate cadute, papiri
  const sasso = new T.IcosahedronGeometry(0.1, 1), sp = sasso.attributes.position; for (let i = 0; i < sp.count; i++) { const k = 1 + grumo(sp.getX(i) * 22, sp.getY(i) * 22, sp.getZ(i) * 22) * 0.55; sp.setXYZ(i, sp.getX(i) * k * 1.2, sp.getY(i) * k * 0.7, sp.getZ(i) * k); } sasso.computeVertexNormals();
  sd = 5; const MA = []; for (let i = 0; i < 70; i++) { const v = i % 2 ? 1 : -1, q = rnd(); MA.push([v * (0.42 + sqrt(rnd()) * 1.5), F + 0.012, 0.72 + rnd() * 1.1, 0.12 + q * q * q * 0.95, rnd() * 6, rnd() * 6, rnd() * 6]); } semina(sasso, pietra(1.05), MA); ombre(MA.filter(v => v[3] > 0.3).map(v => [v[0], F, v[2], v[3] * 0.36]));
  const MO = []; for (let i = 0; i < 46; i++) { const v = i % 3 ? 1 : -1, b = rnd() * 6.28, r = rnd() * rnd() * 0.5; MO.push([v * 0.5 + cos(b) * r, F + 0.008 + (r < 0.12 ? rnd() * 0.05 : 0), 1.3 + sin(b) * r * 0.7, 1, (rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 0.5]); } semina(new T.CylinderGeometry(0.034, 0.034, 0.008, 18), oro, MO);
  TX.rotolo = tela(256, 64, (c, w, h) => { sd = 9; c.fillStyle = '#b39259'; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(${i % 2 ? '70,44,16' : '240,214,150'},.16)`; c.fillRect(rnd() * w, rnd() * h, 20 + rnd() * 50, 1); } });
  const mRot = std('#c4b48e', { map: TX.rotolo, roughness: 0.9 }); semina(new T.CylinderGeometry(0.045, 0.045, 0.46, 18), mRot, [[0.42, S + 0.05, 0.46, 1, 0, 0.2, PI / 2 - 0.02], [0.4, S + 0.05, 0.34, 0.95, 0, -0.1, PI / 2], [0.42, S + 0.125, 0.4, 0.9, 0, 0.08, PI / 2]]); semina(new T.CylinderGeometry(0.047, 0.047, 0.03, 18), std('#5a1712', { roughness: 0.6 }), [[0.42, S + 0.05, 0.46, 1, 0, 0.2, PI / 2 - 0.02], [0.42, S + 0.125, 0.4, 0.9, 0, 0.08, PI / 2]]);
  return { oro, ferro, semina, ombre };
}

/* ============================================================
   Duelist Lab 3D · TEMA «TEMPIO» (sfondo 3D della home, usato da home3d.js)
   - una sala centrale con 4 porte di pietra e, dietro, 4 stanze: Gioca (tavolo del duello), Deck (due bacheche coi deck appesi),
     Replay (scrigno d'oro), Impostazioni (banco con gli ingranaggi)
   - cambiando scheda si esce dalla stanza, ci si gira nella sala, la porta di pietra si alza e si entra nell'altra
   - cambi veloci di scheda: il cammino in corso si affretta e poi riparte verso l'ultima scelta
   - luce «RTX» (Grafica Alta, o Auto finché il telefono regge): pavimento a specchio, bagliore, ombre; altrimenti resa semplice
   - colori: TEMPIO_COL (5 palette oro, nero e verde), scelti con data-tempio su <html>
   - sul tavolo ci sono i due deck scelti, con copertina e nome: decks({ mine, opp }); toccandone uno pick dà 'mine' o 'opp'
   - Deck: ogni deck è una carta appesa al muro; il posto lo decide la pagina (bottoni trasparenti veri): bacheca(lista, corpo), zoom(id | null)
   - Replay: scrigno con l'occhio del Millennio; scrigno(true | false) lo apre e lo chiude
   makeTempio(renderer, retro, ridisegna) → { decks(d), go(i), pick(ndc, cam), render(cam, rtx, t, dt, par, still), dispose() }   (come stanza3d.js)
   ============================================================ */
const T = window.THREE;
/* pietra, met = metallo, luce = luce calda, amb/ambk = luce d'ambiente, cielo = buio in fondo, f1/f2 = fiamme, acc = luce di ogni scheda,
   lam = luce sui muri delle stanze (se manca è quella della scheda) */
export const TEMPIO_COL = {
  oronero:   { lam: '#fff0dc', pietra: '#232226', met: '#f0b53a', luce: '#ffe2b0', amb: '#4a4038', ambk: 0.3, cielo: '#070503', forza: 0.75, neon: 1.3, tappeto: '#17120a', f1: '#ff9a2e', f2: '#ffe9a8', acc: ['#ffbe2e', '#ffd95e', '#ff9d2a', '#ffcf7a'] },
  smeraldo:  { lam: '#3ddc92', pietra: '#1f2623', met: '#f0b53a', luce: '#ffd584', amb: '#165c3c', ambk: 0.4, cielo: '#020805', forza: 0.65, neon: 1.4, tappeto: '#07170f', f1: '#ff9a2e', f2: '#ffe9a8', acc: ['#ffbe2e', '#24e884', '#ffd05a', '#3fdc8c'] },
  giada:     { lam: '#e6ffd8', pietra: '#143d2b', met: '#e6b24a', luce: '#ffe09a', amb: '#1f6b4a', ambk: 0.36, cielo: '#020a06', forza: 0.7, neon: 1.2, tappeto: '#06170f', f1: '#ffa63a', f2: '#fff0b8', acc: ['#ffcf4a', '#ffd76a', '#ffc23a', '#ffe08a'] },
  sole:      { lam: '#ffe9b0', pietra: '#6e4d17', met: '#ffcb45', luce: '#ffdf8a', amb: '#7a5a18', ambk: 0.3, cielo: '#0c0702', forza: 0.7, neon: 1.2, tappeto: '#1c1204', f1: '#ffa02e', f2: '#fff2b0', acc: ['#ffd23a', '#ffe780', '#ffb52e', '#ffe08a'] },
  serpente:  { pietra: '#1b2420', met: '#2f8f62', luce: '#7dffb4', amb: '#0f4a30', ambk: 0.36, cielo: '#010704', forza: 0.6, neon: 1.4, tappeto: '#04120b', f1: '#1fd870', f2: '#d6ffd0', acc: ['#2bff8a', '#a8ff4a', '#1fe0a0', '#7dffb0'] },
};
const R0 = 6, ALT = 6, DENTRO = 5.5, DUR = 1400;   // raggio della sala, altezza dei muri, dove sta la telecamera, durata del cammino (ms)
const MURO = R0 + 6.5;   // distanza del muro dei deck dal centro della sala
const V = (x, y, z) => new T.Vector3(x, y, z), mix = (a, b, k) => a + (b - a) * k, smooth = k => k * k * (3 - 2 * k);
const dirDi = i => V(Math.sin(i * Math.PI / 2), 0, -Math.cos(i * Math.PI / 2));

/* ---------- luce «RTX»: scena → bagliore a 4 livelli → colori finali; specchio = pavimento riflettente ---------- */
function resa(R) {
  const HF = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
  const rt = o => new T.WebGLRenderTarget(4, 4, { ...HF, ...o });
  const scena = rt({ samples: 4 }), specchio = rt(), livelli = [0, 1, 2, 3].map(() => [rt({ depthBuffer: false }), rt({ depthBuffer: false })]);
  const ps = new T.Scene(), pc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), pq = new T.Mesh(new T.PlaneGeometry(2, 2));
  pq.frustumCulled = false; ps.add(pq);
  const pass = (uniforms, f) => new T.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;' + f });
  const mLuci = pass({ t: { value: null }, s: { value: 0.55 } }, 'uniform sampler2D t;uniform float s;void main(){vec3 c=min(texture2D(t,v).rgb,vec3(6.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(s,s+.6,l),1.);}');
  const mSfoca = pass({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}');
  const mFine = pass({ t: { value: null }, a: { value: null }, b: { value: null }, c: { value: null }, e: { value: null } }, `uniform sampler2D t,a,b,c,e;vec3 f(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 x=texture2D(t,v).rgb+.9*(texture2D(a,v).rgb*.35+texture2D(b,v).rgb*.35+texture2D(c,v).rgb*.4+texture2D(e,v).rgb*.45);vec2 q=v-.5;x*=1.-dot(q,q)*.75;x=f(x*1.35);
x=mix(x*12.92,1.055*pow(max(x,.0001),vec3(.41666))-.055,step(.0031308,x));x+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.012;gl_FragColor=vec4(x,1.);}`);
  const fai = (m, dove) => { pq.material = m; R.setRenderTarget(dove); R.render(ps, pc); };
  const cr = new T.PerspectiveCamera(), u = { tR: { value: null }, mR: { value: new T.Matrix4() }, kR: { value: 0 } };
  return {
    // aggiunge a un materiale normale la sala vista allo specchio (piano y = 0), più forte guardando di striscio
    lucido(m) {
      m.onBeforeCompile = q => {
        Object.assign(q.uniforms, u);
        q.vertexShader = 'varying vec4 vR;varying vec3 vP;uniform mat4 mR;\n' + q.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 pw=modelMatrix*vec4(transformed,1.);vP=pw.xyz;vR=mR*pw;');
        q.fragmentShader = 'varying vec4 vR;varying vec3 vP;uniform sampler2D tR;uniform float kR;\n' + q.fragmentShader.replace('#include <output_fragment>', `if(kR>0.){vec2 ru=vR.xy/vR.w;float gr=dot(diffuseColor.rgb,vec3(1.));ru+=(gr-.12)*.012;
float fr=pow(1.-clamp(normalize(cameraPosition-vP).y,0.,1.),2.);float di=.0035;vec3 rc=texture2D(tR,ru).rgb*.3+(texture2D(tR,ru+vec2(0.,di)).rgb+texture2D(tR,ru-vec2(0.,di)).rgb+texture2D(tR,ru+vec2(di,0.)).rgb+texture2D(tR,ru-vec2(di,0.)).rgb)*.175;
outgoingLight+=min(rc,vec3(3.))*(.16+.75*fr)*kR;}\n#include <output_fragment>`);
      };
      return m;
    },
    size(w, h) {
      scena.setSize(w, h); specchio.setSize(w >> 1, h >> 1);
      livelli.forEach(([x, y], i) => { const d = 4 << i, a = Math.max(2, w / d | 0), b = Math.max(2, h / d | 0); x.setSize(a, b); y.setSize(a, b); });
    },
    disegna(sc, cam, rtx) {
      u.kR.value = 0; u.tR.value = null;
      if (!rtx) { R.setRenderTarget(null); R.render(sc, cam); return; }
      const p = cam.position, d = V(0, 0, -1).applyQuaternion(cam.quaternion);
      cr.position.set(p.x, -p.y, p.z); cr.up.set(0, -1, 0); cr.lookAt(p.x + d.x, -p.y - d.y, p.z + d.z);
      cr.projectionMatrix.copy(cam.projectionMatrix); cr.projectionMatrix.elements[8] *= -1;
      cr.projectionMatrixInverse.copy(cr.projectionMatrix).invert(); cr.updateMatrixWorld(true);
      u.mR.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cr.projectionMatrix).multiply(cr.matrixWorldInverse);
      R.setRenderTarget(specchio); R.render(sc, cr);
      u.tR.value = specchio.texture; u.kR.value = 1;
      R.setRenderTarget(scena); R.render(sc, cam);
      let src = scena.texture;
      livelli.forEach(([a, b], i) => {
        const m = i ? mSfoca : mLuci, s = mSfoca.uniforms;
        s.d.value.set(0, 0); m.uniforms.t.value = src; fai(m, a);
        s.t.value = a.texture; s.d.value.set(1 / a.width, 0); fai(mSfoca, b);
        s.t.value = b.texture; s.d.value.set(0, 1 / a.height); fai(mSfoca, a); src = a.texture;
      });
      const f = mFine.uniforms; f.t.value = scena.texture; ['a', 'b', 'c', 'e'].forEach((n, i) => { f[n].value = livelli[i][0].texture; });
      fai(mFine, null);
    },
    dispose() { [scena, specchio, ...livelli.flat()].forEach(x => x.dispose()); [mLuci, mSfoca, mFine].forEach(m => m.dispose()); pq.geometry.dispose(); },
  };
}

/* ---------- la sala, le porte e le 4 stanze ---------- */
function costruisci(P, back, lucido) {
  let seme = 5; const rnd = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  const sc = new T.Scene(), W = new T.Group(), anim = [], tocca = []; sc.add(W);
  const buio = new T.Color(P.cielo).multiplyScalar(0.5); sc.background = buio; sc.fog = new T.Fog(buio, 14, 34);
  const TX = {};
  const tela = (w, h, f) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
  };
  const tPietra = (r, k) => tela(512, 512, (g, w, h) => {   // blocchi sfalsati con la grana
    g.fillStyle = '#4a4a4a'; g.fillRect(0, 0, w, h);
    for (let a = 0; a < r; a++) for (let i = -1; i < k; i++) {
      g.fillStyle = `hsl(38,6%,${70 + rnd() * 20}%)`; g.fillRect((i + (a % 2) * 0.5) * w / k + 3, a * h / r + 3, w / k - 6, h / r - 6);
      if (i === -1 && a % 2) g.fillRect((k - 0.5) * w / k + 3, a * h / r + 3, w / k - 6, h / r - 6);
    }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd() * 0.13})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); }
  });
  const tCarta = c => tela(128, 186, (g, w, h) => {
    g.fillStyle = '#17110d'; g.fillRect(0, 0, w, h); g.fillStyle = c; g.fillRect(6, 6, w - 12, h - 12);
    g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(13, 13, w - 26, 15);
    const q = g.createRadialGradient(64, 84, 4, 64, 84, 56); q.addColorStop(0, '#fff'); q.addColorStop(0.35, c); q.addColorStop(1, '#130f22');
    g.fillStyle = q; g.fillRect(14, 34, w - 28, w - 28); g.fillStyle = 'rgba(255,250,235,.85)'; g.fillRect(13, 142, w - 26, 30);
  });
  TX.pietra = tPietra(4, 2); TX.pav = tPietra(6, 4); TX.pav.repeat.set(14, 14);
  // bagliore: bianco su nero senza trasparenza (si somma alla scena); col canvas trasparente l'iPhone lasciava puntini colorati ai bordi
  TX.alone = tela(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 63); q.addColorStop(0, '#fff'); q.addColorStop(0.3, '#595959'); q.addColorStop(1, '#000'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  TX.alone.encoding = T.LinearEncoding;
  TX.fronti = [0, 1].map(() => tela(384, 538, (g, w, h) => { g.fillStyle = P.tappeto; g.fillRect(0, 0, w, h); }));
  TX.vs = tela(168, 104, (g, w, h) => { g.font = '700 92px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#0b0a08'; g.strokeText('VS', w / 2, h / 2 + 5); g.fillStyle = '#fff4d0'; g.fillText('VS', w / 2, h / 2 + 5); });
  TX.dorso = new T.TextureLoader().load(back); TX.dorso.encoding = T.sRGBEncoding; TX.dorso.anisotropy = 4;   // retro originale
  TX.carte = ['#c9762e', '#2f9c8a', '#a63d77', '#d8b45a', '#5d7fd0', '#8450b8'].map(tCarta);

  const std = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0.02, ...o });
  const luceM = (c, k = 1) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) });
  const met = (c = P.met) => std(c, { metalness: 0.6, roughness: 0.3, emissive: c, emissiveIntensity: 0.07 });
  const pietre = {}, pietra = (k = 1) => pietre[k] || (pietre[k] = std(new T.Color(P.pietra).multiplyScalar(k * 1.25), { map: TX.pietra, bumpMap: TX.pietra, bumpScale: 0.03, roughness: 0.9 }));
  const K = met();
  const add = (p, g, m, x = 0, y = 0, z = 0, o) => { const a = new T.Mesh(g, m); a.position.set(x, y, z); a.castShadow = a.receiveShadow = !m.isMeshBasicMaterial; if (o) a.rotation.set(...o); p.add(a); return a; };
  const box = (p, m, w, h, d, x, y, z, o) => {   // sulla pietra i blocchi restano della stessa misura su ogni faccia
    const g = new T.BoxGeometry(w, h, d);
    if (m.map === TX.pietra) { const u = g.attributes.uv, D = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const [a, b] = D[i >> 2]; u.setXY(i, u.getX(i) * Math.max(0.3, a / 2.4), u.getY(i) * Math.max(0.15, b / 2.4)); } }
    return add(p, g, m, x, y, z, o);
  };
  const cil = (p, m, a, b, h, x, y, z, n = 24, o) => add(p, new T.CylinderGeometry(a, b, h, n), m, x, y, z, o);
  const alone = (p, c, s, x, y, z, a = 0.6) => { const q = new T.Sprite(new T.SpriteMaterial({ map: TX.alone, color: c, transparent: true, opacity: a * 0.7, blending: T.AdditiveBlending, depthWrite: false })); q.scale.setScalar(s); q.position.set(x, y, z); p.add(q); return q; };
  const bordo = std('#e8e0d0'), facce = {}, faccia = i => facce[i] || (facce[i] = std('#fff', { map: i < 0 ? TX.dorso : TX.carte[i], roughness: 0.4, emissive: '#fff', emissiveMap: i < 0 ? TX.dorso : TX.carte[i], emissiveIntensity: 0.18 }));
  const carta = (p, i, x, y, z, o, s = 1) => { const m = new T.Mesh(new T.BoxGeometry(0.42 * s, 0.61 * s, 0.012), [bordo, bordo, bordo, bordo, faccia(i < 0 ? -1 : i % 6), faccia(-1)]); m.position.set(x, y, z); if (o) m.rotation.set(...o); m.castShadow = true; p.add(m); return m; };

  /* i due deck che si sfidano: porta-deck con copertina e nome; il tuo a sinistra, quello della CPU a destra */
  const scatole = [];
  function scatola(n, lato, a) {
    const b = new T.Group(), v = n ? 1 : -1, lati = std(P.tappeto, { roughness: 0.5 }), mf = std('#fff', { map: TX.fronti[n], roughness: 0.45, emissive: '#fff', emissiveMap: TX.fronti[n], emissiveIntensity: 0.16 });
    const m = add(b, new T.BoxGeometry(0.8, 1.12, 0.26), [lati, lati, lati, lati, mf, lati]); m.castShadow = true;
    for (const y of [-0.565, 0.565]) box(b, K, 0.84, 0.035, 0.3, 0, y, 0);
    for (const s of [-1, 1]) box(b, luceM(a, 0.5), 0.012, 0.9, 0.03, s * 0.403, 0, 0);
    b.position.set(v * 0.64, 1.8, 0); b.userData.lato = lato; scatole[n] = b;
    let x = v, prima = 0;   // x = lato attuale (-1 … 1): allo scambio le scatole girano l'una attorno all'altra
    anim.push(t => {
      const meta = b.userData.lato === 'mine' ? -1 : 1, dt = Math.min(0.1, Math.max(0, t - prima)); prima = t;
      x += (meta - x) * (1 - Math.exp(-dt * 7)); if (Math.abs(meta - x) < 0.004) x = meta;
      const q = Math.sqrt(Math.max(0, 1 - x * x));
      b.position.set(x * 0.64, 1.8 + Math.sin(t * 1.4 + n * 1.6) * 0.035, meta * q * -0.45); b.rotation.set(0, -x * 0.32 + Math.sin(t * 0.7 + n) * 0.06, 0);
    });
    return b;
  }
  /* Gioca: tavolo di pietra col campo inciso nella luce, carte e una che fluttua */
  function tavolo(a) {
    const g = new T.Group();
    box(g, pietra(0.85), 3.1, 0.13, 2.1, 0, 1, 0); box(g, pietra(0.62), 2.9, 0.16, 1.9, 0, 0.87, 0);
    for (const x of [-1.35, 1.35]) for (const z of [-0.85, 0.85]) cil(g, K, 0.09, 0.06, 0.86, x, 0.43, z, 12);
    box(g, std(P.tappeto, { roughness: 0.95 }), 2.75, 0.02, 1.8, 0, 1.072, 0);
    const n = luceM(a, 0.55 + P.neon * 0.4);
    for (const r of [-2, -1, 1, 2]) for (let c = -2; c <= 2; c++) {
      const x = c * 0.46, z = r * 0.36 + (r > 0 ? -0.02 : 0.02);
      for (const [u, v, w, d] of [[0, -0.155, 0.36, 0.012], [0, 0.155, 0.36, 0.012], [-0.18, 0, 0.012, 0.31], [0.18, 0, 0.012, 0.31]]) box(g, n, w, 0.006, d, x + u, 1.086, z + v);
    }
    const giu = -Math.PI / 2;
    [[-1, 1, 0], [0, 1, 1], [1, 1, 4], [0, -1, 2], [1, -1, -1], [-1, 2, -1], [1, 2, -1], [-2, -2, -1], [0, -2, -1]].forEach(([c, r, i]) => carta(g, i, c * 0.46, 1.095, r * 0.36, [giu, 0, r < 0 ? Math.PI : 0], 0.5));
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) carta(g, -1, s * 1.2, 1.095 + i * 0.013, s * 0.62, [giu, 0, rnd() * 0.06], 0.5);
    for (const [n, l] of ['mine', 'opp'].entries()) g.add(scatola(n, l, a));
    alone(g, a, 1.5, 0, 1.75, -0.3, 0.22);
    const vs = add(g, new T.PlaneGeometry(0.42, 0.26), new T.MeshBasicMaterial({ map: TX.vs, transparent: true, depthWrite: false }), 0, 1.78, 0.1);
    anim.push(t => { vs.scale.setScalar(1 + Math.sin(t * 2.4) * 0.05); });
    for (let k = 0; k < 3; k++) { const r = add(g, new T.TorusGeometry(0.34 + k * 0.1, 0.008, 6, 40), luceM(a, 1), 0, 1.12, 0, [Math.PI / 2, 0, 0]); anim.push(t => { const q = (t * 0.25 + k / 3) % 1; r.position.y = 1.12 + q * 0.45; r.scale.setScalar(1 - q * 0.35); }); }
    return g;
  }
  /* Deck: muro di blocchi che scorre con la pagina; le carte dei deck si appendono con piastra() */
  /* due bacheche affiancate: 0 = Modern, 1 = Edison; ognuna scorre per conto suo, in mezzo c'è una colonna d'oro */
  /* papiro: fibre incrociate, macchie, bordi sfrangiati e disegni sbiaditi; in verticale si ripete senza stacco */
  const tPapiro = b => tela(1024, 1024, (g, w, h) => {
    const lat = (y, v) => 9 + 4 * Math.sin(y / h * Math.PI * 2 * (5 + v)) + 3 * Math.sin(y / h * Math.PI * 2 * (17 + v * 4)) + 2 * Math.sin(y / h * Math.PI * 2 * 43);
    g.clearRect(0, 0, w, h); g.save(); g.beginPath(); for (let y = 0; y <= h; y += 4) g.lineTo(lat(y, 0), y); for (let y = h; y >= 0; y -= 4) g.lineTo(w - lat(y, 1), y); g.closePath(); g.clip();
    g.fillStyle = '#bda478'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? 'rgba(92,62,24,.07)' : 'rgba(240,214,156,.08)'; g.fillRect(0, rnd() * h, w, 1 + rnd() * 3); }
    for (let i = 0; i < 420; i++) { g.fillStyle = i % 2 ? 'rgba(92,62,24,.06)' : 'rgba(240,214,156,.06)'; g.fillRect(rnd() * w, 0, 1 + rnd() * 5, h); }
    for (let i = 0; i < 16; i++) { const x = rnd() * w, y = 130 + rnd() * (h - 260), q = 40 + rnd() * 90, d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, 'rgba(84,52,18,.16)'); d.addColorStop(1, 'rgba(84,52,18,0)'); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2); }
    for (const v of [0, 1]) { const d = g.createLinearGradient(v ? w : 0, 0, v ? w - 70 : 70, 0); d.addColorStop(0, 'rgba(58,34,10,.6)'); d.addColorStop(1, 'rgba(58,34,10,0)'); g.fillStyle = d; g.fillRect(v ? w - 70 : 0, 0, 70, h); }
    g.fillStyle = 'rgba(120,42,20,.6)'; g.fillRect(24, 0, 5, h); g.fillRect(w - 29, 0, 5, h);
    // disegni sbiaditi: occhio, ankh, piramide, onde
    g.strokeStyle = 'rgba(70,40,14,.26)'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round';
    const D = [(x, y) => { g.beginPath(); g.moveTo(x - 80, y); g.quadraticCurveTo(x, y - 74, x + 80, y); g.quadraticCurveTo(x, y + 56, x - 80, y); g.moveTo(x + 20, y - 4); g.arc(x, y - 4, 20, 0, 7); g.moveTo(x - 14, y + 34); g.lineTo(x - 26, y + 84); g.moveTo(x + 14, y + 34); g.quadraticCurveTo(x + 34, y + 84, x + 76, y + 70); g.stroke(); },
      (x, y) => { g.beginPath(); g.ellipse(x, y - 40, 26, 40, 0, 0, 7); g.moveTo(x, y); g.lineTo(x, y + 90); g.moveTo(x - 44, y + 18); g.lineTo(x + 44, y + 18); g.stroke(); },
      (x, y) => { g.beginPath(); g.moveTo(x - 76, y + 60); g.lineTo(x, y - 66); g.lineTo(x + 76, y + 60); g.closePath(); g.moveTo(x + 13, y + 18); g.arc(x, y + 18, 13, 0, 7); g.stroke(); },
      (x, y) => { for (const v of [-34, 0, 34]) { g.beginPath(); for (let k = 0; k < 7; k++) g[k ? 'lineTo' : 'moveTo'](x - 78 + k * 26, y + v + (k % 2 ? -13 : 9)); g.stroke(); } }];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) D[(r * 3 + c + b) % 4](150 + c * 241, 128 + r * 256);
    g.restore();
  });
  const muro = { lati: [], colonna: null, fianchi: [] };   // fianchi = pareti della stanza, tolte quando si guarda la seconda bacheca
  function bacheca() {
    const g = new T.Group(), L = 14;
    for (const b of [0, 1]) {
      const t = TX['muro' + b] = tPietra(4, 2), m = std(new T.Color(P.pietra).multiplyScalar(0.8), { map: t, bumpMap: t, bumpScale: 0.03, roughness: 0.9 });
      const lato = new T.Group(), p = add(g, new T.PlaneGeometry(L, 9), m, 0, 3, 0), u = p.geometry.attributes.uv;
      for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * L / 2.4, u.getY(i) * 9 / 2.4);
      // foglio di papiro srotolato: lungo quanto l'elenco dei deck, arrotolato in cima e in fondo su due aste d'oro
      const tp = TX['papiro' + b] = tPapiro(b), foglio = add(lato, new T.PlaneGeometry(1, 1), std('#fff', { map: tp, roughness: 1, transparent: true }), 0, 0, 0.03);
      const rotolo = () => { const o = new T.Group(); lato.add(o); o.userData = { c: cil(o, std('#8f7040', { roughness: 0.95 }), 0.05, 0.05, 1, 0, 0, 0.07, 16), t: [-1, 1].map(v => { const x = cil(o, K, 0.034, 0.034, 0.1, 0, 0, 0.07, 12); x.rotation.z = Math.PI / 2; x.userData.v = v; return x; }) }; o.userData.c.rotation.z = Math.PI / 2; return o; };
      g.add(lato); muro.lati.push({ g: lato, p, tex: t, meta: L / 2, foglio, tp, rotoli: [rotolo(), rotolo()] });
    }
    const c = muro.colonna = new T.Group(); g.add(c);
    cil(c, M2, 0.16, 0.16, 9, 0, 3, 0.06, 20); for (const y of [1.9, 2.45, 3, 3.55, 4.1]) cil(c, K, 0.185, 0.185, 0.07, 0, y, 0.06, 20);
    return g;
  }
  const PG = { ombra: new T.PlaneGeometry(1.12, 1.58), orlo: new T.BoxGeometry(1.04, 1.49, 0.03), carta: new T.PlaneGeometry(0.98, 1.43), nome: new T.PlaneGeometry(1.2, 0.47), chiodo: new T.SphereGeometry(0.05, 12, 8) };
  const mOmbra = new T.MeshBasicMaterial({ color: '#1c0f04', transparent: true, opacity: 0.42, depthWrite: false }), mOrlo = std('#3a2410', { roughness: 0.8 });
  /* una carta appuntata sul papiro, larga 1: ombra, bordo scuro, carta, borchia d'oro e nome scritto a inchiostro. Gira attorno alla borchia, così oscilla */
  function piastra() {
    const p = new T.Group(), y = -0.8, mk = (g, m, x, yy, z) => { const a = new T.Mesh(g, m); a.position.set(x, yy, z); p.add(a); return a; };
    const tc = tela(320, 466, (g, w, h) => { g.fillStyle = P.tappeto; g.fillRect(0, 0, w, h); }), tn = tela(384, 150, () => {});
    mk(PG.ombra, mOmbra, 0.05, y - 0.05, 0.012); mk(PG.orlo, mOrlo, 0, y, 0.035);
    mk(PG.carta, std('#fff', { map: tc, roughness: 0.6, emissive: '#fff', emissiveMap: tc, emissiveIntensity: 0.2 }), 0, y, 0.053);
    mk(PG.nome, new T.MeshBasicMaterial({ map: tn, transparent: true, depthWrite: false }), 0, y - 1.02, 0.02); mk(PG.chiodo, K, 0, -0.08, 0.07);
    p.userData = { tc, tn }; return p;
  }
  /* Replay: scrigno d'oro con l'occhio del Millennio sul coperchio inclinato; il coperchio gira sul bordo di dietro */
  const scr = { posa() {} };
  function scrigno(a) {
    const g = new T.Group(), scuro = std(P.tappeto, { roughness: 0.6 });
    box(g, M2, 3.3, 0.22, 2.2, 0, 0.11, 0); box(g, M, 2.7, 0.22, 1.75, 0, 0.33, 0);
    const y0 = 0.44, L = 2, H = 0.72, D = 1.15;
    // cassa: fondo e 4 sponde (dentro è vuota), fasce d'oro e fregio di glifi
    box(g, scuro, L, 0.06, D, 0, y0 + 0.03, 0);
    for (const v of [-1, 1]) { box(g, K, 0.08, H, D, v * (L / 2 - 0.04), y0 + H / 2, 0); box(g, K, L, H, 0.08, 0, y0 + H / 2, v * (D / 2 - 0.04)); }
    TX.glifi = tela(1024, 220, (c, w, h) => {
      c.fillStyle = P.tappeto; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = P.met; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round';
      const S = [x => { c.beginPath(); c.ellipse(x, 70, 20, 30, 0, 0, 7); c.moveTo(x, 100); c.lineTo(x, 180); c.moveTo(x - 32, 118); c.lineTo(x + 32, 118); c.stroke(); },
        x => { for (const y of [70, 110, 150]) { c.beginPath(); for (let k = 0; k < 5; k++) c[k ? 'lineTo' : 'moveTo'](x - 40 + k * 20, y + (k % 2 ? -14 : 8)); c.stroke(); } },
        x => { c.beginPath(); c.arc(x, 110, 36, 0, 7); c.stroke(); c.beginPath(); c.arc(x, 110, 10, 0, 7); c.fill(); },
        x => { c.beginPath(); c.moveTo(x - 42, 170); c.lineTo(x, 55); c.lineTo(x + 42, 170); c.closePath(); c.stroke(); c.beginPath(); c.arc(x, 135, 9, 0, 7); c.fill(); }];
      for (let k = 0; k < 9; k++) S[(k * 3 + (k > 4)) % 4](62 + k * 112.5);
    });
    add(g, new T.PlaneGeometry(L - 0.2, 0.39), std('#fff', { map: TX.glifi, metalness: 0.3, roughness: 0.4, emissive: '#fff', emissiveMap: TX.glifi, emissiveIntensity: 0.25 }), 0, y0 + 0.36, D / 2 + 0.006);
    for (const y of [0.05, H - 0.04]) box(g, K, L + 0.1, 0.09, D + 0.1, 0, y0 + y, 0).visible = y < 0.1;
    for (const v of [-1, 1]) for (const w of [-1, 1]) cil(g, K, 0.09, 0.11, H + 0.02, v * (L / 2 + 0.01), y0 + H / 2, w * (D / 2 + 0.01), 14);
    const n = luceM(a, 0.9); box(g, n, L - 0.1, 0.015, 0.012, 0, y0 + 0.12, D / 2 + 0.012); box(g, n, L - 0.1, 0.015, 0.012, 0, y0 + 0.6, D / 2 + 0.012);
    // coperchio
    const lid = new T.Group(); lid.position.set(0, y0 + H, -D / 2 - 0.03); g.add(lid);
    const DD = D + 0.12, s = new T.Shape([[0, 0], [DD, 0], [DD, 0.16], [0.3, 0.6], [0, 0.6]].map(([x, y]) => new T.Vector2(x, y)));
    const lg = new T.ExtrudeGeometry(s, { depth: L + 0.12, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }); lg.rotateY(-Math.PI / 2); lg.translate((L + 0.12) / 2, 0, 0);
    add(lid, lg, K);
    TX.occhio = tela(768, 380, (c, w, h) => {
      c.fillStyle = P.tappeto; c.fillRect(0, 0, w, h); c.strokeStyle = P.met; c.lineWidth = 10; c.strokeRect(16, 16, w - 32, h - 32);
      c.strokeStyle = c.fillStyle = P.acc[2]; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 24;
      c.beginPath(); c.moveTo(196, 104); c.quadraticCurveTo(370, 14, 588, 104); c.stroke();                                                        // sopracciglio
      c.lineWidth = 17; c.beginPath(); c.moveTo(190, 186); c.quadraticCurveTo(370, 70, 596, 178); c.quadraticCurveTo(400, 268, 190, 186); c.stroke();   // palpebre
      c.beginPath(); c.arc(384, 168, 40, 0, 7); c.fill();                                                                                         // pupilla
      c.beginPath(); c.moveTo(352, 236); c.quadraticCurveTo(346, 292, 322, 334); c.lineTo(300, 246); c.closePath(); c.fill(); c.stroke();             // goccia
      c.beginPath(); c.moveTo(408, 238); c.quadraticCurveTo(470, 330, 568, 322); c.quadraticCurveTo(622, 312, 612, 274); c.quadraticCurveTo(594, 246, 568, 272); c.stroke();   // ricciolo
    });
    const inc = Math.atan2(0.44, DD - 0.3), lung = Math.hypot(0.44, DD - 0.3), oc = std('#fff', { map: TX.occhio, metalness: 0.2, roughness: 0.4, emissive: '#fff', emissiveMap: TX.occhio, emissiveIntensity: 0.7 });
    const pl = add(lid, new T.PlaneGeometry(1.76, lung * 0.94), oc, 0, 0.395, (DD + 0.3) / 2 + 0.013, [inc - Math.PI / 2, 0, 0]); pl.position.y += 0.012;
    // quello che c'è dentro: la luce
    const dentro = new T.Group(); g.add(dentro); const oro = add(dentro, new T.PlaneGeometry(L - 0.2, D - 0.2), luceM(P.f2, 0.75), 0, y0 + 0.5, 0, [-Math.PI / 2, 0, 0]);
    const l1 = alone(dentro, P.luce, 3.2, 0, y0 + 0.9, 0.1, 1), l2 = alone(dentro, P.f2, 1.5, 0, y0 + 0.75, 0.2, 1);
    scr.posa = (ap, t) => {
      const e = smooth(ap); lid.rotation.x = -e * 1.85; dentro.visible = ap > 0.01; if (!dentro.visible) return;
      oro.material.opacity = 1; l1.material.opacity = 0.5 * e; l2.material.opacity = 0.45 * e; l1.scale.setScalar(1.2 + e * 2.4);
    };
    // sole d'oro sul muro dietro
    const q = new T.Group(); q.position.set(0, 3.05, -1.75); g.add(q); add(q, new T.TorusGeometry(0.95, 0.07, 10, 56), K); add(q, new T.TorusGeometry(1.08, 0.02, 6, 56), n);
    for (let i = 0; i < 16; i++) { const b = i / 16 * Math.PI * 2; add(q, new T.ConeGeometry(0.07, 0.26, 4), K, Math.cos(b) * 1.24, Math.sin(b) * 1.24, 0, [0, 0, b - Math.PI / 2]); }
    anim.push(t => { q.rotation.z = t * 0.05; oc.emissiveIntensity = 0.6 + Math.sin(t * 1.8) * 0.22; });   // l'occhio pulsa piano
    return g;
  }
  /* Impostazioni: banco con ingranaggi, cursori e leve */
  function ruota(p, m, r, n, d, x, y, z) {
    const s = new T.Shape(), giro = Math.PI * 2;
    for (let i = 0; i < n; i++) [[0, r * 0.84], [0.22, r * 0.84], [0.32, r], [0.62, r], [0.72, r * 0.84]].forEach(([f, q], j) => { const b = (i + f) * giro / n; s[i || j ? 'lineTo' : 'moveTo'](Math.cos(b) * q, Math.sin(b) * q); });
    const foro = (cx, cy, q) => { const h = new T.Path(); h.absarc(cx, cy, q, 0, giro, true); s.holes.push(h); };
    foro(0, 0, r * 0.2); if (r > 0.5) for (let i = 0; i < 5; i++) foro(Math.cos(i / 5 * giro) * r * 0.5, Math.sin(i / 5 * giro) * r * 0.5, r * 0.16);
    return add(p, new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1, curveSegments: 10 }), m, x, y, z);
  }
  function officina(a) {
    const g = new T.Group(), scuro = std('#15161a'), K2 = met('#' + new T.Color(P.met).lerp(new T.Color('#000'), 0.45).getHexString());
    box(g, pietra(0.8), 3.4, 0.12, 1, 0, 0.95, 0); for (const x of [-1.55, 1.55]) box(g, pietra(0.8), 0.14, 0.92, 0.9, x, 0.46, 0);
    box(g, pietra(0.55), 3, 0.08, 0.8, 0, 0.3, 0); box(g, pietra(0.5), 3.4, 2, 0.08, 0, 2.05, -0.5);
    [[-0.5, 2.25, 0.66, 16, 0.34], [0.52, 2, 0.42, 10, -0.544], [-0.02, 1.42, 0.3, 8, -0.7], [1.12, 2.42, 0.3, 8, 0.75], [-1.35, 1.75, 0.34, 9, -0.6]].forEach(([x, y, r, n, v], i) => { const o = ruota(g, i % 2 ? K2 : K, r, n, 0.09, x, y, -0.42); anim.push(t => { o.rotation.z = t * v; }); });
    alone(g, a, 1.6, -0.5, 2.25, -0.2, 0.22);
    for (let i = 0; i < 4; i++) { box(g, scuro, 0.13, 0.05, 0.5, -1.2 + i * 0.3, 1.03, 0.12); const c = box(g, std(P.acc[i], { emissive: P.acc[i], emissiveIntensity: 0.7 }), 0.12, 0.1, 0.09, -1.2 + i * 0.3, 1.08, 0.12); anim.push(t => { c.position.z = 0.12 + Math.sin(t * 0.7 + i * 1.7) * 0.17; }); }
    box(g, scuro, 0.75, 0.16, 0.5, 0.95, 1.08, 0.1);
    for (let i = 0; i < 3; i++) { const l = new T.Group(); l.position.set(0.72 + i * 0.23, 1.15, 0.1); cil(l, K2, 0.015, 0.015, 0.34, 0, 0.17, 0, 8); add(l, new T.SphereGeometry(0.05, 14, 10), std(a, { emissive: a, emissiveIntensity: 0.5 }), 0, 0.36, 0); g.add(l); anim.push(t => { l.rotation.x = Math.sin(t * 0.8 + i * 2) * 0.4; }); }
    return g;
  }

  /* sala centrale: pavimento lucido, cerchio col triangolo, soffitto buio */
  add(W, new T.CircleGeometry(30, 48), lucido(std(new T.Color(P.pietra).multiplyScalar(0.6), { map: TX.pav, roughness: 0.5 })), 0, 0, 0, [-Math.PI / 2, 0, 0]);
  add(W, new T.RingGeometry(1.7, 1.85, 64), luceM(P.luce, 0.7), 0, 0.015, 0, [-Math.PI / 2, 0, 0]); add(W, new T.CircleGeometry(1.1, 3), luceM(P.luce, 0.35), 0, 0.012, 0, [-Math.PI / 2, 0, Math.PI / 2]);
  add(W, new T.CircleGeometry(12, 40), new T.MeshBasicMaterial({ color: buio }), 0, ALT + 3, 0, [Math.PI / 2, 0, 0]);
  const porte = [], stanze = [], M = pietra(), M2 = pietra(0.7);
  [tavolo, bacheca, scrigno, officina].forEach((fa, i) => {
    const g = new T.Group(), a = P.acc[i]; g.rotation.y = -i * Math.PI / 2; W.add(g);
    for (const s of [-1, 1]) {   // muro, colonna con anelli di metallo e braciere acceso
      box(g, M, 4.4, ALT, 0.8, s * 3.8, ALT / 2, -R0); const x = s * 2.25, z = -R0 + 1;
      cil(g, M, 0.38, 0.46, ALT - 0.7, x, ALT / 2, z, 20); cil(g, K, 0.52, 0.5, 0.22, x, ALT - 0.45, z, 20); cil(g, M2, 0.6, 0.62, 0.3, x, 0.15, z, 20);
      for (let k = 1; k < 4; k++) cil(g, K, 0.425, 0.43, 0.06, x, k * 1.35, z, 20);
      cil(g, K, 0.2, 0.07, 0.24, s * 1.95, 1.95, -R0 + 1.5, 12);
      const f = alone(g, P.f1, 1, s * 1.95, 2.33, -R0 + 1.5, 1), f2 = alone(g, P.f2, 0.45, s * 1.95, 2.23, -R0 + 1.52, 1);
      anim.push(t => { const q = 1 + Math.sin(t * 11 + i * 3 + s) * 0.12 + Math.sin(t * 17 + s) * 0.08; f.scale.set(0.75 * q, 1.25 * q, 1); f2.scale.set(0.32, 0.6 * q, 1); });
    }
    box(g, M, 3.4, ALT - 3.6, 0.8, 0, 3.6 + (ALT - 3.6) / 2, -R0); box(g, K, 3.5, 0.16, 0.95, 0, 3.62, -R0);
    const oc = new T.Group(); oc.position.set(0, 4.6, -R0 + 0.45); g.add(oc);   // occhio sopra la porta
    add(oc, new T.TorusGeometry(0.42, 0.05, 10, 40), K); add(oc, new T.SphereGeometry(0.17, 20, 14), luceM(a, 1.2)); for (const s of [-1, 1]) box(oc, K, 1.1, 0.07, 0.05, 0, s * 0.3, 0); alone(oc, a, 1.8, 0, 0, 0.1, 0.5);
    const p = new T.Group(); g.add(p); porte.push(p);
    box(p, pietra(0.85), 3.1, 3.55, 0.3, 0, 1.78, -R0); box(p, K, 0.06, 3.5, 0.33, 0, 1.78, -R0); add(p, new T.TorusGeometry(0.6, 0.05, 8, 40), luceM(a, 0.8), 0, 1.9, -R0 + 0.17);
    const q = new T.Group(); q.position.z = -R0 - 3.9; g.add(q); stanze.push(q);   // la stanza dietro la porta
    box(q, M2, 7, ALT, 0.5, 0, ALT / 2, -3.2); box(q, M2, 7, 0.4, 7, 0, ALT, 0);
    for (const s of [-1, 1]) {
      const fi = box(q, M2, 0.5, ALT, 7, s * 3.6, ALT / 2, 0);
      if (i === 1) { muro.fianchi.push(fi); continue; }   // muro dei deck: niente statue davanti
      const st = new T.Group(); st.position.set(s * 2.65, 0, -1.9); q.add(st);   // statua con gli occhi accesi
      box(st, M, 0.9, 0.5, 0.9, 0, 0.25, 0); box(st, M, 0.6, 1.5, 0.5, 0, 1.25, 0); add(st, new T.SphereGeometry(0.28, 16, 12), M, 0, 2.25, 0); box(st, K, 0.75, 0.5, 0.3, 0, 2.3, -0.08);
      for (const e of [-1, 1]) add(st, new T.SphereGeometry(0.035, 8, 6), luceM(a, 1.6), e * 0.1, 2.28, 0.27);
    }
    const o = fa(a); o.position.set(0, i === 1 ? 0 : 0.18, [0, R0 + 3.9 - MURO, -0.9, -1.2][i]); q.add(o); if (i !== 1) box(q, M, 4.2, 0.18, 2.9, 0, 0.09, o.position.z);
    for (const x of [p, o]) { x.traverse(m => { m.userData.i = i; }); tocca.push(x); }
  });
  /* polvere */
  const pos = new Float32Array(220 * 3); for (let i = 0; i < 220; i++) { pos[i * 3] = (rnd() - 0.5) * 18; pos[i * 3 + 1] = rnd() * 6; pos[i * 3 + 2] = (rnd() - 0.5) * 18; }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3));
  const polvere = new T.Points(pg, new T.PointsMaterial({ map: TX.alone, color: P.luce, size: 0.05, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending })); W.add(polvere);
  anim.push(t => { polvere.rotation.y = t * 0.012; polvere.position.y = Math.sin(t * 0.2) * 0.12; });
  /* luci: solo due coppie (stanza da cui esci e stanza in cui entri), spostate a ogni cambio: 4 invece di 8 */
  sc.add(new T.HemisphereLight(P.amb, new T.Color(P.pietra).multiplyScalar(0.4), P.ambk * 2.2));
  const sole = new T.SpotLight(P.luce, 2.2 * P.forza, 20, 0.95, 0.7, 1.2); sole.position.set(0, 9, 0); sole.target.position.set(0, 0, 0.01); sole.castShadow = true; sole.shadow.mapSize.set(1024, 1024); sole.shadow.bias = -0.0008; sole.shadow.normalBias = 0.02; W.add(sole, sole.target);
  const coppie = [0, 1].map(() => { const a = new T.PointLight(P.luce, 1.7 * P.forza, 9, 1.6), b = new T.PointLight('#fff', 0.4 + P.neon * 0.8, 7, 1.6); W.add(a, b); return [a, b]; });
  const accenti = P.acc.map(c => new T.Color(P.lam || c));
  const luci = (n, i) => { const d = dirDi(i), [a, b] = coppie[n]; a.position.copy(d).multiplyScalar(R0 + 2.6).setY(3.4); b.position.copy(d).multiplyScalar(R0 + (i === 1 ? 1.6 : i === 2 ? 5.6 : 6.3)).setY(i === 1 ? 3 : i === 2 ? 3.2 : 2.6); b.color.copy(accenti[i]); b.intensity = (0.4 + P.neon * 0.8) * (i === 1 ? 0.5 : 1); };
  /* le luci della stanza dei deck seguono chi guarda, di x a lato */
  const luciLato = (n, x) => { const d = dirDi(1); coppie[n].forEach((l, j) => l.position.copy(d).multiplyScalar(R0 + (j ? 1.6 : 2.6)).setY(j ? 3 : 3.4).addScaledVector(V(-d.z, 0, d.x), x)); };
  return { luciLato, sc, anim, tocca, porte, stanze, luci, TX, scatole, muro, piastra, scr };
}

/* fronte del porta-deck: copertina a tutta altezza, chi lo usa in alto, nome del deck in basso */
function fronte(P, tex, d, lato, img) {
  const c = tex.image, g = c.getContext('2d'), w = c.width, h = c.height, B = 12;
  g.fillStyle = P.met; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, w, h); g.fillStyle = P.tappeto; g.fillRect(B, B, w - B * 2, h - B * 2);
  g.save(); g.beginPath(); g.rect(B, B, w - B * 2, h - B * 2); g.clip();
  if (img) { const k = Math.max(w / img.width, h / img.height); g.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k); }
  const q = g.createLinearGradient(0, h * 0.55, 0, h - 40); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.88)'); g.fillStyle = q; g.fillRect(0, h * 0.5, w, h * 0.5);
  g.fillStyle = '#0b0a08'; g.fillRect(B, B, 104, 50);
  g.fillStyle = lato === 'mine' ? '#fff' : P.acc[0]; g.font = '700 34px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lato === 'mine' ? 'TU' : 'CPU', B + 52, B + 27);
  // nome su due righe al massimo, coi puntini se è troppo lungo
  g.fillStyle = '#fff'; g.font = '700 40px "Chakra Petch",sans-serif'; g.textBaseline = 'alphabetic';
  const max = w - 48, righe = [''];
  for (const p of String(d.name || '').split(/\s+/)) { const n = righe.length - 1, t = (righe[n] + ' ' + p).trim(); if (!righe[n] || g.measureText(t).width <= max) righe[n] = t; else righe.push(p); }
  if (righe.length > 2) { righe[1] = righe.slice(1).join(' '); righe.length = 2; }
  righe.map(t => { let x = t; while (x.length > 1 && g.measureText(x + (x === t ? '' : '…')).width > max) x = x.slice(0, -1); return x === t ? t : x.trim() + '…'; })
    .forEach((t, i, L) => g.fillText(t, w / 2, h - 34 - (L.length - 1 - i) * 44));
  g.restore(); tex.needsUpdate = true;
}

/* carta appesa: immagine intera della carta, oppure (se manca) l'illustrazione ritagliata */
function dipingiCarta(P, tex, img) {
  const c = tex.image, g = c.getContext('2d'), w = c.width, h = c.height;
  g.fillStyle = P.tappeto; g.fillRect(0, 0, w, h);
  if (img) { const k = Math.max(w / img.width, h / img.height); g.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k); }
  tex.needsUpdate = true;
}
/* nome scritto a inchiostro sul papiro, una o due righe */
function dipingiNome(P, tex, nome) {
  const c = tex.image, g = c.getContext('2d'), w = c.width, h = c.height, max = w - 8;
  g.clearRect(0, 0, w, h); g.font = '700 53px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#241204';
  const parole = String(nome).replace('⚠ ', '⚠\u00a0').split(/ +/);
  for (let f = 52; f > 38 && parole.some(p => g.measureText(p).width > max); f--) g.font = `700 ${f}px "Chakra Petch",sans-serif`;   // una parola lunga: si scrive più piccolo invece di tagliarla
  const L = ['']; for (const p of parole) { const n = L.length - 1, t = (L[n] + ' ' + p).trim(); if (!L[n] || g.measureText(t).width <= max || n) L[n] = t; else L.push(p); }
  L.forEach((t, i) => { let x = t; while (x.length > 1 && g.measureText(x + (x === t ? '' : '…')).width > max) x = x.slice(0, -1); g.fillText(x === t ? t : x.trim() + '…', w / 2, 38 + i * 58); });
  tex.needsUpdate = true;
}

/* ridisegna() = chiamata quando arriva una copertina (serve con «riduci movimento», dove la scena è ferma) */
export function makeTempio(R, back, ridisegna = () => {}) {
  const P = TEMPIO_COL[document.documentElement.dataset.tempio] || TEMPIO_COL.oronero;
  const fx = resa(R), CM = T.ColorManagement, prima = CM.legacyMode;
  CM.legacyMode = false;   // colori giusti in questa scena; gli altri temi restano col vecchio modo
  let X; try { X = costruisci(P, back, fx.lucido); } finally { CM.legacyMode = prima; }
  const { luciLato, sc, anim, tocca, porte, stanze, luci, TX, scatole, muro, piastra, scr } = X;
  const ombre = { on: R.shadowMap.enabled, tipo: R.shadowMap.type, auto: R.shadowMap.autoUpdate };
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true;
  const buf = new T.Vector2(), ray = new T.Raycaster(), occhio = V(0, 0, 0), look = V(0, 0, 0), aperta = [1, 0, 0, 0];
  const scelti = [null, null];   // deck mostrato su ogni scatola
  let cur = 0, da = 0, vuole = 0, k = 1, pw = 0, ph = 0, mode = null, coppia = 0;
  luci(0, 0); luci(1, 0);
  const parti = i => { da = cur; cur = i; k = 0; coppia = 1 - coppia; luci(coppia, i); };
  /* dove ci si ferma in ogni stanza: a = altezza degli occhi, g = altezza dove si guarda (4 passi più avanti), d = distanza dal centro della sala */
  const VISTA = [{ a: 2.3, g: 1.3, d: DENTRO }, { a: 3, g: 3, d: MURO - 2.3 }, { a: 2.75, g: 1.15, d: 7 }, { a: 1.85, g: 1.65, d: DENTRO }];
  const alt = i => VISTA[i].a, giuDi = i => VISTA[i].g, dist = i => VISTA[i].d;
  const giusti = f => { const p = CM.legacyMode; CM.legacyMode = false; try { return f(); } finally { CM.legacyMode = p; } };
  /* ---- muro dei deck ---- */
  const carte = new Map(); let corpo = null, zId = null, zk = 0, ap = 0, apri = false, uPx = 0, scorri = 0, vel = 0, lato = 0, lk = 0, passoL = 4;   // lato = bacheca scelta, lk = dove siamo tra le due (0…1), passoL = distanza tra le due
  function misura() {   // posto di ogni bottone dentro il corpo della pagina (così a ogni fotogramma basta leggere il corpo)
    if (!corpo || !corpo.isConnected) return; const c = corpo.getBoundingClientRect(); if (!c.width) return;
    const f = corpo.querySelector('.db-papiro'), r = f && f.getBoundingClientRect(); if (r) Object.assign(muro.lati[lato], { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height });
    corpo.querySelectorAll('.db-deck[data-id]').forEach(b => { const m = carte.get(b.dataset.id), q = b.getBoundingClientRect(); if (m) Object.assign(m, { x: q.left - c.left, y: q.top - c.top, w: q.width, h: q.height, posto: true }); });
  }
  const occhi = new ResizeObserver(() => { misura(); ridisegna(); });
  function appendi(t, dt, still) {
    const h = R.domElement.clientHeight || 1, w = R.domElement.clientWidth || 1;
    if (zId === null && corpo && corpo.classList.contains('db-wall')) {
      const c = corpo.getBoundingClientRect();
      if (c.width) {
        const nuovo = c.top * uPx; vel += ((dt ? (nuovo - scorri) / dt : 0) - vel) * Math.min(1, dt * 8); scorri = nuovo; muro.lati[lato].tex.offset.y = nuovo / 2.4;
        const f = muro.lati[lato];
        if (f.w) {
          const lar = f.w * uPx, alt = f.h * uPx, x = (c.left + f.x + f.w / 2 - w / 2) * uPx, y = VISTA[1].a - (c.top + f.y - h / 2) * uPx;
          f.foglio.position.set(x, y - alt / 2, 0.03); f.foglio.scale.set(lar, alt, 1); f.tp.repeat.set(1, alt / lar); f.tp.offset.y = -alt / lar;
          f.rotoli.forEach((o, j) => { o.position.set(x, y - j * alt, 0); o.userData.c.scale.y = lar * 0.985; o.userData.t.forEach(e => { e.position.x = e.userData.v * (lar / 2 + 0.035); }); });
        }
        for (const m of carte.values()) if (m.b === lato) { m.px = (c.left + m.x + m.w / 2 - w / 2) * uPx; m.py = VISTA[1].a - (c.top + m.y - h / 2) * uPx; m.s = m.w / 1.1 * uPx; }
      }
    }
    passoL = Math.max(3, w * uPx * 1.3);
    muro.lati.forEach((l, b) => { l.g.position.x = b * passoL; l.p.position.x = passoL / 2 + (b ? l.meta : -l.meta); }); muro.colonna.position.x = passoL / 2;
    const alto = h * uPx * 0.5 + 1; let i = 0;
    for (const m of carte.values()) {
      const p = m.p; i++; p.visible = !!m.posto && (m.b === lato || lk !== lato) && Math.abs(m.py - VISTA[1].a) < alto + 1; if (!p.visible) continue;
      p.position.set(m.px, m.py, 0.03); p.scale.setScalar(m.s); p.rotation.z = still ? 0 : Math.sin(t * 0.9 + i * 1.7) * 0.012 + Math.max(-0.07, Math.min(0.07, vel * 0.012)) * (i % 2 ? 1 : -1);
      if (!m.chiesta) { m.chiesta = true; prendi(m, [m.d.card, m.d.art].filter(Boolean)); }   // l'immagine si scarica solo quando la carta sta per vedersi
    }
  }
  function prendi(m, L) { if (!L.length) return; const im = new Image(), { card, art } = m.d; im.onload = () => { if (m.d.card === card && m.d.art === art) { dipingiCarta(P, m.p.userData.tc, im); ridisegna(); } }; im.onerror = () => prendi(m, L.slice(1)); im.src = L[0]; }
  /* telecamera nella stanza dei deck (zoom dentro una carta) e davanti allo scrigno (ci si avvicina mentre si apre) */
  const spost = () => smooth(Math.min(1, Math.max(0, (lk - 0.18) / 0.64))) * passoL;   // quanto si è di lato rispetto alla prima bacheca
  function avvicina(B) {
    const m = zk > 0 && cur === 1 && carte.get(zUlt), e = smooth(zk);
    // da una bacheca all'altra: un passo indietro, di lato, un passo avanti
    if (cur === 1 && lk > 0 && !(m && m.posto)) {
      const x = spost(), ind = smooth(Math.min(1, Math.min(lk, 1 - lk) / 0.3)) * 1.1;
      occhio.copy(B).multiplyScalar(dist(1) - ind).addScaledVector(V(-B.z, 0, B.x), x).setY(alt(1)); look.copy(occhio).addScaledVector(B, 4); return;
    }
    if (m && m.posto) {
      const y = m.py - 0.8 * m.s, fianco = V(-B.z, 0, B.x), x0 = lk * passoL, d = mix(2.3, 0.62 * m.s, e);
      occhio.copy(B).multiplyScalar(MURO - d).addScaledVector(fianco, x0 + m.px * e).setY(mix(3, y, e)); look.copy(occhio).addScaledVector(B, 4);
    } else if (cur === 2 && ap > 0) { const q = smooth(ap); occhio.copy(B).multiplyScalar(dist(2) + q * 1.1).setY(alt(2) + q * 0.25); look.copy(occhio).addScaledVector(B, 4).setY(giuDi(2) - q * 0.3); }
  }
  let zUlt = null;
  /* dove sta e dove guarda la telecamera: da = stanza lasciata, cur = stanza scelta, k = quanto cammino è fatto (0-1) */
  function cammina() {
    const A = dirDi(da), B = dirDi(cur);
    if (k >= 1) { occhio.copy(B).multiplyScalar(dist(cur)).setY(alt(cur)); look.copy(B).multiplyScalar(dist(cur) + 4).setY(giuDi(cur)); avvicina(B); return; }
    const D = ((cur - da) * Math.PI / 2 + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    const r = k < 0.42 ? mix(dist(da), -0.6, smooth(k / 0.42)) : k < 0.52 ? -0.6 : mix(-0.6, dist(cur), smooth((k - 0.52) / 0.48));
    const a = da * Math.PI / 2 + D * smooth(Math.min(1, Math.max(0, (k - 0.12) / 0.5)));
    occhio.copy(k < 0.47 ? A : B).multiplyScalar(r).setY(k < 0.5 ? mix(alt(da), 1.85, k * 2) : mix(1.85, alt(cur), k * 2 - 1));
    const giu = k < 0.5 ? mix(giuDi(da), 1.7, k * 2) : mix(1.7, giuDi(cur), k * 2 - 1);
    look.set(occhio.x + Math.sin(a) * 4, giu, occhio.z - Math.cos(a) * 4);
    // si entra e si esce dalla porta anche quando la bacheca scelta è la seconda: di lato solo in fondo alla stanza
    const via = da === 1 ? 1 - smooth(Math.min(1, k / 0.22)) : cur === 1 ? smooth(Math.max(0, (k - 0.8) / 0.2)) : 0;
    if (lk > 0 && via > 0) { const B1 = dirDi(1), x = spost() * via; occhio.x -= B1.z * x; occhio.z += B1.x * x; look.x -= B1.z * x; look.z += B1.x * x; }
  }
  return {
    /* { mine, opp } = { id, name, art } dei due deck scelti: art è un'immagine dello stesso sito */
    decks(D) {
      const [a, b] = scelti;
      if (a && b && a.id !== b.id && scatole[0].userData.lato === 'mine' ? D.mine.id === b?.id && D.opp.id === a?.id : a && b && a.id !== b.id && D.mine.id === a.id && D.opp.id === b.id)
        scatole.forEach(s => { s.userData.lato = s.userData.lato === 'mine' ? 'opp' : 'mine'; });   // ⇄ scambio: si spostano le scatole
      scatole.forEach((s, n) => {
        const l = s.userData.lato, d = D[l], tex = TX.fronti[n]; scelti[n] = d;
        fronte(P, tex, d, l, null); if (!d.art) return ridisegna();
        const im = new Image(); im.onload = () => { if (scelti[n] === d && s.userData.lato === l) { fronte(P, tex, d, l, im); ridisegna(); } }; im.src = d.art;
      });
    },
    /* lista = [{ id, name, card, art }] nell'ordine della pagina; body = contenitore coi bottoni .db-deck[data-id]; b = bacheca (0 Modern, 1 Edison).
       Le carte dell'altra bacheca restano dov'erano: si vedono mentre la telecamera si sposta */
    bacheca(lista, body, b) {
      if (corpo !== body) { occhi.disconnect(); corpo = body; occhi.observe(body); }
      lato = b; vel = 0; const visti = new Set(lista.map(d => d.id));
      for (const [id, m] of carte) if (m.b === b && !visti.has(id)) { m.p.parent.remove(m.p); m.p.userData.tc.dispose(); m.p.userData.tn.dispose(); carte.delete(id); }
      for (const d of lista) {
        let m = carte.get(d.id); if (!m) carte.set(d.id, m = { p: giusti(piastra), d: {} });
        if (m.b !== b) { m.b = b; muro.lati[b].g.add(m.p); }
        if (m.d.name !== d.name) dipingiNome(P, m.p.userData.tn, d.name);
        if (m.d.card !== d.card || m.d.art !== d.art) m.chiesta = false;
        m.d = d; m.posto = false;
      }
      misura(); if (cur !== 1 || k < 1) lk = lato; ridisegna();
    },
    /* id = ci si tuffa in quella carta; null = si torna davanti al muro */
    zoom(id) { zId = id; if (id !== null && carte.has(id)) zUlt = id; ridisegna(); },
    scrigno(on) { apri = !!on; ridisegna(); },
    go(i) { vuole = ((i % 4) + 4) % 4; if (k >= 1 && vuole !== cur) parti(vuole); },   // a metà cammino: finisce svelto e poi riparte
    pick(ndc, cam) { ray.setFromCamera(ndc, cam); const h = ray.intersectObjects(tocca, true)[0];
      if (h && cur === 0 && k >= 1 && h.object.parent.userData.lato) return h.object.parent.userData.lato;   // toccato un deck: 'mine' o 'opp'
      return h && h.object.userData.i !== undefined ? h.object.userData.i : -1; },
    render(cam, rtx, t, dt, par, still) {
      R.getDrawingBufferSize(buf);
      if (buf.x !== pw || buf.y !== ph) { pw = buf.x; ph = buf.y; fx.size(pw, ph); }
      if (still) { if (vuole !== cur) { cur = vuole; luci(coppia, cur); } da = cur; k = 1; }
      else if (k < 1) { k = Math.min(1, k + dt * 1000 / DUR * (vuole !== cur ? 2 : 1)); if (k >= 1 && vuole !== cur) parti(vuole); }
      const asp = pw / ph, wide = asp > 1, base = 52;
      // l'oggetto sta nella parte libera dello schermo: sopra il pannello (telefono in piedi) o alla sua sinistra
      // (muro dei deck e scrigno non hanno pannello: stanno al centro)
      const lib = i => i === 1 || i === 2 ? 0 : 1, fuori = k >= 1 ? lib(cur) : mix(lib(da), lib(cur), smooth(k));
      if (wide) cam.setViewOffset(pw, ph, pw * 0.17 * fuori, 0, pw, ph); else cam.setViewOffset(pw, ph, 0, ph * 0.15 * fuori, pw, ph);
      cam.fov = wide ? base : Math.min(78, 2 * Math.atan(Math.tan(base / 2 * Math.PI / 180) * Math.max(1, 0.86 / asp)) * 180 / Math.PI);
      cam.updateProjectionMatrix();
      uPx = 2 * 2.3 * Math.tan(cam.fov * Math.PI / 360) / (R.domElement.clientHeight || 1);   // quanto è grande un pixel della pagina sul muro
      const zv = zId !== null && carte.has(zId) && cur === 1 && k >= 1 ? 1 : 0, av = apri && cur === 2 ? 1 : 0, passo = (v, a, ms) => still ? a : v < a ? Math.min(a, v + dt * 1000 / ms) : Math.max(a, v - dt * 1000 / ms);
      zk = passo(zk, zv, 560); if (lk !== lato) lk = zk > 0 ? lato : passo(lk, lato, 1150); if (ap !== av) { ap = passo(ap, av, av ? 950 : 650); R.shadowMap.needsUpdate = true; }
      if (stanze[1].visible || cur === 1) {
        appendi(t, dt, still);
        const x = lk > 0 ? spost() : 0; muro.fianchi.forEach(f => { f.visible = x < 0.3; });
        if (cur === 1) luciLato(coppia, x); else if (da === 1 && k < 1) luciLato(1 - coppia, x);
      }
      scr.posa(ap, t);
      cammina();
      const L = 4, lx = -(look.z - occhio.z) / L, lz = (look.x - occhio.x) / L;
      cam.position.copy(occhio); cam.position.y += Math.sin(t * 0.8) * 0.012;
      const pm = (cur === 1 || cur === 2) ? 1 - smooth(k) : 1;   // davanti ai deck e allo scrigno si guarda dritto: tutto centrato, coi bottoni veri sopra le carte
      cam.lookAt(look.x + lx * par.x * 1.4 * pm, look.y - par.y * 0.7 * pm, look.z + lz * par.x * 1.4 * pm);
      porte.forEach((p, i) => {   // si alza la porta davanti; quella dietro si richiude quando sei uscito
        const v = (i === cur && (k > 0.25 || k >= 1)) || (i === da && k < 0.55) ? 1 : 0;
        aperta[i] += (v - aperta[i]) * (still ? 1 : 1 - Math.exp(-dt * 11)); p.position.y = 3.5 * aperta[i]; stanze[i].visible = aperta[i] > 0.01;
      });
      if (k < 1) R.shadowMap.needsUpdate = true;
      for (const f of anim) f(t);
      if (mode !== rtx) { mode = rtx; R.toneMapping = rtx ? T.NoToneMapping : T.ACESFilmicToneMapping; R.toneMappingExposure = rtx ? 1 : 1.3; R.shadowMap.needsUpdate = true; }
      R.outputEncoding = T.sRGBEncoding;
      fx.disegna(sc, cam, rtx);
    },
    dispose() {
      occhi.disconnect(); fx.dispose();
      for (const m of carte.values()) m.p.userData.tn.dispose();
      sc.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { if (m.map) m.map.dispose(); m.dispose(); } if (o.shadow && o.shadow.map) o.shadow.map.dispose(); });
      Object.values(TX).flat().forEach(x => x.dispose());
      R.shadowMap.enabled = ombre.on; R.shadowMap.type = ombre.tipo; R.shadowMap.autoUpdate = ombre.auto;
      R.toneMapping = T.NoToneMapping; R.toneMappingExposure = 1; R.outputEncoding = T.LinearEncoding;
    },
  };
}

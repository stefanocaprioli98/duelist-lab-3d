/* ============================================================
   Duelist Lab 3D · TEMA «TEMPIO» (sfondo 3D della home, usato da home3d.js)
   - una sala centrale con 4 porte di pietra e, dietro, 4 stanze: Gioca (tavolo del duello), Replay (bacheca di papiro con l'elenco delle partite),
     Deck (scrigno d'oro coi deck dentro, tempio-scrigno.js), Impostazioni (macchina di ingranaggi; ossa, vasi e lanterne in tempio-arredi.js)
   - cambiando scheda si esce dalla stanza, ci si gira nella sala, la porta di pietra si alza e si entra nell'altra
   - cambi veloci di scheda: il cammino in corso si affretta e poi riparte verso l'ultima scelta
   - luce «RTX» (Grafica Alta, o Auto finché il telefono regge): pavimento a specchio, bagliore, ombre; altrimenti resa semplice
   - Gioca: in alto sul muro di fondo la finestra tonda con sole e luna che passano (tempio-finestra.js); lì il faro del soffitto fa da sole o da luna
   - colori: TEMPIO_COL (5 palette oro, nero e verde), scelti con data-tempio su <html>
   - sul tavolo ci sono i due deck scelti, con copertina e nome: decks({ mine, opp }); toccandone uno pick dà 'mine' o 'opp'
   - stanza 1 = bacheca (scheda Replay), stanza 2 = scrigno (scheda Deck): lo scambio con le schede è in home3d.js
   - Replay: elenco scritto dalla pagina sopra al papiro (lista vuota = solo papiro, lungo quanto l'elenco); con una lista appende carte, e il posto lo decide la pagina (bottoni trasparenti veri): bacheca(lista, corpo), zoom(id | null)
   - Deck: scrigno con l'occhio del Millennio; scrigno(true | false) lo apre e lo chiude: mentre il coperchio si alza la telecamera sale sopra la cassa
   makeTempio(renderer, retro, ridisegna) → { decks(d), go(i), pick(ndc, cam), render(cam, rtx, t, dt, _, still), dispose() }
   ============================================================ */
import { riquadro } from './ritaglio.js';
import { teschioGeo, teschioTex, teschioMat, arredi } from './tempio-arredi.js';
import { jukebox } from './tempio-jukebox.js';
import { gatto } from './tempio-gatto.js';
import { finestra, muroForato } from './tempio-finestra.js';
import { egizio } from './tempio-egizio.js';
import { pietre as caricaPietre, pbr, unaLettura } from './tempio-pietra.js';
import { aspetta, quandoPronto, svuota } from './tempio-glifi.js';
import { vasca } from './tempio-scrigno.js';
const T = window.THREE;
/* pietra, met = metallo, luce = luce calda, amb/ambk = luce d'ambiente, cielo = buio in fondo, f1/f2 = fiamme, acc = luce di ogni scheda,
   lam = luce sui muri delle stanze (se manca è quella della scheda) */
export const TEMPIO_COL = {
  oronero:   { lam: '#fff0dc', pietra: '#232226', met: '#f0b53a', luce: '#ffe2b0', amb: '#4a4038', ambk: 0.3, cielo: '#070503', forza: 0.75, neon: 1.3, tappeto: '#17120a', f1: '#ff9a2e', f2: '#ffe9a8', acc: ['#ffbe2e', '#ffd95e', '#ff9d2a', '#ffcf7a'] },
  smeraldo:  { lam: '#3ddc92', pietra: '#1f2623', met: '#f0b53a', luce: '#ffd584', amb: '#165c3c', ambk: 0.4, cielo: '#020805', forza: 0.65, neon: 1.4, tappeto: '#07170f', f1: '#ff9a2e', f2: '#ffe9a8', acc: ['#ffbe2e', '#24e884', '#ffd05a', '#3fdc8c'] },
  giada:     { lam: '#e6ffd8', pietra: '#143d2b', met: '#e6b24a', luce: '#ffe09a', amb: '#1f6b4a', ambk: 0.36, cielo: '#020a06', forza: 0.7, neon: 1.2, tappeto: '#06170f', f1: '#ffa63a', f2: '#fff0b8', acc: ['#ffcf4a', '#ffd76a', '#ffc23a', '#ffe08a'] },
  sole:      { lam: '#ffe9b0', pietra: '#54390f', met: '#ffcb45', luce: '#ffdf8a', amb: '#7a5a18', ambk: 0.2, cielo: '#0c0702', forza: 0.45, neon: 1.2, tappeto: '#1c1204', f1: '#ffa02e', f2: '#fff2b0', acc: ['#ffd23a', '#ffe780', '#ffb52e', '#ffe08a'] },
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
void main(){vec3 x=texture2D(t,v).rgb+.9*(texture2D(a,v).rgb*.35+texture2D(b,v).rgb*.35+texture2D(c,v).rgb*.4+texture2D(e,v).rgb*.45);vec2 q=v-.5;x*=1.-dot(q,q)*1.35;x=f(x*1.35);
x=mix(x*12.92,1.055*pow(max(x,.0001),vec3(.41666))-.055,step(.0031308,x));x+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.012;gl_FragColor=vec4(x,1.);}`);
  const fai = (m, dove) => { pq.material = m; R.setRenderTarget(dove); R.render(ps, pc); };
  const mini = rt(), LV = 9; let fatti = new Set(), modoS = null, attesa = 0;   // riscaldamento: vedi scalda()
  const cr = new T.PerspectiveCamera(), u = { tR: { value: null }, mR: { value: new T.Matrix4() }, kR: { value: 0 } };
  return {
    // aggiunge a un materiale normale la sala vista allo specchio (piano y = 0), più forte guardando di striscio
    lucido(m) {
      m.onBeforeCompile = q => {
        Object.assign(q.uniforms, u);
        q.vertexShader = 'varying vec4 vR;varying vec3 vP;uniform mat4 mR;\n' + q.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 pw=modelMatrix*vec4(transformed,1.);vP=pw.xyz;vR=mR*pw;');
        q.fragmentShader = 'varying vec4 vR;varying vec3 vP;uniform sampler2D tR;uniform float kR;\n' + unaLettura(q.fragmentShader).replace('#include <output_fragment>', `if(kR>0.){vec2 ru=vR.xy/vR.w;ru+=(mapN.xy)*.03;
float fr=pow(1.-clamp(normalize(cameraPosition-vP).y,0.,1.),2.);float di=.0035;vec3 rc=texture2D(tR,ru).rgb*.3+(texture2D(tR,ru+vec2(0.,di)).rgb+texture2D(tR,ru-vec2(0.,di)).rgb+texture2D(tR,ru+vec2(di,0.)).rgb+texture2D(tR,ru-vec2(di,0.)).rgb)*.175;
outgoingLight+=min(rc,vec3(3.))*(.16+.75*fr)*kR*2.*pow(1.-roughnessFactor*.76,1.6);}\n#include <output_fragment>`);
      };
      return m;
    },
    size(w, h) {
      scena.setSize(w, h); const r = Math.min(innerWidth, innerHeight) < 700 ? 3 : 2; specchio.setSize(w / r | 0, h / r | 0);   // telefono: riflesso più piccolo, sulla pietra ruvida non si nota
      livelli.forEach(([x, y], i) => { const d = 4 << i, a = Math.max(2, w / d | 0), b = Math.max(2, h / d | 0); x.setSize(a, b); y.setSize(a, b); });
    },
    /* prepara in anticipo i materiali delle stanze ancora chiuse (programma della scheda grafica e immagini), uno ogni 50 millesimi:
       si disegnano in un quadratino che nessuno vede, così entrando in una stanza non c'è lo scatto della prima volta */
    pronta: false,
    scalda(sc, cam, rtx, stanze) {
      if (modoS !== rtx) { modoS = rtx; fatti = new Set(); attesa = performance.now() + 1500; this.pronta = false; }   // all'apertura si aspetta; con o senza luce RTX i programmi sono diversi
      const ora = performance.now(); if (ora < attesa) return;
      attesa = ora + 50; let o = null;
      const nome = (x, m) => m.uuid + (x.isInstancedMesh ? 'i' : '') + (x.receiveShadow ? 'o' : '');
      for (const s of stanze) { if (s.visible) { s.traverse(x => { if (x.material) for (const m of [].concat(x.material)) fatti.add(nome(x, m)); }); continue; }   // già a schermo
        s.traverse(x => { if (!o && x.material && [].concat(x.material).some(m => !fatti.has(nome(x, m)))) o = x; }); if (o) break; }
      if (!o) { attesa = ora + 2000; this.pronta = true; return; }   // tutto pronto: ogni tanto si guarda se c'è qualcosa di nuovo (deck, replay)
      for (const m of [].concat(o.material)) fatti.add(nome(o, m));
      const su = []; for (let x = o; x; x = x.parent) { su.push([x, x.visible]); x.visible = true; }
      const c = o.frustumCulled, ma = cam.layers.mask, ag = R.shadowMap.needsUpdate, luci = []; o.frustumCulled = false; o.layers.enable(LV);
      sc.traverse(x => { if (x.isLight && !x.layers.isEnabled(LV)) { x.layers.enable(LV); luci.push(x); } });
      cam.layers.set(LV); R.shadowMap.needsUpdate = false;
      if (rtx) R.setRenderTarget(mini); else { R.setRenderTarget(null); R.setScissorTest(true); R.setScissor(0, 0, 1, 1); }   // senza RTX si disegna sulla pagina: un punto solo, coperto subito dopo
      try { R.render(sc, cam); } finally { R.setScissorTest(false); cam.layers.mask = ma; R.shadowMap.needsUpdate = ag; o.frustumCulled = c; o.layers.disable(LV); for (const [x, v] of su) x.visible = v; }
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
    dispose() { [mini, scena, specchio, ...livelli.flat()].forEach(x => x.dispose()); [mLuci, mSfoca, mFine].forEach(m => m.dispose()); pq.geometry.dispose(); },
  };
}

/* ---------- la sala, le porte e le 4 stanze ---------- */
function costruisci(P, back, lucido, R, ridisegna) {
  let seme = 5; const rnd = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  const sc = new T.Scene(), W = new T.Group(), anim = [], tocca = []; sc.add(W);
  const buio = new T.Color(P.cielo).multiplyScalar(0.5); sc.background = buio; sc.fog = new T.Fog(buio, 14, 34);
  const TX = {};
  const tela = (w, h, f) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
  };
  const tCarta = c => tela(128, 186, (g, w, h) => {
    g.fillStyle = '#17110d'; g.fillRect(0, 0, w, h); g.fillStyle = c; g.fillRect(6, 6, w - 12, h - 12);
    g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(13, 13, w - 26, 15);
    const q = g.createRadialGradient(64, 84, 4, 64, 84, 56); q.addColorStop(0, '#d8cfb8'); q.addColorStop(0.16, c); q.addColorStop(1, '#130f22');
    g.fillStyle = q; g.fillRect(14, 34, w - 28, w - 28); g.fillStyle = 'rgba(255,250,235,.85)'; g.fillRect(13, 142, w - 26, 30);
  });
  /* mattoni di pietra nera venata (muri), pietra intera (capitelli, piano del tavolo), oro battuto: mappe già pronte */
  const PT = caricaPietre(R, TX, () => ridisegna()), rP = PT.serie('pietra', '#1b1a19'), rI = PT.serie('intera', '#24221f'), vena = { img: null }, conVena = [];
  aspetta(PT.vena.then(i => { vena.img = i; if (i) conVena.forEach(f => f()); }));
  TX.pietra = rP.map; TX.pav = PT.copia(rP.map, 'pavC'); TX.pav.repeat.set(14, 14);
  // bagliore: bianco su nero senza trasparenza (si somma alla scena); col canvas trasparente l'iPhone lasciava puntini colorati ai bordi
  TX.alone = tela(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 63); q.addColorStop(0, '#fff'); q.addColorStop(0.3, '#595959'); q.addColorStop(1, '#000'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  TX.alone.encoding = T.LinearEncoding;
  TX.fronti = [0, 1].map(() => tela(384, 538, (g, w, h) => { g.fillStyle = P.tappeto; g.fillRect(0, 0, w, h); }));
  TX.vs = tela(168, 104, (g, w, h) => { g.font = '700 92px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#0b0a08'; g.strokeText('VS', w / 2, h / 2 + 5); g.fillStyle = '#fff4d0'; g.fillText('VS', w / 2, h / 2 + 5); });
  TX.dorso = new T.TextureLoader().load(back); TX.dorso.encoding = T.sRGBEncoding; TX.dorso.anisotropy = 4;   // retro originale
  TX.carte = ['#c9762e', '#2f9c8a', '#a63d77', '#d8b45a', '#5d7fd0', '#8450b8'].map(tCarta);

  const std = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0.02, ...o });
  const luceM = (c, k = 1) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) });
  const pietre = {}, pietra = (k = 1) => pietre[k] || (pietre[k] = pbr(std(new T.Color(P.pietra).multiplyScalar(k * 7), { ...rP, normalScale: new T.Vector2(1.2, 1.2), roughness: 1, metalness: 0 }), true));
  const K = new T.MeshStandardMaterial();   // oro: diventa uguale a E.oro appena c'è (sotto)
  const add = (p, g, m, x = 0, y = 0, z = 0, o) => { const a = new T.Mesh(g, m); a.position.set(x, y, z); a.castShadow = a.receiveShadow = !m.isMeshBasicMaterial; if (o) a.rotation.set(...o); p.add(a); return a; };
  const box = (p, m, w, h, d, x, y, z, o) => {   // sulla pietra i blocchi restano della stessa misura su ogni faccia
    const g = new T.BoxGeometry(w, h, d);
    if (m === K || m.map === TX['pbr-oro-c']) { const u = g.attributes.uv, D = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) u.setXY(i, u.getX(i) * D[i >> 2][0] / 0.8, u.getY(i) * D[i >> 2][1] / 0.8); }   // l'oro ha la stessa grana su ogni pezzo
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
    b.position.set(v * 0.64, 1.95, 0); b.userData.lato = lato; scatole[n] = b;
    let x = v, prima = 0;   // x = lato attuale (-1 … 1): allo scambio le scatole girano l'una attorno all'altra
    anim.push(t => {
      const meta = b.userData.lato === 'mine' ? -1 : 1, dt = Math.min(0.1, Math.max(0, t - prima)); prima = t;
      x += (meta - x) * (1 - Math.exp(-dt * 7)); if (Math.abs(meta - x) < 0.004) x = meta;
      const q = Math.sqrt(Math.max(0, 1 - x * x));
      b.position.set(x * 0.64, 1.95 + Math.sin(t * 1.4 + n * 1.6) * 0.035, meta * q * -0.45); b.rotation.set(0, -x * 0.32 + Math.sin(t * 0.7 + n) * 0.06, 0);
    });
    return b;
  }
  /* ---- arredi della sala: candele, teschi e colonne ---- */
  const O3 = new T.Object3D();
  /* la stessa forma ripetuta in un disegno solo. L = [x, y, z, grandezza, giro, altezza] */
  const schiera = (p, g, m, L) => { const q = new T.InstancedMesh(g, m, L.length); L.forEach(([x, y, z, s = 1, ry = 0, h = 1], i) => { O3.position.set(x, y, z); O3.rotation.set(0, ry, 0); O3.scale.set(s, s * h, s); O3.updateMatrix(); q.setMatrixAt(i, O3.matrix); }); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; p.add(q); return q; };
  const tornio = (P2, n, lobi, k) => {   // profilo girato attorno all'asse, con lobi (fasci di papiro, cera colata)
    const g = new T.LatheGeometry(P2.map(v => new T.Vector2(...v)), n), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const an = Math.atan2(a.getZ(i), a.getX(i)), q = 1 - k * (1 - Math.abs(Math.cos(an * lobi / 2))); a.setX(i, a.getX(i) * q); a.setZ(i, a.getZ(i) * q); }
    g.computeVertexNormals(); return g;
  };
  // alone morbido delle fiamme: si spegne piano, senza il bordo a palla
  TX.aura = tela(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 12; i++) { const k = i / 12, v = Math.round(255 * Math.pow(1 - k, 3.2)); q.addColorStop(k, `rgb(${v},${v},${v})`); } g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  TX.aura.encoding = T.LinearEncoding;
  TX.cera = tela(4, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ffb765'); q.addColorStop(0.3, '#e8913c'); q.addColorStop(0.42, '#7a4212'); q.addColorStop(0.62, '#2a1505'); q.addColorStop(1, '#0d0602'); g.fillStyle = q; g.fillRect(0, 0, w, h); });   // la cera s'illumina da dentro vicino alla fiamma
  const cera = std('#c9b78e', { roughness: 0.55, emissive: '#fff', emissiveMap: TX.cera, emissiveIntensity: 0.62 }), gCera = tornio([[0.085, 0], [0.075, 0.03], [0.05, 0.06], [0.046, 0.5], [0.05, 0.93], [0.044, 1], [0.0001, 0.97]], 20, 7, 0.16);
  /* fiamma disegnata dalla scheda grafica: goccia che si piega e guizza col rumore, blu alla base, stoppino scuro, cuore chiaro e punta arancio.
     È un quadrato sempre girato verso chi guarda ma dritto in piedi; quieta quasi sempre, ogni tanto un colpo d'aria */
  const tempo = { value: 3 }; anim.push(t => { tempo.value = t; });
  const mFuoco = new T.ShaderMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
    uniforms: { t: tempo, c1: { value: new T.Color(P.f1) }, c2: { value: new T.Color(P.f2) } },
    vertexShader: `attribute vec3 posto;attribute vec4 dati;varying vec2 v;varying vec2 q;
void main(){v=vec2(position.x*2.,position.y);q=dati.zw;vec4 o=modelMatrix*vec4(posto,1.);float s=length(modelMatrix[1].xyz);
vec3 d=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])+vec3(1e-5,0.,0.));o.xyz+=d*position.x*dati.x*s+vec3(0.,1.,0.)*(position.y-.09)*dati.y*s;gl_Position=projectionMatrix*viewMatrix*o;}`,
    fragmentShader: `uniform float t;uniform vec3 c1,c2;varying vec2 v;varying vec2 q;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
void main(){float r=q.x,w=q.y;float aria=smoothstep(.62,.9,n(vec2(t*.45,r*7.)));
float y=v.y,T=t*(1.6+w);float su=y*y;
float x=v.x+(n(vec2(T*.9+r*9.,y*1.6-T*1.3))-.5)*su*(.35+aria*.9+w*.9)+sin(t*.8+r*20.)*.08*su+(n(vec2(v.x*3.+r*5.,y*4.-T*2.6))-.5)*(.1+.34*w)*y;
float alt=.86+(n(vec2(T*.8,r*13.))-.5)*(.12+.3*aria+.2*w);float k=clamp(y/alt,0.,1.);
float larg=.44*pow(k+.02,.42)*pow(1.-k,.72)*1.55;
float d=abs(x)/max(larg,.001);float corpo=1.-smoothstep(.35,1.,d);corpo*=smoothstep(0.,.05,y)*step(y,alt);
float cuore=(1.-smoothstep(.0,.78,d))*smoothstep(.1,.36,k)*(1.-smoothstep(.62,.98,k));
float scuro=(1.-smoothstep(0.,.5,d))*(1.-smoothstep(.06,.24,k))*(1.-w);
float blu=(1.-smoothstep(.3,1.05,d))*(1.-smoothstep(.02,.2,k))*smoothstep(0.,.03,y)*(1.-w);
vec3 c=mix(c1*vec3(1.,.72,.55),c1*1.25,smoothstep(.95,.35,k))*corpo*1.1+mix(c2,vec3(1.,.93,.78),.5)*cuore*1.25;
c*=1.-scuro*.72;c+=vec3(.05,.16,.62)*blu*.55;c*=.9+.16*n(vec2(t*5.,r*31.));
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}` });
  /* L = [x, y, z, larghezza, altezza, vivacità 0 candela … 1 braciere]: tutte le fiamme di un gruppo in un disegno solo */
  function fuochi(p, L) {
    const b = new T.PlaneGeometry(1, 1); b.translate(0, 0.5, 0); const g = new T.InstancedBufferGeometry(); g.index = b.index; g.setAttribute('position', b.attributes.position);
    g.setAttribute('posto', new T.InstancedBufferAttribute(new Float32Array(L.flatMap(v => v.slice(0, 3))), 3));
    g.setAttribute('dati', new T.InstancedBufferAttribute(new Float32Array(L.flatMap(v => [v[3], v[4], rnd(), v[5] || 0])), 4)); g.instanceCount = L.length;
    const m = new T.Mesh(g, mFuoco); m.frustumCulled = false; m.raycast = () => {}; p.add(m); return m;
  }
  const mStoppino = std('#120c08', { roughness: 1 }), gStoppino = new T.CylinderGeometry(0.0045, 0.0055, 0.035, 6);
  /* candele: [x, y, z, altezza]. Stoppino, cera sciolta che brilla, fiamma e un alone caldo leggero */
  function candele(p, L) {
    schiera(p, gCera, cera, L.map(([x, y, z, h], i) => [x, y, z, 1, i * 1.7, h])); schiera(p, gStoppino, mStoppino, L.map(([x, y, z, h]) => [x, y + h + 0.008, z]));
    fuochi(p, L.map(([x, y, z, h], i) => [x, y + h + 0.012, z, 0.12, 0.2 + (i * 7 % 5) * 0.012]));
    L.forEach(([x, y, z, h], i) => {
      const l = alone(p, P.f1, 0.9, x, y + h + 0.1, z, i % 2 ? 0.2 : 0.42); l.material.map = TX.aura;
      const o = l.material.opacity; anim.push(t => { l.material.opacity = o * (0.88 + Math.sin(t * 3.1 + i * 2.3) * 0.07 + Math.sin(t * 7.7 + i * 4.1) * 0.05); });
    });
  }
  /* teschi: [x, y, z, grandezza, giro] */
  TX.osso = teschioTex(tela); const gTeschio = teschioGeo(() => { R.shadowMap.needsUpdate = true; ridisegna(); }), mTeschio = teschioMat(std, TX.osso);
  const teschi = (p, L) => schiera(p, gTeschio, mTeschio, L);
  /* colonna egizia: fusto a fascio di papiri coi geroglifici scavati che brillano appena, capitello a fiore di loto, anelli di metallo */
  const env = (() => { const s = new T.Scene(), q = (c, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.background = new T.Color(P.pietra).multiplyScalar(0.35); q(P.luce, 5, 3, 1.6, 0, 5, 4); q(P.f1, 6, 0.7, 2.6, -5, 1, 2.5); q(P.f1, 6, 0.7, 2.6, 5, 1, 2.5); q(P.luce, 2.2, 6, 0.5, 0, -1.5, 6); q('#000', 1, 9, 3, 0, -5, 1); for (let i = 0; i < 7; i++) q(P.f2, 9, 0.3, 0.6, -4.5 + i * 1.5, 2.2 + i % 2, 6);
    const g = new T.PMREMGenerator(R), t = g.fromScene(s, 0.03); g.dispose(); s.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); TX.env = t; return t.texture; })();
  const E = egizio({ P, env, std, add, box, cil, tornio, schiera, luceM, TX, anim, PT, tela, vena }); pbr(K.copy(E.oro)).envMapIntensity = 1.1; quandoPronto(() => { R.shadowMap.needsUpdate = true; ridisegna(); });   // pietra scolpita, oro e smalti
  const mCap = pbr(std(new T.Color(P.pietra).multiplyScalar(5), { ...rI, normalScale: new T.Vector2(0.8, 0.8), roughness: 1, metalness: 0 }));
  const gFusto = tornio([[0.27, 0], [0.33, 0.05], [0.345, 0.16], [0.32, 0.5], [0.285, 0.86], [0.27, 1]], 48, 8, 0.13), gLoto = tornio([[0.27, 0], [0.3, 0.12], [0.36, 0.4], [0.47, 0.72], [0.6, 0.94], [0.58, 1], [0.0001, 1]], 48, 8, 0.2);
  function colonne(p, L, alt = ALT, s = 1) {   // L = [x, z]
    const hf = alt - 1.35 * s, C = f => L.map(([x, z], i) => f(x, z, i));
    const f = schiera(p, gFusto, E.colonna, C((x, z, i) => [x, 0.34 * s, z, s, i * 0.785, hf / s])); f.castShadow = true;
    schiera(p, new T.CylinderGeometry(0.46, 0.54, 0.3, 32), mCap, C((x, z) => [x, 0.15 * s, z, s])); schiera(p, new T.CylinderGeometry(0.4, 0.42, 0.06, 32), K, C((x, z) => [x, 0.33 * s, z, s]));
    schiera(p, gLoto, mCap, C((x, z, i) => [x, 0.34 * s + hf, z, s, i * 0.785, 0.62])); schiera(p, new T.BoxGeometry(0.9, 0.2, 0.9), mCap, C((x, z) => [x, 1.06 * s + hf, z, s]));
    schiera(p, new T.TorusGeometry(0.283, 0.022, 8, 40).rotateX(Math.PI / 2), K, [0, 0.07, 0.14].flatMap(v => C((x, z) => [x, 0.3 * s + hf - v * s, z, s]))); schiera(p, new T.TorusGeometry(0.585, 0.02, 8, 40).rotateX(Math.PI / 2), K, C((x, z) => [x, 0.93 * s + hf, z, s]));
  }

  /* Gioca: tavolo di pietra col campo vero disegnato sul panno: zone tutte in verticale, 5 colonne, Terreno, Extra, Deck, Cimitero e le due Zone Mostri Extra */
  const PASSO = 0.42, FILA = [0, 0.5, 0.97], ZW = 0.32, ZH = 0.43;
  function tavolo(a) {
    const g = new T.Group(); g.scale.setScalar(0.86);
    box(g, pietra(0.85), 3.5, 0.13, 2.75, 0, 1, 0); box(g, pietra(0.62), 3.3, 0.24, 2.55, 0, 0.83, 0);
    for (const v of [-1, 1]) { E.striscia(g, 3.24, 0.2, 0, 0.83, v * 1.279, [0, v < 0 ? Math.PI : 0, 0]); E.striscia(g, 2.5, 0.2, v * 1.654, 0.83, 0, [0, v * Math.PI / 2, 0]); box(g, E.oro, 3.34, 0.02, 2.59, 0, 0.72, 0); for (const w of [-1, 1]) { box(g, E.oro, 0.11, 0.155, 0.11, v * 1.71, 1, w * 1.335); add(g, new T.SphereGeometry(0.03, 16, 12), E.oro, v * 1.765, 1, w * 1.39); } }
    for (const v of [-1, 1]) { box(g, K, 3.54, 0.03, 0.03, 0, 1.06, v * 1.375); box(g, K, 0.03, 0.03, 2.78, v * 1.75, 1.06, 0); }
    schiera(g, tornio([[0.2, 0], [0.24, 0.05], [0.13, 0.12], [0.1, 0.5], [0.13, 0.85], [0.24, 0.95], [0.24, 1]], 28, 8, 0.12), pietra(1.1), [-1, 1].flatMap(x => [-1, 1].map(z => [x * 1.4, 0, z * 1.05, 1, 0, 0.8])));
    const campo = luce => tela(1380, 1080, (c, w, h) => {
      const U = w / 3.3, X = x => w / 2 + x * U, Z = z => h / 2 + z * U, L = (col, l) => { c.strokeStyle = col; c.lineWidth = l; };
      c.fillStyle = luce ? '#000' : P.tappeto; c.fillRect(0, 0, w, h);
      if (!luce && vena.img) { c.globalAlpha = 0.6; c.drawImage(vena.img, 0, 0, w, w); c.globalAlpha = 1; }
      if (!luce) for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(${i % 2 ? '255,240,200' : '0,0,0'},.05)`; c.fillRect(rnd() * w, rnd() * h, 2, 7); }
      const ac = '#' + new T.Color(a).getHexString();
      L(luce ? 'rgba(255,255,255,.25)' : P.met, 5); c.strokeRect(22, 22, w - 44, h - 44); L(luce ? '#000' : P.met, 2); c.strokeRect(36, 36, w - 72, h - 72);
      // medaglione al centro, sotto le zone
      L(ac, 3); for (const q of [0.17, 0.2]) { c.beginPath(); c.arc(X(0), Z(0), q * U, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(X(-0.15), Z(0.085)); c.lineTo(X(0), Z(-0.17)); c.lineTo(X(0.15), Z(0.085)); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(X(-0.07), Z(0.01)); c.quadraticCurveTo(X(0), Z(-0.05), X(0.07), Z(0.01)); c.quadraticCurveTo(X(0), Z(0.06), X(-0.07), Z(0.01)); c.stroke(); c.fillStyle = ac; c.beginPath(); c.arc(X(0), Z(0.007), 0.02 * U, 0, 7); c.fill();
      const zona = (x, z, tipo) => {
        const zx = X(x) - ZW / 2 * U, zy = Z(z) - ZH / 2 * U, zw = ZW * U, zh = ZH * U, col = tipo === 'lato' ? P.met : ac;
        if (!luce) { c.fillStyle = tipo === 'mostro' || tipo === 'extra' ? 'rgba(255,220,150,.1)' : 'rgba(255,220,150,.045)'; c.fillRect(zx, zy, zw, zh); }
        c.shadowColor = col; c.shadowBlur = luce ? 12 : 0; L(col, tipo === 'lato' ? 3 : 5); c.beginPath(); c.roundRect(zx, zy, zw, zh, 9); c.stroke(); c.shadowBlur = 0;
        if (tipo === 'lato') return; L(col, 1.5); c.globalAlpha = 0.6; c.beginPath(); c.roundRect(zx + 11, zy + 11, zw - 22, zh - 22, 5); c.stroke(); c.globalAlpha = 1;
      };
      for (const v of [-1, 1]) { for (let i = -2; i <= 2; i++) { zona(i * PASSO, v * FILA[1], 'mostro'); zona(i * PASSO, v * FILA[2], 'magia'); } for (const u of [-1, 1]) for (const f of [1, 2]) zona(u * 3 * PASSO * 1.04, v * FILA[f], 'lato'); }
      for (const u of [-1, 1]) zona(u * PASSO, 0, 'extra');
    });
    TX.campo = campo(false); conVena.push(() => { const t = campo(false); TX.campo.image.getContext('2d').drawImage(t.image, 0, 0); TX.campo.needsUpdate = true; }); TX.campoLuce = campo(true);
    add(g, new T.PlaneGeometry(3.3, 2.58), pbr(std('#fff', { map: TX.campo, normalMap: rI.normalMap, normalScale: new T.Vector2(0.6, 0.6), roughness: 0.9, metalness: 0, emissive: '#fff', emissiveMap: TX.campoLuce, emissiveIntensity: 0.35 + P.neon * 0.25 })), 0, 1.068, 0, [-Math.PI / 2, 0, 0]);
    const giu = -Math.PI / 2, KC = 0.66, sul = (c, r, i) => carta(g, i, c * PASSO, 1.078, Math.sign(r) * FILA[Math.abs(r)], [giu, 0, r < 0 ? Math.PI : 0], KC);
    [[-1, 1, 0], [0, 1, 1], [1, 1, 4], [0, -1, 2], [1, -1, 5], [-1, 2, -1], [1, 2, -1], [-2, -2, -1], [0, -2, -1]].forEach(v => sul(...v));
    for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) carta(g, -1, s * 3 * PASSO * 1.04, 1.078 + i * 0.011, s * FILA[2], [giu, 0, rnd() * 0.05], KC); for (let i = 0; i < 4; i++) carta(g, -1, -s * 3 * PASSO * 1.04, 1.078 + i * 0.011, s * FILA[2], [giu, 0, rnd() * 0.05], KC); }
    for (const [n, l] of ['mine', 'opp'].entries()) g.add(scatola(n, l, a));
    alone(g, a, 1.5, 0, 1.9, -0.3, 0.16);
    const vs = add(g, new T.PlaneGeometry(0.42, 0.26), new T.MeshBasicMaterial({ map: TX.vs, transparent: true, depthWrite: false }), 0, 1.93, 0.1);
    anim.push(t => { vs.scale.setScalar(1 + Math.sin(t * 2.4) * 0.05); });
    for (let k = 0; k < 3; k++) { const r = add(g, new T.TorusGeometry(0.34 + k * 0.1, 0.008, 6, 40), luceM(a, 1), 0, 1.12, 0, [Math.PI / 2, 0, 0]); anim.push(t => { const q = (t * 0.25 + k / 3) % 1; r.position.y = 1.12 + q * 0.45; r.scale.setScalar(1 - q * 0.35); }); }
    return g;
  }
  /* Deck: muro di blocchi che scorre con la pagina; le carte dei deck si appendono con piastra() */
  /* due bacheche affiancate: 0 = Modern, 1 = Edison; ognuna scorre per conto suo, in mezzo c'è una colonna d'oro */
  const muro = { lati: [], colonna: null, fianchi: [] };   // fianchi = pareti della stanza, tolte quando si guarda la seconda bacheca
  function bacheca() {
    TX.rotoloG = tela(64, 1024, (g, w, h) => { g.fillStyle = '#a98a55'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? 'rgba(74,46,16,.12)' : 'rgba(250,228,176,.12)'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 60 + rnd() * 300); } g.fillStyle = 'rgba(50,28,8,.75)'; g.fillRect(40, 0, 3, h); g.fillStyle = 'rgba(255,236,190,.4)'; g.fillRect(43, 0, 2, h); });
    TX.spirale = tela(128, 128, g => { g.fillStyle = '#c0a068'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#4a2c10'; g.lineWidth = 2.4; g.beginPath(); for (let a = 0; a < 50; a += 0.1) g.lineTo(64 + Math.cos(a) * a * 1.25, 64 + Math.sin(a) * a * 1.25); g.stroke(); });
    TX.ombraR = tela(8, 64, (g, w, h) => { g.clearRect(0, 0, w, h); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(20,9,0,.85)'); q.addColorStop(1, 'rgba(20,9,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
    const mRotolo = std('#d8c496', { map: TX.rotoloG, roughness: 0.95 }), mSpirale = std('#d8c496', { map: TX.spirale, roughness: 0.95 }), mLaccio = std('#5e1a12', { roughness: 0.7 }), mOmbraR = new T.MeshBasicMaterial({ map: TX.ombraR, transparent: true, depthWrite: false });
    const g = new T.Group(), L = 14;
    for (const b of [0, 1]) {
      const t = PT.copia(rP.map, 'muro' + b), m = pbr(std(new T.Color(P.pietra).multiplyScalar(5.6), { ...rP, map: t, normalScale: new T.Vector2(1.2, 1.2), roughness: 1, metalness: 0 }));
      const lato = new T.Group(), p = add(g, new T.PlaneGeometry(L, 9), m, 0, 3, 0), u = p.geometry.attributes.uv;
      for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * L / 2.4, u.getY(i) * 9 / 2.4);
      // foglio di papiro srotolato: lungo quanto l'elenco dei deck, arrotolato in cima e in fondo su due aste d'oro
      const rp = E.papiro(b), tp = rp.map, foglio = add(lato, new T.PlaneGeometry(1, 1), std('#fff', { ...rp, normalScale: new T.Vector2(0.9, 0.9), roughness: 0.95, transparent: true }), 0, 0, 0.03);
      // rotolo: carta avvolta (si vede la spirale), due legacci e i pomelli d'oro torniti; ombra sul foglio
      const rotolo = j => { const o = new T.Group(); lato.add(o); const c = cil(o, mRotolo, 0.062, 0.062, 1, 0, 0, 0.075, 24); c.rotation.z = Math.PI / 2;
        const t = [-1, 1].map(v => { const x = new T.Group(); x.userData.v = v; o.add(x); add(x, E.gPomo, E.oro, 0, 0, 0.075, [0, 0, -v * Math.PI / 2]); add(x, new T.CylinderGeometry(0.063, 0.063, 0.004, 24), mSpirale, 0, 0, 0.075, [0, 0, Math.PI / 2]); for (const d of [0.14, 0.17]) add(x, new T.TorusGeometry(0.064, 0.007, 8, 24), mLaccio, -v * d, 0, 0.075, [0, Math.PI / 2, 0]); return x; });
        const om = add(o, new T.PlaneGeometry(1, 0.16), mOmbraR, 0, j ? 0.09 : -0.09, 0.036); if (j) om.rotation.z = Math.PI; o.userData = { c, t, om }; return o; };
      g.add(lato); muro.lati.push({ g: lato, p, tex: t, meta: L / 2, foglio, tp, rotoli: [rotolo(0), rotolo(1)] });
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
  const scr = { posa() {}, vasca: null, soffitto: null };
  function scrigno(a) {
    const g = new T.Group(), q = new T.Group(), scuro = std(P.tappeto, { roughness: 0.6 });   // q = sole d'oro sul muro: sale via quando ci si avvicina ai deck
    box(g, M2, 3.3, 0.22, 2.2, 0, 0.11, 0); box(g, M, 2.7, 0.22, 1.75, 0, 0.33, 0);
    const y0 = 0.44, L = 2, H = 0.72, D = 1.15, KO = E.oro, EB = E.ebano, coppie = [-1, 1], ebN = '#120c08';   // cofano d'ebano: oro solo su spigoli, cordoni e segni
    /* cornice egizia attorno a una scatola: profilo [quanto sporge, y] che gira sui 4 lati */
    const giroCorn = (p, prof, x, y, z, m = EB, l = L, d = D) => { const v = new T.LatheGeometry(prof.map(([e, h]) => new T.Vector2(Math.SQRT2 * (0.5 + e), h)), 4).rotateY(Math.PI / 4).toNonIndexed(), q = v.attributes.position; for (let i = 0; i < q.count; i++) { const X = q.getX(i), Z = q.getZ(i), e = Math.max(Math.abs(X), Math.abs(Z)) - 0.5; q.setX(i, Math.sign(X) * (Math.min(Math.abs(X), 0.5) * l + (Math.abs(X) > 0.5 - 1e-4 ? e : 0))); q.setZ(i, Math.sign(Z) * (Math.min(Math.abs(Z), 0.5) * d + (Math.abs(Z) > 0.5 - 1e-4 ? e : 0))); } v.computeVertexNormals(); return add(p, v, m, x, y, z); };
    const ca = new T.Group(); g.add(ca);   // la cassa sta a parte: con tanti deck si allunga (tempio-scrigno.js)
    // cassa: fondo e 4 sponde (dentro è vuota)
    box(ca, scuro, L, 0.06, D, 0, y0 + 0.03, 0);
    for (const v of coppie) { box(ca, EB, 0.08, H, D, v * (L / 2 - 0.04), y0 + H / 2, 0); box(ca, EB, L, H, 0.08, 0, y0 + H / 2, v * (D / 2 - 0.04)); }
    // zoccolo a gradini, gola che si allarga in cima, cordone
    giroCorn(ca, [[0.1, 0], [0.1, 0.05], [0.075, 0.06], [0.075, 0.1], [0.04, 0.115], [0.04, 0.13], [0, 0.14]], 0, y0 - 0.02, 0);
    giroCorn(ca, [[0, 0], [0.022, 0.01], [0.022, 0.028], [0.002, 0.038], [0.006, 0.07], [0.03, 0.105], [0.065, 0.122], [0.065, 0.142], [0, 0.142]], 0, y0 + H - 0.145, 0);
    giroCorn(ca, [[0.074, 0], [0.082, 0.004], [0.082, 0.014], [0.074, 0.018]], 0, y0 + 0.018, 0, KO); giroCorn(ca, [[0.064, 0], [0.071, 0.004], [0.071, 0.02], [0.06, 0.026]], 0, y0 + H - 0.026, 0, KO);   // filetti d'oro
    // targhe: scarabeo alato davanti, falchi e sciacalli ai lati
    const fronte1 = E.targa('targaF', 1600, 400, f => { f.ali(800, 118, 400, 170); f.glifo('scarabeo', 800, 206, 236); f.glifo('sole', 800, 72, 54); for (const v of [-1, 1]) { f.glifo('falco', 800 + v * 640, 210, 236, { sp: v }); f.glifo('ankh', 800 + v * 500, 238, 150); f.glifo('cobra2', 800 + v * 736, 214, 150, { sp: v, largo: 70 }); f.glifo('was', 800 + v * 432, 268, 118); } }, { cornice: 20, fondo: ebN, scuro: 0.8 });
    const lato1 = E.targa('targaL', 860, 400, f => { f.glifo('sciacallo', 430, 226, 170, { largo: 330 }); f.glifo('occhio', 430, 86, 84); for (const v of [-1, 1]) { f.glifo('djed', 430 + v * 250, 206, 220); f.glifo('nodo', 430 + v * 335, 206, 180); } f.riga(180, 318, 500, 10); }, { cornice: 20, fondo: ebN, scuro: 0.8 });
    add(ca, new T.PlaneGeometry(L - 0.24, 0.44), fronte1, 0, y0 + 0.345, D / 2 + 0.004); for (const v of coppie) add(ca, new T.PlaneGeometry(D - 0.22, 0.44), lato1, v * (L / 2 + 0.004), y0 + 0.345, 0, [0, v * Math.PI / 2, 0]);
    // colonnine agli angoli: fasci di papiro legati da anelli
    const gCol = tornio([[0.062, 0], [0.082, 0.05], [0.078, 0.2], [0.066, 0.62], [0.062, 0.76], [0.07, 0.8], [0.1, 0.93], [0.104, 1], [0.0001, 1]], 32, 8, 0.2), an = []; for (const v of coppie) for (const w of coppie) an.push([v * (L / 2 + 0.012), 0, w * (D / 2 + 0.012)]);
    schiera(ca, gCol, EB, an.map(([x, , z]) => [x, y0 + 0.06, z, 1, 0, H - 0.15])); schiera(ca, new T.TorusGeometry(0.071, 0.009, 8, 28).rotateX(Math.PI / 2), KO, an.flatMap(([x, , z]) => [0.1, 0.125, 0.42, 0.445, 0.47].map(y => [x, y0 + 0.06 + y, z])));
    // bordo di perle sotto la gola
    const gPerla = new T.SphereGeometry(0.0125, 10, 8), pl0 = []; for (let i = 0; i < 48; i++) pl0.push([-0.86 + i * 1.72 / 47, y0 + 0.578, D / 2 + 0.008]); for (const v of coppie) for (let i = 0; i < 25; i++) pl0.push([v * (L / 2 + 0.008), y0 + 0.578, -0.44 + i * 0.88 / 24]); schiera(ca, gPerla, KO, pl0);
    // coperchio
    const lid = new T.Group(); lid.position.set(0, y0 + H, -D / 2 - 0.03); g.add(lid);
    const DD = D + 0.12, s = new T.Shape([[0, 0], [DD, 0], [DD, 0.16], [0.3, 0.6], [0, 0.6]].map(([x, y]) => new T.Vector2(x, y)));
    const lg = new T.ExtrudeGeometry(s, { depth: L + 0.12, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }); { const u = lg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * 0.5, u.getX(i)); }   // venature per il lungo
    lg.rotateY(-Math.PI / 2); lg.translate((L + 0.12) / 2, 0, 0);
    add(lid, lg, EB); for (const [y, z] of [[0.004, DD + 0.018], [0.162, DD + 0.016], [0.604, 0.3]]) add(lid, new T.CylinderGeometry(0.013, 0.013, L + 0.15, 10), KO, 0, y, z, [0, 0, Math.PI / 2]);
    const inc = Math.atan2(0.44, DD - 0.3), lung = Math.hypot(0.44, DD - 0.3), pl = new T.Group(); pl.position.set(0, 0.407, (DD + 0.3) / 2 + 0.013); pl.rotation.x = inc - Math.PI / 2; lid.add(pl);   // piano inclinato: x a lato, y verso l'alto del coperchio, z in fuori
    const sopra = E.targa('targaC', 1300, 720, f => { for (let r = 0; r < 5; r++) for (let c = 0; c < 12; c++) f.glifo('stella', 100 + c * 100 + (r % 2) * 50, 110 + r * 125, 26); for (const v of [-1, 1]) { f.glifo('soleali', 650 + v * 500, 130, 110, { sp: v }); f.glifo('loto', 650 + v * 520, 590, 100, { sp: v, largo: 130 }); } }, { cornice: 26, fondo: ebN, scuro: 0.8 });
    add(pl, new T.PlaneGeometry(1.86, lung * 0.95), sopra, 0, 0, 0.004);
    const oc = std(P.acc[2], { roughness: 0.3, metalness: 0.1, emissive: P.acc[2], emissiveIntensity: 0.5 }); E.gioiello(pl, 'occhio', 0.66, oc, KO, 0.035, 0.03);
    for (const [w, h, x, y] of [[1.98, 0.03, 0, lung / 2 - 0.02], [1.98, 0.03, 0, -lung / 2 + 0.02], [0.03, lung, -0.975, 0], [0.03, lung, 0.975, 0]]) { const m = add(pl, new T.CylinderGeometry(0.018, 0.018, Math.max(w, h), 12), KO, x, y, 0.012); if (w > h) m.rotation.z = Math.PI / 2; }
    const pp = []; for (let i = 0; i < 52; i++) for (const v of coppie) pp.push([-0.94 + i * 1.88 / 51, v * (lung / 2 - 0.05), 0.012]); schiera(pl, gPerla, KO, pp);
    // frontale del coperchio e fianchi: fascia di segni in rilievo, due cobra ritti a guardia
    const fascia1 = E.targa('targaB', 1600, 116, f => { 'ankh was djed ankh occhio nodo scarabeo ankh was djed sole djed was ankh scarabeo nodo occhio ankh djed was ankh'.split(' ').forEach((n, i) => f.glifo(n, 76 + i * 72.4, 58, 66, { largo: 58 })); }, { cornice: 8, fondo: ebN, scuro: 0.8 });
    add(lid, new T.PlaneGeometry(L + 0.04, 0.148), fascia1, 0, 0.082, DD + 0.0225);
    const mCob = std('#1d5a44', { roughness: 0.3, metalness: 0.3, envMap: env, emissive: '#0c3a2a', emissiveIntensity: 0.5 }); for (const v of coppie) { const c = E.gioiello(g, 'cobra2', 0.62, mCob, KO, 0.05, 0.02); c.position.set(v * 1.36, 0.22 + 0.31, 0.5); c.rotation.y = -v * 0.35; if (v > 0) { c.scale.x = -1; } }
    // dentro: interno decorato e deck (tempio-scrigno.js), più il bagliore che esce mentre si apre
    scr.vasca = vasca({ P, E, std, add, schiera, tela, TX, g, ca, lid, bordo: y0 + H, L, D, DD, carta: dipingiCarta, nome: dipingiNome, R: R, ridisegna });
    const dentro = new T.Group(); g.add(dentro); const l1 = alone(dentro, P.luce, 3.2, 0, y0 + 0.9, 0.1, 1), l2 = alone(dentro, P.f2, 1.5, 0, y0 + 0.75, 0.2, 1);
    /* ap = coperchio aperto (0…1), su = telecamera davanti ai deck (0…1) */
    scr.posa = (ap, su, t, dt, still) => {
      const e = smooth(ap), k = 1 - su, dietro = scr.vasca.fondo() * smooth(su); lid.rotation.x = -e * 1.85; q.position.set(0, 3.05 + smooth(su) * 3.4, -1.75 - dietro); q.visible = su < 0.75; scr.muro.position.z = -3.2 - dietro; dentro.visible = ap > 0.01 && k > 0.02;
      l1.material.opacity = 0.13 * e * k; l2.material.opacity = 0.08 * e * k; l1.scale.setScalar(1.2 + e * 2.4);
      return scr.vasca.passo(ap, su, t, dt, still);
    };
    candele(g, [[-1.22, 0.22, 0.86, 0.4], [-1.08, 0.22, 0.98, 0.24], [-1.3, 0.22, 1, 0.15], [1.22, 0.22, 0.86, 0.36], [1.08, 0.22, 0.98, 0.2], [1.3, 0.22, 1, 0.27]]); teschi(g, [[-0.84, 0.22, 0.98, 0.8, 0.35], [0.84, 0.22, 0.98, 0.8, -0.35]]);
    // sole d'oro sul muro dietro
    q.position.set(0, 3.05, -1.75); g.add(q); add(q, new T.TorusGeometry(0.95, 0.06, 14, 72), KO); add(q, new T.TorusGeometry(0.84, 0.025, 10, 72), KO); add(q, new T.TorusGeometry(1.08, 0.02, 8, 72), luceM(a, 0.9));
    add(q, new T.CircleGeometry(0.84, 48), E.targa('targaS', 640, 640, f => { for (let i = 0; i < 12; i++) { const b = i / 12 * Math.PI * 2; f.glifo(i % 2 ? 'ankh' : 'soleali', 320 + Math.cos(b) * 235, 320 + Math.sin(b) * 235, i % 2 ? 92 : 72); } f.glifo('scarabeo', 320, 320, 250); }, { cornice: 6 }), 0, 0, 0);
    { const raggio = (l, w) => { const e = new T.ExtrudeGeometry(new T.Shape([[-w, 0], [w, 0], [w * 0.5, l * 0.6], [0, l], [-w * 0.5, l * 0.6]].map(v => new T.Vector2(...v))), { depth: 0.02, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.014, bevelSegments: 2 }); return e; }, A = raggio(0.36, 0.07), B = raggio(0.2, 0.045), pe = [];
      for (let i = 0; i < 32; i++) { const b = i / 32 * Math.PI * 2; add(q, i % 2 ? B : A, KO, Math.cos(b) * 1.12, Math.sin(b) * 1.12, -0.01, [0, 0, b - Math.PI / 2]); } for (let i = 0; i < 64; i++) { const b = i / 64 * Math.PI * 2; pe.push([Math.cos(b) * 0.895, Math.sin(b) * 0.895, 0.03, 1.4]); } schiera(q, gPerla, KO, pe); }
    anim.push(t => { q.rotation.z = t * 0.05; oc.emissiveIntensity = 0.3 + Math.sin(t * 1.8) * 0.16; });   // l'occhio pulsa piano
    return g;
  }
  /* Impostazioni: macchina di ingranaggi; girano più forte quando si aprono le impostazioni */
  /* metallo: riflette una stanzetta buia con candele e fessure di luce; graffi, macchie e bordi consumati */
  const graffi = (chiaro, scuro, ruggine) => tela(512, 512, (g, w, h) => { g.fillStyle = chiaro; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 90, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 3 ? scuro : ruggine); q.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.12 + rnd() * 0.4; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 900; i++) { g.globalAlpha = rnd() * 0.4; g.strokeStyle = i % 3 ? scuro : '#fff'; g.lineWidth = 0.5 + rnd(); const x = rnd() * w, y = rnd() * h, b = rnd() * 6.28, l = 6 + rnd() * 46; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke(); }
    for (let i = 0; i < 2600; i++) { g.globalAlpha = rnd() * 0.5; g.fillStyle = i % 2 ? scuro : ruggine; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2); } g.globalAlpha = 1; });
  TX.metallo = graffi('#e8e4dc', '#4a3a28', '#7a4424'); TX.metRuv = graffi('#6a6a6a', '#e8e8e8', '#b8b8b8'); TX.metRuv.encoding = T.LinearEncoding;
  const consumato = (c, k = 1) => new T.MeshStandardMaterial({ color: c, map: TX.metallo, roughnessMap: TX.metRuv, bumpMap: TX.metallo, bumpScale: 0.004, metalness: 0.92, roughness: 0.85, envMap: env, envMapIntensity: k });
  function ruota(p, m, r, n, d, x, y, z) {
    const s = new T.Shape(), giro = Math.PI * 2;
    for (let i = 0; i < n; i++) [[0, r * 0.84], [0.22, r * 0.84], [0.32, r], [0.62, r], [0.72, r * 0.84]].forEach(([f, q], j) => { const b = (i + f) * giro / n; s[i || j ? 'lineTo' : 'moveTo'](Math.cos(b) * q, Math.sin(b) * q); });
    const foro = (cx, cy, q) => { const h = new T.Path(); h.absarc(cx, cy, q, 0, giro, true); s.holes.push(h); };
    foro(0, 0, r * 0.2); if (r > 0.5) for (let i = 0; i < 5; i++) foro(Math.cos(i / 5 * giro) * r * 0.5, Math.sin(i / 5 * giro) * r * 0.5, r * 0.16);
    const o = add(p, new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 2, curveSegments: 12 }), m, x, y, z), v = d + 0.014, bul = r > 0.5 ? 10 : 6;
    // bordo rialzato, mozzo e bulloni
    add(o, new T.TorusGeometry(r * 0.76, r * 0.028, 8, 56), m, 0, 0, v); add(o, new T.TorusGeometry(r * 0.27, r * 0.045, 8, 36), m, 0, 0, v);
    const B = []; for (let i = 0; i < bul; i++) { const b = (i + 0.5) / bul * giro; B.push([Math.cos(b) * r * 0.66, Math.sin(b) * r * 0.66, v, 1]); } schiera(o, new T.CylinderGeometry(r * 0.032, r * 0.038, 0.03, 6).rotateX(Math.PI / 2), m, B);
    return o;
  }
  /* fondo della nicchia: grandi blocchi consumati, crepe, colature e fuliggine sopra le candele */
  const tNicchia = () => tela(1024, 1024, (g, w, h) => { g.fillStyle = '#161412'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 7; r++) { const y = r * h / 7; let x = -(r % 2) * 90; while (x < w) { const L = 150 + rnd() * 130, t = 52 + rnd() * 20; const q = g.createLinearGradient(0, y, 0, y + h / 7); q.addColorStop(0, `hsl(34,9%,${t + 9}%)`); q.addColorStop(0.15, `hsl(34,8%,${t}%)`); q.addColorStop(1, `hsl(34,8%,${t - 14}%)`); g.fillStyle = q; g.beginPath(); g.roundRect(x + 4, y + 4, L - 8, h / 7 - 8, 9); g.fill(); x += L; } }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd() < 0.6 ? '0,0,0' : '255,246,226'},${rnd() * 0.2})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 4, 1 + rnd() * 3); }
    for (let i = 0; i < 60; i++) { const x = rnd() * w, y = rnd() * h, r = 20 + rnd() * 80, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(12,9,6,${rnd() * 0.45})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.lineCap = 'round'; for (let i = 0; i < 16; i++) { let x = rnd() * w, y = rnd() * h; const dx = (rnd() - 0.5) * 18; for (let k = 0; k < 16; k++) { g.strokeStyle = 'rgba(6,4,3,.9)'; g.lineWidth = Math.max(0.6, 4.5 - k * 0.28); g.beginPath(); g.moveTo(x, y); g.lineTo(x += dx + (rnd() - 0.5) * 22, y += 9 + rnd() * 16); g.stroke(); } }
    for (let i = 0; i < 40; i++) { const x = rnd() * w, y = rnd() * h * 0.6, q = g.createLinearGradient(0, y, 0, y + 260); q.addColorStop(0, 'rgba(8,6,4,.4)'); q.addColorStop(1, 'rgba(8,6,4,0)'); g.fillStyle = q; g.fillRect(x, y, 3 + rnd() * 12, 260); }
  });
  const ingr = { posa() {}, juke: null };
  function officina(a) {
    const g = new T.Group(), mix3 = (c, k) => new T.Color(P.met).lerp(new T.Color(c), k), K = consumato(mix3('#fff', 0.08), 1.25), K2 = consumato(mix3('#6a5236', 0.6), 1.1), K3 = consumato(mix3('#6a2c14', 0.7), 1);
    // nicchia di pietra: fondo a blocchi, cornice coi geroglifici, zoccolo e cornicione
    TX.nicchia = tNicchia(); const nic = std(new T.Color(P.pietra).multiplyScalar(1.15), { map: TX.nicchia, bumpMap: TX.nicchia, bumpScale: 0.05, roughness: 0.92, emissive: P.luce, emissiveMap: TX.nicchia, emissiveIntensity: 0.035 }); add(g, new T.PlaneGeometry(3.9, 3.5), nic, 0, 1.75, -0.32);
    for (const v of [-1, 1]) { box(g, pietra(0.85), 0.34, 3.5, 0.5, v * 2.08, 1.75, -0.25); const f = E.striscia(g, 3.2, 0.3, v * 2.08, 1.85, 0.005, [0, 0, Math.PI / 2]); f.receiveShadow = true; box(g, K2, 0.03, 3.5, 0.06, v * 1.92, 1.75, -0.02); }
    box(g, pietra(0.95), 4.6, 0.36, 0.6, 0, 3.68, -0.22); E.striscia(g, 4.2, 0.3, 0, 3.68, 0.085); box(g, pietra(1.05), 4.8, 0.12, 0.76, 0, 3.92, -0.18); box(g, K2, 4.62, 0.035, 0.63, 0, 3.49, -0.22);
    // quello grande al centro muove tutti gli altri: ogni dente entra nel vuoto del vicino
    // gli ingranaggi stanno in alto: sotto c'è il jukebox
    const fuoriM = g; { const g = new T.Group(); g.position.y = 0.98; g.scale.setScalar(0.84); fuoriM.add(g);
    const Y = 1.62, N0 = 20, r0 = 0.72, giro = Math.PI * 2, perno = (x, y, r, z) => { cil(g, K2, r, r, 0.12, x, y, z, 20, [Math.PI / 2, 0, 0]); add(g, new T.SphereGeometry(r * 0.55, 14, 10), luceM(a, 0.9), x, y, z + 0.06); };
    const primo = ruota(g, K, r0, N0, 0.12, 0, Y, -0.24); perno(0, Y, 0.2, -0.12);
    const altri = [[28, 12], [152, 12], [-28, 12], [208, 12], [90, 10], [270, 8]].map(([gr, n], i) => {
      const th = gr * Math.PI / 180, q = r0 * n / N0, d = (r0 + q) * 0.925, x = Math.cos(th) * d, y = Y + Math.sin(th) * d, o = ruota(g, i < 4 ? K2 : K3, q, n, 0.1, x, y, -0.23), p1 = giro / N0, p2 = giro / n; perno(x, y, q * 0.25, -0.13);
      return f => { o.rotation.z = th + Math.PI - 0.97 * p2 - (f - th + 0.47 * p1) * N0 / n; };
    });
    for (const v of [-1, 1]) { const o = ruota(g, K3, 0.62, 16, 0.06, v * 1.3, 2.86, -0.3); anim.push(t => { o.rotation.z = -v * t * 0.18; }); }   // due in ombra, dietro
    for (const q of [1.02, 1.5]) add(g, new T.TorusGeometry(q, 0.012, 8, 72), luceM(a, q > 1.2 ? 0.45 : 0.8), 0, Y, -0.27);
    const l = alone(g, a, 2.4, 0, Y, 0.1, 0.2); let f = 0;
    ingr.posa = (ap, dt) => { f += dt * (0.22 + ap * 3.2); primo.rotation.z = f; altri.forEach(h => h(f)); l.material.opacity = 0.12 + ap * 0.4; l.scale.setScalar(2.4 + ap * 1.6); };
    ingr.posa(0, 0.01); }
    ingr.juke = jukebox(g, { E, std, box, add, cil, tornio, schiera, luceM, alone, tela, TX, anim, env, pietra });
    box(g, pietra(0.8), 4.3, 0.3, 0.8, 0, 0.15, 0.2); box(g, pietra(0.95), 4.36, 0.05, 0.86, 0, 0.285, 0.2);
    arredi(g, { tela, TX, std, box, add, cil, tornio, schiera, teschi, candele, alone, K, pietra, P, a, anim, env, ridisegna: () => { R.shadowMap.needsUpdate = true; ridisegna(); } });
    candele(g, [[-1.6, 0.3, 0.42, 0.42], [-1.42, 0.3, 0.5, 0.26], [-1.74, 0.3, 0.52, 0.18], [1.6, 0.3, 0.42, 0.4], [1.42, 0.3, 0.5, 0.22], [1.76, 0.3, 0.52, 0.3], [-0.4, 0.3, 0.46, 0.14], [-0.28, 0.3, 0.52, 0.09], [0.78, 0.3, 0.42, 0.2], [-1.44, 0, 1.12, 0.5], [-0.5, 0, 1.06, 0.22], [1.5, 0, 1.2, 0.36], [0.62, 0, 1.12, 0.16]]);
    const caduta = ruota(g, K3, 0.24, 10, 0.05, 0.6, 0.06, 1.62); caduta.rotation.set(-1.45, 0, 0.3); const cad2 = ruota(g, K2, 0.17, 8, 0.04, -0.36, 0.16, 0.72); cad2.rotation.set(-0.35, 0.2, 0);
    return g;
  }

  /* dietro al tavolo: gradini di pietra pieni di candele e teschi, con l'occhio inciso nel muro */
  function altare(q, a) {
    box(q, pietra(0.7), 3.3, 1.9, 0.5, 0, 0.95, -2.6); box(q, pietra(0.8), 3.5, 1.45, 0.4, 0, 0.72, -2.2); box(q, K, 3.34, 0.03, 0.52, 0, 1.9, -2.6); box(q, K, 3.54, 0.03, 0.42, 0, 1.45, -2.2);
    candele(q, [[-1.3, 1.91, -2.55, 0.44], [-1.1, 1.91, -2.48, 0.26], [-0.74, 1.91, -2.6, 0.5], [-0.32, 1.91, -2.52, 0.3], [0.32, 1.91, -2.52, 0.34], [0.76, 1.91, -2.6, 0.46], [1.12, 1.91, -2.48, 0.22], [1.33, 1.91, -2.55, 0.4], [-1.5, 1.46, -2.15, 0.26], [1.5, 1.46, -2.15, 0.3], [-1.95, 0, -0.5, 0.75], [-1.85, 0, -0.2, 0.5], [1.95, 0, -0.5, 0.7], [1.84, 0, -0.18, 0.46]]);
    teschi(q, [[0, 1.91, -2.52, 1.25, 0], [-1.2, 1.46, -2.12, 1.1, 0.35], [1.2, 1.46, -2.12, 1.1, -0.3]]);
    for (const [w, y, z, h] of [[3.2, 1.24, -1.995, 0.26], [3, 1.68, -2.345, 0.24]]) E.striscia(q, w, h, 0, y, z);
    // stele, sotto la finestra: lastra scolpita, occhio di Horus a smalto e oro, gola in cima e due cobra d'oro ai lati
    const S = new T.Group(); S.position.set(0, 2.6, -2.86); S.scale.setScalar(0.64); q.add(S); box(S, pietra(1), 2.16, 1.24, 0.12, 0, 0, 0); const oroS = pbr(E.oro.clone()); oroS.color.multiplyScalar(0.24); oroS.envMapIntensity = 0.5; box(S, oroS, 2.02, 1.1, 0.02, 0, 0, 0.062);
    add(S, new T.PlaneGeometry(1.98, 1.06), E.targa('targaO', 1200, 642, f => { for (let r = 0; r < 4; r++) for (let c = 0; c < 11; c++) f.glifo('stella', 100 + c * 100 + (r % 2) * 50, 110 + r * 140, 24); for (const v of [-1, 1]) { f.glifo('djed', 600 + v * 500, 321, 300); f.glifo('ankh', 600 + v * 420, 470, 130); f.glifo('ankh', 600 + v * 420, 170, 130); } }, { cornice: 40, scuro: 0.42 }), 0, 0, 0.075);
    const m = std(P.acc[2], { roughness: 0.35, emissive: P.acc[2], emissiveIntensity: 0.55 }), o = E.gioiello(S, 'occhio', 0.78, m, oroS, 0.05, 0.035); o.position.z = 0.08; anim.push(t => { m.emissiveIntensity = 0.34 + Math.sin(t * 1.1) * 0.14; });
    box(S, E.oro, 2.24, 0.05, 0.18, 0, 0.64, 0.02); box(S, pietra(1.05), 2.44, 0.13, 0.26, 0, 0.73, 0.04); for (const v of [-1, 1]) { const c = E.gioiello(S, 'cobra2', 0.86, std('#1d5a44', { roughness: 0.35, emissive: '#0c3a2a', emissiveIntensity: 0.5 }), E.oro, 0.05, 0.025); c.position.set(v * 1.42, -0.06, 0.02); if (v > 0) c.scale.x = -1; }
  }

  /* sala centrale: pavimento lucido, cerchio col triangolo, soffitto buio */
  add(W, new T.CircleGeometry(30, 48), lucido(std(new T.Color(P.pietra).multiplyScalar(1.7), { ...rP, map: TX.pav, normalScale: new T.Vector2(0.8, 0.8), roughness: 0.95, metalness: 0 })), 0, 0, 0, [-Math.PI / 2, 0, 0]);
  add(W, new T.RingGeometry(1.7, 1.85, 64), luceM(P.luce, 0.7), 0, 0.015, 0, [-Math.PI / 2, 0, 0]); add(W, new T.CircleGeometry(1.1, 3), luceM(P.luce, 0.35), 0, 0.012, 0, [-Math.PI / 2, 0, Math.PI / 2]);
  add(W, new T.CircleGeometry(12, 40), new T.MeshBasicMaterial({ color: buio }), 0, ALT + 3, 0, [Math.PI / 2, 0, 0]);
  let fin; const porte = [], stanze = [], M = pietra(), M2 = pietra(0.7);
  [tavolo, bacheca, scrigno, officina].forEach((fa, i) => {
    const g = new T.Group(), a = P.acc[i]; g.rotation.y = -i * Math.PI / 2; W.add(g);
    for (const s of [-1, 1]) {   // muro, colonna con anelli di metallo e braciere acceso
      box(g, M, 4.4, ALT, 0.8, s * 3.8, ALT / 2, -R0);
      cil(g, K, 0.2, 0.07, 0.24, s * 1.95, 1.95, -R0 + 1.5, 12);
      fuochi(g, [[s * 1.95, 2.05, -R0 + 1.5, 0.42, 0.8, 1], [s * 1.95 - 0.08, 2.05, -R0 + 1.46, 0.26, 0.5, 1], [s * 1.95 + 0.09, 2.05, -R0 + 1.53, 0.24, 0.44, 1]]);
      const f = alone(g, P.f1, 1.7, s * 1.95, 2.35, -R0 + 1.5, 0.75); f.material.map = TX.aura;
      anim.push(t => { f.material.opacity = 0.5 + Math.sin(t * 5 + i * 3 + s) * 0.05 + Math.sin(t * 11 + s) * 0.04; });
    }
    colonne(g, [[-2.3, -R0 + 1], [2.3, -R0 + 1]], ALT, 1.15);
    box(g, M, 3.4, ALT - 3.6, 0.8, 0, 3.6 + (ALT - 3.6) / 2, -R0); box(g, K, 3.5, 0.16, 0.95, 0, 3.62, -R0);
    const oc = new T.Group(); oc.position.set(0, 4.6, -R0 + 0.45); g.add(oc);   // occhio sopra la porta
    add(oc, new T.TorusGeometry(0.42, 0.05, 10, 40), K); add(oc, new T.SphereGeometry(0.17, 20, 14), luceM(a, 1.2)); for (const s of [-1, 1]) box(oc, K, 1.1, 0.07, 0.05, 0, s * 0.3, 0); alone(oc, a, 1.8, 0, 0, 0.1, 0.5);
    const p = new T.Group(); g.add(p); porte.push(p);
    box(p, pietra(0.85), 3.1, 3.55, 0.3, 0, 1.78, -R0); box(p, K, 0.06, 3.5, 0.33, 0, 1.78, -R0); add(p, new T.TorusGeometry(0.6, 0.05, 8, 40), luceM(a, 0.8), 0, 1.9, -R0 + 0.17);
    const q = new T.Group(); q.position.z = -R0 - 3.9; g.add(q); stanze.push(q);   // la stanza dietro la porta
    const mu = i ? box(q, M2, 7, ALT, 0.5, 0, ALT / 2, -3.2) : muroForato(q, M2, add); if (i === 2) scr.muro = mu;   // con tanti deck la gradinata è profonda: il muro arretra
    const so = box(q, M2, 7, 0.4, 7, 0, ALT, 0); if (i === 2) scr.soffitto = so;
    for (const s of [-1, 1]) {
      const fi = box(q, M2, 0.5, ALT, 7, s * 3.6, ALT / 2, 0);
      if (i === 1) { muro.fianchi.push(fi); continue; }   // muro dei deck: niente statue davanti
    }
    if (i !== 1) { colonne(q, [[-2.15, -2.2], [2.15, -2.2], [-2.75, 0.5], [2.75, 0.5]], ALT - 0.2, 0.92); for (const v of [-1, 1]) alone(q, P.luce, 3.4, v * 1.6, 0.25, 0.6, 0.05); }
    if (i !== 1) for (const v of [-1, 1]) { E.pannello(q, [['anubi', 'horus'], 0, ['thot', 'horus'], ['thot', 'anubi']][i][v < 0 ? 0 : 1], v * 3.32, 2.5, -0.95, -v * Math.PI / 2, 1.75, M); E.striscia(q, 6.6, 0.42, v * 3.34, 4.55, 0, [0, -v * Math.PI / 2, 0]); box(q, M, 0.14, 0.1, 6.8, v * 3.3, 4.28, 0); }
    if (i === 0) { fin = finestra(q, { add, pietra, oro: E.oro, TX, ridisegna }); altare(q, a); gatto(q, { P, alone, anim, tela, TX }); }
    const o = fa(a); o.position.set(0, i === 1 ? 0 : 0.18, [0, R0 + 3.9 - MURO, -0.9, -1.2][i]); q.add(o); if (i !== 1) box(q, M, i === 3 ? 4.6 : 4.2, 0.18, [3.3, 0, 2.9, 3.5][i], 0, 0.09, [0.3, 0, o.position.z, -1][i]);
    for (const x of [p, o]) { x.traverse(m => { m.userData.i = i; }); tocca.push(x); }
  });
  /* polvere */
  const pos = new Float32Array(220 * 3); for (let i = 0; i < 220; i++) { pos[i * 3] = (rnd() - 0.5) * 18; pos[i * 3 + 1] = rnd() * 6; pos[i * 3 + 2] = (rnd() - 0.5) * 18; }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3));
  const polvere = new T.Points(pg, new T.PointsMaterial({ map: TX.alone, color: P.luce, size: 0.05, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending })); W.add(polvere);
  anim.push(t => { polvere.rotation.y = t * 0.012; polvere.position.y = Math.sin(t * 0.2) * 0.12; });
  /* luci: solo due coppie (stanza da cui esci e stanza in cui entri), spostate a ogni cambio: 4 invece di 8 */
  const diffusa = new T.HemisphereLight(P.amb, new T.Color(P.pietra).multiplyScalar(0.4), P.ambk * 1.35); sc.add(diffusa);
  const sole = new T.SpotLight(P.luce, 1.25 * P.forza, 20, 0.95, 0.7, 1.2); sole.position.set(0, 9, 0); sole.target.position.set(0, 0, 0.01); sole.castShadow = true; sole.shadow.mapSize.set(1024, 1024); sole.shadow.bias = -0.0008; sole.shadow.normalBias = 0.02; W.add(sole, sole.target);
  const coppie = [0, 1].map(() => { const a = new T.PointLight(P.luce, 1.7 * P.forza, 9, 1.6), b = new T.PointLight('#fff', 0.4 + P.neon * 0.8, 7, 1.6); W.add(a, b); return [a, b]; });
  const base = { luce: sole.color.clone(), forza: sole.intensity, amb: diffusa.color.clone(), ambk: diffusa.intensity };
  const accenti = P.acc.map(c => new T.Color(P.lam || c));
  const luci = (n, i) => { const d = dirDi(i), [a, b] = coppie[n]; a.position.copy(d).multiplyScalar(R0 + 2.6).setY(3.4); b.position.copy(d).multiplyScalar(R0 + (i === 1 ? 1.6 : i === 2 ? 5.6 : 6.3)).setY(i === 1 ? 3 : i === 2 ? 3.2 : 2.6); b.color.copy(accenti[i]); b.intensity = (0.4 + P.neon * 0.8) * (i === 1 ? 0.5 : i === 2 ? 0.7 : 0.55); a.userData.k = (i === 1 ? 1.7 : i ? 1.3 : 1.05) * P.forza; if (i === 0) { a.position.copy(d).multiplyScalar(R0 + 2.4).setY(3.6); b.position.copy(d).multiplyScalar(R0 + 5.4).setY(3.3); } if (i === 3) b.position.copy(d).multiplyScalar(R0 + 3.4).setY(2.4), b.intensity *= 0.45; };
  anim.push(t => coppie.forEach(([a], n) => { a.intensity = (a.userData.k || 0) * (0.93 + Math.sin(t * 7 + n) * 0.04 + Math.sin(t * 12.7 + n * 2) * 0.03); }));
  /* le luci della stanza dei deck seguono chi guarda, di x a lato */
  const luciLato = (n, x) => { const d = dirDi(1); coppie[n].forEach((l, j) => l.position.copy(d).multiplyScalar(R0 + (j ? 1.6 : 2.6)).setY(j ? 3 : 3.4).addScaledVector(V(-d.z, 0, d.x), x)); };
  /* penombra sopra lo scrigno aperto: si abbassa tutto e resta una candela sopra a quello che si guarda. e = 0…1 */
  const penombra = (n, e, x, y, z) => { const [a, b] = coppie[n]; a.position.lerp(V(x, y, z), e); a.intensity = mix(a.intensity, 0.62 * a.intensity / (a.userData.k || 1), e); b.intensity *= 1 - 0.9 * e; sole.intensity = 1.25 * P.forza * (1 - 0.88 * e); };
  /* Gioca: il faro del soffitto passa alla finestra. w = quanto si è in Gioca, su = quanto è acceso il faro del soffitto */
  const cielo = (w, su, t, fermo) => { const r = fin.posa(w, { sole, diffusa, base, su, t, fermo, telefono: Math.min(innerWidth, innerHeight) < 700 }); if (w > 0) coppie.forEach(([a]) => { a.intensity *= fin.candele; }); return r; };
  return { cielo, PT, penombra, ingr, luciLato, sc, anim, tocca, porte, stanze, luci, TX, scatole, muro, piastra, scr };
}

/* fronte del porta-deck: copertina a tutta altezza, chi lo usa in alto, nome del deck in basso */
function fronte(P, tex, d, lato, img) {
  const c = tex.image, g = c.getContext('2d'), w = c.width, h = c.height, B = 12;
  g.fillStyle = P.met; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, w, h); g.fillStyle = P.tappeto; g.fillRect(B, B, w - B * 2, h - B * 2);
  g.save(); g.beginPath(); g.rect(B, B, w - B * 2, h - B * 2); g.clip();
  if (img) {   // è la carta intera: si inquadra solo il disegno (senza nome e testo)
    const [x, y, iw, ih] = d.ea ? [0.05 * img.width, 0.13 * img.height, 0.9 * img.width, 0.58 * img.height] : riquadro(d.art, img.width, img.height), k = Math.max(w / iw, h / ih);
    g.drawImage(img, x + (iw - w / k) / 2, y + (ih - h / k) / 2, w / k, h / k, 0, 0, w, h);
  }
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
function dipingiNome(P, tex, nome, targa) {   // targa = lettere d'oro su una targhetta d'ebano (deck nello scrigno)
  const c = tex.image, g = c.getContext('2d'), w = c.width, h = c.height, max = w - (targa ? 30 : 8);
  g.clearRect(0, 0, w, h); const car = targa ? 'Cinzel,serif' : '"Chakra Petch",sans-serif'; g.font = `700 ${targa ? 56 : 53}px ${car}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = targa ? '#f6d998' : '#241204';
  const parole = String(nome).includes('\n') ? [] : String(nome).replace('⚠ ', '⚠\u00a0').split(/ +/);
  for (let f = targa ? 55 : 52; f > (targa ? 30 : 38) && parole.some(p => g.measureText(p).width > max); f--) g.font = `700 ${f}px ${car}`;   // una parola lunga: si scrive più piccolo invece di tagliarla
  const L = String(nome).includes('\n') ? String(nome).split('\n').slice(0, 2) : [''];   // con un a capo le due righe sono già decise
  if (L.length < 2) for (const p of parole) { const n = L.length - 1, t = (L[n] + ' ' + p).trim(); if (!L[n] || g.measureText(t).width <= max || n) L[n] = t; else L.push(p); }
  const uno = targa && L.length < 2; if (uno) for (let f = 80; f > 30; f--) { g.font = `700 ${f}px ${car}`; if (g.measureText(L[0]).width <= max) break; }   // un nome corto riempie la targhetta
  const alto = uno ? h / 2 + 3 : 40;
  L.forEach((t, i) => { let x = t; while (x.length > 1 && g.measureText(x + (x === t ? '' : '…')).width > max) x = x.slice(0, -1); g.fillText(x === t ? t : x.trim() + '…', w / 2, alto + i * (targa ? 60 : 58)); });
  if (targa) { g.globalCompositeOperation = 'destination-over'; const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#1d130c'); q.addColorStop(1, '#0d0805'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
  tex.needsUpdate = true;
}

/* ridisegna() = chiamata quando arriva una copertina (serve con «riduci movimento», dove la scena è ferma) */
export function makeTempio(R, back, ridisegna = () => {}) {
  const P = TEMPIO_COL[document.documentElement.dataset.tempio] || TEMPIO_COL.oronero;
  const fx = resa(R), CM = T.ColorManagement, prima = CM.legacyMode;
  CM.legacyMode = false;   // colori giusti in questa scena; gli altri temi restano col vecchio modo
  let X; try { X = costruisci(P, back, fx.lucido, R, ridisegna); } finally { CM.legacyMode = prima; }
  const { cielo, PT, penombra, ingr, luciLato, sc, anim, tocca, porte, stanze, luci, TX, scatole, muro, piastra, scr } = X;
  const ombre = { on: R.shadowMap.enabled, tipo: R.shadowMap.type, auto: R.shadowMap.autoUpdate };
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true;
  const buf = new T.Vector2(), ray = new T.Raycaster(), occhio = V(0, 0, 0), look = V(0, 0, 0), aperta = [1, 0, 0, 0];
  const scelti = [null, null];   // deck mostrato su ogni scatola
  let cur = 0, da = 0, vuole = 0, k = 1, pw = 0, ph = 0, mode = null, coppia = 0;
  luci(0, 0); luci(1, 0);
  const parti = i => { da = cur; cur = i; k = 0; coppia = 1 - coppia; luci(coppia, i); };
  /* dove ci si ferma in ogni stanza: a = altezza degli occhi, g = altezza dove si guarda (4 passi più avanti), d = distanza dal centro della sala */
  const VISTA = [{ a: 2.75, g: 1.25, d: 4.55 }, { a: 3, g: 3, d: MURO - 2.3 }, { a: 2.75, g: 1.15, d: 7 }, { a: 1.95, g: 1.8, d: 6.15 }];
  const alt = i => VISTA[i].a, giuDi = i => VISTA[i].g, dist = i => VISTA[i].d - (i ? 0 : innerHeight > innerWidth || innerHeight <= 620 ? -0.5 : 0);   // Gioca: sul telefono e nelle finestre basse più vicino, così l'architrave della porta resta fuori dalla vista
  const giusti = f => { const p = CM.legacyMode; CM.legacyMode = false; try { return f(); } finally { CM.legacyMode = p; } };
  /* ---- muro dei deck ---- */
  const carte = new Map(); let corpo = null, zId = null, zk = 0, ap = 0, apri = false, ai = 0, apriI = false, uPx = 0, scorri = 0, vel = 0, lato = 0, lk = 0, passoL = 4;   // lato = bacheca scelta, lk = dove siamo tra le due (0…1), passoL = distanza tra le due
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
          f.rotoli.forEach((o, j) => { o.position.set(x, y - j * alt, 0); o.userData.c.scale.y = lar * 0.985; o.userData.om.scale.x = lar * 0.97; o.userData.t.forEach(e => { e.position.x = e.userData.v * lar * 0.4925; }); });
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
    } else if (cur === 3 && ai > 0) { const q = smooth(ai); occhio.copy(B).multiplyScalar(dist(3) + q * 1.7).setY(mix(alt(3), 2.5, q)); look.copy(occhio).addScaledVector(B, 4);
    } else if (cur === 3 && ji > 0) {   // davanti al jukebox: in verticale sta sopra al pannello, in orizzontale alla sua sinistra
      const q = smooth(ji), d = R0 + 3.9 + 1.2 - 1.2 - (largo ? 1.36 : 1.9) / Math.tan(fovOra * Math.PI / 360);
      occhio.copy(B).multiplyScalar(mix(dist(3), d, q)).setY(mix(alt(3), largo ? 1.15 : 1.18, q)); look.copy(occhio).addScaledVector(B, 4).setY(mix(giuDi(3), largo ? 1.05 : -0.04, q));
    } else if (cur === 2 && ap > 0) { const q = smooth(ap); occhio.copy(B).multiplyScalar(dist(2) + q * 1.1).setY(alt(2) + q * 0.25); look.copy(occhio).addScaledVector(B, 4).setY(giuDi(2) - q * 0.3); }
  }
  let ji = 0, apriJ = false, suonaJ = false, bassiJ = null, fovOra = 52, largo = false;   // jukebox: ji = quanto si è vicini (0…1)
  let buio = false, ultimi = null, zUlt = null, su = 0;   // su = quanto la telecamera è salita sopra lo scrigno aperto
  /* dove sta e dove guarda la telecamera: da = stanza lasciata, cur = stanza scelta, k = quanto cammino è fatto (0-1) */
  /* Gioca: si misura il pannello vero e la scena si mette al centro dello spazio libero.
     Pannello sotto (telefono in piedi, PC, tablet): occhio, deck e tavolo stanno tutti tra il titolo e il pannello; se serve si inquadra
     più da lontano (z > 1) o, solo in orizzontale, più da vicino (z < 1). Pannello di fianco (telefono in orizzontale): x = spostamento verso sinistra */
  const quadro = { z: 1, y: 0, x: 0, chiave: '', n: 0 }, camQ = new T.PerspectiveCamera();
  const Y_FIN = 5;   // cima della finestra tonda
  const diLato = () => innerWidth >= innerHeight && innerHeight <= 520;   // come nel CSS (scheda Gioca di fianco)
  function inquadra(asp, fov) {
    if (quadro.n++ % 20 && quadro.chiave) return;
    const el = document.querySelector('#menu .hpage[data-page=play]'); if (!el || !el.offsetHeight || !el.offsetParent) return;
    const lato = diLato(), largo = asp > 1, barra = lato && document.querySelector('#menu .tabbar');
    quadro.x = lato ? 0.5 - el.offsetLeft / innerWidth / 2 : 0;
    const su = barra ? barra.getBoundingClientRect().top / innerHeight : (el.offsetParent.getBoundingClientRect().top + el.offsetTop) / innerHeight, ch = `${asp.toFixed(3)} ${su.toFixed(3)} ${innerHeight} ${lato}`; if (ch === quadro.chiave) return; quadro.chiave = ch;
    camQ.fov = fov; camQ.aspect = asp; camQ.position.set(0, VISTA[0].a, -dist(0)); camQ.lookAt(0, VISTA[0].g, -(dist(0) + 4)); camQ.updateMatrixWorld(); camQ.updateProjectionMatrix();
    const y = (h, z) => (1 - new T.Vector3(0, h, -R0 - 3.9 + z).project(camQ).y) / 2, alto = y(Y_FIN, -2.9), basso = y(0.95, 1.18), testa = largo && document.querySelector('#menu .home-top'), cima = testa ? testa.getBoundingClientRect().bottom / innerHeight + 0.005 : 52 / innerHeight;
    if (!largo && basso - 0.12 <= su - 0.005 && alto - 0.12 >= cima) { quadro.z = 1; return; }
    quadro.z = Math.max(largo ? 0.8 : 1.001, (basso - alto) / Math.max(0.12, su - 0.012 - cima)); quadro.y = alto - cima * quadro.z;
    if (largo || innerWidth >= 700) quadro.y -= Math.max(0, (su - 0.012 - cima) * quadro.z - (basso - alto)) / 2;   // spazio in più: metà sopra e metà sotto
  }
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
    /* deck nello scrigno: lista = [{ id, name, card, art }], body = contenitore con .db-cassa e i bottoni .db-deck[data-id] (null = solo preparati) */
    deck(...a) { ultimi = a; document.fonts.load('700 40px Cinzel').catch(() => {}).then(() => { if (ultimi === a) giusti(() => scr.vasca.lista(...a)); }); },   // prima si aspetta il carattere delle targhette
    ingranaggi(on) { apriI = !!on; ridisegna(); },
    /* jukebox: davanti = la telecamera si avvicina, suona = il papiro scorre, bassi(dt) = { livello, colpo } per la luce verde */
    juke(davanti, suona, bassi) { apriJ = !!davanti; suonaJ = !!suona; bassiJ = bassi || null; ridisegna(); },
    toccaJuke(ndc, cam) { if (cur !== 3 || k < 1) return false; ray.setFromCamera(ndc, cam); const box = new T.Box3(); ingr.juke.g.traverse(o => { if (o.isMesh) box.expandByObject(o); }); return ray.ray.intersectsBox(box); } /* solo il mobile: i bagliori sono più larghi */,
    go(i) { vuole = ((i % 4) + 4) % 4; if (k >= 1 && vuole !== cur) parti(vuole); },   // a metà cammino: finisce svelto e poi riparte
    arrivata: () => k >= 1 && vuole === cur,   // la telecamera è ferma davanti alla stanza scelta
    pick(ndc, cam) { ray.setFromCamera(ndc, cam); const h = ray.intersectObjects(tocca, true)[0];
      if (h && cur === 0 && k >= 1 && h.object.parent.userData.lato) return h.object.parent.userData.lato;   // toccato un deck: 'mine' o 'opp'
      return h && h.object.userData.i !== undefined ? h.object.userData.i : -1; },
    pronta: () => fx.pronta,   // materiali di tutte le stanze preparati
    render(cam, rtx, t, dt, _, still) {
      R.getDrawingBufferSize(buf);
      if (buf.x !== pw || buf.y !== ph) { pw = buf.x; ph = buf.y; fx.size(pw, ph); }
      if (still) { if (vuole !== cur) { cur = vuole; luci(coppia, cur); } da = cur; k = 1; }
      else if (k < 1) { k = Math.min(1, k + dt * 1000 / DUR * (vuole !== cur ? 2 : 1)); if (k >= 1 && vuole !== cur) parti(vuole); }
      const asp = pw / ph, wide = asp > 1, base = 52;
      // l'oggetto sta nella parte libera dello schermo: sopra il pannello (telefono in piedi) o alla sua sinistra
      // (solo Gioca ha il pannello: le altre stanze stanno al centro)
      const lib = i => i ? 0 : 1, fuori = k >= 1 ? lib(cur) : mix(lib(da), lib(cur), smooth(k));
      if (wide) cam.setViewOffset(pw, ph, 0, 0, pw, ph); else cam.setViewOffset(pw, ph, 0, ph * 0.12 * fuori, pw, ph);
      cam.fov = wide ? base : Math.min(78, 2 * Math.atan(Math.tan(base / 2 * Math.PI / 180) * Math.max(1, 0.86 / asp)) * 180 / Math.PI);
      if (fuori > 0) { inquadra(asp, cam.fov); if (wide ? quadro.chiave : quadro.z > 1) { const z = mix(1, quadro.z, fuori); cam.setViewOffset(pw, ph, pw * ((1 - z) / 2 + quadro.x * z * fuori), ph * mix(0, quadro.y, fuori), pw * z, ph * z); } }
      cam.updateProjectionMatrix();
      uPx = 2 * 2.3 * Math.tan(cam.fov * Math.PI / 360) / (R.domElement.clientHeight || 1);   // quanto è grande un pixel della pagina sul muro
      const zv = zId !== null && carte.has(zId) && cur === 1 && k >= 1 ? 1 : 0, av = apri && cur === 2 || su > 0.45 ? 1 : 0, passo = (v, a, ms) => still ? a : v < a ? Math.min(a, v + dt * 1000 / ms) : Math.max(a, v - dt * 1000 / ms);
      zk = passo(zk, zv, 560); if (lk !== lato) lk = zk > 0 ? lato : passo(lk, lato, 1150); if (ap !== av) { ap = passo(ap, av, av ? 950 : 650); R.shadowMap.needsUpdate = true; }
      su = passo(su, apri && cur === 2 && k >= 1 && ap > 0.42 ? 1 : 0, apri ? 1150 : 700); scr.soffitto.visible = su < 0.2;
      if (stanze[1].visible || cur === 1) {
        appendi(t, dt, still);
        const x = lk > 0 ? spost() : 0; muro.fianchi.forEach(f => { f.visible = x < 0.3; });
        if (cur === 1) luciLato(coppia, x); else if (da === 1 && k < 1) luciLato(1 - coppia, x);
      }
      const vi = apriI && cur === 3 ? 1 : 0; if (ai !== vi) { ai = passo(ai, vi, vi ? 900 : 650); R.shadowMap.needsUpdate = true; }
      if (scr.posa(ap, su, t, still ? 0 : dt, still)) R.shadowMap.needsUpdate = true; ingr.posa(ai, still ? 0 : dt);
      const vj = apriJ && cur === 3 && k >= 1 ? 1 : 0; if (ji !== vj) ji = passo(ji, vj, vj ? 900 : 650);
      if (stanze[3].visible || cur === 3) ingr.juke.posa(still ? 0 : dt, suonaJ, bassiJ);
      if (wide && ji > 0) { cam.setViewOffset(pw, ph, pw * 0.17 * smooth(ji), 0, pw, ph); cam.updateProjectionMatrix(); }
      fovOra = cam.fov; largo = wide;
      cammina();
      const L = 4, lx = -(look.z - occhio.z) / L, lz = (look.x - occhio.x) / L;
      // la visuale ondeggia piano da sola (non segue dito o mouse): tutto resta centrato. Davanti ai deck sta ferma, i bottoni veri devono restare sopra le carte
      const on = still ? 0 : cur === 1 ? 1 - smooth(k) : da === 1 ? smooth(k) : 1, ox = Math.sin(t * 0.42) * 0.07 * on, oy = Math.sin(t * 0.31 + 1) * 0.035 * on;
      cam.position.set(occhio.x + lx * ox, occhio.y + oy, occhio.z + lz * ox);
      cam.lookAt(look.x - lx * ox * 0.5, look.y, look.z - lz * ox * 0.5);
      if (su > 0) scr.vasca.posa(cam, smooth(su));   // davanti alla gradinata dei deck, agganciata all'elenco della pagina
      porte.forEach((p, i) => {   // si alza la porta davanti; quella dietro si richiude quando sei uscito
        const v = (i === cur && (k > 0.25 || k >= 1)) || (i === da && k < 0.55) ? 1 : 0;
        aperta[i] += (v - aperta[i]) * (still ? 1 : 1 - Math.exp(-dt * 11)); p.position.y = 3.5 * aperta[i]; stanze[i].visible = aperta[i] > 0.01;
      });
      if (k < 1) R.shadowMap.needsUpdate = true;
      for (const f of anim) f(t);
      const inG = k >= 1 ? +(cur === 0) : cur === 0 ? smooth(Math.max(0, (k - 0.6) / 0.4)) : da === 0 ? 1 - smooth(Math.min(1, k / 0.3)) : 0;   // uscendo da Gioca si spegne la finestra e poi si riaccende il faro; entrando il contrario
      if (cielo(inG, k >= 1 || (cur && da) ? 1 : cur === 0 ? 1 - smooth(Math.min(1, Math.max(0, (k - 0.4) / 0.2))) : smooth(Math.min(1, Math.max(0, (k - 0.3) / 0.2))), t, still)) R.shadowMap.needsUpdate = true;
      if (su > 0 || buio) { luci(coppia, cur); const l = scr.vasca.lume(); penombra(coppia, smooth(su), l.x, l.y, l.z); buio = su > 0; }   // dopo il tremolio delle luci
      if (mode !== rtx) { mode = rtx; R.toneMapping = rtx ? T.NoToneMapping : T.ACESFilmicToneMapping; R.toneMappingExposure = rtx ? 1 : 1.3; R.shadowMap.needsUpdate = true; }
      R.outputEncoding = T.sRGBEncoding;
      if (!still && k >= 1) fx.scalda(sc, cam, rtx, stanze);
      fx.disegna(sc, cam, rtx);
    },
    dispose() {
      svuota(); PT.chiudi(); ultimi = null; occhi.disconnect(); scr.vasca.via(); fx.dispose();
      for (const m of carte.values()) m.p.userData.tn.dispose();
      sc.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { if (m.map) m.map.dispose(); m.dispose(); } if (o.shadow && o.shadow.map) o.shadow.map.dispose(); });
      Object.values(TX).flat().forEach(x => x.dispose());
      R.shadowMap.enabled = ombre.on; R.shadowMap.type = ombre.tipo; R.shadowMap.autoUpdate = ombre.auto;
      R.toneMapping = T.NoToneMapping; R.toneMappingExposure = 1; R.outputEncoding = T.LinearEncoding;
    },
  };
}

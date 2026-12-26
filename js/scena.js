/* ============================================================
   Duelist Lab 3D · SCENA 3D
   Tavolo, telecamera, luci, texture disegnate, shader degli ologrammi, particelle,
   animazioni (tween) ed effetti (anelli, colonne di luce, cerchi magici, fulmini).
   Non sa niente di regole: lo usa vista.js. Three.js r149 è caricato prima (vendor/three.min.js).
   ============================================================ */
import { paintBack } from './dorso.js';
import * as FPS from './fps.js';
const THREE = window.THREE;
export { THREE };

export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- posizioni sul tavolo (lato 1 = tu, lato -1 = avversario) ---------- */
let passo = 1.3;   // distanza tra le colonne (1,2 coi terreni sperimentali, che hanno lastre più larghe)
export const COL = i => (i - 2) * passo;
export const ROW_M = 1.2, ROW_S = 2.4, SIDE_X = 3.35;   // file distanziate: un po' di spazio tra le zone
export const CW = 0.64, CH = 0.93, CT = 0.016;
const L = { DECK: 1, HAND: 2, MZONE: 4, SZONE: 8, GRAVE: 16, REMOVED: 32, EXTRA: 64 };
/* luogo del motore → punto [x, z] sul tavolo */
export function spot(side, loc, seq) {
  loc &= 0x7f;
  if (loc === L.MZONE) {
    if (seq === 5 || seq === 6) return [(seq === 5 ? COL(1) : COL(3)) * side, 0];   // Zone Mostri Extra (regole moderne)
    return [COL(seq) * side, side * ROW_M];
  }
  if (loc === L.SZONE) return seq === 5 ? [-SIDE_X * side, side * ROW_M] : [COL(seq) * side, side * ROW_S];
  if (loc === L.GRAVE) return [SIDE_X * side, side * ROW_M];
  if (loc === L.REMOVED) return [SIDE_X * side, 0];
  if (loc === L.DECK) return [SIDE_X * side, side * ROW_S];
  if (loc === L.EXTRA) return [-SIDE_X * side, side * ROW_S];
  if (loc === L.HAND) return side > 0 ? [0, 4.3] : [0, -3.25];
  return [0, 0];
}

/* ---------- renderer, scena, telecamera ---------- */
let R, scene, cam, stage, cv, ANISO = 1;
const camTarget = new THREE.Vector3(0, 0.3, 0.35);
let yaw = 0, pitch = 0.95, basePitch = 0.95, dragged = false, dist = 10, shakeAmp = 0, frameHooks = [];
let pad = { top: 0, bottom: 0 };
export const get = () => ({ R, scene, cam, stage, cv });

/* ---------- qualità grafica ----------
   alta: 2 pixel per punto (3 costava più del doppio dei pixel e su iPhone andava a scatti), tutte le particelle, bagliore (bloom) e vignettatura
   media: 1,5 pixel per punto, particelle al 70%
   bassa: 1 pixel per punto, particelle al 45%
   auto: parte da alta e scende da sola se, mentre qualcosa si muove, il telefono non tiene almeno ~48 immagini al secondo */
const QUALITY = { alta: { pr: 2, parts: 1, post: true }, media: { pr: 1.5, parts: 0.7 }, bassa: { pr: 1, parts: 0.45 } };
const LEVELS = ['alta', 'media', 'bassa'];
let qMode = 'auto', qLevel = 'alta';
const perf = { t: 0, n: 0, slow: 0 };
export const partsK = () => QUALITY[qLevel].parts;
export function setQuality(mode) {
  qMode = mode;
  qLevel = mode === 'auto' ? 'alta' : mode;
  perf.t = perf.n = perf.slow = 0;
  applyQuality();
}
export const qualityInfo = () => ({ mode: qMode, level: qLevel, pixelRatio: R ? R.getPixelRatio() : 0 });
function applyQuality() {
  if (!R) return;
  resize();
}
/* PC con schermo grande: al massimo ~3,7 milioni di pixel disegnati (come un 2560×1440), oltre non si vede la differenza
   ma la scheda video fa molta più fatica; mai sotto 1 pixel per punto (verrebbe sfocato) */
const MAX_PX = 3.7e6;
const prFor = (w, h) => Math.max(1, Math.min(devicePixelRatio, QUALITY[qLevel].pr, Math.sqrt(MAX_PX / Math.max(1, w * h))));
/* misura le immagini al secondo (solo in automatico, a pagina visibile): se restano basse scende di un livello, mai su.
   Si contano solo i momenti "vivi" (animazioni o tocchi): da fermo si disegna apposta a metà velocità e falserebbe la misura */
function watchPerf(realDt) {
  if (qMode !== 'auto' || document.hidden || realDt > 0.25 || idle) return;   // un salto lungo (app in pausa) non conta
  perf.t += realDt; perf.n++;
  if (perf.t < 2.5) return;
  const fps = perf.n / perf.t;
  perf.t = perf.n = 0;
  if (fps < FPS.soglia(48)) {
    if (++perf.slow >= 2 && qLevel !== 'bassa') { qLevel = LEVELS[LEVELS.indexOf(qLevel) + 1]; perf.slow = 0; applyQuality(); }
  } else perf.slow = 0;
}
/* risparmio batteria: senza animazioni in corso e senza tocchi da qualche secondo si disegna a 30 immagini al secondo */
let lastInput = 0, idle = false, skipOdd = false;
export const poke = () => { lastInput = performance.now(); };

export function init(stageEl, canvasEl) {
  stage = stageEl; cv = canvasEl;
  R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, QUALITY[qLevel].pr));   // poi resize() applica anche il tetto di pixel
  for (const ev of ['pointerdown', 'wheel', 'keydown']) addEventListener(ev, poke, { passive: true });
  ANISO = R.capabilities.getMaxAnisotropy();
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060812);
  scene.fog = new THREE.Fog(0x060812, 13, 28);
  cam = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
  scene.add(new THREE.AmbientLight(0x8090c0, 0.6));
  const sun = new THREE.DirectionalLight(0xffffff, 0.85);
  sun.position.set(3, 8, 6);
  scene.add(sun);
  makeTextures();
  stars();
  sky();
  dust();
  scene.add(points);
  post = makePost(); post.setSize();
  new ResizeObserver(resize).observe(stage);
  initDrag();
  requestAnimationFrame(frame);
}

/* spazio occupato in alto e in basso dall'interfaccia: il tavolo si centra nel resto */
export function setPad(top, bottom, side = 0) { pad = { top, bottom, side }; resize(); }
/* telefono in orizzontale: schermo basso, interfaccia in due colonne ai lati (stessa misura in css/duello.css) */
export const lowMQ = matchMedia('(orientation:landscape) and (max-height:520px)');
function resize() {
  if (!R) return;
  const w = stage.clientWidth, h = stage.clientHeight;
  R.setPixelRatio(prFor(w, h));
  R.setSize(w, h, false);
  if (post) post.setSize();
  cam.aspect = w / h;
  cam.clearViewOffset();
  cam.updateProjectionMatrix();
  basePitch = w < h ? 1.17 : 0.92;   // in verticale dall'alto: lo schermo stretto limita la larghezza, la prospettiva rimpicciolirebbe il campo
  if (!dragged) pitch = basePitch;
  fit(w, h);
}
/* inquadratura automatica: la distanza più vicina (e il punto guardato) con cui tutto il tavolo,
   la mano dell'avversario e gli ologrammi stanno tra la barra in alto e la mano in basso */
const FIT_PTS = [];
// angoli del tavolo (pile comprese): devono entrare tutti nello schermo
for (const x of [-3.75, 3.75]) for (const z of [-(ROW_S + 0.52), ROW_S + 0.52]) FIT_PTS.push(new THREE.Vector3(x, 0, z));
FIT_PTS.push(new THREE.Vector3(-2.6, 1.75, -ROW_M), new THREE.Vector3(2.6, 1.75, -ROW_M));
const tmpV = new THREE.Vector3();
function fit(w, h) {
  const top = pad.top + 4, bot = h - pad.bottom - 4;
  // PC (schermo largo): il tavolo non riempie tutta la larghezza, resta un po' di respiro ai lati
  // telefono in orizzontale: il tavolo sta tra le due colonne (pad.side)
  const low = lowMQ.matches, mx = low ? Math.max(4, pad.side || 0) : w >= 900 && w > h * 1.2 ? Math.max(4, w * 0.12) : 4;
  if (bot - top < 120) return;
  let best = null;
  for (let d = 6; d <= 34 && !best; d += 0.2) {
    for (let tz = -1.2; tz <= 1.6; tz += 0.1) {
      cam.position.set(0, 0.3 + d * Math.sin(pitch), tz + d * Math.cos(pitch));
      cam.lookAt(0, 0.3, tz);
      cam.updateMatrixWorld();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of FIT_PTS) {
        tmpV.copy(p).project(cam);
        const px = (tmpV.x + 1) / 2 * w, py = (1 - tmpV.y) / 2 * h;
        x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      }
      if (x0 >= mx && x1 <= w - mx && y0 >= top && y1 <= bot) {
        const slack = Math.abs((y0 - top) - (bot - y1));
        if (!best || slack < best.slack) best = { d, tz, slack };
      }
    }
  }
  if (!best) best = { d: 24, tz: 0.3 };
  // PC: la telecamera parte un po' più lontana (tavolo più piccolo, più respiro); per avvicinarti usi la rotella
  if (mx > 4 && !low) best.d *= 1.2;
  dist = best.d; camTarget.z = best.tz;
  scene.fog.near = dist + 3; scene.fog.far = dist + 18;
}

/* ---------- texture disegnate ---------- */
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = ANISO;
  return t;
}
export const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
export const T = {};
function makeTextures() {
  T.glow = canvasTex(128, 128, (g, w) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
  /* ombra morbida delle carte */
  T.shadow = canvasTex(128, 160, (g, w, h) => {
    // sfocatura con l'ombra del disegno (ctx.filter non c'è su tutti i Safari): la forma sta fuori, si vede solo l'ombra
    g.shadowColor = '#fff'; g.shadowBlur = 16; g.shadowOffsetX = 1000; g.fillStyle = '#fff'; rr(g, 24 - 1000, 24, w - 48, h - 48, 10); g.fill();
  });
  /* cornice luminosa delle Magie/Trappole scoperte */
  T.frame = canvasTex(256, 360, (g, w, h) => {
    g.shadowColor = '#fff'; g.shadowBlur = 22; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 8;
    rr(g, 26, 26, w - 52, h - 52, 14); g.stroke(); g.stroke();
  });
  /* contorno netto delle carte sul campo che puoi usare: una linea precisa attorno alla carta (niente alone sfocato) */
  T.outline = canvasTex(256, 360, (g, w, h) => {
    g.strokeStyle = '#fff'; g.lineWidth = 9; g.shadowColor = '#fff'; g.shadowBlur = 3;
    rr(g, 12, 12, w - 24, h - 24, 16); g.stroke();
  });
  /* bordino scuro sotto i segnali: li stacca da qualunque terreno, chiaro o dello stesso colore */
  T.scuroAlone = canvasTex(256, 360, (g, w, h) => { g.strokeStyle = 'rgba(0,0,0,.9)'; g.shadowColor = '#000'; g.shadowBlur = 8; g.lineWidth = 26; rr(g, 26, 26, w - 52, h - 52, 14); g.stroke(); });
  T.scuroLinea = canvasTex(256, 360, (g, w, h) => { g.strokeStyle = 'rgba(0,0,0,.9)'; g.shadowColor = '#000'; g.shadowBlur = 8; g.lineWidth = 28; rr(g, 28, 38, w - 56, h - 76, 20); g.stroke(); });
  /* mirino: carta presa come bersaglio */
  T.reticle = canvasTex(256, 256, (g, S) => {
    const c = S / 2;
    g.strokeStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 8; g.lineWidth = 6;
    g.beginPath(); g.arc(c, c, 92, 0, 7); g.stroke();
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.beginPath(); g.moveTo(c + Math.cos(a) * 70, c + Math.sin(a) * 70); g.lineTo(c + Math.cos(a) * 120, c + Math.sin(a) * 120); g.stroke(); }
  });
  /* cerchio magico sul tavolo quando si attiva una Magia/Trappola */
  T.circle = canvasTex(512, 512, (g, S) => {
    const c = S / 2, at = (a, r) => [c + Math.cos(a) * r, c + Math.sin(a) * r];
    g.strokeStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 10;
    for (const [r, l] of [[240, 4], [222, 2], [150, 3], [132, 1.5]]) { g.lineWidth = l; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
    for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; g.lineWidth = 2; g.beginPath(); g.moveTo(...at(a, 226)); g.lineTo(...at(a, i % 6 ? 232 : 238)); g.stroke(); }
    for (const off of [0, Math.PI / 3]) {
      g.lineWidth = 3; g.beginPath();
      for (let k = 0; k < 3; k++) { const p = at(off + k * 2 * Math.PI / 3 - Math.PI / 2, 150); k ? g.lineTo(...p) : g.moveTo(...p); }
      g.closePath(); g.stroke();
    }
    for (let k = 0; k < 6; k++) { g.lineWidth = 2; g.beginPath(); g.arc(...at(k * Math.PI / 3, 186), 18, 0, 7); g.stroke(); }
  });
  /* brina: cristalli che si ramificano, per il blocco di ghiaccio del negate */
  T.frost = canvasTex(256, 256, (g, S) => {
    const gr = g.createRadialGradient(S / 2, S / 2, 20, S / 2, S / 2, S * 0.75);
    gr.addColorStop(0, 'rgba(220,240,255,.25)'); gr.addColorStop(1, 'rgba(240,250,255,.85)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineCap = 'round';
    const branch = (x, y, a, len, w) => {
      if (len < 5) return;
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      branch(x2, y2, a + 0.6 + Math.random() * 0.3, len * 0.55, w * 0.7);
      branch(x2, y2, a - 0.6 - Math.random() * 0.3, len * 0.55, w * 0.7);
      branch(x2, y2, a + (Math.random() - 0.5) * 0.3, len * 0.6, w * 0.75);
    };
    for (let i = 0; i < 9; i++) branch(Math.random() * S, Math.random() * S, Math.random() * 7, 26 + Math.random() * 24, 2.2);
  });
  /* crepe del ghiaccio: si accendono un attimo prima che vada in frantumi */
  T.cracks = canvasTex(256, 256, (g, S) => {
    g.strokeStyle = '#fff'; g.shadowColor = '#bfe6ff'; g.shadowBlur = 6; g.lineWidth = 2.5;
    const c = S / 2;
    for (let i = 0; i < 9; i++) {
      let x = c, y = c, a = i / 9 * Math.PI * 2 + Math.random() * 0.3;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { a += (Math.random() - 0.5) * 0.8; x += Math.cos(a) * 22; y += Math.sin(a) * 22; g.lineTo(x, y); }
      g.stroke();
    }
  });
  /* retro delle carte: quello originale (assets/dorso-konami.webp), disegnato sulla stessa tela appena caricato
     (così tutte le carte coperte, mazzi, Extra Deck e mano avversaria si aggiornano da sole);
     finché non arriva, o senza rete, resta il retro disegnato in js/dorso.js */
  T.back = canvasTex(512, 744, paintBack);
  const orig = new Image();
  orig.onload = () => {
    const c = T.back.image, g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height); g.drawImage(orig, 0, 0, c.width, c.height);
    T.back.needsUpdate = true;
    dispatchEvent(new Event('dl3d-back'));   // anche le carte coperte nelle finestre (variabile CSS --back)
  };
  orig.src = 'assets/dorso-konami.webp';
  T.edge = canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#d9d0b8'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(90,70,40,.35)';
    for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
  });
  T.edge.wrapS = T.edge.wrapT = THREE.RepeatWrapping;
}

/* ---------- tavolo (le Zone Mostri Extra solo con le regole moderne) ---------- */
let table = null;
/* terreno sperimentale (js/terreni.js): si prepara prima del duello, perché il file si carica solo se serve.
   nome null = tavolo normale. Resta pronto tra un duello e l'altro finché non cambia la scelta */
let terr = null, polvere = null;
export async function preparaTerreno(nome, modern, effetti = true) {
  const key = nome ? `${nome}|${modern}|${effetti}` : '';
  if (terr && terr.key === key) return;
  if (terr) { scene.remove(terr.group); terr.dispose(); terr = null; }
  if (!nome) return;
  try {
    const T3 = await import('./terreni.js'), stretto = Math.min(innerWidth, innerHeight) < 700;
    if (!T3.TEMI[nome]) return;
    terr = T3.crea(nome, { modern, effetti, U: stretto ? 190 : 240, leggero: stretto });
    Object.assign(terr, { key, modern, passo: T3.PASSO });
  } catch (e) { console.error('terreno sperimentale non riuscito: resta il tavolo normale', e); terr = null; }
}
/* terreno sperimentale in uso adesso: { nome, modern } oppure null */
export const terrenoInUso = () => terr && terr.group.parent ? { nome: terr.key.split('|')[0], modern: terr.modern } : null;
/* retro delle carte come immagine (tela) */
export const retroImg = () => T.back.image;
export function buildTable(modern) {
  const nuovo = !!terr && terr.modern === !!modern;
  passo = nuovo ? terr.passo : 1.3;
  if (polvere) polvere.visible = !nuovo;
  if (terr) scene.remove(terr.group);
  if (nuovo) {
    if (table) { scene.remove(table); table.material.map.dispose(); table.material.dispose(); table.geometry.dispose(); table = null; }
    scene.add(terr.group);
    return;
  }
  if (table) { scene.remove(table); table.material.map.dispose(); table.material.dispose(); table.geometry.dispose(); }
  const tex = canvasTex(1536, 1536, (g, S) => {
    const u = S / 10, cx = S / 2;
    // colore unico su tutto il tavolo (niente centro più chiaro), bordi che sfumano nello sfondo
    g.fillStyle = '#0e1738'; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(120,160,255,.06)'; g.lineWidth = 1;
    for (let i = 0; i <= S; i += 48) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.moveTo(0, i); g.lineTo(S, i); g.stroke(); }
    const zone = ([x, z], side, label, kind) => {
      const px = cx + x * u, py = cx + z * u, w = 0.76 * u, h = 1.04 * u;
      const col = '125,175,255';   // stesso colore per tutte le zone, tue e dell'avversario
      g.strokeStyle = `rgba(${col},.6)`; g.shadowColor = g.strokeStyle; g.shadowBlur = 18; g.lineWidth = 4;
      rr(g, px - w / 2, py - h / 2, w, h, 10); g.stroke();
      g.shadowBlur = 0;
      if (label) {
        g.save(); g.translate(px, py); if (side < 0) g.rotate(Math.PI);
        g.fillStyle = `rgba(${col},.55)`; g.font = '600 19px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(label, 0, 0); g.restore();
      }
    };
    for (const side of [1, -1]) {
      for (let i = 0; i < 5; i++) { zone(spot(side, L.MZONE, i), side, '', 'm'); zone(spot(side, L.SZONE, i), side, '', 's'); }
      zone(spot(side, L.SZONE, 5), side, 'Terreno', 's');
      zone(spot(side, L.GRAVE), side, 'Cimitero', 'm');
      zone(spot(side, L.REMOVED), side, 'Bandite', 'm');
      zone(spot(side, L.DECK), side, 'Deck', 'm');
      zone(spot(side, L.EXTRA), side, 'Extra Deck', 's');
    }
    if (modern) { zone(spot(1, L.MZONE, 5), 1, 'Extra', 'x'); zone(spot(1, L.MZONE, 6), 1, 'Extra', 'x'); }
    else {
      g.strokeStyle = 'rgba(180,200,255,.22)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(120, cx); g.lineTo(S - 120, cx); g.stroke();
      g.beginPath(); g.arc(cx, cx, 70, 0, Math.PI * 2); g.stroke();
    }
    // sfumatura ai bordi: il tavolo non è più un rettangolo staccato dal cielo
    g.globalCompositeOperation = 'destination-in';
    const m = S * 0.1;
    for (const horiz of [true, false]) {
      const lg = horiz ? g.createLinearGradient(0, 0, S, 0) : g.createLinearGradient(0, 0, 0, S);
      lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(m / S, 'rgba(0,0,0,1)'); lg.addColorStop(1 - m / S, 'rgba(0,0,0,1)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = lg; g.fillRect(0, 0, S, S);
    }
    g.globalCompositeOperation = 'source-over';
  });
  table = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.35, transparent: true }));
  table.rotation.x = -Math.PI / 2;
  scene.add(table);
}
function stars() {
  const n = 500, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, b = Math.random() * 0.9 + 0.05, r = 34;
    p.set([Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r - 4, Math.sin(a) * Math.cos(b) * r], i * 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x8899cc, size: 0.12, fog: false })));
}

/* ---------- cielo: nebulosa che si muove piano dietro al tavolo ---------- */
function sky() {
  // la nebulosa costa molto (rumore a più livelli per ogni pixel): la si disegna UNA volta in un'immagine 2048×1024
  // e poi la sfera la mostra e basta, così a ogni fotogramma lo sfondo non costa quasi nulla
  const rt = new THREE.WebGLRenderTarget(2048, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const bake = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `
varying vec2 vUv;
float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
float n(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=.5; } return s; }
void main(){
  // direzione della sfera per questo punto dell'immagine (stessa mappatura delle UV di SphereGeometry)
  float ph = vUv.x * 6.2831853, th = (1. - vUv.y) * 3.1415927;
  vec3 vP = vec3(-cos(ph) * sin(th), cos(th), sin(ph) * sin(th));
  vec3 p = vP*2.2;
  float c = fbm(p + fbm(p*1.7)*1.4);
  float up = smoothstep(-.15, .7, vP.y);
  vec3 col = mix(vec3(.025,.03,.075), vec3(.16,.09,.3), smoothstep(.3,.75,c));
  col = mix(col, vec3(.05,.22,.4), smoothstep(.5,.9,fbm(p*1.3+4.)) * .8);
  col += vec3(.45,.22,.65) * pow(smoothstep(.6,.95,c), 3.) * .6;
  col += vec3(.9,.95,1.) * pow(h(floor(vP*330.)), 700.) * 1.4;   // stelline
  gl_FragColor = vec4(col * (.9 + .4*up), 1.);
}` });
  const qs = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bake);
  qs.add(quad);
  const prev = R.getRenderTarget();
  R.setRenderTarget(rt); R.render(qs, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); R.setRenderTarget(prev);
  bake.dispose(); quad.geometry.dispose();
  const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: rt.texture } }, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = texture2D(map, vUv); }` });
  // niente renderOrder: la sfera è opaca e lontana, quindi si disegna DOPO il tavolo
  // e colora solo i pixel rimasti scoperti (prima ricopriva tutto lo schermo e il tavolo ci ripassava sopra)
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(45, 32, 16), mat));
}
/* ---------- pulviscolo luminoso che fluttua sopra il tavolo ---------- */
function dust() {
  const n = 160, pos = new Float32Array(n * 3), seed = [];
  for (let i = 0; i < n; i++) { seed.push([(Math.random() - 0.5) * 11, 0.2 + Math.random() * 3.2, (Math.random() - 0.5) * 8, Math.random() * 6]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: T.glow, color: 0x9fb8ff, size: 0.07, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts); polvere = pts;
  everyFrame(t => {
    if (!pts.visible) return;
    const k = Math.round(n * partsK());
    geo.setDrawRange(0, reduce ? 0 : k);
    for (let i = 0; i < k; i++) {
      const [x, y, z, ph] = seed[i];
      pos[i * 3] = x + Math.sin(t * 0.13 + ph) * 0.6; pos[i * 3 + 1] = y + Math.sin(t * 0.21 + ph * 2) * 0.35; pos[i * 3 + 2] = z + Math.cos(t * 0.11 + ph) * 0.5;
    }
    geo.attributes.position.needsUpdate = true;
  });
}
/* ---------- bagliore (bloom) e vignettatura: la scena si disegna su una tela nascosta,
   le parti più luminose si sfocano e si sommano sopra (come le luci vere). Solo con la grafica Alta ---------- */
let post = null;
function makePost() {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  qs.add(quad);
  const V = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
  const mk = (frag, uniforms) => new THREE.ShaderMaterial({ uniforms, vertexShader: V, fragmentShader: frag, depthTest: false, depthWrite: false });
  const bright = mk(`uniform sampler2D t; varying vec2 vUv;
    void main(){ vec3 c = texture2D(t, vUv).rgb; float l = dot(c, vec3(.3, .59, .11)); gl_FragColor = vec4(c * smoothstep(.82, 1., l) * .6, 1.); }`, { t: { value: null } });
  const blur = mk(`uniform sampler2D t; uniform vec2 d; varying vec2 vUv;
    void main(){ vec3 c = texture2D(t, vUv).rgb * .227;
      c += (texture2D(t, vUv + d*1.385).rgb + texture2D(t, vUv - d*1.385).rgb) * .316;
      c += (texture2D(t, vUv + d*3.231).rgb + texture2D(t, vUv - d*3.231).rgb) * .07;
      gl_FragColor = vec4(c, 1.); }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
  const final = mk(`uniform sampler2D t, b1, b2; uniform float k, uAb, uRad; uniform vec2 uC; varying vec2 vUv;
    void main(){
      vec2 d = vUv - uC;
      vec3 c = uAb > .0005 ? vec3(texture2D(t, vUv + d * uAb).r, texture2D(t, vUv).g, texture2D(t, vUv - d * uAb).b) : texture2D(t, vUv).rgb;
      if (uRad > .001) { vec3 acc = c; for (int i = 1; i < 10; i++) acc += texture2D(t, uC + d * (1. - uRad * float(i) / 10.)).rgb; c = acc / 10.; }
      c += (texture2D(b1, vUv).rgb * .8 + texture2D(b2, vUv).rgb * 1.1) * k;
      vec2 q = vUv - .5; c *= 1. - dot(q, q) * .55;
      gl_FragColor = vec4(c, 1.); }`, { t: { value: null }, b1: { value: null }, b2: { value: null }, k: { value: 0.32 }, uAb: { value: 0 }, uRad: { value: 0 }, uC: { value: new THREE.Vector2(0.5, 0.5) } });
  const opt = { depthBuffer: false };
  // stencilBuffer: senza, three.js dà alla profondità solo 16 bit e su iPhone il retro delle carte coperte e il Terreno sotto
  // "litigano" (righe nere); con lo stencil la profondità è a 24 bit
  const main = new THREE.WebGLRenderTarget(4, 4, { samples: R.capabilities.isWebGL2 ? 4 : 0, stencilBuffer: true });
  const a1 = new THREE.WebGLRenderTarget(4, 4, opt), b1 = new THREE.WebGLRenderTarget(4, 4, opt);
  const a2 = new THREE.WebGLRenderTarget(4, 4, opt), b2 = new THREE.WebGLRenderTarget(4, 4, opt);
  const size = new THREE.Vector2();
  const pass = (mat, target) => { quad.material = mat; R.setRenderTarget(target); R.render(qs, qc); };
  const blurTo = (src, tmp, w, h) => {
    blur.uniforms.t.value = src.texture; blur.uniforms.d.value.set(1 / w, 0); pass(blur, tmp);
    blur.uniforms.t.value = tmp.texture; blur.uniforms.d.value.set(0, 1 / h); pass(blur, src);
  };
  return {
    fx(ab, rad, cx, cy) { final.uniforms.uAb.value = ab; final.uniforms.uRad.value = rad; final.uniforms.uC.value.set(cx, cy); },
    setSize() {
      R.getDrawingBufferSize(size);
      const w = Math.max(4, size.x), h = Math.max(4, size.y);
      main.setSize(w, h);
      a1.setSize(w >> 2, h >> 2); b1.setSize(w >> 2, h >> 2);
      a2.setSize(w >> 3, h >> 3); b2.setSize(w >> 3, h >> 3);
    },
    render() {
      R.setRenderTarget(main); R.render(scene, cam);
      bright.uniforms.t.value = main.texture; pass(bright, a1);
      blurTo(a1, b1, a1.width, a1.height);
      blur.uniforms.t.value = a1.texture; blur.uniforms.d.value.set(0, 0); pass(blur, a2);   // copia rimpicciolita
      blurTo(a2, b2, a2.width, a2.height); blurTo(a2, b2, a2.width, a2.height);
      final.uniforms.t.value = main.texture; final.uniforms.b1.value = a1.texture; final.uniforms.b2.value = a2.texture;
      pass(final, null);
    }
  };
}

/* ---------- shader ---------- */
const HV = `
uniform sampler2D map; uniform float uDepth;
varying vec2 vUv;
void main(){
  vUv = uv;
  vec3 c = texture2D(map, uv).rgb*.4 + texture2D(map, uv+vec2(.03,0.)).rgb*.15 + texture2D(map, uv-vec2(.03,0.)).rgb*.15
         + texture2D(map, uv+vec2(0.,.03)).rgb*.15 + texture2D(map, uv-vec2(0.,.03)).rgb*.15;
  float lum = dot(c, vec3(.3,.59,.11));
  float bulge = 1. - smoothstep(.12, .72, length(uv-.5));
  float d = bulge * (.55 + .45*lum) * uDepth;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.,0.,d), 1.);
}`;
const HF = `
uniform sampler2D map; uniform vec3 uTint; uniform float uTime, uReveal, uFlick, uAlpha, uIce, uGray;
varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
void main(){
  vec2 uv = vUv;
  float band = step(.975 - uFlick*.25, hash(vec2(floor(uv.y*36.), floor(uTime*14.))));
  uv.x += band * (.012 + uFlick*.04) * (hash(vec2(uTime)) - .5);
  float split = .003 + uFlick*.012;
  vec3 col = vec3(texture2D(map, uv+vec2(split,0.)).r, texture2D(map, uv).g, texture2D(map, uv-vec2(split,0.)).b);
  vec2 q = abs(vUv-.5)*2.;
  float edge = pow(pow(q.x,4.)+pow(q.y,4.), .25);
  float n = noise(vUv*7. + uTime*.25);
  float mask = 1. - smoothstep(.74, 1.0, edge + n*.14);
  float r = uReveal*1.3 - vUv.y - n*.2;
  float shown = smoothstep(0., .05, r);
  float line = smoothstep(-.02, .02, r) * (1. - smoothstep(.02, .1, r));
  float scan = .9 + .1*sin(vUv.y*130. - uTime*7.);
  col = col*scan*1.12 + uTint*(.08 + .55*pow(edge,4.)) + uTint*line*2.2;
  col += uTint * .25 * step(.5, fract(vUv.y*3. - uTime*.6)) * smoothstep(.6,1.,edge);
  col = mix(col, vec3(dot(col, vec3(.3,.59,.11)))*vec3(.55,.8,1.3) + vec3(.05,.12,.2), uIce);
  col = mix(col, vec3(dot(col, vec3(.3,.59,.11))) * .65, uGray);
  float a = mask * max(shown, line) * uAlpha * (.93 + .07*sin(uTime*23.));
  gl_FragColor = vec4(col, a);
}`;
const BV = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const BF = `
uniform vec3 uTint; uniform float uTime, uAlpha;
varying vec2 vUv;
void main(){
  float a = pow(1.-vUv.y, 1.6) * (.55 + .45*sin(vUv.x*50.27 + vUv.y*6. - uTime*2.));
  a *= .7 + .3*sin(vUv.y*24. - uTime*5.);
  gl_FragColor = vec4(uTint*1.2, a*.55*uAlpha);
}`;
/* Magia Terreno proiettata sul tavolo */
const FF = `
uniform sampler2D map; uniform vec3 uTint; uniform float uTime, uAlpha, uSquash;
varying vec2 vUv;
void main(){
  vec2 uv = vUv; uv.y = .5 + (uv.y-.5)*uSquash + sin(uTime*.15)*.04;
  vec3 c = texture2D(map, uv).rgb;
  vec2 q = abs(vUv-.5)*2.;
  // Magia Terreno ben visibile: colori veri un po' più accesi, bordi sfumati solo all'esterno
  float m = (1.-smoothstep(.72,1.,q.x)) * (1.-smoothstep(.55,1.,q.y));
  float wave = .9 + .1*sin(vUv.x*20. + uTime*1.2) * sin(vUv.y*14. - uTime*.8);
  c = pow(c, vec3(.92));
  gl_FragColor = vec4(mix(c, uTint, .15)*wave, m*.5*uAlpha);
}`;

/* ---------- carte ---------- */
/* carta con gli angoli arrotondati: un rettangolo smussato estruso per lo spessore.
   Gruppi di materiali come la scatola di prima: 0 bordo, 2 faccia (sopra, +y), 3 dorso (sotto) */
function roundedCardGeo() {
  const w = CW, h = CH, r = 0.038, sh = new THREE.Shape();
  sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  sh.lineTo(w / 2, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  sh.lineTo(-w / 2 + r, h / 2); sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const g = new THREE.ExtrudeGeometry(sh, { depth: CT, bevelEnabled: false, curveSegments: 5 });
  // le due facce piatte (prima il dorso, poi la faccia) sono nel gruppo 0: si dividono
  const caps = g.groups[0], half = caps.count / 2, side = g.groups[1];
  g.clearGroups();
  g.addGroup(caps.start, half, 3); g.addGroup(caps.start + half, half, 2); g.addGroup(side.start, side.count, 0);
  // coordinate della texture: da 0 a 1 su tutta la carta
  const uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    if (i < caps.start + caps.count) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  }
  g.translate(0, 0, -CT / 2);
  g.rotateX(-Math.PI / 2);
  return g;
}
const cardGeo = roundedCardGeo();
/* ombra morbida sul tavolo sotto ogni carta (segue la carta, sbiadisce quando si alza) */
const shadowGeo = new THREE.PlaneGeometry(CW * 1.45, CH * 1.35);
const shadows = new Set();
export function makeCard(face) {
  const edge = new THREE.MeshStandardMaterial({ color: 0xd8cfb8, roughness: 0.5, transparent: true });
  const back = new THREE.MeshStandardMaterial({ map: T.back, roughness: 0.4, metalness: 0.2, transparent: true });
  const f = new THREE.MeshStandardMaterial({ map: face || T.back, roughness: 0.32, metalness: 0.15, transparent: true });
  // carta negata: la faccia diventa grigia (uGray 0 → 1)
  f.userData.gray = { value: 0 };
  f.onBeforeCompile = sh => {
    sh.uniforms.uGray = f.userData.gray;
    sh.fragmentShader = 'uniform float uGray;\n' + sh.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3,.59,.11))) * .7, uGray);');
  };
  const m = new THREE.Mesh(cardGeo, [edge, edge, f, back, edge, edge]);
  m.rotation.order = 'YXZ';
  const sh = new THREE.Mesh(shadowGeo, new THREE.MeshBasicMaterial({ map: T.shadow, color: 0x000000, transparent: true, opacity: 0, depthWrite: false }));
  sh.rotation.order = 'YXZ'; sh.renderOrder = -1;
  sh.userData.card = m; m.userData.shadow = sh;
  scene.add(sh); shadows.add(sh);
  return m;
}
function stepShadows() {
  for (const sh of shadows) {
    const c = sh.userData.card;
    if (!c.parent) { sh.visible = false; continue; }
    const y = c.position.y, k = Math.max(0, 1 - Math.max(0, y - 0.02) * 1.3);
    sh.visible = k > 0.01;
    sh.position.set(c.position.x + y * 0.12, 0.004, c.position.z + y * 0.1);
    sh.rotation.set(-Math.PI / 2, 0, 0); sh.rotation.z = -c.rotation.y;   // segue la rotazione della carta sul tavolo (Difesa)
    sh.scale.setScalar(1 + (1 - k) * 0.4);
    sh.material.opacity = 0.62 * k * c.material[2].opacity;
  }
}
/* riflesso olografico (foil) che scorre sulla faccia quando cambia l'angolo di vista: per i boss */
const foilGeo = new THREE.PlaneGeometry(CW * 0.97, CH * 0.97); foilGeo.rotateX(-Math.PI / 2);
const foilMats = new Set();
export function setFoil(card, on) {
  const old = card.children.find(ch => ch.userData.foil);
  if (!on) { if (old) { card.remove(old); old.material.dispose(); foilMats.delete(old.material); } return; }
  if (old) return;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv; varying vec3 vW;
      vec3 hue(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1., 0., 1.); }
      void main(){
        vec3 v = normalize(cameraPosition - vW);
        float ph = vUv.x*1.3 + vUv.y*.9 + v.x*2.2 + v.z*1.4 + uTime*.08;
        float band = pow(.5 + .5*sin(ph*6.2832*1.1), 6.);
        float sparkle = step(.985, fract(sin(dot(floor(vUv*90.), vec2(12.9898,78.233)))*43758.5453 + uTime*.3));
        vec2 e = min(vUv, 1.-vUv); float m = smoothstep(0., .03, min(e.x, e.y));
        gl_FragColor = vec4(hue(fract(ph*.7)) * (band*.42 + sparkle*.35) * m, 1.);
      }` });
  const m = new THREE.Mesh(foilGeo, mat);
  m.position.y = CT / 2 + 0.0015; m.userData.foil = true;
  card.add(m); foilMats.add(mat);
}
/* retro come immagine, per le carte coperte nell'interfaccia */
export function backURL() { return T.back.image.toDataURL('image/jpeg', 0.85); }
export function setGray(card, k) { const g = card.material[2].userData.gray; if (g) g.value = k; }
export function setHoloGray(h, k) { if (h && h.mat.uniforms.uGray) h.mat.uniforms.uGray.value = k; }
export function setFace(card, tex) { card.material[2].map = tex || T.back; card.material[2].needsUpdate = true; }
export function disposeCard(card) {
  if (card.parent) card.parent.remove(card);
  const sh = card.userData.shadow;
  if (sh) { scene.remove(sh); sh.material.dispose(); shadows.delete(sh); }
  card.children.forEach(ch => { if (ch.userData.foil) foilMats.delete(ch.material); });
  card.material.forEach(m => m.dispose());
  card.children.slice().forEach(ch => { card.remove(ch); if (ch.material) ch.material.dispose(); if (ch.geometry && ch.geometry !== cardGeo) ch.geometry.dispose(); });
}
export function setOpacity(card, o) { card.material.forEach(m => { m.opacity = o; }); }

/* pile: Deck, Extra Deck, Cimitero, Bandite */
export function makePile(x, z, side) {
  const edge = new THREE.MeshStandardMaterial({ map: T.edge.clone(), roughness: 0.6 });
  edge.map.needsUpdate = true;
  const face = new THREE.MeshStandardMaterial({ map: T.back, roughness: 0.35, metalness: 0.15 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(CW, 1, CH), [edge, edge, face, edge, edge, edge]);
  m.position.set(x, 0, z);
  m.rotation.y = side < 0 ? Math.PI : 0;
  scene.add(m);
  const p = { x, z, side, m, face, count: -1, faceTex: null,
    set(n) {
      if (n === this.count) return;
      this.count = n; m.visible = n > 0;
      const h = Math.max(0.004, n * 0.0075); m.scale.y = h; m.position.y = h / 2; edge.map.repeat.set(1, Math.max(1, n) / 6);
    },
    top() { return Math.max(0, this.count) * 0.0075; },
    setTop(tex) { if (tex === this.faceTex) return; this.faceTex = tex; face.map = tex || T.back; face.needsUpdate = true; },
    dispose() { scene.remove(m); m.geometry.dispose(); edge.map.dispose(); edge.dispose(); face.dispose(); } };
  return p;
}

/* ---------- ologrammi ---------- */
const holoGeo = new THREE.PlaneGeometry(1.42, 1.42, 90, 90);
const beamGeo = new THREE.CylinderGeometry(0.52, 0.36, 1.45, 48, 1, true); beamGeo.translate(0, 0.725, 0);
export const holos = new Set();
const poolGeo = new THREE.PlaneGeometry(2.3, 2.3); poolGeo.rotateX(-Math.PI / 2);
/* Ologrammi spenti (Impostazioni, predefinito): l'oggetto ologramma esiste lo stesso (le animazioni lo usano come punto di riferimento)
   ma non si vede niente sopra la carta (né figura, né colonna di luce, né riflesso); negli attacchi è la carta stessa a lanciarsi */
let holosOn = false;
export function setHolos(on) { holosOn = !!on; }
export const holosShown = () => holosOn;
export function makeHolo(art, tint, x, z, o = {}) {
  const tc = new THREE.Color(...tint);
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: art }, uTint: { value: tc }, uTime: { value: 0 }, uReveal: { value: 0 }, uDepth: { value: o.depth ?? 0.3 }, uFlick: { value: 0 }, uAlpha: { value: 1 }, uIce: { value: 0 }, uGray: { value: 0 } },
    vertexShader: HV, fragmentShader: HF, transparent: true, depthWrite: false, side: THREE.DoubleSide
  });
  const holo = new THREE.Mesh(holoGeo, mat);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: tc, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
  glow.scale.set(2.8, 2.8, 1); glow.position.z = -0.2;
  const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.add(glow, holo); g.visible = false;
  const bmat = new THREE.ShaderMaterial({ uniforms: { uTint: { value: tc }, uTime: { value: 0 }, uAlpha: { value: 0 } }, vertexShader: BV, fragmentShader: BF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(beamGeo, bmat); beam.position.set(x, 0.02, z);
  const s = o.scale ?? 1; beam.scale.set(s, s, s);
  const light = new THREE.PointLight(tc, 0, 3.2 * s); light.position.set(x, 0.9 * s, z);
  // riflesso sul tavolo: una pozza di luce del colore dell'ologramma
  const pool = new THREE.Mesh(poolGeo, fxMat(tint, { map: T.glow, opacity: 0 }));
  pool.position.set(x, 0.006, z); pool.scale.setScalar(s);
  scene.add(g, beam, light, pool);
  const h = { flat: !holosOn, tint, x, z, g, holo, mat, glow, beam, bmat, light, pool, s, base: new THREE.Vector3(x, (o.height ?? 1.2) * (o.hy ?? 1), z), off: new THREE.Vector3(), lift: 0, phase: Math.random() * 6, alive: false, hold: false, motes: o.motes ?? 12, dim: o.dim ?? 1, hy: o.hy ?? 1, dz: o.dz ?? 0 };
  if (o.top) { holo.renderOrder = 4; glow.renderOrder = 4; }   // Zona Mostri Extra: sopra gli ologrammi davanti
  holos.add(h);
  return h;
}
export function moveHolo(h, x, z) {
  h.x = x; h.z = z; h.base.x = x; h.base.z = z; h.pool.position.set(x, 0.006, z);
  h.beam.position.set(x, 0.02, z); h.light.position.set(x, 0.9 * h.s, z);
}
export function showHolo(h, k) {
  const e = easeOut(k);
  h.lift = e;
  if (h.flat) { h.g.visible = false; return; }
  h.g.visible = true;
  h.mat.uniforms.uReveal.value = k;
  h.glow.material.opacity = 0.55 * e * h.s * h.dim;
  h.bmat.uniforms.uAlpha.value = Math.sin(Math.min(1, k * 1.4) * Math.PI / 2) * h.dim;
  h.light.intensity = 1.6 * e * h.s * h.dim;
  h.pool.material.opacity = 0.2 * e * h.dim;
}
export function hideHolo(h, k) {
  if (h.flat) return;
  h.mat.uniforms.uFlick.value = 1;
  h.mat.uniforms.uReveal.value = 1 - k;
  h.glow.material.opacity = 0.55 * (1 - k) * h.s * h.dim;
  h.bmat.uniforms.uAlpha.value = (1 - k) * h.dim;
  h.light.intensity = 1.6 * (1 - k) * h.s * h.dim;
  h.pool.material.opacity = 0.2 * (1 - k) * h.dim;
}
export function dropHolo(h) {
  setOrbs(h, 0); setLinkArrows(h, 0);
  scene.remove(h.g, h.beam, h.light, h.pool); holos.delete(h); h.pool.material.dispose();
  h.mat.dispose(); h.bmat.dispose(); h.glow.material.dispose();
}
/* posizione in Difesa: l'ologramma resta più basso e trasparente */
export function setHoloDim(h, def) {
  h.dim = def ? 0.55 : 1;
  h.mat.uniforms.uAlpha.value = def ? 0.62 : 1;
  h.base.y = (def ? 0.85 : 1.2) * h.hy;
  if (h.alive) showHolo(h, 1);
}

/* Magia Terreno proiettata sulla metà del tavolo di chi la controlla */
/* una per metà campo: con le regole attuali ognuno ha la sua (side 1 = tu, -1 = avversario; senza side si tolgono tutte e due) */
const fieldProj = { 1: null, '-1': null };
/* full: Edison, una Magia Terreno sola per tutti e due → si proietta su tutto il tavolo */
export function setFieldProjection(art, tint, side, full = false) {
  for (const s of side ? [side] : [1, -1]) {
    const f = fieldProj[s];
    if (f) { scene.remove(f.m); f.m.material.dispose(); f.m.geometry.dispose(); fieldProj[s] = null; }
  }
  if (!art) return;
  const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: art }, uTint: { value: new THREE.Color(...tint) }, uTime: { value: 0 }, uAlpha: { value: 0 }, uSquash: { value: full ? 0.84 : 0.42 } }, vertexShader: BV, fragmentShader: FF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(8.2, full ? 6.8 : 3.4), mat);
  m.rotation.x = -Math.PI / 2; if (side < 0) m.rotation.z = Math.PI;   // dritta per chi la controlla
  m.position.set(0, 0.006, full ? 0 : side * 1.75);
  scene.add(m);
  fieldProj[side] = { m, mat, tint, side, full };
  tween(1.2, k => { mat.uniforms.uAlpha.value = k; });
}

/* ---------- particelle ---------- */
const NP = 1600, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), parts = [];
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
let points = null;
{
  const glow = document.createElement('canvas'); glow.width = glow.height = 64;
  const g = glow.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  points = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.11, map: new THREE.CanvasTexture(glow), vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  points.frustumCulled = false;
}
let pHead = 0;
export function emit(x, y, z, vx, vy, vz, life, c, g = 0) { parts[pHead] = { x, y, z, vx, vy, vz, life, age: 0, c, g }; pHead = (pHead + 1) % NP; }
export const mixWhite = (c, k) => [c[0] + (1 - c[0]) * k, c[1] + (1 - c[1]) * k, c[2] + (1 - c[2]) * k];
export function burst(x, y, z, n, c, speed = 2, up = 1) {
  n = Math.round(n * partsK());
  if (reduce) n = Math.round(n / 4);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random());
    emit(x, y, z, Math.cos(a) * s, Math.random() * up * s, Math.sin(a) * s, 0.5 + Math.random() * 0.7, mixWhite(c, Math.random() * 0.5), -3);
  }
}
function stepParts(dt) {
  for (let i = 0; i < NP; i++) {
    const p = parts[i];
    if (!p || p.age >= p.life) { pCol[i * 3] = pCol[i * 3 + 1] = pCol[i * 3 + 2] = 0; continue; }
    p.age += dt; p.vy += p.g * dt; p.vx *= 0.985; p.vz *= 0.985;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    const f = Math.max(0, 1 - p.age / p.life) ** 1.5;
    pPos.set([p.x, p.y, p.z], i * 3);
    pCol.set([p.c[0] * f, p.c[1] * f, p.c[2] * f], i * 3);
  }
  pGeo.attributes.position.needsUpdate = true;
  pGeo.attributes.color.needsUpdate = true;
}

/* ---------- animazioni ---------- */
let now = 0, speed = 1;
const tw = [];
export const setSpeed = s => { speed = s; };
export const tween = (dur, fn, delay = 0) => new Promise(res => tw.push({ t0: now + delay, dur: Math.max(0.001, reduce ? Math.min(dur, 0.15) : dur), fn, res }));
export const wait = s => tween(s, () => {});
export const easeOut = k => 1 - (1 - k) ** 3, easeIn = k => k * k * k, easeIO = k => k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
export const shake = a => { if (!reduce) shakeAmp = Math.max(shakeAmp, a); };
let flashEl = null;
export function flash(s = 1) {
  if (!flashEl) flashEl = document.getElementById('flash');
  if (!flashEl) return Promise.resolve();
  return tween(0.5, k => { flashEl.style.opacity = (1 - k) ** 2 * s; });
}
export const fxMat = (tint, extra = {}) => new THREE.MeshBasicMaterial(Object.assign({ color: new THREE.Color(...tint), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide }, extra));
export function temp(mesh, dur, fn) {
  scene.add(mesh);
  return tween(dur, k => fn(k, mesh)).then(() => { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); });
}
export function ring(x, z, tint, size = 1.6, y = 0.03) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 64), fxMat(tint));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z);
  return temp(m, 0.7, k => { m.scale.setScalar(0.4 + size * easeOut(k)); m.material.opacity = 1 - k; });
}
export function synchroRings(x, z, tint) {
  return Promise.all([0, 1, 2].map(i => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.5 - i * 0.04, 0.018, 8, 64), fxMat(tint));
    m.rotation.x = -Math.PI / 2;
    return temp(m, 0.95, k => {
      const e = easeIO(Math.max(0, Math.min(1, k * 1.25 - i * 0.12)));
      m.position.set(x, 3.2 - 3.0 * e + i * 0.25 * (1 - e), z);
      m.rotation.z = k * 6 + i;
      m.material.opacity = k < 0.85 ? 1 : (1 - k) / 0.15;
      if (Math.random() < 0.5) emit(x + Math.cos(k * 40 + i) * 0.5, m.position.y, z + Math.sin(k * 40 + i) * 0.5, 0, -0.3, 0, 0.6, mixWhite(tint, 0.4));
    });
  }));
}
/* Xyz: due spirali di luce che si avvolgono verso il centro */
export function vortex(x, z, tint) {
  return tween(0.9, k => {
    for (let s = 0; s < 2; s++) {
      const a = k * 14 + s * Math.PI, r = 1.3 * (1 - k);
      emit(x + Math.cos(a) * r, 0.1 + k * 0.4, z + Math.sin(a) * r, 0, 0.3, 0, 0.5, mixWhite(tint, 0.3));
    }
  });
}
export function skyPillar(x, z, tint) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 9, 32, 1, true), fxMat(mixWhite(tint, 0.5), { opacity: 0 }));
  m.position.set(x, 4.5, z);
  return temp(m, 1.1, k => { m.material.opacity = Math.sin(k * Math.PI) * 0.8; m.scale.set(1 - k * 0.6, 1, 1 - k * 0.6); });
}
export function magicCircle(x, z, tint, dur = 2.2) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), fxMat(tint, { map: T.circle, opacity: 0 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.04, z);
  return temp(m, dur, k => { m.scale.setScalar(0.3 + 0.7 * easeOut(Math.min(1, k * 3))); m.rotation.z = k * 2; m.material.opacity = (k < 0.8 ? 1 : (1 - k) / 0.2) * 0.9; });
}
export function reticle(x, z, tint, dur = 1.1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), fxMat(tint, { map: T.reticle, opacity: 0 }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, z);
  return temp(m, dur, k => { m.scale.setScalar(1.8 - 0.8 * easeOut(Math.min(1, k * 3))); m.rotation.z = -k * 2; m.material.opacity = k < 0.75 ? Math.min(1, k * 5) : (1 - k) / 0.25; });
}
/* BERSAGLIO di un effetto: mirino che gira sul tavolo, freccia "BERSAGLIO" che rimbalza sopra la carta
   e (se si sa chi lo prende di mira) un raggio ad arco dalla carta che attiva. Resta finché non si chiama stop().
   at: punto della carta (y = altezza della freccia); from: punto della carta che attiva (o null) */
let tgTex = null;
function targetTex() {
  if (tgTex) return tgTex;
  tgTex = canvasTex(256, 256, (g, S) => {
    g.shadowColor = '#fff'; g.shadowBlur = 10; g.fillStyle = '#fff';
    g.font = '700 40px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('BERSAGLIO', S / 2, 40);
    g.beginPath(); g.moveTo(S / 2 - 52, 92); g.lineTo(S / 2 + 52, 92); g.lineTo(S / 2, 176); g.closePath(); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.shadowBlur = 0;
    g.beginPath(); g.moveTo(S / 2 - 26, 106); g.lineTo(S / 2 + 26, 106); g.lineTo(S / 2, 148); g.closePath(); g.fill();
  });
  return tgTex;
}
export function targetMark(at, from, tint, groundY = 0.05) {
  const col = new THREE.Color(...mixWhite(tint, 0.25));
  const ret = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25), fxMat(tint, { map: T.reticle, opacity: 0 }));
  ret.rotation.x = -Math.PI / 2; ret.position.set(at.x, groundY, at.z);
  const arrow = new THREE.Sprite(new THREE.SpriteMaterial({ map: targetTex(), color: col, transparent: true, depthWrite: false, depthTest: false, opacity: 0 }));
  arrow.scale.setScalar(0.95); arrow.renderOrder = 6;
  const objs = [ret, arrow];
  let beam = null, curve = null, dot = null;
  if (from) {
    const mid = from.clone().lerp(at, 0.5); mid.y = Math.max(from.y, at.y) + 1.1 + from.distanceTo(at) * 0.12;
    const end = new THREE.Vector3(at.x, Math.max(0.15, at.y - 0.55), at.z);
    curve = new THREE.QuadraticBezierCurve3(from.clone(), mid, end);
    beam = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.022, 6, false), fxMat(tint, { opacity: 0 }));
    beam.geometry.setDrawRange(0, 0);
    dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: col, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
    dot.scale.setScalar(0.45);
    objs.push(beam, dot);
  }
  scene.add(...objs);
  const total = beam ? beam.geometry.index.count : 0;
  let alive = true, t = 0, fade = 1;
  const frame = dt => {
    t += dt;
    const inK = Math.min(1, t / 0.35), o = easeOut(inK) * fade;
    ret.rotation.z = -t * 1.3; ret.scale.setScalar((1.6 - 0.6 * inK) * (1 + 0.07 * Math.sin(t * 6))); ret.material.opacity = o;
    arrow.position.set(at.x, at.y + 0.12 * Math.abs(Math.sin(t * 3.2)), at.z); arrow.material.opacity = o;
    if (beam) {
      const grow = Math.min(1, t / 0.4);
      beam.geometry.setDrawRange(0, Math.floor(total * grow / 6) * 6);
      beam.material.opacity = (0.55 + 0.25 * Math.sin(t * 5)) * fade;
      const u = (t * 0.7) % 1; dot.position.copy(curve.getPoint(grow < 1 ? grow : u)); dot.material.opacity = 0.9 * fade;
    }
  };
  (async () => {
    let last = now;
    while (alive) { await tween(0.5, () => { frame(now - last); last = now; }); }
    await tween(0.3, k => { fade = 1 - k; frame(now - last); last = now; });
    for (const m of objs) { scene.remove(m); if (!m.isSprite) m.geometry.dispose(); m.material.dispose(); }
  })();
  return { stop() { alive = false; } };
}
export function bolt(a, b, tint) {
  const n = 14, pts = new Float32Array((n + 1) * 3), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: new THREE.Color(...mixWhite(tint, 0.4)), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  return temp(line, 0.7, k => {
    for (let i = 0; i <= n; i++) {
      const t = i / n, j = i === 0 || i === n ? 0 : 0.18;
      pts.set([a.x + (b.x - a.x) * t + (Math.random() - 0.5) * j, a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * 0.5 + (Math.random() - 0.5) * j, a.z + (b.z - a.z) * t + (Math.random() - 0.5) * j], i * 3);
    }
    geo.attributes.position.needsUpdate = true;
    line.material.opacity = k < 0.7 ? 1 : (1 - k) / 0.3;
  });
}
/* negate: blocco di ghiaccio che cresce dal basso e imprigiona la carta (o l'ologramma), si crepa e va in frantumi.
   o: { w, h, d: misure del blocco; yaw; flat: steso sul tavolo; hold: secondi da congelato; onFrozen, onShatter } */
export const ICE = [0.62, 0.86, 1];
export async function freeze(pos, o) {
  const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = o.yaw || 0;
  if (o.quat) g.quaternion.copy(o.quat);   // blocco dritto davanti alla telecamera (carta che fluttua)
  const box = new THREE.BoxGeometry(o.w, o.h, o.d); box.translate(0, o.h / 2, 0);
  const body = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ map: T.frost, color: new THREE.Color(0.78, 0.92, 1), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(o.w * 1.05, o.h * 1.05), fxMat([0.85, 0.95, 1], { map: T.cracks, opacity: 0 }));
  crack.position.set(0, o.h / 2, o.d / 2 + 0.01);
  if (o.flat) { crack.rotation.x = -Math.PI / 2; crack.position.set(0, o.h + 0.01, 0); crack.geometry.dispose(); crack.geometry = new THREE.PlaneGeometry(o.w * 1.05, o.d * 1.05); }
  g.add(body, edges, crack);
  // punte di ghiaccio intorno alla base
  const spikeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 0.94, 1), transparent: true, opacity: 0.8, depthWrite: false });
  const spikes = [];
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2 + Math.random() * 0.3, len = 0.18 + Math.random() * 0.25;
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.045 + Math.random() * 0.03, len, 5), spikeMat);
    m.geometry.translate(0, len / 2, 0);
    m.position.set(Math.cos(a) * o.w * 0.55, 0, Math.sin(a) * o.d * 0.6 + (o.flat ? 0 : 0));
    m.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); m.scale.setScalar(0.01);
    g.add(m); spikes.push(m);
  }
  // brina che si allarga sul tavolo
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 48), fxMat([0.55, 0.8, 1], { map: T.frost, opacity: 0 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(pos.x, 0.02, pos.z);
  scene.add(g, floor);
  // 1. cresce dal basso
  await tween(0.4, k => {
    const e = easeOut(k);
    body.scale.y = edges.scale.y = Math.max(0.01, e); body.material.opacity = 0.62 * e; edges.material.opacity = 0.9 * e;
    spikes.forEach((m, i) => m.scale.setScalar(Math.max(0.01, easeOut(Math.min(1, k * 1.6 - i * 0.04)))));
    floor.scale.setScalar(0.3 + 1.1 * e); floor.material.opacity = 0.4 * e;
    if (Math.random() < 0.7) emit(pos.x + (Math.random() - 0.5) * o.w, pos.y + Math.random() * o.h * e, pos.z + (Math.random() - 0.5) * 0.4, 0, 0.15, 0, 0.8, [0.85, 0.95, 1]);
  });
  if (o.onFrozen) o.onFrozen();
  shake(0.1);
  // 2. resta congelato, nevischio
  await tween(o.hold ?? 0.45, () => { if (Math.random() < 0.5) emit(pos.x + (Math.random() - 0.5) * 1.4, pos.y + o.h + 0.6, pos.z + (Math.random() - 0.5) * 1.0, (Math.random() - 0.5) * 0.2, -0.5, 0, 1.2, [0.9, 0.97, 1]); });
  // 3. si crepa
  await tween(0.18, k => { crack.material.opacity = k; body.material.opacity = 0.62 + 0.2 * k; });
  // 4. va in frantumi
  scene.remove(g);
  const mid = pos.clone(); mid.y += o.flat ? o.h : o.h / 2;
  shards(mid, ICE, 55, Math.max(o.w, o.d) * 0.6);
  burst(mid.x, mid.y, mid.z, 60, [0.85, 0.95, 1], 1.8, 1);
  flash(0.25); shake(0.15);
  if (o.onShatter) o.onShatter();
  g.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); });
  await tween(0.5, k => { floor.material.opacity = 0.4 * (1 - k); });
  scene.remove(floor); floor.geometry.dispose(); floor.material.dispose();
}
/* distruzione: l'ologramma si spezza in tessere con i pezzi della sua illustrazione, che volano via e cadono */
export function shatterHolo(h, n = 7) {
  h.holo.updateMatrixWorld(true);
  const mw = h.holo.matrixWorld, q = new THREE.Quaternion(), sc = new THREE.Vector3(), p0 = new THREE.Vector3();
  mw.decompose(p0, q, sc);
  const mat = new THREE.MeshBasicMaterial({ map: h.mat.uniforms.map.value, color: new THREE.Color(...mixWhite(h.tint, 0.55)), transparent: true, depthWrite: false, side: THREE.DoubleSide });
  if (reduce) n = 4;
  const S = 1.42, cell = S / n, list = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const geo = new THREE.PlaneGeometry(cell * 0.96, cell * 0.96), uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + uv.getX(k)) / n, (j + uv.getY(k)) / n);
    const m = new THREE.Mesh(geo, mat);
    const lc = new THREE.Vector3(-S / 2 + (i + 0.5) * cell, -S / 2 + (j + 0.5) * cell, 0);
    m.position.copy(lc.clone().applyMatrix4(mw)); m.quaternion.copy(q); m.scale.copy(sc);
    const out = lc.clone().normalize().applyQuaternion(q);
    m.userData.v = out.multiplyScalar(1.2 + Math.random() * 1.6).add(new THREE.Vector3(0, 0.6 + Math.random() * 1.4, 0));
    m.userData.w = new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
    scene.add(m); list.push(m);
  }
  let last = 0;
  return tween(1.1, k => {
    const dt = (k - last) * 1.1; last = k;
    for (const m of list) {
      const v = m.userData.v; v.y -= 5 * dt;
      m.position.addScaledVector(v, dt);
      if (m.position.y < 0.02) { m.position.y = 0.02; v.y *= -0.3; v.x *= 0.6; v.z *= 0.6; }
      m.rotation.x += m.userData.w.x * dt; m.rotation.y += m.userData.w.y * dt;
    }
    mat.opacity = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
  }).then(() => { list.forEach(m => { scene.remove(m); m.geometry.dispose(); }); mat.dispose(); });
}
/* bandita: la carta si dissolve in una spirale viola che sale */
export function banishSwirl(x, y, z, tint = [0.75, 0.45, 1]) {
  return tween(0.9, k => {
    for (let s = 0; s < 3; s++) {
      const a = k * 12 + s * 2.1, r = 0.55 * (1 - k * 0.6);
      emit(x + Math.cos(a) * r, y + k * 1.6, z + Math.sin(a) * r, 0, 0.4, 0, 0.7, mixWhite(tint, Math.random() * 0.4));
    }
  });
}
/* schegge di vetro/ghiaccio che volano via (ologramma che va in frantumi) */
const shardGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.08, -0.09, 0), new THREE.Vector3(0.09, -0.05, 0), new THREE.Vector3(0, 0.12, 0)]);
export function shards(pos, tint, n = 26, spread = 0.6) {
  const mat = fxMat(mixWhite(tint, 0.5), { opacity: 1 }), list = [];
  n = Math.round(n * partsK()); if (reduce) n = Math.round(n / 3);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(shardGeo, mat), a = Math.random() * Math.PI * 2, r = Math.random() * spread;
    m.position.set(pos.x + Math.cos(a) * r * 0.8, pos.y + (Math.random() - 0.5) * spread * 1.2, pos.z + Math.sin(a) * r * 0.3);
    m.scale.setScalar(0.6 + Math.random() * 1.4);
    m.userData.v = new THREE.Vector3(Math.cos(a) * (0.6 + Math.random()), 0.6 + Math.random() * 1.2, Math.sin(a) * (0.6 + Math.random()));
    m.userData.w = new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8);
    scene.add(m); list.push(m);
  }
  let last = 0;
  return tween(0.9, k => {
    const dt = (k - last) * 0.9; last = k;
    list.forEach(m => { const v = m.userData.v; v.y -= 4 * dt; m.position.addScaledVector(v, dt); m.rotation.x += m.userData.w.x * dt; m.rotation.y += m.userData.w.y * dt; });
    mat.opacity = 1 - k * k;
  }).then(() => { list.forEach(m => scene.remove(m)); mat.dispose(); });
}
/* ---------- segni permanenti sui mostri ---------- */
/* Xyz: i materiali sono sfere di luce che girano intorno al mostro (quante sono, tante sfere) */
export function setOrbs(h, n) {
  h.orbs = h.orbs || [];
  while (h.orbs.length > n) { const o = h.orbs.pop(); scene.remove(o); o.material.dispose(); }
  while (h.orbs.length < n) {
    const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: new THREE.Color(...mixWhite(h.tint, 0.35)), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
    o.scale.setScalar(0.32 * h.s);
    scene.add(o); h.orbs.push(o);
  }
}
/* Link: frecce luminose sul tavolo nelle direzioni dei Link Marker (bit del motore: 1 ↙ 2 ↓ 4 ↘ 8 ← 32 → 64 ↖ 128 ↑ 256 ↗) */
const ARROWS = [[1, -1, 1], [2, 0, 1], [4, 1, 1], [8, -1, 0], [32, 1, 0], [64, -1, -1], [128, 0, -1], [256, 1, -1]];
let arrowGeo = null;
export function setLinkArrows(h, marker, side = 1) {
  if (h.arrows && h.arrowMarker === marker) return;
  (h.arrows || []).forEach(a => { scene.remove(a); a.material.dispose(); });
  h.arrows = []; h.arrowMarker = marker;
  if (!marker) return;
  if (!arrowGeo) {
    const sh = new THREE.Shape(); sh.moveTo(0, 0.2); sh.lineTo(0.2, -0.09); sh.lineTo(0, -0.02); sh.lineTo(-0.2, -0.09); sh.closePath();
    arrowGeo = new THREE.ShapeGeometry(sh);
  }
  for (const [bit, dx, dz] of ARROWS) {
    if (!(marker & bit)) continue;
    // l'avversario guarda dall'altra parte: le sue frecce sono girate
    const ux = dx * side, uz = dz * side;
    const a = new THREE.Mesh(arrowGeo, fxMat(mixWhite(h.tint, 0.25), { opacity: 0.9 }));
    a.rotation.order = 'YXZ'; a.rotation.x = -Math.PI / 2; a.rotation.z = Math.atan2(-ux, -uz);
    a.position.set(h.x + ux * (CW / 2 + 0.16), 0.03, h.z + uz * (CH / 2 + 0.16));
    a.userData.dir = [ux, uz];
    scene.add(a); h.arrows.push(a);
  }
}

/* ---------- effetti delle evocazioni speciali ---------- */
const sprite = (tint, size) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.glow, color: new THREE.Color(...tint), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); o.scale.setScalar(size); return o; };
/* Synchro: tante stelle quanti i Livelli salgono in cerchio, poi scendono a cascata dentro gli anelli */
export function synchroStars(x, z, tint, level = 6) {
  const n = Math.max(1, Math.min(12, level));
  return Promise.all(Array.from({ length: n }, (_, i) => {
    const st = sprite(mixWhite(tint, 0.6), 0.34);
    return temp(st, 1.15, k => {
      const a = i / n * Math.PI * 2 + k * 3;
      const up = Math.min(1, k / 0.45), down = Math.max(0, (k - 0.5) / 0.5);
      const r = 0.9 * (1 - down);
      st.position.set(x + Math.cos(a) * r, 0.2 + up * 2.8 - easeIn(down) * 2.8, z + Math.sin(a) * r);
      st.material.opacity = k < 0.9 ? 1 : (1 - k) / 0.1;
      if (down > 0 && Math.random() < 0.6 * partsK()) emit(st.position.x, st.position.y, st.position.z, 0, 0.4, 0, 0.45, mixWhite(tint, 0.5));
    });
  }));
}
/* Xyz: galassia scura che gira sul tavolo e risucchia la luce, i materiali entrano a spirale */
export function xyzGalaxy(x, z, tint, mats = 2) {
  const disk = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), fxMat(tint, { map: T.circle, opacity: 0 }));
  disk.rotation.x = -Math.PI / 2; disk.position.set(x, 0.05, z);
  const dark = new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false }));
  dark.rotation.x = -Math.PI / 2; dark.position.set(x, 0.035, z);
  const orbs = Array.from({ length: Math.max(1, Math.min(5, mats)) }, () => sprite(mixWhite(tint, 0.4), 0.42));
  orbs.forEach(o => scene.add(o));
  temp(dark, 1.5, k => { dark.material.opacity = Math.sin(k * Math.PI) * 0.75; dark.scale.setScalar(0.4 + easeOut(Math.min(1, k * 2)) * 0.8); });
  return temp(disk, 1.5, k => {
    disk.rotation.z = -k * 9; disk.scale.setScalar(0.5 + easeOut(Math.min(1, k * 2)) * 0.6);
    disk.material.opacity = Math.sin(k * Math.PI) * 0.9;
    orbs.forEach((o, i) => {
      const a = -k * 12 + i / orbs.length * Math.PI * 2, r = 1.7 * (1 - easeIn(Math.min(1, k * 1.2)));
      o.position.set(x + Math.cos(a) * r, 0.3 + (1 - k) * 0.9, z + Math.sin(a) * r);
      o.material.opacity = k < 0.8 ? 1 : (1 - k) / 0.2;
    });
    for (let s2 = 0; s2 < 2; s2++) if (Math.random() < partsK()) {
      const a = k * 16 + s2 * Math.PI, r = 1.4 * (1 - k);
      emit(x + Math.cos(a) * r, 0.08, z + Math.sin(a) * r, -Math.cos(a) * 0.8, 0.2, -Math.sin(a) * 0.8, 0.45, mixWhite(tint, 0.3));
    }
  }).then(() => orbs.forEach(o => { scene.remove(o); o.material.dispose(); }));
}
/* Link: le frecce si accendono una dopo l'altra e corrono verso il centro lungo linee di luce */
export function linkCircuit(x, z, tint, marker = 0) {
  const dirs = ARROWS.filter(([b]) => marker & b);
  const list = dirs.length ? dirs : ARROWS;
  return Promise.all(list.map(([, dx, dz], i) => {
    const len = 2.4, geo = new THREE.PlaneGeometry(0.06, len);
    const line = new THREE.Mesh(geo, fxMat(mixWhite(tint, 0.4), { opacity: 0 }));
    line.rotation.order = 'YXZ'; line.rotation.x = -Math.PI / 2; line.rotation.z = Math.atan2(-dx, -dz);
    const nx = dx / Math.hypot(dx, dz), nz = dz / Math.hypot(dx, dz);
    return temp(line, 1.0, k => {
      const t = Math.max(0, Math.min(1, k * 1.6 - i * 0.08));
      const d = (1 - easeOut(t)) * 1.8 + 0.5;
      line.position.set(x + nx * (d + len / 2 - 0.5), 0.04, z + nz * (d + len / 2 - 0.5));
      line.scale.y = 1 - t * 0.6;
      line.material.opacity = t <= 0 ? 0 : k < 0.75 ? 1 : (1 - k) / 0.25;
      if (t > 0 && t < 1 && Math.random() < 0.5 * partsK()) emit(x + nx * d, 0.06, z + nz * d, 0, 0.5, 0, 0.4, mixWhite(tint, 0.6));
    });
  }));
}
/* Fusion: due sfere di colori diversi si avvitano una sull'altra e si fondono in un lampo */
export function fusionSwirl(x, z, tint) {
  const other = [tint[2], tint[0], tint[1]];
  const a = sprite(mixWhite(tint, 0.3), 0.6), b = sprite(mixWhite(other, 0.3), 0.6);
  scene.add(b);
  const pb = tween(1.1, () => {}).then(() => { scene.remove(b); b.material.dispose(); });
  return temp(a, 1.1, k => {
    const r = 1.2 * (1 - easeIn(k)), ang = k * 11, y = 0.6 + k * 1.2;
    a.position.set(x + Math.cos(ang) * r, y, z + Math.sin(ang) * r);
    b.position.set(x - Math.cos(ang) * r, y, z - Math.sin(ang) * r);
    const o = k < 0.92 ? 1 : (1 - k) / 0.08;
    a.material.opacity = b.material.opacity = o;
    if (Math.random() < 0.7 * partsK()) { emit(a.position.x, y, a.position.z, 0, 0, 0, 0.5, mixWhite(tint, 0.3)); emit(b.position.x, y, b.position.z, 0, 0, 0, 0.5, mixWhite(other, 0.3)); }
  }).then(() => pb);
}
/* Rituale: anello di fiamme che sale intorno alla zona */
export function ritualFlames(x, z, tint) {
  const fire = [1, 0.55, 0.15];
  return tween(1.2, k => {
    const n = Math.round(6 * partsK());
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.95 + Math.random() * 0.15;
      emit(x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, -Math.cos(a) * 0.15, 1.2 + Math.random() * 1.4, -Math.sin(a) * 0.15, 0.55 + Math.random() * 0.4, Math.random() < 0.3 ? mixWhite(tint, 0.3) : fire, 0.6);
    }
  });
}
/* Pendulum: una sfera oscilla come un pendolo sopra la zona lasciando una scia ad arco */
export function pendulumArc(x, z, tint) {
  const o = sprite(mixWhite(tint, 0.4), 0.5);
  return temp(o, 1.2, k => {
    const sw = Math.sin(k * Math.PI * 3) * (1 - k * 0.6) * 1.2, len = 2.2;
    o.position.set(x + Math.sin(sw) * len, 2.8 - Math.cos(sw) * len, z);
    o.material.opacity = k < 0.85 ? 1 : (1 - k) / 0.15;
    if (Math.random() < partsK()) emit(o.position.x, o.position.y, z, 0, 0, 0, 0.6, mixWhite(tint, 0.5));
  });
}

/* cornice luminosa (Magie e Trappole scoperte): figlia della carta */
const scuri = {};
function scuro(tipo, geo) {   // si disegna prima di tutto il resto trasparente: scurisce solo il tavolo, mai la carta o la luce del segnale
  const mat = scuri[tipo] || (scuri[tipo] = new THREE.MeshBasicMaterial({ map: T[tipo], transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  const m = new THREE.Mesh(geo, mat); m.renderOrder = -1; return m;
}
/* bagliore sotto la carta: si può usare (giallo effetto, azzurro evocazione, rosso attacco) o è scelta */
const glowGeo = new THREE.PlaneGeometry(CW * 1.7, CH * 1.5);
/* contorno netto: 'eff' = effetto attivabile (oro, pulsa piano, con una seconda linea esterna e un alone morbido); 'act' = può evocare/attaccare (linea piena);
   'soft' = la carta ha altre azioni ma non un effetto da attivare (linea sottile e tenue) */
const edgeGeo = new THREE.PlaneGeometry(CW * 1.16, CH * 1.13), edgeGeo2 = new THREE.PlaneGeometry(CW * 1.32, CH * 1.27);
const scuroGeo = new THREE.PlaneGeometry(CW * 1.46, CH * 1.42);
export function makeEdge(x, z, tint, rot = 0, kind = 'eff') {
  const g = new THREE.Group();
  const a = new THREE.Mesh(edgeGeo, fxMat(tint, { map: T.outline, opacity: kind === 'soft' ? 0.35 : 0.95 }));
  a.rotation.x = -Math.PI / 2; g.add(a);
  if (kind === 'eff') {
    const b = new THREE.Mesh(edgeGeo2, fxMat(tint, { map: T.outline, opacity: 0.55 })); b.rotation.x = -Math.PI / 2; b.position.y = -0.001; g.add(b); g.userData.pulse = b;
    const c = new THREE.Mesh(glowGeo, fxMat(tint, { map: T.frame, opacity: 0.45 })); c.rotation.x = -Math.PI / 2; c.position.y = -0.002; g.add(c); g.userData.halo = c;   // alone morbido: si nota anche sui terreni chiari
  }
  if (kind !== 'soft') { const s = scuro('scuroLinea', scuroGeo); s.rotation.x = -Math.PI / 2; s.position.y = -0.003; g.add(s); }
  g.rotation.y = rot; g.position.set(x, 0.014, z);
  scene.add(g);
  g.material = { dispose() { g.children.forEach(m => m.material.dispose()); } };   // come un Mesh per chi lo toglie
  g.geometry = { dispose() {} };
  return g;
}
/* spunta sopra una carta già scelta (bersaglio o materiale) */
let checkTex = null;
export function makeCheck(x, z) {
  checkTex = checkTex || canvasTex(128, 128, g => {
    g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 10; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.fill(); g.shadowBlur = 0;
    g.strokeStyle = '#0a7d46'; g.lineWidth = 15; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(40, 66); g.lineTo(57, 83); g.lineTo(89, 46); g.stroke();
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: checkTex, transparent: true, depthTest: false, depthWrite: false }));
  s.scale.set(0.46, 0.46, 1); s.position.set(x, 0.2, z - CH * 0.22); s.renderOrder = 6; scene.add(s);
  return s;
}
/* il Deck si mescola: il mazzo si apre in due metà che si infilano una nell'altra, due volte */
export async function shufflePile(pile) {
  const N = 14, H = pile.top(), h = H / N, m0 = pile.m, geo = new THREE.BoxGeometry(CW, Math.max(h, 0.004) * 0.96, CH), s = pile.side;
  const pezzi = [...Array(N).keys()].map(i => { const m = new THREE.Mesh(geo, m0.material); m.rotation.order = 'YXZ'; m.rotation.y = m0.rotation.y; m.castShadow = true; scene.add(m); return m; });
  let ord = pezzi.map((_, i) => i);   // posto di ogni pezzo nel mazzo, dal basso
  m0.visible = false;
  try {
    for (let giro = 0; giro < 2; giro++) {
      const da = ord.slice(), meta = N / 2, a = da.map(o => o >= meta ? o - meta : o), lato = da.map(o => o >= meta ? 1 : -1);
      ord = a.map((o, i) => o * 2 + (lato[i] > 0 ? 1 : 0));
      await tween(0.58, k => {
        const apre = easeIO(Math.min(1, k / 0.38));
        pezzi.forEach((m, i) => {
          const t = easeIO(Math.min(1, Math.max(0, (k - 0.4 - ord[i] / N * 0.32) / 0.28))), fuori = apre * (1 - t), alto = apre * (1 - t) * 0.22;   // cadono una alla volta, da sotto a sopra
          const y0 = da[i] + (a[i] - da[i]) * apre, y = y0 + (ord[i] - y0) * t;
          m.position.set(pile.x + lato[i] * fuori * CW * 0.56, (y + 0.5) * h + 0.004 + alto, pile.z - s * fuori * 0.05);
          m.rotation.z = lato[i] * fuori * -0.2;
        });
      });
    }
  } finally { pezzi.forEach(m => scene.remove(m)); geo.dispose(); m0.visible = pile.count > 0; }
}
export function makeGlow(x, z, tint, rot = 0) {
  const m = new THREE.Mesh(glowGeo, fxMat(tint, { map: T.frame, opacity: 0.8 }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, 0.012, z);
  m.add(scuro('scuroAlone', glowGeo));
  scene.add(m);
  return m;
}

/* testo su una piccola targa sul tavolo (ATK/DEF dei mostri) */
export function makeLabel() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = ANISO;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.225), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2;
  m.renderOrder = 2;
  scene.add(m);
  return { m, set(text, color = '#fff') {
    if (text === this.text && color === this.color) return;
    this.text = text; this.color = color;
    const g = c.getContext('2d'); g.clearRect(0, 0, 256, 64);
    g.fillStyle = 'rgba(4,7,18,.82)'; rr(g, 2, 6, 252, 52, 14); g.fill();
    g.strokeStyle = 'rgba(140,170,255,.45)'; g.lineWidth = 2; g.stroke();
    g.font = '700 38px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color;
    g.fillText(text, 128, 33);
    tex.needsUpdate = true;
  }, dispose() { scene.remove(m); tex.dispose(); m.material.dispose(); m.geometry.dispose(); } };
}

/* punto 3D → pixel sullo schermo */
export function toScreen(v) {
  const p = v.clone().project(cam), r = cv.getBoundingClientRect();
  return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height };
}

/* ---------- tocco: un dito gira (o sposta, se ingrandito), due dita zoomano, tocco per scegliere ---------- */
let pickFn = null, pickList = () => [];
export function onPick(list, fn) { pickList = list; pickFn = fn; }
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
// zoom scelto dal giocatore: uz = 1 tavolo intero, fino a ZMAX; pan = punto guardato spostato sul tavolo
const ZMAX = 2.5, pan = { x: 0, z: 0 };
let uz = 1;
const panLimit = () => 1 - 1 / uz;   // più ingrandisci, più puoi spostarti
function clampPan() {
  const k = panLimit();
  pan.x = Math.max(-3.4 * k, Math.min(3.4 * k, pan.x));
  pan.z = Math.max(-2.6 * k, Math.min(2.6 * k, pan.z));
}
function setZoom(z, cx, cy) {
  const old = uz;
  uz = Math.max(1, Math.min(ZMAX, z));
  // lo zoom resta centrato sotto le dita: il punto toccato non scappa
  if (cx != null && old !== uz) {
    const r = cv.getBoundingClientRect(), upp = worldPerPx(old);
    const ox = (cx - r.left - r.width / 2) * upp, oz = (cy - r.top - r.height / 2) * upp;
    pan.x += ox * (1 - old / uz); pan.z += oz * (1 - old / uz);
  }
  clampPan();
}
// metri di tavolo per pixel di schermo (stima: il tavolo largo 7.5 riempie lo schermo a zoom 1)
function worldPerPx(z = uz) { return 7.5 / Math.max(200, cv.clientWidth) / z; }
export function zoomBy(f) { setZoom(uz * f); }
export function viewState() { return { zoom: +uz.toFixed(2), panX: +pan.x.toFixed(2), panZ: +pan.z.toFixed(2), yaw: +yaw.toFixed(2) }; }
const YAW_MAX = 0.2;   // circa 11°
function initDrag() {
  const pts = new Map();   // dita (o mouse) appoggiati
  let drag = null, pinch = null, tp = null;
  const two = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  cv.addEventListener('pointerdown', e => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { cv.setPointerCapture(e.pointerId); } catch {}
    if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, moved: 0 };
    if (pts.size === 2) { pinch = Object.assign(two(), { z: uz }); if (drag) drag.moved = 99; }   // con due dita non si sceglie nessuna carta
  });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (tp) return;   // pizzico già gestito dagli eventi touch
    if (pinch && pts.size >= 2) {
      const t = two(), upp = worldPerPx();
      setZoom(pinch.z * t.d / Math.max(10, pinch.d), t.x, t.y);
      pan.x -= (t.x - pinch.x) * upp; pan.z -= (t.y - pinch.y) * upp; clampPan();   // due dita che scorrono spostano il campo
      pinch.x = t.x; pinch.y = t.y;
      return;
    }
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
    if (drag.moved < 8) return;
    if (uz > 1.02) {   // ingrandito: un dito trascina il campo
      const upp = worldPerPx();
      pan.x -= dx * upp; pan.z -= dy * upp; clampPan();
      return;
    }
    // a zoom normale un dito ruota il campo, ma poco: al massimo ±11° di lato e un po' di inclinazione.
    // Parte solo dopo 14 px di trascinamento, così un tocco su una carta non lo gira per sbaglio. ⟲ o doppio tocco lo raddrizzano.
    if (drag.moved < 14) return;
    yaw = Math.max(-YAW_MAX, Math.min(YAW_MAX, yaw - dx * 0.004));
    pitch = Math.max(basePitch - 0.1, Math.min(basePitch + 0.06, pitch + dy * 0.002));
    dragged = true;
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pinch || tp) { if (pts.size < 2) pinch = null; drag = null; return; }   // fine pizzico: niente tocco
    if (e.type === 'pointerup' && drag && drag.moved < 8 && pickFn) {
      const r = cv.getBoundingClientRect();
      ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(ndc, cam);
      const hit = ray.intersectObjects(pickList(), false)[0];
      pickFn(hit ? hit.object : null, e);
    }
    drag = null;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  // rotella del mouse (e pizzico del touchpad, che arriva come rotella con ctrl)
  cv.addEventListener('wheel', e => {
    e.preventDefault();
    setZoom(uz * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY);
  }, { passive: false });
  cv.addEventListener('dblclick', resetView);
  // telefoni: il pizzico si legge anche dagli eventi touch, che tutti i browser mobili mandano sempre
  // (Safari su iPhone a volte non manda i pointer del secondo dito o li annulla)
  const tinfo = t => ({ d: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 });
  cv.addEventListener('touchstart', e => {
    if (e.touches.length >= 2) {
      e.preventDefault();
      tp = Object.assign(tinfo(e.touches), { z: uz });
      pinch = null; if (drag) drag.moved = 99;   // il pizzico lo gestisco qui: i pointer non devono fare altro
    }
  }, { passive: false });
  cv.addEventListener('touchmove', e => {
    if (!tp || e.touches.length < 2) return;
    e.preventDefault();
    const t = tinfo(e.touches), upp = worldPerPx();
    setZoom(tp.z * t.d / Math.max(10, tp.d), t.x, t.y);
    pan.x -= (t.x - tp.x) * upp; pan.z -= (t.y - tp.y) * upp; clampPan();
    tp.x = t.x; tp.y = t.y;
  }, { passive: false });
  const tend = e => { if (tp && e.touches.length < 2) { tp = null; pts.clear(); drag = null; } };
  cv.addEventListener('touchend', tend);
  cv.addEventListener('touchcancel', tend);
  // iPhone: niente zoom della pagina intera al posto di quello del campo
  for (const g of ['gesturestart', 'gesturechange']) document.addEventListener(g, e => e.preventDefault(), { passive: false });
}
export function resetView() { yaw = 0; dragged = false; pitch = basePitch; uz = 1; pan.x = 0; pan.z = 0; resize(); }

/* ---------- zoom automatico sulle azioni importanti ---------- */
const foc = { x: 0, z: 0, k: 1, b: 0 }, look = new THREE.Vector3();
let focTok = 0;
export async function punch(x, z, k = 0.8, hold = 0.5) {
  if (reduce) return;
  const tok = ++focTok, b0 = foc.b;
  foc.x = x * 0.7; foc.z = z; foc.k = k;
  await tween(0.28, e => { if (tok === focTok) foc.b = b0 + (1 - b0) * easeOut(e); });
  await wait(hold);
  if (tok !== focTok) return;
  await tween(0.55, e => { if (tok === focTok) foc.b = 1 - easeIO(e); });
}
/* ---------- colpo finale ---------- */
/* inquadratura tenuta: la telecamera va verso (x, z) e resta lì finché non si chiama focusRelease() */
export function focusTo(x, z, k = 0.6, dur = 0.5) {
  if (reduce) return Promise.resolve();
  const tok = ++focTok, s = { x: foc.x, z: foc.z, k: foc.k, b: foc.b };
  if (s.b < 0.01) { s.x = x * 0.7; s.z = z; s.k = k; }
  return tween(dur, e => {
    if (tok !== focTok) return;
    const q = easeIO(e);
    foc.x = s.x + (x * 0.7 - s.x) * q; foc.z = s.z + (z - s.z) * q; foc.k = s.k + (k - s.k) * q; foc.b = s.b + (1 - s.b) * q;
  });
}
export function focusRelease(dur = 0.7) {
  const tok = ++focTok, b0 = foc.b;
  return tween(dur, e => { if (tok === focTok) foc.b = b0 * (1 - easeIO(e)); });
}
/* energia che converge su un punto: scintille che arrivano da tutte le direzioni */
export function converge(x, y, z, tint, dur = 1.2, n = 260) {
  if (reduce) return;
  const N = Math.round(n * partsK());
  for (let i = 0; i < N; i++) {
    const life = 0.35 + Math.random() * 0.3, a = Math.random() * Math.PI * 2, el = (Math.random() - 0.3) * 1.2, r = 1.5 + Math.random() * 1.5;
    const dx = Math.cos(a) * Math.cos(el) * r, dy = Math.sin(el) * r * 0.7, dz = Math.sin(a) * Math.cos(el) * r;
    tween(0.001, () => emit(x + dx, y + dy, z + dz, -dx / life, -dy / life, -dz / life, life, mixWhite(tint, Math.random() * 0.6)), Math.random() * dur * 0.85);
  }
}
/* onda d'urto: anello piatto che si allarga su tutto il tavolo */
export function shockwave(x, z, tint, size = 9, dur = 1.1, width = 0.2) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.5 - width, 0.5, 96), fxMat(mixWhite(tint, 0.35)));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z);
  return temp(m, dur, k => { m.scale.setScalar(0.3 + size * easeOut(k)); m.material.opacity = (1 - k) ** 1.4; });
}
/* fermo immagine dell'impatto: la scena quasi si ferma per qualche istante (tempo reale) */
export function hitStop(ms = 240) {
  if (reduce) return Promise.resolve();
  const s0 = speed, lento = s0 * 0.03; speed = lento;
  return new Promise(r => setTimeout(() => { if (speed === lento) speed = s0; r(); }, ms));   // se intanto la velocità è stata cambiata, resta quella nuova
}
export const getSpeed = () => speed;

/* ---------- regia da cinema per il colpo finale ---------- */
const baseFov = 40;
const cc = { w: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 1 };
const cineMats = new Set();
/* telecamera libera: va (o salta, dur 0) in pos guardando look; fov in proporzione a quella normale */
export function camTo(pos, lookAt, dur = 0.6, fov = 1, ease = easeIO) {
  if (reduce) return Promise.resolve();
  if (cc.w < 0.001) { cc.pos.copy(cam.position); cc.look.copy(look); }
  const p0 = cc.pos.clone(), l0 = cc.look.clone(), w0 = cc.w, f0 = cc.fov;
  if (dur <= 0) { cc.pos.copy(pos); cc.look.copy(lookAt); cc.w = 1; cc.fov = fov; return Promise.resolve(); }
  return tween(dur, k => { const e = ease(k); cc.pos.lerpVectors(p0, pos, e); cc.look.lerpVectors(l0, lookAt, e); cc.w = w0 + (1 - w0) * e; cc.fov = f0 + (fov - f0) * e; });
}
export function camFree(dur = 0.9) {
  const w0 = cc.w, f0 = cc.fov;
  return tween(dur, k => { const e = easeIO(k); cc.w = w0 * (1 - e); cc.fov = f0 + (1 - f0) * e; });
}
export const camPos = () => cam.position.clone();
const NOISE = `
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x), mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x), f.y); }
float fb(vec2 p){ return n2(p)*.55 + n2(p*2.1)*.3 + n2(p*4.3)*.15; }`;
const cineMat = (frag, tint, extra = {}) => {
  const m = new THREE.ShaderMaterial(Object.assign({
    uniforms: { uTime: { value: now }, uA: { value: 0 }, uTint: { value: new THREE.Color(...tint) } },
    vertexShader: `varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 w = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-w.xyz); gl_Position = projectionMatrix * w; }`,
    fragmentShader: `uniform float uTime, uA; uniform vec3 uTint; varying vec2 vUv; varying vec3 vN, vV;${NOISE}\n${frag}`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
  }, extra));
  cineMats.add(m);
  return m;
};
const dropMesh = m => { scene.remove(m); m.geometry.dispose(); cineMats.delete(m.material); m.material.dispose(); };
/* aura di fiamme che sale attorno all'ologramma */
export function aura(x, z, tint, r = 0.75, hgt = 2.8) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r, hgt, 48, 1, true), cineMat(`
void main(){
  // lingue di fuoco: rumore che sale, solo le punte più forti si accendono, più dense ai bordi della sagoma
  float n = fb(vec2(vUv.x * 11., vUv.y * 3.2 - uTime * 3.4)) * .65 + fb(vec2(vUv.x * 23., vUv.y * 6. - uTime * 5.)) * .35;
  float rim = pow(1. - abs(dot(vN, vV)), 1.6);
  float fade = pow(1. - vUv.y, 1.4) * smoothstep(0., .1, vUv.y);
  float f = smoothstep(.5, .9, n * fade * 1.9) * (.25 + rim * 1.2);
  gl_FragColor = vec4(mix(uTint, vec3(1.), f * .6) * f * uA * 1.3, 1.);
}`, tint));
  m.position.set(x, hgt / 2 - 0.05, z); scene.add(m);
  return { m, set(a) { m.material.uniforms.uA.value = a; }, dispose() { dropMesh(m); } };
}
/* sfera di energia che si carica (bordo acceso, nucleo bianco che pulsa) */
export function orb(pos, tint) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 24), cineMat(`
void main(){
  float rim = pow(1. - abs(dot(vN, vV)), 2.);
  float n = fb(vUv * vec2(10., 6.) + vec2(uTime * 3., -uTime * 2.));
  vec3 c = mix(vec3(1.), uTint, rim) * (.55 + rim * 1.6 + n * .5);
  gl_FragColor = vec4(c * uA, 1.);
}`, tint, { side: THREE.FrontSide }));
  m.position.copy(pos); m.scale.setScalar(0.01); scene.add(m);
  return { m, set(a, sc) { m.material.uniforms.uA.value = a; m.scale.setScalar(Math.max(0.01, sc)); }, dispose() { dropMesh(m); } };
}
/* raggio di energia da a a b: nucleo bianco, bordi colorati, energia che scorre */
export function beam(a, b, tint) {
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(0.5, 0.5, len, 40, 1, true);
  const m = new THREE.Mesh(g, cineMat(`
void main(){
  float rim = abs(dot(vN, vV));
  float core = pow(rim, 2.5);
  float n = fb(vec2(vUv.x * 8., vUv.y * 14. - uTime * 22.));
  float f = core * 1.4 + n * .55 * rim;
  vec3 c = mix(uTint * 1.2, vec3(1.), smoothstep(.5, 1., core));
  gl_FragColor = vec4(c * f * uA, 1.);
}`, tint));
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  m.scale.set(0.01, 1, 0.01); scene.add(m);
  return { m, set(a2, w) { m.material.uniforms.uA.value = a2; m.scale.set(w, 1, w); }, dispose() { dropMesh(m); } };
}
/* ---------- esplosione del colpo finale ---------- */
const addU = (m, o) => { Object.assign(m.material.uniforms, o); return m; };
/* disco di fuoco steso sul tavolo: un fronte di fiamme che si allarga, il centro incandescente che si spegne */
function fireDisc(pos, tint, size, dur) {
  const m = addU(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cineMat(`
uniform float uK;
void main(){
  vec2 p = vUv - .5; float r = length(p) * 2.; float a = atan(p.y, p.x);
  float n = fb(vec2(a * 4., r * 5. - uTime * 4.));
  float fr = .15 + .8 * uK;
  float ring = smoothstep(fr - .45, fr, r) * (1. - smoothstep(fr, fr + .05 + n * .15, r));
  float core = (1. - smoothstep(0., .18 + .25 * uK, r)) * (1. - uK);
  float f = ring * (n * 2.4 + .3) * (1. - uK * .5) + core * 1.8;
  vec3 c = mix(uTint, vec3(1., .95, .85), smoothstep(.5, 1.3, f));
  gl_FragColor = vec4(c * f * uA, 1.);
}`, tint)), { uK: { value: 0 } });
  m.rotation.x = -Math.PI / 2; m.position.set(pos.x, 0.05, pos.z); m.scale.setScalar(size); scene.add(m);
  return tween(dur, k => { m.material.uniforms.uK.value = easeOut(k); m.material.uniforms.uA.value = Math.min(1, k * 8) * (1 - k) ** 0.8 * 1.4; }).then(() => dropMesh(m));
}
/* palla di fuoco che si gonfia e si spegne */
function fireball(pos, tint, size, dur) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 20), cineMat(`
void main(){
  float n = fb(vUv * vec2(9., 5.) + vec2(0., -uTime * 1.6));
  float c = abs(dot(vN, vV));
  vec3 col = mix(uTint, vec3(1., .97, .9), smoothstep(.35, .9, n * c * 1.5));
  gl_FragColor = vec4(col * (n * .9 + c * .6) * smoothstep(0., .6, c) * uA, 1.);
}`, tint, { side: THREE.FrontSide }));
  m.position.copy(pos); scene.add(m);
  return tween(dur, k => { m.scale.setScalar(0.3 + size * easeOut(Math.min(1, k * 1.8))); m.position.y = pos.y + k * 0.8; m.material.uniforms.uA.value = (1 - k) ** 1.4 * 1.2; }).then(() => dropMesh(m));
}
/* stella d'impatto stile anime: nucleo bianco, raggi appuntiti di lunghezze diverse, lampo orizzontale. Sempre rivolta alla telecamera */
function starburst(pos, tint, size, dur, seed = 0) {
  const m = addU(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cineMat(`
uniform float uK, uS;
void main(){
  vec2 p = (vUv - .5) * 2.; float r = length(p); float a = atan(p.y, p.x) / 6.2832 + .5;
  float len = .25 + .75 * pow(n2(vec2(a * 22. + uS, 1.)), 1.5);
  float thin = pow(n2(vec2(a * 70. + uS, 5.)), 3.);
  float spk = thin * smoothstep(len * (.6 + .4 * uK), 0., r) * 2.2;
  float core = exp(-r * r * (14. + 30. * uK)) * 2.;
  float streak = exp(-abs(p.y) * 55.) * smoothstep(1., 0., abs(p.x)) * 1.5 + exp(-abs(p.x) * 70.) * smoothstep(.7, 0., abs(p.y)) * .6;
  float f = core + spk + streak;
  vec3 c = mix(uTint, vec3(1.), smoothstep(.3, 1.4, f));
  gl_FragColor = vec4(c * f * uA, 1.);
}`, tint)), { uK: { value: 0 }, uS: { value: seed } });
  m.position.copy(pos); scene.add(m);
  return tween(dur, k => { m.quaternion.copy(cam.quaternion); m.scale.setScalar(size * (0.35 + 0.65 * easeOut(Math.min(1, k * 3)))); m.material.uniforms.uK.value = k; m.material.uniforms.uA.value = (1 - k) ** 1.6; }).then(() => dropMesh(m));
}
/* esplosione del colpo finale ("nova"): fronte di fuoco sul tavolo, due stelle d'impatto, palla di fuoco, braci che salgono */
export function finalBlast(pos, tint) {
  const hot = mixWhite(tint, 0.25), p = pos.clone().setY(Math.max(0.6, pos.y));
  fireDisc(pos, tint, 9, 1.7);
  starburst(p, hot, 9, 1.6, 0);
  setTimeout(() => starburst(p, [1, 0.75, 0.4], 6, 1.4, 7.3), 90);
  fireball(pos, [1, 0.55, 0.25], 2.2, 1.8);
  burst(pos.x, 0.2, pos.z, 260, [1, 0.7, 0.35], 2.2, 2.4);
}
export const flare = (pos, tint, size = 4, dur = 0.9, seed = 0) => starburst(pos, tint, size, dur, seed);

/* ---------- effetti per Attributo (evocazioni e colpi) ---------- */
/* vortice di vento: strisce che girano salendo */
function windSwirl(x, z, tint, r, hgt, dur) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.45, hgt, 48, 1, true), cineMat(`
void main(){
  float s = sin(vUv.x * 6.2832 * 5. + vUv.y * 9. - uTime * 14.);
  float st = smoothstep(.82, 1., s) + smoothstep(.9, 1., sin(vUv.x * 6.2832 * 3. - vUv.y * 5. - uTime * 9.)) * .6;
  float rim = pow(1. - abs(dot(vN, vV)), 1.1);
  float fade = smoothstep(0., .15, vUv.y) * smoothstep(1., .55, vUv.y);
  gl_FragColor = vec4(mix(uTint, vec3(1.), .45) * st * fade * (.4 + rim) * uA * 1.4, 1.);
}`, tint));
  m.position.set(x, hgt / 2, z); scene.add(m);
  return tween(dur, k => { m.rotation.y = -k * 5; const w = 0.6 + 0.6 * easeOut(k); m.scale.set(w, 0.4 + 0.6 * easeOut(Math.min(1, k * 2)), w); m.position.y = hgt / 2 * m.scale.y; m.material.uniforms.uA.value = Math.min(1, k * 5) * (1 - k); }).then(() => dropMesh(m));
}
/* colonna d'acqua: getto che sale e ricade, con riflessi che scorrono */
function waterSpout(x, z, tint, r, hgt, dur) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r, hgt, 40, 1, true), cineMat(`
void main(){
  float n = fb(vec2(vUv.x * 10., vUv.y * 4. - uTime * 6.));
  float c = fb(vec2(vUv.x * 22. + uTime, vUv.y * 9. - uTime * 9.));
  float rim = pow(1. - abs(dot(vN, vV)), 1.5);
  float fade = smoothstep(0., .1, vUv.y) * (1. - smoothstep(.6, 1., vUv.y));
  float f = (smoothstep(.45, .8, n) * .7 + smoothstep(.7, .95, c) * .9 + rim * .5) * fade;
  gl_FragColor = vec4(mix(uTint, vec3(1.), smoothstep(.6, 1.2, f)) * f * uA, 1.);
}`, tint));
  m.position.set(x, hgt / 2, z); scene.add(m);
  return tween(dur, k => { const up = easeOut(Math.min(1, k * 2.5)); m.scale.set(1, Math.max(0.01, up * (1 - Math.max(0, k - 0.6) * 1.6)), 1); m.position.y = hgt / 2 * m.scale.y; m.material.uniforms.uA.value = (1 - k) ** 0.7 * 1.1; }).then(() => dropMesh(m));
}
/* nebbia oscura: fumo viola scuro (miscela normale, scurisce davvero) */
function darkMist(x, z, r, dur) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, 2.4, 40, 1, true), cineMat(`
void main(){
  float n = fb(vec2(vUv.x * 7. + uTime * .6, vUv.y * 2.5 - uTime * 1.4));
  float fade = smoothstep(0., .15, vUv.y) * pow(1. - vUv.y, 1.2);
  float a = smoothstep(.35, .75, n) * fade * uA;
  gl_FragColor = vec4(mix(vec3(.05, 0., .1), vec3(.45, .1, .7), smoothstep(.6, .9, n)), a * .85);
}`, [0, 0, 0], { blending: THREE.NormalBlending }));
  m.position.set(x, 1.2, z); scene.add(m);
  return tween(dur, k => { m.scale.setScalar(0.7 + 0.5 * easeOut(k)); m.rotation.y = k * 1.5; m.material.uniforms.uA.value = Math.min(1, k * 4) * (1 - k) ** 1.2; }).then(() => dropMesh(m));
}
/* effetto dell'Attributo: attr è il valore del database (1 Terra, 2 Acqua, 4 Fuoco, 8 Vento, 16 Luce, 32 Oscurità, 64 Divino).
   power: 1 evocazione normale, fino a 1.6 per i boss; hit: versione corta per il colpo di un attacco */
export function attrFx(x, z, attr, tint, power = 1, hit = false) {
  if (reduce) return;
  const P = power, d = hit ? 0.7 : 1.2, v = new THREE.Vector3(x, 0.6, z);
  switch (attr) {
    case 1:   // Terra: polvere e rocce che saltano, onda nel terreno
      shockwave(x, z, [0.75, 0.55, 0.3], 4 * P, 0.8, 0.3);
      burst(x, 0.1, z, Math.round(90 * P), [0.7, 0.5, 0.3], 1.6, 0.5);
      shards(new THREE.Vector3(x, 0.2, z), [0.55, 0.4, 0.25], Math.round(22 * P), 0.7);
      shake(0.15 * P);
      break;
    case 2:   // Acqua: getto, onde concentriche
      waterSpout(x, z, [0.3, 0.7, 1], 0.55 * P, hit ? 2.2 : 3.4 * P, d);
      for (let i = 0; i < 3; i++) setTimeout(() => shockwave(x, z, [0.45, 0.8, 1], (2.2 + i) * P, 0.9, 0.05), i * 160);
      burst(x, 1.2, z, Math.round(80 * P), [0.6, 0.9, 1], 2.2, 1.2);
      break;
    case 4:   // Fuoco: colonna di fiamme, braci
      { const a = aura(x, z, [1, 0.45, 0.12], 0.75 * P, hit ? 2.2 : 3.2 * P);
        tween(d, k => a.set(Math.sin(k * Math.PI) * 1.4)).then(() => a.dispose()); }
      burst(x, 0.3, z, Math.round(110 * P), [1, 0.55, 0.2], 1.8, 2.2);
      break;
    case 8:   // Vento: vortice di strisce, foglie di luce
      windSwirl(x, z, [0.55, 1, 0.7], 0.9 * P, hit ? 2.2 : 3.2 * P, d);
      burst(x, 1, z, Math.round(70 * P), [0.7, 1, 0.8], 2.6, 0.8);
      break;
    case 16:  // Luce: raggi di luce e colonna dal cielo
      flare(new THREE.Vector3(x, 1.3, z), [1, 0.95, 0.75], 5.5 * P, d, 2.2);
      if (!hit) setTimeout(() => flare(new THREE.Vector3(x, 2.2, z), [1, 0.85, 0.55], 3.5 * P, 0.8, 6.1), 140);
      burst(x, 1.5, z, Math.round(70 * P), [1, 1, 0.85], 1.8, 0.6);
      break;
    case 32:  // Oscurità: nebbia viola che sale, energia risucchiata
      darkMist(x, z, 0.9 * P, d * 1.3);
      { const a = aura(x, z, [0.55, 0.2, 1], 0.7 * P, hit ? 2 : 2.8 * P);
        tween(d * 1.2, k => a.set(Math.sin(k * Math.PI) * 1.1)).then(() => a.dispose()); }
      if (!hit) converge(x, 1.2, z, [0.65, 0.3, 1], 0.9, 140);
      burst(x, 0.8, z, Math.round(60 * P), [0.7, 0.35, 1], 1.4, 0.7);
      break;
    case 64:  // Divino: colonna d'oro, raggi
      flare(new THREE.Vector3(x, 1.6, z), [1, 0.85, 0.4], 6 * P, d * 1.2, 4.4);
      skyPillar(x, z, [1, 0.85, 0.4]);
      burst(x, 1.5, z, Math.round(140 * P), [1, 0.85, 0.4], 2.8, 1);
      break;
  }
}
/* fulmine spesso: tre linee vicine, così si vede anche sul telefono */
export function bigBolt(a, b, tint) {
  for (const o of [0, 0.025, -0.025]) bolt(a.clone().add(new THREE.Vector3(o, 0, o)), b.clone().add(new THREE.Vector3(-o, o, 0)), tint);
}
/* effetti sullo schermo (solo con il bagliore, qualità Alta): sfasamento dei colori e scia radiale verso un punto */
export function screenFx(ab = 0, rad = 0, cx = 0.5, cy = 0.5) { if (post) post.fx(ab, rad, cx, cy); }

/* punto davanti alla telecamera: nx, ny da -1 a 1 sullo schermo, dist dalla telecamera */
export function camPoint(nx, ny, dist) {
  const v = new THREE.Vector3(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize();
  return v.multiplyScalar(dist).add(cam.position);
}
/* orientamento di una carta rivolta verso la telecamera (faccia o dorso) */
export function camFacing(back = false) {
  return cam.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), back ? -Math.PI / 2 : Math.PI / 2));
}
/* punto 3D → pixel rispetto al palco (per le etichette HTML sopra il tavolo) */
const pv = new THREE.Vector3();
export function project(x, y, z) {
  pv.set(x, y, z).project(cam);
  return { x: (pv.x + 1) / 2 * stage.clientWidth, y: (1 - pv.y) / 2 * stage.clientHeight, ok: pv.z < 1 };
}

/* ---------- ciclo ---------- */
export function everyFrame(fn) { frameHooks.push(fn); }
/* dopo ogni immagine disegnata (registrazione video: si copia la tela finché l'immagine è valida) */
const drawnHooks = [];
export function afterDraw(fn) { drawnHooks.push(fn); return () => { const i = drawnHooks.indexOf(fn); if (i >= 0) drawnHooks.splice(i, 1); }; }
let keepAwake = false;
/* una scena a tutto schermo (js/finali.js) copre il campo: non si disegna sotto, così la scheda grafica lavora solo per lei */
let coperto = false;
export const copri = on => { coperto = !!on; };
export const registra = () => keepAwake;   // si sta registrando il video del replay
export function setKeepAwake(on) { keepAwake = !!on; }   // registrazione: niente risparmio batteria (un'immagine sì e una no)
export function canvas() { return R && R.domElement; }
const clock = new THREE.Clock();
const menuEl = document.getElementById('menu');
/* un errore in un'immagine non deve fermare le successive: senza disegno le animazioni non finiscono e il duello resta bloccato */
let erroriDisegno = 0;
function frame(t) {
  requestAnimationFrame(frame);
  try { disegna(t); } catch (e) { if (erroriDisegno++ < 5) console.error('[scena]', e); }
}
function disegna(t) {
  // nel menu il campo 3D è coperto del tutto: non si disegna (prima si disegnava sotto, col bagliore, e rallentava il menu).
  // Le animazioni in corso finiscono lo stesso, così nessuna resta a metà
  if (coperto || (menuEl && !menuEl.hidden)) {
    const d = Math.min(clock.getDelta(), 0.05) * speed; now += d;
    for (let i = tw.length - 1; i >= 0; i--) { const t = tw[i], k = (now - t.t0) / t.dur; if (k < 0) continue; try { t.fn(Math.min(k, 1)); } catch (e) { console.error(e); } if (k >= 1) { tw.splice(i, 1); t.res(); } }
    return;
  }
  // fps scelti nelle Impostazioni (durante la registrazione del video si disegna sempre)
  if (!keepAwake && !FPS.tocca(t, 'campo')) return;
  // risparmio batteria (solo con fps su Auto): fermo da più di 3 secondi → un'immagine sì e una no
  idle = FPS.auto() && !keepAwake && tw.length === 0 && performance.now() - lastInput > 3000 && foc.b === 0;
  if (idle && (skipOdd = !skipOdd)) return;
  const realDt = clock.getDelta();
  watchPerf(realDt);
  const dt = Math.min(realDt, 0.05) * speed;
  now += dt;
  for (let i = tw.length - 1; i >= 0; i--) {
    const t = tw[i], k = (now - t.t0) / t.dur;
    if (k < 0) continue;
    try { t.fn(Math.min(k, 1)); } catch (e) { console.error(e); }
    if (k >= 1) { tw.splice(i, 1); t.res(); }
  }
  const cy = yaw;   // dritto finché non lo giri tu col dito (al massimo ±11°)
  // zoom automatico: il punto guardato si sposta verso l'azione e la telecamera si avvicina
  const fb = foc.b * (uz > 1.3 ? 0.4 : 1);   // se hai già zoomato tu, lo zoom automatico si fa sentire meno
  const tx = camTarget.x + pan.x + (foc.x - pan.x) * fb, tz0 = camTarget.z + pan.z, tz = tz0 + (foc.z - tz0) * fb * 0.85;
  const dd = dist / uz * (1 - (1 - foc.k) * fb) * (1 + Math.abs(cy) * 0.6 + Math.max(0, basePitch - pitch) * 0.4);   // girato o inclinato: un po' più lontano, il campo resta tutto dentro
  look.set(tx, camTarget.y, tz);
  cam.position.set(tx + dd * Math.sin(cy) * Math.cos(pitch), camTarget.y + dd * Math.sin(pitch), tz + dd * Math.cos(cy) * Math.cos(pitch));
  if (cc.w > 0.001) { cam.position.lerp(cc.pos, cc.w); look.lerp(cc.look, cc.w); }
  if (Math.abs(cam.fov - baseFov * cc.fov) > 0.01) { cam.fov = baseFov * cc.fov; cam.updateProjectionMatrix(); }
  if (shakeAmp > 0.001) { cam.position.x += (Math.random() - 0.5) * shakeAmp; cam.position.y += (Math.random() - 0.5) * shakeAmp; shakeAmp *= Math.pow(0.02, dt); }
  cam.lookAt(look);
  for (const m of cineMats) m.uniforms.uTime.value = now;
  for (const h of holos) {
    const bob = reduce ? 0 : Math.sin(now * 1.6 + h.phase) * 0.05 * h.s;
    h.g.position.set(h.x, 0.3 * h.s + (h.base.y - 0.3 * h.s) * h.lift + bob, h.z + h.dz * h.lift).add(h.off);
    h.g.scale.setScalar((0.35 + 0.65 * h.lift) * h.s);
    const ang = Math.atan2(cam.position.x - h.g.position.x, cam.position.z - h.g.position.z);
    h.g.rotation.set(-0.32 - Math.max(0, pitch - 0.95) * 0.9, ang * 0.55, 0);
    if (h.face) { const yv = cam.position.y - h.g.position.y, dh = Math.hypot(cam.position.x - h.g.position.x, cam.position.z - h.g.position.z);
      h.g.rotation.set(h.g.rotation.x * (1 - h.face) + Math.atan2(-yv, dh) * 0.35 * h.face, h.g.rotation.y * (1 - h.face) + ang * h.face, 0); }   // dall'alto l'ologramma si inclina verso chi guarda
    h.mat.uniforms.uTime.value = now; h.bmat.uniforms.uTime.value = now;
    // solo carte: la carta segue lo spostamento dell'ologramma (attacchi), un po' sollevata; poi torna esattamente al suo posto
    if (h.flat && h.card) {
      const d = h.off.length();
      if (d > 1e-4) { h.card.position.set(h.x + h.off.x, h.cardY + Math.min(0.35, d * 0.25), h.z + h.off.z); h.cardMoved = true; }
      else if (h.cardMoved) { h.card.position.set(h.x, h.cardY, h.z); h.cardMoved = false; }
    }
    if (h.orbs) h.orbs.forEach((o, i) => {
      const a = now * 1.4 + i / h.orbs.length * Math.PI * 2;
      o.position.set(h.x + Math.cos(a) * 0.62 * h.s, 0.35 * h.s + Math.sin(now * 2 + i) * 0.08, h.z + Math.sin(a) * 0.62 * h.s);
      o.material.opacity = 0.85 * h.lift;
    });
    if (h.arrows) h.arrows.forEach(a => { a.material.opacity = (0.55 + 0.35 * Math.sin(now * 3)) * h.lift; });
    if (h.alive && !h.hold && h.mat.uniforms.uFlick.value > 0) h.mat.uniforms.uFlick.value = Math.max(0, h.mat.uniforms.uFlick.value - dt * 2);
    if (h.alive && !h.flat && !reduce && Math.random() < dt * h.motes * h.dim * partsK()) {
      const a = Math.random() * Math.PI * 2;
      emit(h.x + Math.cos(a) * 0.42 * h.s, 0.05, h.z + Math.sin(a) * 0.42 * h.s, 0, 0.5 + Math.random() * 0.6, 0, 1.6, mixWhite(h.tint, 0.2));
    }
  }
  for (const fp of [fieldProj[1], fieldProj[-1]]) if (fp) {
    fp.mat.uniforms.uTime.value = now;
    if (!reduce && Math.random() < dt * 8) emit((Math.random() - 0.5) * 7.5, 0.05, fp.full ? (Math.random() - 0.5) * 6.4 : fp.side * (0.3 + Math.random() * 3), 0, 0.25 + Math.random() * 0.3, 0, 2.4, fp.tint);
  }
  for (const f of frameHooks) f(now, dt);
  if (terr && terr.group.parent) terr.anim(reduce ? 3 : now, cv.height, qLevel === 'bassa' ? 0 : partsK());
  stepShadows();
  for (const m of foilMats) m.uniforms.uTime.value = now;
  stepParts(dt);
  if (post && QUALITY[qLevel].post) post.render(); else R.render(scene, cam);
  FPS.conta();
  for (const f of drawnHooks) try { f(); } catch (e) { console.error(e); }
}

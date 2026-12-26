/* ============================================================
   Duelist Lab 3D · SFONDO 3D DELLA HOME
   - scena scura in WebGL dietro al menu: nucleo olografico (anelli che ruotano su assi diversi + cristallo a fil di ferro),
     carte coperte (retro originale, assets/dorso-konami.webp) che orbitano intorno, pavimento a griglia che scorre verso di te, particelle che salgono;
   - colori presi dal tema (--acc, --h-a1, --h-a2, --h-a3, --h-bg, --h-fx): cambiando tema cambia anche la scena;
   - la visuale segue un poco il mouse / il dito (parallasse);
   - si ferma quando la home non si vede o l'app è in secondo piano; grafica «Bassa» = niente 3D (resta lo sfondo 2D);
     con «riduci movimento» la scena resta ferma (un solo fotogramma).
   - scheda Deck: la telecamera vola dentro il nucleo (0,8 s, sincronizzato col cambio di scheda), poi lo sfondo rallenta quasi fino a fermarsi:
     resta scuro e si muove appena (tempo della scena a ~1/8, 30 fotogrammi al secondo); tornando si esce e riprende la velocità normale
   - temi Reattore, Tesseract e Forgia: al posto della scena classica c'è il loro nucleo (nuclei3d.js),
     con la stessa telecamera, parallasse e volo nella scheda Deck; luce «RTX» (riflessi, bloom, vetro) con Grafica Alta o Auto,
     in Auto si spegne da sola se il telefono non tiene ~40 fotogrammi al secondo; con Grafica Media resa normale
   - tema Piedistalli (stanza3d.js): 4 oggetti in cerchio, uno per scheda; cambiando scheda la telecamera vola all'oggetto
     (niente volo nel nucleo), toccando un oggetto si apre la sua scheda (home3dOnPick)
   - tema Tempio (tempio3d.js): stesso posto e stesse funzioni di Piedistalli (R.stanza), ma si cammina tra 4 stanze
   initHome3d(menu, qualità) → true se la scena 3D è partita · home3dQuality(qualità) quando cambia l'impostazione Grafica
   ============================================================ */
import { paintBack } from './dorso.js';
import * as FPS from './fps.js';
import { nucleoPer, makeNucleo } from './nuclei3d.js';
import { makeStanza } from './stanza3d.js';
import { makeTempio } from './tempio3d.js';
const THREE = window.THREE;

let deckMuro = null;   // i deck da appendere al muro del Tempio: [lista, contenitore, 0 Modern | 1 Edison]
let sfida = null;   // i due deck scelti, per il tema Tempio
let R = null;   // { renderer, scene, cam, mats…, recolor() }
/* durata del volo nel nucleo (entrata e uscita), in millisecondi; la curva è «lenta-veloce-lenta» (cubica) */
export const DIVE_MS = 800;

const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const col = (v, def) => { try { return new THREE.Color(v || def); } catch { return new THREE.Color(def); } };
const fxColors = () => (cssVar('--h-fx') || '').split(',').map(t => t.trim().split(/\s+/).map(Number))
  .filter(c => c.length === 3 && c.every(n => n >= 0)).map(([r, g, b]) => new THREE.Color(r / 255, g / 255, b / 255));

/* bagliore rotondo (per nucleo e particelle) */
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); return t;
}
/* griglia del pavimento: linee bianche (il colore lo dà il materiale), più luminose ogni 4 */
function gridTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 4;
  g.strokeRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30); t.anisotropy = 4;
  return t;
}
/* retro delle carte in orbita: quello originale (assets/dorso-konami.webp); finché non è caricato, il retro disegnato */
function backTex(onReady) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 372;
  paintBack(c.getContext('2d'), 256, 372);
  const t = new THREE.CanvasTexture(c);
  if ('colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace;
  new THREE.TextureLoader().load('assets/dorso-konami.webp', img => {
    if ('colorSpace' in img) img.colorSpace = THREE.SRGBColorSpace;
    img.anisotropy = 4;
    onReady(img);
  });
  return t;
}

export function initHome3d(menu, quality) {
  if (!THREE || R) return !!R;
  if (quality === 'bassa') return false;
  const host = menu.querySelector('.home-bg');
  if (!host) return false;
  const cv = document.createElement('canvas');
  cv.id = 'home3d';
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: devicePixelRatio < 2, alpha: false, powerPreference: 'low-power' }); }
  catch { return false; }
  host.prepend(cv);
  host.classList.add('on3d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  const look = new THREE.Vector3(0, 1.3, 0);

  // pavimento a griglia che scorre (con nebbia: sparisce all'orizzonte)
  const grid = gridTex();
  const floorMat = new THREE.MeshBasicMaterial({ map: grid, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.6;
  scene.add(floor);
  // cerchio luminoso sotto il nucleo
  const glow = glowTex();
  const padMat = new THREE.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), padMat);
  pad.rotation.x = -Math.PI / 2; pad.position.y = -1.58;
  scene.add(pad);

  // nucleo: anelli su assi diversi + cristallo + bagliore
  const core = new THREE.Group(); core.position.set(0, 1.4, 0); scene.add(core);
  const ringMats = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  const rings = [[2.6, 0.025], [2.15, 0.02], [1.7, 0.03]].map(([r, t], i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 160), ringMats[i]);
    m.rotation.set(Math.PI / 2 + (i - 1) * 0.5, i * 0.7, 0); core.add(m); return m;
  });
  // anello tratteggiato esterno (rune)
  const dashMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const dash = new THREE.Group();
  for (let i = 0; i < 48; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.05), dashMat);
    const a = i / 48 * Math.PI * 2; s.position.set(Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2); s.rotation.set(-Math.PI / 2, 0, -a);
    dash.add(s);
  }
  core.add(dash);
  const crystalMat = new THREE.MeshBasicMaterial({ wireframe: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), crystalMat);
  crystal.scale.y = 1.5; core.add(crystal);
  const innerMat = new THREE.MeshBasicMaterial({ wireframe: true, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
  const inner = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), innerMat); core.add(inner);
  const haloMat = new THREE.SpriteMaterial({ map: glow, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
  const halo = new THREE.Sprite(haloMat); halo.scale.set(4.2, 4.2, 1); core.add(halo);

  // carte coperte in orbita (ellisse inclinata) che girano su sé stesse
  const cardGeo = new THREE.BoxGeometry(0.86, 1.25, 0.02);
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0x1a1208 });
  const faceMat = new THREE.MeshBasicMaterial();
  faceMat.map = backTex(img => { faceMat.map = img; faceMat.needsUpdate = true; if (still) draw(0); });
  const rimMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false });
  const orbit = new THREE.Group(); orbit.position.y = 1.4; orbit.rotation.x = 0.28; orbit.rotation.z = -0.12; scene.add(orbit);
  const N = 10, cards = [];
  for (let i = 0; i < N; i++) {
    const g = new THREE.Group();
    const m = new THREE.Mesh(cardGeo, [edgeMat, edgeMat, edgeMat, edgeMat, faceMat, faceMat]);
    const rim = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.42), rimMat); rim.position.z = -0.02;
    const rim2 = rim.clone(); rim2.position.z = 0.02; rim2.rotation.y = Math.PI;
    g.add(rim, m, rim2);
    g.userData = { a: i / N * Math.PI * 2, spin: (i % 2 ? 1 : -1) * (0.4 + (i % 3) * 0.15), bob: i * 1.7 };
    orbit.add(g); cards.push(g);
  }

  // particelle che salgono
  const PN = innerWidth < 700 ? 160 : 320;
  const pos = new Float32Array(PN * 3), pcol = new Float32Array(PN * 3), spd = new Float32Array(PN);
  for (let i = 0; i < PN; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 26; pos[i * 3 + 1] = Math.random() * 10 - 1.6; pos[i * 3 + 2] = (Math.random() - 0.5) * 20 - 3;
    spd[i] = 0.15 + Math.random() * 0.45;
  }
  const pgeo = new THREE.BufferGeometry();
  pgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pgeo.setAttribute('color', new THREE.BufferAttribute(pcol, 3));
  const pmat = new THREE.PointsMaterial({ size: 0.13, map: glow, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
  scene.add(new THREE.Points(pgeo, pmat));

  // colori dal tema
  function recolor() {
    const bg = col(cssVar('--h-bg') || cssVar('--bg'), '#060812');
    const acc = col(cssVar('--acc'), '#7cc4ff'), a1 = col(cssVar('--h-a1'), '#3b7dff'), a2 = col(cssVar('--h-a2'), '#a87cff'), a3 = col(cssVar('--h-a3'), '#ff5ad1');
    renderer.setClearColor(bg, 1);
    scene.fog = new THREE.Fog(bg, 9, 34);
    floorMat.color.copy(a1).lerp(acc, 0.3); padMat.color.copy(acc);
    ringMats[0].color.copy(acc); ringMats[1].color.copy(a2).lerp(new THREE.Color(1, 1, 1), 0.15); ringMats[2].color.copy(a3);
    dashMat.color.copy(acc); crystalMat.color.copy(acc).lerp(new THREE.Color(1, 1, 1), 0.35); innerMat.color.copy(a3);
    haloMat.color.copy(acc).lerp(a1, 0.4); rimMat.color.copy(acc);
    const fx = fxColors(), list = fx.length ? fx : [acc, a1, a2, a3];
    for (let i = 0; i < PN; i++) { const c = list[i % list.length]; pcol[i * 3] = c.r; pcol[i * 3 + 1] = c.g; pcol[i * 3 + 2] = c.b; }
    pgeo.attributes.color.needsUpdate = true;
    // nucleo del tema (Reattore, Tesseract, Forgia): si crea al cambio di tema, quello vecchio si libera
    const nn = nucleoPer(document.documentElement.dataset.theme);
    const ds = document.documentElement.dataset, tp = ds.theme === 'tempio', sn = tp || ds.theme === 'stanza';
    const sc = !sn ? null : tp ? 'tempio-' + (ds.tempio || 'oronero') : ds.stanza || 'notte';
    if (R && (nn !== R.nucName || sn !== !!R.stanza || sc !== R.stanzaCol)) {
      R.stanzaCol = sc;   // tema Piedistalli: cambiando colore la stanza si ricrea
      if (R.nuc) R.nuc.dispose();
      if (R.stanza) R.stanza.dispose();
      R.nuc = nn ? makeNucleo(renderer, nn, 'assets/dorso-konami.webp') : null; R.nucName = R.nuc ? nn : null;
      R.stanza = sn ? (tp ? makeTempio : makeStanza)(renderer, 'assets/dorso-konami.webp', () => { if (R.fermo) R.fermo(); }) : null;
      if (R.stanza && R.stanza.decks && sfida) R.stanza.decks(sfida);
      if (R.stanza && R.stanza.bacheca && deckMuro) R.stanza.bacheca(...deckMuro);
      if (R.stanza) { R.stanza.go(R.tab); R.dive.k = R.dive.to = R.dive.from = 0; }   // nella stanza non si vola nel nucleo
      else { cam.clearViewOffset(); cam.fov = 50; cam.updateProjectionMatrix(); }
    }
    if (still) draw(0);
  }

  // dimensioni: telefono in verticale = camera più lontana (si vede tutto il nucleo)
  function size() {
    const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 700 ? 1.5 : 1.25));
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    R.dist = w / h < 0.8 ? 15 : 11;
    if (still) draw(0);
  }
  // parallasse col mouse / dito
  const aim = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  addEventListener('pointermove', e => { aim.x = e.clientX / innerWidth - 0.5; aim.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  let st = 0, lastT = 0;   // tempo della scena: scorre più piano dentro il nucleo
  function draw(t) {
    const dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0; lastT = t;
    cur.x += (aim.x - cur.x) * 0.04; cur.y += (aim.y - cur.y) * 0.04;
    // volo dentro il nucleo (scheda Deck): 0 = fuori, 1 = dentro; curva morbida all'inizio e alla fine
    const k = R.dive.k, e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    st += dt * (1 - 0.87 * e);   // dentro al nucleo: tutto gira a ~1/8 della velocità
    const s = st;
    const d = R.dist + (0.15 - R.dist) * e, ang = (Math.sin(s * 0.07) * 0.25 + cur.x * 0.5) * (1 - e);
    cam.position.set(Math.sin(ang) * d, (2.4 - cur.y * 1.2 + Math.sin(s * 0.13) * 0.2) * (1 - e) + 1.4 * e, Math.cos(ang) * d);
    const fov = 50 + 38 * Math.sin(e * Math.PI / 2);   // l'inquadratura si allarga entrando: senso di velocità
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    cam.lookAt(look.x, look.y + (1.4 - look.y) * e, look.z);
    cv.style.opacity = String(1 - 0.8 * Math.max(0, (e - 0.55) / 0.45));   // in fondo al volo la scena sfuma nel buio (resta un filo visibile)
    if (R.stanza) {   // tema Piedistalli: la stanza muove da sé la telecamera
      cv.style.opacity = '1';
      R.stanza.render(cam, rtxOn(), s + 3, dt, cur, still);
      return;
    }
    if (R.nuc) {   // nucleo del tema: telecamera più vicina (la scena è più piccola), si vola dentro il nucleo
      const N = R.nuc, d0 = cam.aspect < 0.8 ? 10.5 : 7.4, dn = d0 + (0.15 - d0) * e;
      cam.position.set(Math.sin(ang) * dn, (1.9 - cur.y * 0.9 + Math.sin(s * 0.13) * 0.15) * (1 - e) + N.core.y * e, Math.cos(ang) * dn);
      const fn = 42 + 38 * Math.sin(e * Math.PI / 2);
      if (Math.abs(cam.fov - fn) > 0.01) { cam.fov = fn; cam.updateProjectionMatrix(); }
      cam.lookAt(N.look.x, N.look.y + (N.core.y - N.look.y) * e, N.look.z);
      N.render(cam, rtxOn(), s + 3);
      return;
    }
    rings[0].rotation.z = s * 0.35; rings[0].rotation.x = Math.PI / 2 + Math.sin(s * 0.3) * 0.35;
    rings[1].rotation.y = s * -0.5; rings[1].rotation.x = Math.PI / 2 - 0.5 + Math.sin(s * 0.4) * 0.2;
    rings[2].rotation.z = s * -0.7; rings[2].rotation.y = 0.7 + s * 0.25;
    dash.rotation.y = s * 0.12;
    crystal.rotation.y = s * 0.6; crystal.position.y = Math.sin(s * 1.1) * 0.12;
    inner.rotation.x = s * 0.9; inner.rotation.y = s * -0.7;
    haloMat.opacity = 0.55 + Math.sin(s * 1.6) * 0.15;
    padMat.opacity = 0.45 + Math.sin(s * 1.6) * 0.1;
    for (const g of cards) {
      const u = g.userData, a = u.a + s * 0.16;
      g.position.set(Math.cos(a) * 5.2, Math.sin(s * 0.9 + u.bob) * 0.25, Math.sin(a) * 5.2);
      g.rotation.y = s * u.spin + u.bob; g.rotation.x = Math.sin(s * 0.5 + u.bob) * 0.2;
    }
    grid.offset.y = (s * 0.12) % 1;   // il pavimento scorre verso di te
    for (let i = 0; i < PN; i++) {
      let y = pos[i * 3 + 1] + spd[i] * dt;
      if (y > 8.5) y = -1.6;
      pos[i * 3 + 1] = y; pos[i * 3] += Math.sin(s + i) * 0.12 * dt;
    }
    pgeo.attributes.position.needsUpdate = true;
    renderer.render(scene, cam);
  }

  R = { renderer, recolor, dist: 11, dive: { k: 0, to: 0, t0: 0, from: 0 }, nuc: null, nucName: null, stanza: null, tab: 0, onPick: null, quality, rtxSlow: false };
  // luce RTX dei nuclei: Alta sempre, Auto finché il telefono regge, Media mai
  const rtxOn = () => R.quality === 'alta' || (R.quality === 'auto' && !R.rtxSlow);
  const perf = { t: 0, n: 0, slow: 0 };
  // stessa durata del cambio di scheda (DIVE_MS, usato anche da app.js): il volo e le pagine vanno insieme
  R.setDive = deep => {
    if (R.stanza) return;   // tema Piedistalli: le schede sono oggetti, niente volo nel nucleo
    const v = R.dive, to = deep ? 1 : 0;
    if (v.to === to) return;
    v.from = v.k; v.to = to; v.t0 = performance.now();
    if (still) { v.k = to; draw(0); }
  };
  // tocco su un oggetto della stanza (solo fuori da pulsanti, campi e riquadri dei pannelli)
  menu.addEventListener('click', e => {
    if (!R.stanza || !R.onPick || e.target.closest('button, a, input, select, textarea, label, [role=button], .card, .panel, .tabbar, .hpage > *')) return;
    if (document.documentElement.dataset.theme === 'tempio' && e.target.closest('.hpage')) return;   // qui il pannello è una scheda piena: dietro non si tocca
    const r = cv.getBoundingClientRect(), ndc = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const i = R.stanza.pick(ndc, cam);
    if (i >= 0 || typeof i === 'string') R.onPick(i);   // numero = scheda; 'mine'/'opp' = deck toccato sul tavolo del Tempio
  });
  new ResizeObserver(size).observe(host); size();
  recolor();
  if (still) { R.fermo = () => draw(0);   // «riduci movimento»: si ridisegna solo cambiando scheda
    draw(0); return true; }
  // animazione: solo se la home si vede e l'app è davanti
  let last = 0;
  const loop = t => {
    requestAnimationFrame(loop);
    if (document.hidden || menu.hidden || menu.offsetParent === null) return;
    if (document.documentElement.dataset.static) return;   // tema statico: la scena 3D è nascosta e non si disegna
    const v = R.dive;
    if (v.k !== v.to) v.k = v.from + (v.to - v.from) * Math.min(1, (performance.now() - v.t0) / DIVE_MS);
    // al massimo ~60 fotogrammi al secondo anche sugli schermi a 120 Hz; dentro al nucleo (scheda Deck) ~30: si muove appena, consuma poco
    // (questo con fps su Auto; altrimenti vale la scelta delle Impostazioni)
    if (FPS.auto() ? t - last < (v.k === 1 && v.to === 1 ? 32 : 15) : !FPS.tocca(t, 'menu')) return;
    // Auto: con la luce RTX accesa si misurano i fotogrammi; sotto ~40 al secondo per due volte di fila si spegne
    if ((R.nuc || R.stanza) && rtxOn() && R.quality === 'auto' && v.k === 0 && last && t - last < 250) {
      perf.t += t - last; perf.n++;
      if (perf.t > 3000) { if (perf.n / perf.t * 1000 < FPS.soglia(40)) { if (++perf.slow >= 2) R.rtxSlow = true; } else perf.slow = 0; perf.t = perf.n = 0; }
    }
    last = t;
    draw(t); FPS.conta();
  };
  requestAnimationFrame(loop);
  return true;
}
/* scheda Deck: si vola dentro il nucleo e lo sfondo resta fermo e scuro; tornando indietro si esce (deep = false) */
export function home3dDive(deep) { if (R) R.setDive(!!deep); }
/* impostazione Grafica cambiata: la luce RTX dei nuclei la segue (Auto riparte accesa) */
export function home3dQuality(q) { if (R) { R.quality = q; R.rtxSlow = false; } }
/* tema Piedistalli: la scheda aperta (0 Gioca, 1 Deck, 2 Replay, 3 Impostazioni) e cosa fare toccando un oggetto */
export function home3dTab(i) { if (R) { R.tab = i; if (R.stanza) { R.stanza.go(i); if (R.fermo) R.fermo(); } } }
/* tema Tempio: c'è? · deck appesi al muro · tuffo dentro un deck (id) o ritorno al muro (null) · scrigno dei replay aperto o chiuso */
export const home3dTempio = () => !!(R && R.stanza && R.stanza.bacheca);
export function home3dBacheca(...a) { deckMuro = a; if (home3dTempio()) R.stanza.bacheca(...a); }
export function home3dZoom(id) { if (home3dTempio()) R.stanza.zoom(id); }
export function home3dIngranaggi(on) { if (home3dTempio()) R.stanza.ingranaggi(on); }
export function home3dScrigno(on) { if (home3dTempio()) R.stanza.scrigno(on); }
/* i due deck scelti ({ mine, opp } con id, name, art): il tema Tempio li mostra sul tavolo */
export function home3dDecks(d) { sfida = d; if (R && R.stanza && R.stanza.decks) R.stanza.decks(d); }
export function home3dOnPick(fn) { if (R) R.onPick = fn; }
export const home3dStanza = () => !!(R && R.stanza);
/* cambio tema: nuovi colori alla scena */
export function home3dTheme() { if (R) R.recolor(); }

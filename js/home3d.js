/* ============================================================
   Duelist Lab 3D · SFONDO 3D DELLA HOME (tema Tempio)
   - il Tempio (tempio3d.js) è una scena WebGL dietro al menu: 4 stanze di pietra, una per scheda, e si cammina da una all'altra;
   - i temi semplici (Ossidiana, Grafite, Nero OLED, Perla, Sabbia, Menta) sono fermi: qui non si crea e non si disegna niente;
   - luce «RTX» (riflessi, bagliore) con Grafica Alta o Auto; in Auto si spegne da sola se il telefono non tiene ~40 fotogrammi
     al secondo; con Grafica Media resa normale; con Grafica Bassa niente 3D (resta lo sfondo 2D);
   - si ferma quando la home non si vede o l'app è in secondo piano; con «riduci movimento» si ridisegna solo cambiando scheda.
   initHome3d(menu, qualità) → true se la scena 3D è partita · home3dQuality(qualità) quando cambia l'impostazione Grafica
   ============================================================ */
import * as FPS from './fps.js';
import { makeTempio } from './tempio3d.js';
const THREE = window.THREE;

let appesi = null;   // i replay da appendere alla bacheca del Tempio: [lista, contenitore, lato]
let cassa = null;    // i deck da mettere nello scrigno: [lista, contenitore]
let sfida = null;    // i due deck scelti, da mostrare sul tavolo
let velo = false;   // la scheda Deck chiede il velo
let R = null;        // { stanza, colore, tab, onPick, quality, rtxSlow, recolor(), fermo() }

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
  const tenda = document.createElement('div'); tenda.className = 'velo3d'; cv.after(tenda);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  /* tema o colore cambiato: la stanza si ricrea coi colori nuovi, quella vecchia si libera; coi temi fermi non c'è */
  function recolor() {
    const ds = document.documentElement.dataset, colore = ds.theme === 'tempio' ? ds.tempio || 'oronero' : null;
    try { renderer.setClearColor(new THREE.Color(cssVar('--h-bg') || '#070503'), 1); } catch { /* colore non leggibile: resta quello di prima */ }
    if (colore !== R.colore) {
      R.colore = colore;
      if (R.stanza) R.stanza.dispose();
      R.stanza = colore ? makeTempio(renderer, 'assets/dorso-konami.webp', () => { if (R.fermo) R.fermo(); }) : null;
      if (R.stanza) {
        if (sfida) R.stanza.decks(sfida);
        if (appesi) R.stanza.bacheca(...appesi);
        if (cassa) R.stanza.deck(...cassa);
        R.stanza.juke(...juke);
        R.stanza.go(stanzaDi(R.tab));
      }
    }
    arrivo(); velare();
    if (still) draw(0);
  }

  function size() {
    const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 700 ? 1.5 : 1.25) * (R && R.quality === 'auto' ? R.nitido : 1));
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    if (still) draw(0);
  }
  // la visuale segue un poco il mouse o il dito
  const aim = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  addEventListener('pointermove', e => { aim.x = e.clientX / innerWidth - 0.5; aim.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  // mentre la telecamera cammina #menu ha la classe «cammina»: l'elenco dei replay compare solo dopo l'arrivo
  const arrivo = () => menu.classList.toggle('cammina', !still && !!R.stanza && !R.stanza.arrivata());
  // velo sopra la stanza quando nella scheda Deck non si guarda lo scrigno; da coperta la stanza dopo un attimo smette di disegnarsi
  let velata = 0;
  const velare = () => { const on = (velo && R.tab === 1 || R.tab < 0) && !!R.stanza; if (on !== !!velata) { velata = on ? performance.now() : 0; host.classList.toggle('velata', on); } };
  let st = 0, lastT = 0;
  function draw(t) {
    const dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0; lastT = t;
    if (!R.stanza) return;
    arrivo();
    cur.x += (aim.x - cur.x) * 0.04; cur.y += (aim.y - cur.y) * 0.04;
    st += dt;
    R.stanza.render(cam, rtxOn(), st + 3, dt, cur, still);   // la stanza muove da sé la telecamera
  }

  R = { stanza: null, colore: null, tab: 0, onPick: null, quality, rtxSlow: false, nitido: 1, misura: size, recolor, arrivo, velo: velare, fermo: null };
  // luce RTX: Alta sempre, Auto finché il telefono regge, Media mai
  const rtxOn = () => R.quality === 'alta' || (R.quality === 'auto' && !R.rtxSlow);
  const perf = { t: 0, n: 0, slow: 0 };
  // tocco su un oggetto della stanza (solo fuori da pulsanti, campi e pannelli)
  menu.addEventListener('click', e => {
    if (!R.stanza || !R.onPick || e.target.closest('button, a, input, select, textarea, label, [role=button], .card, .panel, .tabbar, .hpage')) return;
    const r = cv.getBoundingClientRect(), ndc = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const i = R.stanza.pick(ndc, cam);
    if (i >= 0 || typeof i === 'string') R.onPick(typeof i === 'string' ? i : stanzaDi(i));   // numero = scheda; 'mine'/'opp' = deck toccato sul tavolo
  });
  R.toccaJuke = (x, y) => { const r = cv.getBoundingClientRect(); return R.stanza.toccaJuke(new THREE.Vector2((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1), cam); };
  new ResizeObserver(size).observe(host); size();
  recolor();
  if (still) { R.fermo = () => draw(0); menu.addEventListener('scroll', R.fermo, true); draw(0); return true; }
  // animazione: solo se la home si vede e l'app è davanti
  let last = 0;
  const loop = t => {
    requestAnimationFrame(loop);
    if (!R.stanza || document.hidden || menu.hidden || menu.offsetParent === null) return;
    if (velata && performance.now() - velata > 2500 && R.stanza.arrivata()) return;   // coperta dal velo: inutile disegnarla
    // al massimo ~60 fotogrammi al secondo anche sugli schermi a 120 Hz (con fps su Auto; altrimenti vale la scelta delle Impostazioni)
    if (FPS.auto() ? t - last < 15 : !FPS.tocca(t, 'menu')) return;
    // Auto: si misurano i fotogrammi; sotto ~40 al secondo per due volte di fila si spegne la luce RTX, poi (se non basta) si disegna con meno punti (si misura solo a stanze preparate)
    if ((rtxOn() || R.nitido > 0.6) && R.quality === 'auto' && R.stanza.pronta() && last && t - last < 250) {
      perf.t += t - last; perf.n++;
      if (perf.t > 3000) { if (perf.n / perf.t * 1000 < FPS.soglia(40)) { if (++perf.slow >= 2) { perf.slow = 0; if (!R.rtxSlow) R.rtxSlow = true; else { R.nitido = R.nitido > 0.8 ? 0.75 : 0.6; size(); } } } else perf.slow = 0; perf.t = perf.n = 0; }
    }
    last = t;
    draw(t); FPS.conta();
  };
  requestAnimationFrame(loop);
  return true;
}
/* impostazione Grafica cambiata: la luce RTX la segue (Auto riparte accesa) */
export function home3dQuality(q) { if (R) { R.quality = q; R.rtxSlow = false; R.nitido = 1; R.misura(); } }
/* i deck stanno nella stanza dello scrigno (2) e i replay in quella della bacheca (1): schede e stanze sono scambiate, vale nei due sensi */
const stanzaDi = i => i === 1 || i === 2 ? 3 - i : Math.max(i, 0);
/* la scheda aperta (0 Gioca, 1 Deck, 2 Replay, 3 Impostazioni; -1 News: senza stanza, si resta dove si è dietro al velo) */
export function home3dTab(i) { if (R) { R.tab = i; R.velo(); if (R.stanza) { if (i >= 0) R.stanza.go(stanzaDi(i)); R.arrivo(); if (R.fermo) R.fermo(); } } }
/* il Tempio è acceso? · replay appesi alla bacheca · macchina di ingranaggi e scrigno dei deck aperti o chiusi */
export const home3dTempio = () => !!(R && R.stanza);
export function home3dBacheca(...a) { appesi = a; if (home3dTempio()) R.stanza.bacheca(...a); }
/* jukebox: davanti (telecamera vicina) e suona (il papiro scorre), bassi(dt) (la luce verde va a ritmo); si ricordano anche se la stanza si ricrea */
let juke = [false, false, null];
export function home3dJuke(...a) { juke = a; if (home3dTempio()) R.stanza.juke(...a); }
/* il tocco (coordinate della pagina) è sul jukebox? */
export const home3dToccaJuke = (x, y) => home3dTempio() && R.toccaJuke(x, y);
export function home3dIngranaggi(on) { if (home3dTempio()) R.stanza.ingranaggi(on); }
/* deck nello scrigno (stessi bottoni della pagina) */
export function home3dDeck(...a) { cassa = a; if (home3dTempio()) R.stanza.deck(...a); }
/* deck aperto, Carte, Combo e Ordina: dietro al pannello niente stanza, solo un velo sfumato di un colore (.velo3d) */
export function home3dVelo(on) { velo = on; if (R) R.velo(); }
export function home3dScrigno(on) { if (home3dTempio()) R.stanza.scrigno(on); }
/* i due deck scelti ({ mine, opp } con id, name, art): si vedono sul tavolo */
export function home3dDecks(d) { sfida = d; if (home3dTempio()) R.stanza.decks(d); }
/* cosa fare toccando un oggetto della stanza */
export function home3dOnPick(fn) { if (R) R.onPick = fn; }
/* cambio tema */
export function home3dTheme() { if (R) R.recolor(); }

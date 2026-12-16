/* ============================================================
   Duelist Lab 3D · AVVIO
   Schermata iniziale (regole, CPU, chi inizia), preparazione del motore, duello 3D.
   ============================================================ */
import * as M from '../core/motore.js';
import * as S from './scena.js';
import * as V from './vista.js';
import * as UIx from './scelte.js';
import { ready as imagesReady } from './carte.js';
import { KEY } from '../config.js';

const $ = id => document.getElementById(id);

/* deck di prova (classico, carte del 2005-2010): i deck dell'account di Duelist Lab arrivano con la fase 4 */
const SAMPLE = {
  name: 'Deck classico di prova',
  cards: [46986414, 46986414, 89631139, 89631139, 70781052, 70781052, 91152256, 91152256, 6368038, 6368038,
    40640057, 40640057, 38982356, 38982356, 15025844, 15025844, 77585513, 77585513, 4031928, 4031928,
    83764718, 12580477, 5318639, 5318639, 53129443, 19613556, 66788016, 66788016, 44095762, 44095762,
    62279055, 62279055, 97077563, 97077563, 4206964, 4206964, 72302403, 72302403, 25652259, 25652259]
};

/* ---------- preferenze della schermata iniziale (prefisso dl3d-) ---------- */
const PREF = KEY.settings;
const prefs = M.getSettings();
if (prefs.manualDraw === undefined) M.setSettings({ manualDraw: false });   // pescata automatica (quella a tocco arriverà dopo)
const opt = (name, def) => prefs['start_' + name] || def;
function setOpt(name, v) { M.setSettings({ ['start_' + name]: v }); }

/* ---------- ganci del motore ---------- */
M.setUI({
  render: V.render,
  ask: req => { V.whenIdle().then(() => UIx.ask(req)); },
  toast: UIx.toast,
  dismissSheet: UIx.dismissSheet,
  closeZoom: () => {},
  cpuThinking: on => { $('thinking').hidden = !on; },
  showEnd: won => V.whenIdle().then(() => UIx.showEnd(won, again, toMenu)),
  rectOfKey: () => null
});
UIx.onRefresh(() => { V.interactive(); UIx.bar(V.isBusy()); });

/* ---------- scena ---------- */
S.init($('stage'), $('c'));
// il ventaglio della mano può coprire un po' il bordo del tavolo: conta solo per tre quarti
const layout = () => S.setPad($('top').offsetHeight, $('bottom').offsetHeight - $('hand').offsetHeight * 0.25);
new ResizeObserver(layout).observe($('top'));
new ResizeObserver(layout).observe($('bottom'));
S.onPick(V.pickables, obj => {
  const D = M.getDuel();
  if (!D || !obj) return;
  const k = obj.userData.key, pile = obj.userData.pile;
  if (D.mode === 'place') { if (k) UIx.onPlace(k); return; }
  if (D.mode === 'target') { if (k && UIx.onTarget(k)) return; }
  if (pile) return UIx.openPile(pile);
  if (k) {
    const w = obj.getWorldPosition(new S.THREE.Vector3());
    UIx.tapCard(k, S.project(w.x, 0.35, w.z));
  }
});
$('hand').addEventListener('click', e => {
  const b = e.target.closest('.hcard');
  if (!b) return;
  const r = b.getBoundingClientRect(), st = $('stage').getBoundingClientRect();
  UIx.tapCard(b.dataset.k, { x: r.left + r.width / 2 - st.left, y: r.top - st.top - 30 }, b);
});
new ResizeObserver(() => V.layoutHand()).observe($('hand'));
$('backdrop').addEventListener('click', UIx.closeSheet);
$('view').addEventListener('click', S.resetView);
$('zin').addEventListener('click', () => S.zoomBy(1.35));
$('zout').addEventListener('click', () => S.zoomBy(1 / 1.35));

/* ---------- schermata iniziale ---------- */
const choices = { rules: opt('rules', 'edison'), ai: opt('ai', 'normal'), first: opt('first', 'random') };
document.querySelectorAll('#menu [data-opt]').forEach(group => {
  const name = group.dataset.opt;
  const sync = () => group.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === choices[name]));
  group.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; choices[name] = b.dataset.v; setOpt(name, b.dataset.v); sync(); });
  sync();
});
$('play').addEventListener('click', () => play());

let lastCfg = null;
async function play() {
  $('menu').hidden = true;
  $('loading').hidden = false;
  const log = $('loadlog');
  log.innerHTML = '';
  const progress = t => { log.insertAdjacentHTML('beforeend', `<div>${t}</div>`); };
  try {
    await imagesReady;
    const cfg0 = { rules: choices.rules, rv: M.RULES_V, ai: choices.ai, speed: 'normal', steps: false,
      mine: { name: 'Tu', cards: SAMPLE.cards.slice() }, opp: { name: 'CPU', cards: SAMPLE.cards.slice() } };
    const { cfg, missing } = await M.prepareDuel(cfg0, progress);
    if (missing.length) UIx.toast(`Carte non trovate nel motore: ${missing.slice(0, 4).join(', ')}`);
    lastCfg = cfg;
    start(cfg);
  } catch (e) {
    console.error(e);
    log.insertAdjacentHTML('beforeend', `<div class="err">Non sono riuscito ad avviare il duello: ${String(e.message || e)}<br>La prima volta servono la connessione e circa 10 MB.</div><button class="btn" id="back">Torna indietro</button>`);
    $('back').onclick = toMenu;
  }
}
function start(cfg) {
  $('loading').hidden = true;
  $('game').hidden = false;
  layout();
  M.endDuel();
  V.clearAll();
  M.startDuel(cfg, { first: choices.first });   // il primo render() prepara il tavolo
}
function again() { if (lastCfg) start(lastCfg); }
function toMenu() {
  UIx.dismissSheet();
  M.endDuel();
  V.clearAll();
  $('end').hidden = true; $('loading').hidden = true; $('game').hidden = true;
  $('menu').hidden = false;
}
$('quit').addEventListener('click', () => { if (confirm('Uscire dal duello?')) toMenu(); });

/* per le prove automatiche */
window.__dl3d = { M, V, S, UIx };

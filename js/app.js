/* ============================================================
   Duelist Lab 3D · AVVIO
   Schermata iniziale (regole, CPU, chi inizia), preparazione del motore, duello 3D.
   ============================================================ */
import * as M from '../core/motore.js';
import * as S from './scena.js';
import * as V from './vista.js';
import * as UIx from './scelte.js';
import { ready as imagesReady, artUrlOf, cardUrlOf, artCheck } from './carte.js';
import { KEY } from '../config.js';
import * as K from './mazzi.js';
import { initDecks, picked } from './menu.js';
import { openLab, extraCodes, extraNames } from './sperimentale.js';

const $ = id => document.getElementById(id);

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
  drawPrompt: cont => V.drawPrompt(cont),            // pescata a tocco: la carta parte quando tocchi il Deck
  bpUI: () => V.bpUI(),                              // Duella Enhanced: riquadro del passo della battaglia
  rectOfKey: () => null
});
UIx.onRefresh(() => { V.interactive(); UIx.bar(V.isBusy()); });

/* ---------- scena ---------- */
S.init($('stage'), $('c'));
document.documentElement.style.setProperty('--back', `url(${S.backURL()})`);   // carte coperte nelle finestre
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
  if (pile && V.tapDraw(pile)) return;             // pescata a tocco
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
$('ohand').addEventListener('click', e => {
  const b = e.target.closest('.oc[data-k]');
  if (!b) return;
  const r = b.getBoundingClientRect(), st = $('stage').getBoundingClientRect();
  UIx.tapCard(b.dataset.k, { x: r.left + r.width / 2 - st.left, y: r.bottom - st.top + 40 }, b);
});
new ResizeObserver(() => V.layoutHand()).observe($('hand'));
$('backdrop').addEventListener('click', UIx.closeSheet);
$('view').addEventListener('click', S.resetView);
$('zin').addEventListener('click', () => S.zoomBy(1.35));
$('zout').addEventListener('click', () => S.zoomBy(1 / 1.35));

/* ---------- schermata iniziale ---------- */
const choices = { rules: opt('rules', 'edison'), ai: opt('ai', 'normal'), first: opt('first', 'random'), quality: opt('quality', 'auto'),
  mode: opt('mode', 'normal'), speed: opt('speed', 'normal'), draw: M.manualDraw() ? 'manual' : 'auto', chain: M.chainMode() };
document.querySelectorAll('#menu [data-opt]').forEach(group => {
  const name = group.dataset.opt;
  const sync = () => group.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === choices[name]));
  group.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    choices[name] = b.dataset.v;
    if (name === 'draw') M.setSettings({ manualDraw: b.dataset.v === 'manual' });   // impostazioni lette dal motore
    else if (name === 'chain') M.setSettings({ chainMode: b.dataset.v });
    else setOpt(name, b.dataset.v);
    sync(); infos();
  });
  sync();
});
// il formato del tuo deck sceglie le regole (si possono sempre cambiare a mano)
const syncSeg = name => document.querySelectorAll(`#menu [data-opt=${name}] button`).forEach(b => b.classList.toggle('on', b.dataset.v === choices[name]));
initDecks(rules => { choices.rules = rules; setOpt('rules', rules); syncSeg('rules'); });
// qualità grafica: in automatico scende da sola se il telefono fatica (il livello scelto si vede accanto)
S.setQuality(choices.quality);
const qInfo = () => { const q = S.qualityInfo(); $('qinfo').textContent = q.mode === 'auto' ? `· ora ${q.level}` : ''; };
document.querySelector('#menu [data-opt=quality]').addEventListener('click', () => { S.setQuality(choices.quality); qInfo(); });
qInfo();
const MODE_INFO = { normal: '', test: "Scegli le carte della mano iniziale tua e dell'avversario.",
  sandbox: "Prepari tutto: Life Points, mano, mostri, Magie/Trappole, Terreno, Cimitero e bandite, per te e per l'avversario. Puoi accendere anche la Duella Enhanced." };
const CHAIN_INFO = { auto: "Ti chiede di rispondere solo quando l'avversario fa qualcosa o hai un effetto che si innesca.", always: 'Ti chiede sempre se vuoi rispondere, anche quando non succede niente.', never: 'Non ti chiede mai di rispondere: attivi solo tu, quando tocca a te.' };
function infos() { $('modeinfo').textContent = MODE_INFO[choices.mode] || ''; $('chaininfo').textContent = CHAIN_INFO[choices.chain] || ''; }
infos();
// illustrazioni del tavolo: si vede subito se sul telefono arrivano (utile se gli ologrammi restano senza immagine)
artCheck().then(r => { $('artinfo').textContent = `Illustrazioni del tavolo: elenco ${r.list ? r.list + ' carte' : 'non caricato'} · immagine di prova ${r.ok ? 'OK' : 'NON caricata'}`; });
$('play').addEventListener('click', () => play());
$('offline').addEventListener('click', () => prepareOffline());

let lastCfg = null;
async function play() {
  $('menu').hidden = true;
  $('loading').hidden = false;
  const log = $('loadlog');
  log.innerHTML = '';
  const progress = t => { log.insertAdjacentHTML('beforeend', `<div>${t}</div>`); };
  try {
    await imagesReady;
    const p = picked(), mode = choices.mode;
    const mine = K.forEngine(p.mine, 'Tu'), opp = K.forEngine(p.opp, 'CPU');
    let lab = null;
    if (mode === 'test' || mode === 'sandbox') {
      // prima servono motore e database: per sapere tipi e nomi delle carte da mettere sul campo
      await M.loadEngine(progress);
      $('loading').hidden = true;
      lab = await openLab(mode, p.mine, p.opp);
      if (!lab) { toMenu(); return; }
      $('loading').hidden = false;
      for (const [d, b] of [[mine, lab.mine], [opp, lab.opp]]) {
        d.hand = b.hand.slice();
        if (mode === 'sandbox') { d.board = b; d.cards = d.cards.concat(extraCodes(b)); d.names = Object.assign({}, d.names, extraNames(b)); }
      }
    }
    const cfg0 = { rules: choices.rules, rv: M.RULES_V, ai: choices.ai, speed: choices.speed, steps: !!(lab && lab.enh), both: !!(lab && lab.both),
      test: !!lab, sandbox: mode === 'sandbox', mine, opp };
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
/* scarica database, effetti e immagini dei due deck scelti: poi il duello parte anche senza internet */
async function prepareOffline() {
  if (!navigator.onLine) { UIx.toast('Serve la connessione per prepararli'); return; }
  $('menu').hidden = true;
  $('loading').hidden = false;
  const log = $('loadlog');
  log.innerHTML = '';
  const progress = t => { log.innerHTML = `<div>${t}</div>`; };
  try {
    const p = picked();
    const decks = [...new Map([p.mine, p.opp].map(d => [d.id, d])).values()].map(d => Object.assign(K.forEngine(d, ''), { rules: d.rules }));
    const r = await M.prepareOffline(decks, progress);
    // illustrazioni per il tavolo 3D (dallo stesso sito): le salva il service worker
    await imagesReady;
    await fetch('img/elenco.json').catch(() => {});   // lo salva il service worker: serve per sapere quali illustrazioni ci sono
    const codes = [...new Set(decks.flatMap(d => d.cards))], arts = [...codes.map(artUrlOf), ...codes.map(cardUrlOf)].filter(Boolean);   // illustrazioni e carte intere
    for (let i = 0; i < arts.length; i += 8) {
      progress(`Immagini per il tavolo… ${Math.min(i + 8, arts.length)}/${arts.length}`);
      await Promise.all(arts.slice(i, i + 8).map(u => fetch(u).catch(() => {})));
    }
    log.innerHTML = `<div>Pronto: ${r.cards} carte salvate su questo dispositivo.</div>` +
      (r.missingScripts ? `<div class="small muted">${r.missingScripts} carte senza file di effetto (normale per i Mostri Normali).</div>` : '') +
      (r.failedImages ? `<div class="small muted">${r.failedImages} immagini non scaricate.</div>` : '') +
      `<button class="btn" id="back">Torna al menu</button>`;
  } catch (e) {
    console.error(e);
    log.innerHTML = `<div class="err">Preparazione non riuscita: ${String(e.message || e)}</div><button class="btn" id="back">Torna al menu</button>`;
  }
  $('back').onclick = toMenu;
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
  $('histp').hidden = true; clearInterval(histTimer);
  qInfo();
  UIx.dismissSheet();
  M.endDuel();
  V.clearAll();
  $('end').hidden = true; $('loading').hidden = true; $('game').hidden = true;
  $('menu').hidden = false;
}
$('quit').addEventListener('click', () => { if (confirm('Uscire dal duello?')) toMenu(); });
/* cronologia: tutto quello che è successo nel duello, turno per turno (si aggiorna da sola mentre è aperta) */
let histTimer = 0, histN = -1;
function histRender() {
  const D = M.getDuel(), el = $('histl');
  if (!D) return;
  if (D.log.length === histN) return;
  const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 30;
  histN = D.log.length;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  el.innerHTML = D.log.length ? D.log.map(l => l.cls === 'turn'
    ? `<h4 class="${/· Tu$/.test(l.text) ? 'mine' : 'opp'}">${esc(l.text)}</h4>`
    : `<p class="${l.cls || ''}">${esc(l.text.trim())}</p>`).join('') : '<p class="dim">Non è ancora successo niente.</p>';
  if (atEnd || histN === D.log.length && !el.dataset.seen) { el.scrollTop = el.scrollHeight; el.dataset.seen = '1'; }
}
$('hist').addEventListener('click', () => {
  histN = -1; delete $('histl').dataset.seen;
  $('histp').hidden = false; histRender();
  clearInterval(histTimer); histTimer = setInterval(histRender, 500);
});
const histClose = () => { $('histp').hidden = true; clearInterval(histTimer); };
$('histx').addEventListener('click', histClose);
$('histp').addEventListener('click', e => { if (e.target.id === 'histp') histClose(); });

/* uso offline: service worker con cache tutte "dl3d-" (vedi sw.js) */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});

/* per le prove automatiche */
window.__dl3d = { M, V, S, UIx };

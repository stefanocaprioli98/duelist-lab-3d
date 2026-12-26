/* ============================================================
   Duelist Lab 3D · AVVIO
   Schermata iniziale (regole, CPU, chi inizia), preparazione del motore, duello 3D.
   ============================================================ */
import * as M from '../core/motore.js';
import * as S from './scena.js';
import * as V from './vista.js';
import * as UIx from './scelte.js';
import { storyHook, storyHTML, logText } from './cronaca.js';
import { initLingering } from './lingering.js';
import * as VR from './video.js';
import { ready as imagesReady, artUrlOf, cardUrlOf, artCheck } from './carte.js';
import { KEY, APP_VERSION } from '../config.js';
import * as K from './mazzi.js';
import { initDecks, picked, reloadPicks, setPick, chooser } from './menu.js';
import { openBuilder, apriCombo } from './deckbuilder.js';
import { initHome, themeFx } from './home.js';
import { initHome3d, home3dTheme, home3dDive, home3dQuality, home3dTab, home3dOnPick, home3dStanza, home3dTempio, home3dScrigno, home3dIngranaggi, DIVE_MS } from './home3d.js';
import { gestoIndietro, clicFuori } from './indietro.js';
import * as C from './cloud.js';
import { openLab, extraCodes, extraNames } from './sperimentale.js';
import * as A from './audio.js';
import * as FPS from './fps.js';
import { rollDice } from './dado.js';
A.initUI();

const $ = id => document.getElementById(id);

/* ---------- preferenze della schermata iniziale (prefisso dl3d-) ---------- */
const PREF = KEY.settings;
const prefs = M.getSettings();
// si chiede al browser di non cancellare mai da solo impostazioni, deck e replay (Safari e Chrome possono farlo se l'app non si usa per un po')
if (navigator.storage?.persist) addEventListener('pointerup', () => navigator.storage.persist().catch(() => {}), { once: true });
if (prefs.manualDraw === undefined) M.setSettings({ manualDraw: false });   // pescata automatica (quella a tocco arriverà dopo)
const opt = (name, def) => prefs['start_' + name] || def;
function setOpt(name, v) { M.setSettings({ ['start_' + name]: v }); }

/* ---------- ganci del motore ---------- */
M.setUI({
  render: () => { V.render(); cpuCaption(); },
  ask: req => { V.whenIdle().then(() => UIx.ask(req)); },
  toast: UIx.toast,
  dismissSheet: UIx.dismissSheet,
  closeZoom: () => {},
  cpuThinking: on => { $('thinking').hidden = !on; },
  showEnd: won => V.whenIdle().then(() => { const D = M.getDuel(); if (D && D.watch) replayEnd(); else { const draw = D && D.over && D.over.winner < 0; A.duelStop(); if (!draw) A.play(won ? 'win' : 'lose'); UIx.showEnd(won, again, toMenu); } }),
  drawPrompt: cont => V.drawPrompt(cont),            // pescata a tocco: la carta parte quando tocchi il Deck
  bpUI: () => V.bpUI(),                              // Duella Enhanced: riquadro del passo della battaglia
  rectOfKey: () => null,
  // replay: barra dei comandi, fine, pausa, velocità
  replayBar: () => replayBar(),
  pauseUI: () => replayBar(),
  watchEnd: () => V.whenIdle().then(replayEnd),
  story: storyHook,                                  // cronologia dettagliata (🕒)
  speedAnims: () => { const D = M.getDuel(); V.setReplaySpeed(D && D.watch ? rpSaved() : 1); }
});
/* guardiano: se il duello resta fermo senza motivo lo fa ripartire.
   - la tua scelta non si vede (finestra sparita): dopo 2 secondi si riapre
   - la CPU non risponde da 45 secondi, senza animazioni né pausa: risponde con la scelta più semplice */
{
  let ultima = null, sec = 0;
  setInterval(() => {
    const D = M.getDuel();
    if (!D || D.over || D.watch || D.paused || document.hidden || !$('menu').hidden || !D.req || V.isBusy()) { sec = 0; return; }
    if (ultima !== D.req) { ultima = D.req; sec = 0; return; }
    sec++;
    if (sec >= 2 && UIx.sceltaPersa()) { console.error('[guardiano] scelta riaperta, tipo', D.req.type); sec = 0; UIx.ask(D.req); }
    else if (sec >= 45 && M.sblocca()) sec = 0;
  }, 1000);
}
UIx.onRefresh(() => { V.interactive(); UIx.bar(V.isBusy()); });

/* ---------- scena ---------- */
S.init($('stage'), $('c'));
document.documentElement.style.setProperty('--back', `url(${S.backURL()})`);   // carte coperte nelle finestre
addEventListener('dl3d-back', () => document.documentElement.style.setProperty('--back', `url(${S.backURL()})`));   // retro originale appena caricato
// il ventaglio della mano può coprire un po' il bordo del tavolo: conta solo per tre quarti
const layout = () => {
  V.wideLayout();
  const low = S.lowMQ.matches;   // telefono in orizzontale: la mano copre meno campo
  S.setPad($('top').offsetHeight * (low ? 0.75 : 1), $('bottom').offsetHeight - $('hand').offsetHeight * (low ? 0.08 : innerHeight > innerWidth ? 0 : $('game').classList.contains('wide') ? 0.1 : 0.25),
    low ? $('phase').offsetLeft + $('phase').offsetWidth : 0);   // telefono in orizzontale: larghezza delle colonne ai lati
  document.documentElement.style.setProperty('--bh', $('bottom').offsetHeight + 'px');   // i tuoi LP stanno appena sopra la barra in basso
};
new ResizeObserver(layout).observe($('top'));
new ResizeObserver(layout).observe($('bottom'));
S.lowMQ.addEventListener('change', layout);
/* replay: toccando una carta (o una pila) il replay si ferma, così leggi con calma; ▶ lo fa ripartire */
function rpHold() {
  const D = M.getDuel();
  if (D && D.watch && !D.paused && !D.over) { M.togglePause(); replayBar(); }
}
S.onPick(V.pickables, obj => {
  const D = M.getDuel();
  if (!D || !obj) return;
  const k = obj.userData.key, pile = obj.userData.pile;
  if (D.watch && (pile || (k && D.state && M.exists(M.cardAt(k).c)))) rpHold();
  if (D.mode === 'place') { if (k) UIx.onPlace(k); return; }
  if (D.mode === 'target') { if (k && UIx.onTarget(k)) return; }
  if (obj.userData.nome) return UIx.showCode(obj.userData.nome);   // carta dichiarata con Mind Scan, sopra Mind Scan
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
  rpHold();
  const r = b.getBoundingClientRect(), st = $('stage').getBoundingClientRect();
  UIx.tapCard(b.dataset.k, { x: r.left + r.width / 2 - st.left, y: r.top - st.top - 30 }, b);
});
// casella «👁 Carte CPU» per mostrare/nascondere mano e carte coperte dell'avversario (la scelta resta per le volte successive):
// Modalità Sperimentale = spenta di base (sbShowOpp); replay = accesa di base (rpShowOpp)
const eyeKey = () => (M.getDuel()?.watch ? 'rpShowOpp' : 'sbShowOpp');
function syncEye(watch) {
  const s = M.getSettings(), on = watch ? s.rpShowOpp !== false : !!s.sbShowOpp;
  document.querySelector('#oppeye input').checked = on; V.setOppReveal(on);
}
{ const cb = document.querySelector('#oppeye input');
  syncEye(false);
  cb.addEventListener('change', () => { M.setSettings({ [eyeKey()]: cb.checked }); V.setOppReveal(cb.checked); }); }
$('nomineg').addEventListener('click', e => { const b = e.target.closest('[data-code]'); if (b) { rpHold(); UIx.showCode(+b.dataset.code); } });
$('ohand').addEventListener('click', e => {
  const b = e.target.closest('.oc[data-k]');
  if (!b) return;
  rpHold();
  const r = b.getBoundingClientRect(), st = $('stage').getBoundingClientRect();
  UIx.tapCard(b.dataset.k, { x: r.left + r.width / 2 - st.left, y: r.bottom - st.top + 40 }, b);
});
// PC: passando col mouse su una carta scoperta della mano CPU (con "👁 Carte CPU" acceso, o rivelata) la vedi ingrandita
{ const hv = document.createElement('div'); hv.id = 'ohover'; hv.innerHTML = '<img alt="">'; document.body.append(hv);
  const ok = matchMedia('(hover:hover) and (pointer:fine)'), hide = () => hv.classList.remove('on');
  $('ohand').addEventListener('pointerover', e => {
    const b = e.target.closest('.oc[data-k]');
    if (!b || !ok.matches || e.pointerType !== 'mouse') return;
    const { c } = M.cardAt(b.dataset.k); if (!c || !c.code) return;
    const img = hv.firstChild; img.onerror = () => { img.onerror = null; img.src = M.imgS(c.code); }; img.src = M.imgL(c.code);
    const r = b.getBoundingClientRect(), w = Math.min(260, innerWidth * 0.3);
    hv.style.width = w + 'px';
    hv.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    hv.style.top = Math.min(r.bottom + 10, innerHeight - w * 86 / 59 - 8) + 'px';
    hv.classList.add('on');
  });
  $('ohand').addEventListener('pointerout', e => { if (!e.relatedTarget?.closest?.('#ohand .oc[data-k]')) hide(); });
  document.addEventListener('pointerdown', hide, true); }
new ResizeObserver(() => V.layoutHand()).observe($('hand'));
$('backdrop').addEventListener('click', UIx.closeSheet);
$('view').addEventListener('click', S.resetView);
$('zin').addEventListener('click', () => S.zoomBy(1.35));
$('zout').addEventListener('click', () => S.zoomBy(1 / 1.35));

/* ---------- schermata iniziale ---------- */
/* CPU: solo «Ferma» o «Difficile» (Facile e Normale tolte dal menu; chi le aveva scelte passa a Difficile).
   Il codice della CPU Normale resta nel motore: la Difficile lo usa per le scelte di tutti i giorni, e i replay vecchi si rivedono uguali. */
const aiOk = v => v === 'off' ? 'off' : 'hard';
const choices = { rules: opt('rules', 'edison'), ai: aiOk(opt('ai', 'hard')), first: opt('first', 'random'), quality: opt('quality', 'auto'), fps: opt('fps', 'auto'),
  mode: opt('mode', 'normal'), speed: opt('speed', 'normal'), anim: V.isAnimFast() ? 'fast' : 'normal', draw: M.manualDraw() ? 'manual' : 'auto', chain: M.chainMode() };
document.querySelectorAll('#menu [data-opt]').forEach(group => {
  const name = group.dataset.opt;
  const sync = () => group.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === choices[name]));
  group.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    choices[name] = b.dataset.v;
    if (name === 'draw') M.setSettings({ manualDraw: b.dataset.v === 'manual' });   // impostazioni lette dal motore
    else if (name === 'chain') M.setSettings({ chainMode: b.dataset.v });
    else if (name === 'anim') { V.setAnimFast(b.dataset.v === 'fast'); syncFast(); }
    else setOpt(name, b.dataset.v);
    if (name === 'fps') FPS.setLimite(b.dataset.v);
    sync(); infos();
  });
  sync();
});
/* interruttori delle Impostazioni: ologrammi (vale dal prossimo duello) e porta-deck 3D; spenti di base */
const syncPrefs = () => document.querySelectorAll('#menu [data-pref]').forEach(i => { i.checked = M.getSettings()[i.dataset.pref] === true; });
document.querySelectorAll('#menu [data-pref]').forEach(i => i.addEventListener('change', () => {
  M.setSettings({ [i.dataset.pref]: i.checked });
  if (i.dataset.pref === 'holo') S.setHolos(i.checked);
  if (i.dataset.pref === 'terrExp') applyTerr();
  if (i.dataset.pref === 'fpsShow') FPS.mostra(i.checked);
  if (i.dataset.pref === 'duelBox') reloadPicks();   // i due deck della scheda Gioca si ridisegnano (schede o porta-deck 3D)
}));
syncPrefs();
const applyFps = () => { FPS.setLimite(choices.fps); FPS.mostra(M.getSettings().fpsShow === true); };
applyFps();
/* terreni sperimentali: interruttore spento di base; acceso, si sceglie il campo e se tenere l'ambiente animato */
const TERRENI = ['acciaio', 'ossidiana', 'giada', 'brace', 'ghiaccio', 'avorio', 'foresta', 'vetta'];
function terrNow() { const s = M.getSettings(); return { on: s.terrExp === true, nome: TERRENI.includes(s.terreno) ? s.terreno : 'acciaio', fx: s.terrFx !== false, mt: s.terrMagia !== false, fine: s.terrFinale !== false }; }
function applyTerr() {
  const t = terrNow();
  $('terrbox').hidden = !t.on; $('terrfx').checked = t.fx; $('terrmagia').checked = t.mt; $('terrfinale').checked = t.fine;
  document.querySelectorAll('#terreni button').forEach(b => { const on = b.dataset.v === t.nome; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
}
$('terreni').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; M.setSettings({ terreno: b.dataset.v }); applyTerr(); });
$('terrfx').addEventListener('change', e => M.setSettings({ terrFx: e.target.checked }));
$('terrmagia').addEventListener('change', e => M.setSettings({ terrMagia: e.target.checked }));
$('terrfinale').addEventListener('change', e => M.setSettings({ terrFinale: e.target.checked }));
applyTerr();
/* prima di ogni duello o replay: carica e disegna il terreno scelto (se è già pronto non fa niente) */
const preparaTerreno = cfg => { const t = terrNow(); $('game').classList.toggle('terr-on', t.on); return S.preparaTerreno(t.on ? t.nome : null, cfg.rules !== 'edison', t.fx); };
/* sfocatura dello sfondo della home (0 = nitido, predefinito; fino a 12 px) */
function applyBlur() {
  const n = Math.max(0, Math.min(12, Math.round(+M.getSettings().bgBlur || 0))), h = document.documentElement;
  if (n > 0) { h.dataset.blur = '1'; h.style.setProperty('--bg-blur', n + 'px'); } else { delete h.dataset.blur; h.style.removeProperty('--bg-blur'); }
  $('bgblur').value = n; $('bgblurv').textContent = n ? n + ' px' : 'spenta';
}
$('bgblur').addEventListener('input', e => { M.setSettings({ bgBlur: +e.target.value }); applyBlur(); });
applyBlur();
// il formato del tuo deck sceglie le regole (si possono sempre cambiare a mano)
const syncSeg = name => document.querySelectorAll(`#menu [data-opt=${name}] button`).forEach(b => b.classList.toggle('on', b.dataset.v === choices[name]));
initDecks(rules => { choices.rules = rules; setOpt('rules', rules); syncSeg('rules'); });
/* dati arrivati dall'account (impostazioni o deck cambiati su un altro dispositivo): il menu si rimette in pari */
C.init(changed => {
  if (changed.includes('settings')) {
    applyTheme(); applyBlur(); applyTerr();
    const p = M.getSettings();
    for (const n of ['rules', 'ai', 'first', 'quality', 'fps', 'mode', 'speed']) if (p['start_' + n]) choices[n] = p['start_' + n];
    choices.ai = aiOk(choices.ai);
    choices.draw = M.manualDraw() ? 'manual' : 'auto'; choices.chain = M.chainMode();
    if (p.anim && (p.anim === 'fast') !== V.isAnimFast()) { V.setAnimFast(p.anim === 'fast'); syncFast(); }
    choices.anim = V.isAnimFast() ? 'fast' : 'normal';
    Object.keys(choices).forEach(syncSeg); infos();
    S.setQuality(choices.quality); home3dQuality(choices.quality); qInfo();
    syncPrefs(); applyFps();
    A.syncUI();
  }
  reloadPicks();
  if (homeTab === 'replay') renderReplays();
  if (homeTab === 'deck' && changed.some(c => c !== 'sandbox')) openBuilder();
});
// qualità grafica: in automatico scende da sola se il telefono fatica (il livello scelto si vede accanto)
S.setQuality(choices.quality);
const qInfo = () => { const q = S.qualityInfo(); $('qinfo').textContent = q.mode === 'auto' ? `· ora ${q.level}` : ''; };
document.querySelector('#menu [data-opt=quality]').addEventListener('click', () => { S.setQuality(choices.quality); home3dQuality(choices.quality); qInfo(); });
qInfo();
const MODE_INFO = { normal: '', test: "Scegli le carte della mano iniziale tua e dell'avversario.",
  sandbox: "Prepari tutto: Life Points, mano, mostri, Magie/Trappole, Terreno, Cimitero e bandite, per te e per l'avversario. Puoi accendere anche la Duella Enhanced." };
const CHAIN_INFO = { auto: "Ti chiede di rispondere solo quando l'avversario fa qualcosa o hai un effetto che si innesca.", always: 'Ti chiede sempre se vuoi rispondere, anche quando non succede niente.', never: 'Non ti chiede mai di rispondere: attivi solo tu, quando tocca a te.' };
function infos() { $('modeinfo').textContent = MODE_INFO[choices.mode] || ''; $('chaininfo').textContent = CHAIN_INFO[choices.chain] || ''; }
infos();
// illustrazioni del tavolo: si vede subito se sul telefono arrivano (utile se gli ologrammi restano senza immagine)
artCheck().then(r => { $('artinfo').textContent = `Illustrazioni del tavolo: elenco ${r.list ? r.list + ' carte' : 'non caricato'} · immagine di prova ${r.ok ? 'OK' : 'NON caricata'}`; });
$('play').addEventListener('click', () => play());
/* ---------- schermata principale: 4 schede con la barra in basso ---------- */
let homeTab = 'play', leaveTimer = 0, rpAperto = false, rpVolo = false, optAperto = false, optVolo = false;   // tema Tempio: rpAperto = scrigno dei replay aperto, optAperto = impostazioni aperte
function homeTabOra() { try { return homeTab; } catch { return ''; } }   // all'avvio applyTheme gira prima che la scheda esista
const TABS = ['play', 'deck', 'replay', 'opts'];
export function showTab(t) {
  const dive = (t === 'deck') !== (homeTab === 'deck') && !!$('home3d') && !home3dStanza();   // si entra o si esce dal nucleo: le pagine seguono il volo (non col tema Piedistalli)
  const prev = homeTab;
  homeTab = t;
  $('menu').dataset.tab = t;   // tema Tempio: tinta dei menu diversa per scheda
  clearTimeout(leaveTimer);
  $('menu').style.setProperty('--dive', DIVE_MS + 'ms');
  document.querySelectorAll('#menu .hpage').forEach(p => {
    const on = p.dataset.page === t, old = p.dataset.page === prev && dive;
    p.classList.remove('leave');
    if (old) { p.classList.remove('enter', 'late'); p.classList.add('leave'); return; }   // la pagina vecchia sfuma nella prima metà del volo, poi si nasconde
    p.hidden = !on;
    if (on) { p.classList.remove('enter', 'late'); void p.offsetWidth; p.classList.add('enter'); p.classList.toggle('late', dive); }
  });
  if (dive) leaveTimer = setTimeout(() => document.querySelectorAll('#menu .hpage.leave').forEach(p => { p.classList.remove('leave'); p.hidden = true; }), DIVE_MS / 2);
  document.querySelectorAll('#menu .tabbar [data-tab]').forEach((b, i) => { const on = b.dataset.tab === t; b.classList.toggle('on', on); if (on) $('menu').style.setProperty('--tab', i); });
  home3dDive(t === 'deck');
  home3dTab(TABS.indexOf(t));   // tema Piedistalli: la telecamera vola all'oggetto della scheda   // sfondo 3D: dentro il nucleo nella scheda Deck, scuro e quasi fermo (si muove appena)
  if (t === 'deck') openBuilder(d => { setPick('mine', d); showTab('play'); });
  else UIx.closeSheet();
  if (t === 'play') reloadPicks();   // i deck scelti possono essere cambiati nella scheda Deck
  if (prev !== t) { rpAperto = false; home3dScrigno(false); }   // lo scrigno dei replay si ritrova chiuso
  if (t === 'replay') renderReplays();
  if (prev !== t) { optAperto = false; home3dIngranaggi(false); }   // e gli ingranaggi pure
  if (t === 'opts') { qInfo(); optVista(); }
}
document.querySelector('#menu .tabbar').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b && b.dataset.tab !== homeTab) showTab(b.dataset.tab); });
// tema Tempio, scheda Gioca: ogni opzione è una riga col solo valore scelto; toccandola si passa al valore dopo
document.querySelector('#menu [data-page=play]').addEventListener('click', e => {
  const m = e.isTrusted && document.documentElement.dataset.theme === 'tempio' && e.target.closest('.mopt');
  if (!m) return;
  e.stopPropagation();
  const b = [...m.querySelectorAll('.seg button')], n = b[(b.findIndex(x => x.classList.contains('on')) + 1) % b.length];
  n.click(); if (!e.detail) n.focus({ preventScroll: true });   // da tastiera il fuoco resta sulla riga
}, true);
$('accrow').addEventListener('click', () => $('accbtn').click());
initHome3d($('menu'), choices.quality);   // sfondo 3D (prima delle particelle 2D: se parte, quelle restano spente)
home3dOnPick(i => { if (typeof i === 'string') return chooser(i);   // tema Tempio: toccando un deck sul tavolo si cambia
  if (TABS[i] !== homeTab) showTab(TABS[i]); });   // tema Piedistalli: toccando un oggetto si apre la sua scheda
initHome();
/* ---------- temi (Impostazioni → Tema): colori di menu e finestre; si salva con le impostazioni (anche nell'account) ---------- */
const THEMES = ['notte', 'faraone', 'eroi', 'signer', 'barian', 'pendulum', 'cyber', 'torneo', 'reattore', 'tesseract', 'forgia', 'stanza', 'tempio', 'ossidiana', 'grafite', 'oled', 'perla', 'sabbia', 'menta'];
const DEFAULT_THEME = 'perla';   // chi non ha mai scelto un tema parte da uno neutro (chiaro, fermo); gli altri si scelgono in Impostazioni
const LIGHT_THEMES = ['perla', 'sabbia', 'menta'];   // chiari: menu luminosi, il duello resta scuro
const STATIC_THEMES = ['ossidiana', 'grafite', 'oled', ...LIGHT_THEMES];   // scuri e fermi: niente sfondo 3D, particelle o animazioni dietro al menu   // i temi vecchi tolti tornano al tema predefinito
const STANZA_COLS = ['notte', 'abisso', 'brace', 'smeraldo', 'ametista', 'carbone'];
const TEMPIO_COLS = ['oronero', 'smeraldo', 'giada', 'sole', 'serpente'];
function applyTheme() {
  const t = THEMES.includes(M.getSettings().theme) ? M.getSettings().theme : DEFAULT_THEME;
  document.documentElement.dataset.theme = t;
  if (STATIC_THEMES.includes(t)) document.documentElement.dataset.static = '1'; else delete document.documentElement.dataset.static;
  if (LIGHT_THEMES.includes(t)) document.documentElement.dataset.light = '1'; else delete document.documentElement.dataset.light;
  document.querySelectorAll('#themes button, #themes4 button, #themes2 button, #themes3 button').forEach(b => b.classList.toggle('on', b.dataset.v === t));
  // pulsante chiuso del menu Temi: pallino e nome del tema in uso
  const ora = document.querySelector(`#thbox .themes [data-v=${t}]`); $('thopen').dataset.v = t; $('thnow').textContent = ora ? ora.textContent : t;
  // tema Piedistalli: colori della stanza (scuri), la riga dei colori si vede solo con questo tema
  const sc = STANZA_COLS.includes(M.getSettings().stanzaCol) ? M.getSettings().stanzaCol : 'notte';
  document.documentElement.dataset.stanza = sc;
  $('stanzacol').hidden = t !== 'stanza';
  document.querySelectorAll('#stanzacol button').forEach(b => b.classList.toggle('on', b.dataset.v === sc));
  // tema Tempio: stessa cosa coi suoi colori (oro, nero, verde)
  const tc = TEMPIO_COLS.includes(M.getSettings().tempioCol) ? M.getSettings().tempioCol : 'oronero';
  document.documentElement.dataset.tempio = tc;
  $('tempiocol').hidden = t !== 'tempio';
  document.querySelectorAll('#tempiocol button').forEach(b => b.classList.toggle('on', b.dataset.v === tc));
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--h-bg').trim();
  document.querySelectorAll('meta[name=theme-color]').forEach(m => { if (bg) m.content = bg; });
  themeFx();
  home3dTheme();
  if (homeTabOra() === 'opts') { optAperto = true; optVista(); home3dIngranaggi(true); }   // cambiando tema da qui le impostazioni restano aperte
}
for (const id of ['themes', 'themes4', 'themes2', 'themes3']) $(id).addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; M.setSettings({ theme: b.dataset.v }); applyTheme(); });
/* menu Temi che "esplode": chiuso si vede solo il tema in uso; aperto, i temi schizzano fuori dal pulsante con uno scoppio di scintille.
   Con "Riduci movimento" si apre e si chiude senza animazione */
let thAnim = [];
function temiMenu(apri) {
  const box = $('thbox'), btn = $('thopen'), fermo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  btn.setAttribute('aria-expanded', apri); btn.querySelector('small').textContent = apri ? 'Tocca per chiudere' : 'Tocca per vedere tutti i temi';
  thAnim.forEach(a => a.cancel()); thAnim = [];
  if (apri) { box.hidden = false; btn.parentNode.scrollIntoView({ block: 'start', behavior: fermo ? 'auto' : 'smooth' }); }   // il pulsante sale in cima: i temi si vedono tutti
  if (fermo) { box.hidden = !apri; return; }
  const c = btn.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2;
  const voci = [...box.querySelectorAll('.themes button')], testi = [...box.querySelectorAll('.th-sub, .stcol')];
  voci.forEach((b, i) => {
    const r = b.getBoundingClientRect(), da = { transform: `translate(${cx - r.left - r.width / 2}px,${cy - r.top - r.height / 2}px) scale(.15) rotate(${i % 2 ? 50 : -50}deg)`, opacity: 0 }, qui = { transform: 'none', opacity: 1 };
    thAnim.push(apri ? b.animate([da, qui], { duration: 520, delay: i * 16, easing: 'cubic-bezier(.2,1.45,.4,1)', fill: 'backwards' }) : b.animate([qui, da], { duration: 230, delay: (voci.length - 1 - i) * 6, easing: 'ease-in', fill: 'both' }));
  });
  testi.forEach(x => thAnim.push(x.animate(apri ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], { duration: apri ? 350 : 150, delay: apri ? 330 : 0, fill: 'both' })));
  if (!apri) { const giro = thAnim; Promise.all(giro.map(a => a.finished)).then(() => { if (giro !== thAnim) return; box.hidden = true; giro.forEach(a => a.cancel()); thAnim = []; }, () => {}); return; }
  for (let i = 0; i < 17; i++) {   // onda (la prima) e scintille
    const s = document.createElement('s'), a = i / 16 * 6.283, d = 70 + (i * 37) % 60; s.className = i ? 'thspark' : 'thonda'; s.setAttribute('aria-hidden', 'true'); btn.parentNode.append(s);
    const m = s.animate(i ? [{ transform: 'translate(0,0) scale(1.4)', opacity: 1 }, { opacity: 1, offset: 0.6 }, { transform: `translate(${Math.cos(a) * d * 1.2}px,${Math.sin(a) * d * 0.7}px) scale(.2)`, opacity: 0 }] : [{ transform: 'scale(.2)', opacity: .9 }, { transform: 'scale(3.4)', opacity: 0 }], { duration: 750, easing: 'cubic-bezier(.15,.6,.4,1)', fill: 'both' });
    m.finished.then(() => s.remove(), () => s.remove());
  }
}
$('thopen').addEventListener('click', e => temiMenu(e.currentTarget.getAttribute('aria-expanded') !== 'true'));
$('stanzacol').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; M.setSettings({ stanzaCol: b.dataset.v }); applyTheme(); });
$('tempiocol').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; M.setSettings({ tempioCol: b.dataset.v }); applyTheme(); });
applyTheme();
// niente zoom della pagina intera (pizzico su iPhone) e niente menu "copia/salva immagine" tenendo premuto,
// tranne nei campi dove si scrive. Lo zoom del campo 3D è gestito a parte in scena.js.
for (const g of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(g, e => e.preventDefault(), { passive: false });
document.addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea,[contenteditable]')) e.preventDefault(); });
document.addEventListener('touchmove', e => { if (e.touches.length > 1 && !e.target.closest('canvas')) e.preventDefault(); }, { passive: false });
$('offline').addEventListener('click', () => prepareOffline());

let lastCfg = null;
/* «Chi inizia?» dopo aver premuto DUELLA (in Sperimentale e Test mani: dopo aver preparato le carte).
   Risponde 'me' | 'opp' | 'random', oppure null se chiudi la finestra (si torna indietro). Il tasto acceso è l'ultima scelta */
let firstNow = 'me';   // chi inizia questo duello (con 🎲 è l'esito dei dadi)
function askFirst() {
  return new Promise(res => {
    let done = false;
    const end = v => { if (done) return; done = true; res(v); };
    const opts = [['me', '🙋 Io', 'Inizi tu'], ['opp', '🤖 Oppo', 'Inizia la CPU'], ['random', '🎲 Roll The Dice', 'Lo decide il dado']];
    const s = UIx.openSheet(`<h2 class="q">Chi inizia?</h2>
      <div class="firstpick">${opts.map(([v, l, d]) => `<button class="btn${choices.first === v ? ' primary' : ''}" data-f="${v}"><b>${l}</b><small>${d}</small></button>`).join('')}</div>`, { onClose: () => end(null) });
    const x = s.querySelector('.sheet-x'); if (x) { x.textContent = '✕'; x.setAttribute('aria-label', 'Chiudi'); }
    s.querySelectorAll('[data-f]').forEach(b => { b.onclick = async () => {
      choices.first = b.dataset.f; setOpt('first', choices.first);
      if (choices.first !== 'random') { firstNow = choices.first; end(choices.first); UIx.closeSheet(); return; }
      done = true; UIx.closeSheet();           // 🎲: si lanciano i dadi, poi si parte con chi ha vinto
      firstNow = await rollDice(); res(firstNow);
    }; });
  });
}
async function play() {
  const mode0 = choices.mode;
  if (mode0 !== 'test' && mode0 !== 'sandbox' && !(await askFirst())) return;   // partita normale: si sceglie subito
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
      // dopo aver preparato le carte si sceglie chi inizia; chiudendo la scelta si torna alle carte
      for (;;) {
        lab = await openLab(mode, p.mine, p.opp, choices.rules);
        if (!lab) { toMenu(); return; }
        if (await askFirst()) break;
      }
      $('loading').hidden = false;
      for (const [d, b] of [[mine, lab.mine], [opp, lab.opp]]) {
        d.hand = b.hand.slice();
        if (mode === 'sandbox') { d.fill = b.fill; d.board = b; d.cards = d.cards.concat(extraCodes(b)); d.names = Object.assign({}, d.names, extraNames(b)); }
      }
    }
    const cfg0 = { rules: choices.rules, rv: M.RULES_V, ai: choices.ai, speed: choices.speed, steps: !!(lab && lab.enh), both: !!(lab && lab.both),
      test: !!lab, sandbox: mode === 'sandbox', mine, opp };
    const { cfg, missing } = await M.prepareDuel(cfg0, progress);
    if (missing.length) UIx.toast(`Carte non trovate nel motore: ${missing.slice(0, 4).join(', ')}`);
    lastCfg = cfg;
    await preparaTerreno(cfg);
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
  watching(false);
  $('loading').hidden = true;
  $('game').hidden = false;
  layout();
  M.endDuel();
  V.clearAll();
  M.startDuel(cfg, { first: firstNow });   // il primo render() prepara il tavolo
  syncEye(false);
  $('undo').hidden = !cfg.sandbox;           // ↶ Annulla: solo nella Modalità Sperimentale
  A.duelStart();
}
/* ↶ ANNULLA (Sperimentale): torna a prima dell'ultima mossa; si può premere quante volte si vuole */
$('undo').addEventListener('click', () => {
  if (!M.canUndo()) { UIx.toast('Niente da annullare: sei all\'inizio del duello'); return; }
  UIx.dismissSheet();
  $('end').hidden = true;
  V.clearAll();
  M.undo();
  UIx.toast('↶ Mossa annullata');
});
async function again() {
  if (!lastCfg) return;
  if (choices.first === 'random') firstNow = await rollDice();   // «Rigioca» con 🎲: nuovo lancio
  await preparaTerreno(lastCfg);
  start(lastCfg);
}
function toMenu(save = false) {
  if (VR.recording()) VR.stop();                    // uscendo la registrazione si butta
  $('histp').hidden = true; clearInterval(histTimer);
  qInfo();
  UIx.dismissSheet();
  A.duelStop();
  M.endDuel({ save: save === true });
  V.clearAll();
  $('end').hidden = true; $('loading').hidden = true; $('game').hidden = true;
  watching(false);
  $('menu').hidden = false;
}
/* ✕ Esci: un duello lasciato a metà chiede se salvare il replay (quelli finiti si salvano da soli) */
$('quit').addEventListener('click', () => {
  const D = M.getDuel();
  const canSave = D && !D.over && !D.watch && D.history && D.history.length >= 1;   // anche appena iniziato
  if (!canSave) { if (confirm('Uscire dal duello?')) toMenu(); return; }
  const s = UIx.openSheet(`<h3>Uscire dal duello?</h3><p class="muted small">Il duello non è finito. Vuoi tenerne il replay per rivederlo dopo?</p>
    <div class="quit-acts"><button class="btn primary" data-q="save">💾 Esci e salva il replay</button><button class="btn" data-q="nosave">Esci senza salvare</button><button class="btn ghost" data-q="stay">Continua il duello</button></div>`);
  s.querySelector('.quit-acts').onclick = e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    UIx.closeSheet();
    if (b.dataset.q === 'save') { toMenu(true); UIx.toast('Replay salvato'); }
    else if (b.dataset.q === 'nosave') toMenu(false);
  };
});
/* cronologia: tutto quello che è successo nel duello, turno per turno (si aggiorna da sola mentre è aperta) */
let histTimer = 0, histLast = '';
function histRender() {
  const D = M.getDuel(), el = $('histl');
  if (!D) return;
  const html = storyHTML(D);                      // frasi dettagliate: "Dark Hole distrugge: A e B"
  if (html === histLast) return;
  const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 30;
  histLast = html;
  el.innerHTML = html;
  if (atEnd || !el.dataset.seen) { el.scrollTop = el.scrollHeight; el.dataset.seen = '1'; }
}
/* tocchi il nome di una carta nella cronologia: si apre la sua scheda */
$('histl').addEventListener('click', e => { const b = e.target.closest('[data-code]'); if (b) UIx.showCode(+b.dataset.code, b.dataset.desc); });
$('hist').addEventListener('click', () => {
  histLast = ''; delete $('histl').dataset.seen;
  $('histp').hidden = false; histRender();
  clearInterval(histTimer); histTimer = setInterval(histRender, 500);
});
const histClose = () => { $('histp').hidden = true; clearInterval(histTimer); };
initLingering({ showCode: c => UIx.showCode(c) });   // ⏳ effetti ancora attivi
$('histx').addEventListener('click', histClose);
$('histp').addEventListener('click', e => { if (e.target.id === 'histp') histClose(); });

/* ---------- didascalia della CPU: l'ultima mossa scritta sotto la barra in alto ---------- */
let capT = 0, capN = 0, capD = null;
function cpuCaption() {
  const D = M.getDuel(), el = $('cpucap');
  if (!D) return;
  if (D !== capD) { capD = D; capN = D.log.length; }
  if (D.log.length < capN) capN = D.log.length;   // «Annulla» ha tolto delle righe
  const fresh = D.log.slice(capN); capN = D.log.length;
  if (D.watch) return;
  // le righe nuove scritte dalla CPU: «Avversario: evoca …», «… (Avversario)»
  const last = fresh.filter(l => l.cls !== 'dmg' && !/LP$/.test(l.text) && /^Avversario: |\(Avversario\)$/.test(l.text)).map(l => l.text.replace(/^Avversario: /, '').replace(/ \(Avversario\)$/, '').trim());
  if (!last.length) return;
  el.innerHTML = `<b>CPU</b> ${escH(last[last.length - 1])}`;
  el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(capT); capT = setTimeout(() => { el.classList.remove('show'); setTimeout(() => { if (!el.classList.contains('show')) el.hidden = true; }, 300); }, 3200);
}

/* ---------- animazioni veloci (tasto ⏩ in partita) ---------- */
function syncFast() {
  const on = V.isAnimFast();
  $('fast').classList.toggle('on', on); $('fast').setAttribute('aria-pressed', on);
  choices.anim = on ? 'fast' : 'normal'; syncSeg('anim');
}
$('fast').addEventListener('click', () => { V.setAnimFast(!V.isAnimFast()); syncFast(); UIx.toast(V.isAnimFast() ? '⏩ Animazioni veloci' : 'Animazioni normali'); });
syncFast();

/* ---------- replay: le ultime 20 partite, rigiocate con tutte le animazioni ---------- */
const RP = [0.5, 1, 1.5, 2];
const rpSaved = () => { const v = +(M.getSettings().replaySpeed || 1); return RP.includes(v) ? v : 1; };
const escH = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let lastReplay = null;
function watching(on) { $('game').classList.toggle('watching', on); if (!on) { $('rpbar').hidden = true; $('rpbar').innerHTML = ''; } }
/* scheda «🎬 Replay»: le ultime 20 partite */
function renderReplays() {
  const list = M.loadReplays(), el = $('rplist');
  const when = t => new Date(t).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  // tema Tempio: prima si vede lo scrigno; toccandolo si apre e l'elenco occupa tutto lo schermo
  const tempio = home3dTempio();
  el.classList.toggle('rp-chiuso', tempio && !rpAperto);
  if (tempio && !rpAperto) {
    el.innerHTML = `<button class="scrigno" aria-label="Apri lo scrigno dei replay"><b>Replay</b><small>${list.length ? `${list.length} ${list.length === 1 ? 'partita' : 'partite'} · tocca lo scrigno` : 'Ancora vuoto: gioca un duello e lo troverai qui'}</small></button>`;
    el.firstChild.onclick = apriScrigno;
    return;
  }
  el.innerHTML = `${tempio ? '<button class="btn ghost rp-chiudi">← Chiudi</button>' : ''}<h2 class="hp-title">Replay</h2><p class="muted small">Le ultime 20 partite, anche quelle interrotte. Tocca per rivederla con tutte le animazioni, saltare dove vuoi o farne un video. Con 📝 generi il log completo in testo.</p>
    ${list.length ? `<div class="rp-list">${list.map((r, i) => `<div class="rp-row" style="--d:${Math.min(i, 12) * 40}ms"><button class="rp-item ${r.result}" data-i="${i}">
      <b>${escH(r.mine)} <small>contro</small> ${escH(r.opp)}</b>
      <span>${when(r.at)} · Turno ${r.turn} · ${M.resultText(r)} · LP ${r.lp[0]} – ${r.lp[1]}</span></button>
      <button class="rp-log" data-log="${i}" aria-label="Genera log completo" title="Genera log completo">📝<small>Log</small></button></div>`).join('')}</div>`
      : '<p class="muted">Ancora nessun replay: gioca un duello e comparirà qui.</p>'}`;
  if (tempio) el.querySelector('.rp-chiudi').onclick = chiudiScrigno;
  el.querySelectorAll('.rp-item').forEach(b => { b.onclick = () => watchReplay(list[+b.dataset.i]); });
  el.querySelectorAll('.rp-log').forEach(b => { b.onclick = () => replayLogSheet(list[+b.dataset.log]); });
}
/* tema Tempio, Impostazioni: prima si vedono gli ingranaggi; toccandoli girano forte e le impostazioni si aprono a tutto schermo.
   «← Chiudi» o il gesto indietro riportano agli ingranaggi */
const optPag = document.querySelector('#menu [data-page=opts]');
function optVista() { optPag.classList.toggle('opt-chiuso', home3dTempio() && !optAperto); }
function apriOpt() {
  if (optVolo) return;
  home3dIngranaggi(true);
  const via = () => { optVolo = false; if (homeTab !== 'opts') return; optAperto = true; optPag.classList.remove('enter'); optVista(); optPag.scrollTop = 0; };
  if (RPF.matches) return via();
  optVolo = true;
  setTimeout(() => { via(); if (optAperto) optPag.animate([{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' }); }, 750);
}
function chiudiOpt() {
  if (optVolo) return;
  const st = optPag.style, via = () => { optVolo = false; optAperto = false; st.transition = st.transform = st.opacity = ''; if (homeTab === 'opts') optVista(); };
  home3dIngranaggi(false);
  if (RPF.matches) return via();
  optVolo = true;
  optPag.animate([{ opacity: st.opacity || 1, transform: st.transform || 'none' }, { opacity: 0, transform: 'scale(.3)' }], { duration: 300, easing: 'ease-in', fill: 'forwards' }).finished.then(a => { via(); a.cancel(); });
}
$('optapri').onclick = apriOpt; $('optchiudi').onclick = chiudiOpt;
gestoIndietro(optPag.parentElement, {   // tutta la zona delle pagine: il dito parte dal bordo dello schermo
  attivo: () => optAperto && !optVolo && home3dTempio(),
  inizia() { optPag.style.transition = 'none'; },
  segui(dx) { const q = dx / innerWidth, s = optPag.style; s.transform = `scale(${1 - q * 0.45})`; s.opacity = String(1 - Math.min(0.5, q)); },
  annulla() { const s = optPag.style; s.transition = 'transform .25s ease-out, opacity .25s'; s.transform = s.opacity = ''; },
  torna: chiudiOpt,
});
clicFuori({ attivo: () => homeTab === 'opts' && optAperto && !optVolo && home3dTempio(), riquadro: () => optPag, torna: chiudiOpt });
clicFuori({ attivo: () => homeTab === 'replay' && rpAperto && !rpVolo && home3dTempio(), riquadro: () => $('rplist'), torna: chiudiScrigno });
const RPF = matchMedia('(prefers-reduced-motion: reduce)');
function apriScrigno() {
  if (rpVolo) return;
  home3dScrigno(true);
  const via = () => { rpVolo = false; if (homeTab !== 'replay') return; rpAperto = true; renderReplays(); $('rplist').closest('.hpage').scrollTop = 0; };
  if (RPF.matches) return via();
  rpVolo = true; $('rplist').firstChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
  setTimeout(() => { via(); if (rpAperto) $('rplist').animate([{ opacity: 0, transform: 'translateY(12vh) scale(.3)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' }); }, 1000);   // l'elenco esce dallo scrigno quando il coperchio è su
}
function chiudiScrigno() {
  if (rpVolo) return;
  const el = $('rplist'), via = () => { rpVolo = false; rpAperto = false; el.style.transition = el.style.transform = el.style.opacity = ''; if (homeTab === 'replay') renderReplays(); };
  home3dScrigno(false);
  if (RPF.matches) return via();
  rpVolo = true;
  el.animate([{ opacity: el.style.opacity || 1, transform: el.style.transform || 'none' }, { opacity: 0, transform: 'translateY(12vh) scale(.3)' }], { duration: 300, easing: 'ease-in', fill: 'forwards' }).finished.then(a => { via(); a.cancel(); });
}
gestoIndietro($('rplist').closest('.hpage'), {
  attivo: () => rpAperto && !rpVolo && home3dTempio(),
  inizia() { $('rplist').style.transition = 'none'; },
  segui(dx) { const q = dx / innerWidth, s = $('rplist').style; s.transform = `scale(${1 - q * 0.45})`; s.opacity = String(1 - Math.min(0.5, q)); },
  annulla() { const s = $('rplist').style; s.transition = 'transform .25s ease-out, opacity .25s'; s.transform = s.opacity = ''; },
  torna: chiudiScrigno,
});
/* 📝 LOG COMPLETO: il replay si rigioca di nascosto (senza animazioni) e diventa un testo da copiare o scaricare.
   Si vedono tutte le carte, anche quelle segrete dell'avversario: serve a rileggere le scelte della CPU. */
async function replayLogSheet(r) {
  const s = UIx.openSheet('<h3>📝 Log completo</h3><p class="muted small" id="rplogst">Preparo il duello…</p>', { tall: true });
  const st = t => { const x = s.querySelector('#rplogst'); if (x) x.textContent = t; };
  try {
    await imagesReady;
    const { cfg } = await M.prepareDuel(Object.assign({}, r.cfg, { ai: 'off' }), st);
    st('Rigioco il duello…');
    await new Promise(ok => setTimeout(ok, 30));   // lascia disegnare la scritta prima del lavoro pesante
    if (s.hidden) return;                           // finestra chiusa nel frattempo
    const duel = M.replayLog(cfg, r);
    if (!duel) throw new Error('replay non leggibile');
    const text = logText(duel, r, APP_VERSION);
    const name = `log-${new Date(r.at).toISOString().slice(0, 16).replace(/[:T]/g, '-')}.txt`;
    s.querySelector('.sheet-body').innerHTML = `<h3>📝 Log completo</h3>
      <p class="muted small">${escH(r.mine)} contro ${escH(r.opp)} · ${text.split('\n').length} righe. Si vedono anche le carte segrete dell'avversario.</p>
      <div class="rplog-btns"><button class="btn" data-lg="copy">📋 Copia</button><button class="btn" data-lg="dl">⬇ Scarica .txt</button><button class="btn primary" data-lg="combo">🧩 Schema della combo</button></div>
      <textarea class="rplog" readonly spellcheck="false"></textarea>`;
    const ta = s.querySelector('.rplog'); ta.value = text;
    s.querySelector('[data-lg=combo]').onclick = () => { UIx.closeSheet(); showTab('deck'); apriCombo(text, `${r.mine} contro ${r.opp}`); };
    s.querySelector('[data-lg=copy]').onclick = async () => {
      try { await navigator.clipboard.writeText(text); UIx.toast('Log copiato'); }
      catch { ta.focus(); ta.select(); document.execCommand('copy'); UIx.toast('Log copiato'); }
    };
    s.querySelector('[data-lg=dl]').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
      a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
  } catch (e) {
    console.error(e);
    st(`Non sono riuscito a generare il log: ${e.message || e}`);
  }
}
async function watchReplay(r) {
  $('end').hidden = true;
  $('menu').hidden = true; $('game').hidden = true;
  $('loading').hidden = false;
  const log = $('loadlog');
  log.innerHTML = '';
  const progress = t => { log.insertAdjacentHTML('beforeend', `<div>${t}</div>`); };
  try {
    await imagesReady;
    const { cfg } = await M.prepareDuel(Object.assign({}, r.cfg, { ai: 'off' }), progress);
    await preparaTerreno(cfg);
    lastReplay = r;
    $('loading').hidden = true;
    $('game').hidden = false;
    layout();
    M.endDuel();
    V.clearAll();
    watching(true);
    $('undo').hidden = true;
    A.duelStart();
    M.startDuel(cfg, { replay: r });
    syncEye(true);   // replay: mano e carte coperte dell'avversario visibili (si spengono col tasto 👁)
    replayBar();
  } catch (e) {
    console.error(e);
    log.insertAdjacentHTML('beforeend', `<div class="err">Non sono riuscito ad aprire il replay: ${escH(e.message || e)}</div><button class="btn" id="back">Torna indietro</button>`);
    $('back').onclick = toMenu;
  }
}
/* barra del replay: comandi + cursore per saltare dove vuoi (le tacche sono gli inizi dei turni) */
let rpDrag = false;
function replayBar() {
  const D = M.getDuel(), el = $('rpbar');
  if (!D || !D.watch) return;
  el.hidden = false;
  const W = D.watch, sp = rpSaved();
  if (!W.turns) W.turns = M.replayTurns(W.rep);                  // a che turno corrisponde ogni scelta
  if (rpDrag) return;                                               // mentre trascini il cursore non si ridisegna
  const total = Math.max(1, W.total);
  // tacche: dove inizia ogni turno (blu tu, rosso l'avversario)
  const ticks = [];
  W.turns.forEach((t, i) => { if (i && t.turn !== W.turns[i - 1].turn) ticks.push(`<i class="${t.mine ? 'mine' : 'opp'}" style="left:${(i / total * 100).toFixed(2)}%"></i>`); });
  el.innerHTML = `<span class="rp-tag">🎬 Replay</span>
    <button class="ico" data-rp="pause" aria-label="${D.paused ? 'Riprendi' : 'Pausa'}">${D.paused ? '▶' : '⏸'}</button>
    <button class="ico" data-rp="one" aria-label="Una mossa avanti" title="Una mossa avanti">⏭</button>
    <span class="rp-speeds">${RP.map(x => `<button class="${x === sp ? 'on' : ''}" data-rp="sp" data-s="${x}">${String(x).replace('.', ',')}x</button>`).join('')}</span>
    ${VR.supported() ? (VR.recording() ? `<button class="rp-rec on" data-rp="rec" aria-label="Ferma la registrazione">⏹ <b>REC</b> <span class="rp-t">${fmtT(VR.elapsed())}</span></button>`
      : '<button class="rp-rec" data-rp="rec" aria-label="Registra un video" title="Registra un video da qui">⏺ Video</button>') : ''}
    <span class="rp-n">Turno ${D.turn}</span>
    <span class="rp-seek"><span class="rp-ticks">${ticks.join('')}</span>
      <input type="range" min="0" max="${W.total}" step="1" value="${W.n}" aria-label="Posizione nel replay"></span>`;
}
/* trascini il cursore: si legge il turno; lo lasci: il replay salta lì */
$('rpbar').addEventListener('input', e => {
  if (e.target.type !== 'range') return;
  const D = M.getDuel(); if (!D || !D.watch) return;
  rpDrag = true;
  const t = (D.watch.turns || [])[Math.min(+e.target.value, (D.watch.turns || []).length - 1)];
  const lab = $('rpbar').querySelector('.rp-n');
  if (lab) lab.textContent = t ? `→ Turno ${t.turn}` : '→ Fine';
});
$('rpbar').addEventListener('change', e => {
  if (e.target.type !== 'range') return;
  rpDrag = false;
  seekTo(+e.target.value);
});
function seekTo(n) {
  const D = M.getDuel(); if (!D || !D.watch) return;
  $('end').hidden = true;
  UIx.dismissSheet();
  V.clearAll();
  M.seekReplay(n);
  replayBar();
}
$('rpbar').addEventListener('click', e => {
  const b = e.target.closest('[data-rp]'), D = M.getDuel();
  if (!b || !D || !D.watch) return;
  if (b.dataset.rp === 'pause') M.togglePause();
  else if (b.dataset.rp === 'one') {   // in pausa: una mossa avanti
    if (D.over) return;
    if (!D.paused) { M.togglePause(); return; }
    D.watch.one = true;
    if (D.onResume) { const f = D.onResume; D.onResume = null; f(); }
  } else if (b.dataset.rp === 'rec') {
    if (VR.recording()) return saveVideo();
    if (!VR.start(() => { const t = $('rpbar').querySelector('.rp-t'); if (t) t.textContent = fmtT(VR.elapsed()); })) { UIx.toast('Questo browser non sa registrare video'); return; }
    UIx.toast('Registrazione avviata: si ferma alla fine del replay o con ⏹');
    if (D.paused) M.togglePause();
  } else if (b.dataset.rp === 'sp') {
    const v = +b.dataset.s;
    M.setSettings({ replaySpeed: v });
    M.setTimeScale(v);
  }
  replayBar();
});
/* video del replay: fine della registrazione e finestra per salvarlo (sull'iPhone: Condividi → Salva video) */
const fmtT = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
let lastVideoUrl = null;
async function saveVideo() {
  const dur = VR.elapsed();
  $('end').hidden = true;
  const file = await VR.stop();
  replayBar();
  if (!file) { UIx.toast('Video vuoto: niente da salvare'); return; }
  if (lastVideoUrl) URL.revokeObjectURL(lastVideoUrl);           // il video precedente non serve più
  const mb = (file.size / 1048576).toFixed(1), url = lastVideoUrl = URL.createObjectURL(file);
  const canShare = navigator.canShare && navigator.canShare({ files: [file] });
  const s = UIx.openSheet(`<h2>🎥 Video pronto</h2>
    <p class="muted">${fmtT(dur)} · ${mb} MB · ${file.name.endsWith('mp4') ? 'MP4' : 'WebM'}</p>
    <video src="${url}" controls playsinline muted style="width:100%;max-height:42dvh;border-radius:10px;background:#000"></video>
    <div class="row">${canShare ? '<button class="btn primary" data-share>Salva o condividi</button>' : ''}<a class="btn${canShare ? '' : ' primary'}" href="${url}" download="${file.name}">Scarica</a></div>
    ${canShare ? '<p class="muted small">Sull\'iPhone: «Salva o condividi» → «Salva video» lo mette nel Rullino.</p>' : ''}`, { tall: true });
  const sh = s.querySelector('[data-share]');
  if (sh) sh.onclick = () => navigator.share({ files: [file], title: 'Replay Duelist Lab 3D' }).catch(() => {});
}
function replayEnd() {
  const D = M.getDuel();
  if (!D || !D.watch || (D.watch.q.length && !D.over)) return;   // (dopo un salto all'indietro il replay non è finito)
  if (VR.recording()) { setTimeout(saveVideo, 1200); }          // il video finisce poco dopo l'ultima mossa
  A.duelStop();
  const r = D.watch.rep, el = $('end');
  replayBar();
  el.innerHTML = `<div class="end-box ${r.result === 'won' ? 'won' : r.result === 'lost' ? 'lost' : ''}"><b>Fine del replay</b>
    <small>${escH(r.mine)} contro ${escH(r.opp)} · ${r.result === 'stop' ? 'partita interrotta a questo punto' : M.resultText(r)}</small>
    <div class="row"><button class="btn primary" data-again>🎬 Rivedi da capo</button><button class="btn" data-exit>Menu</button></div></div>`;
  el.hidden = false;
  el.querySelector('[data-again]').onclick = () => { el.hidden = true; watchReplay(lastReplay); };
  el.querySelector('[data-exit]').onclick = () => { el.hidden = true; toMenu(); };
}

/* uso offline: service worker con cache tutte "dl3d-" (vedi sw.js) */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});

/* per le prove automatiche */
window.__dl3d = { M, V, S, UIx };

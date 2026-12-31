/* ============================================================
   Duelist Lab 3D · DUELLO A DUE
   Fase 1: due finestre dello stesso browser (js/stanza-locale.js). Online (fase 2) cambierà solo la stanza.
   - Chi crea sceglie deck e chi inizia, l'altro entra col link …/?sfida=CODICE e sceglie il suo deck
   - Tutti e due preparano le stesse carte e confrontano un'impronta di carte ed effetti: se è diversa non si parte
   - Chi crea mescola i due deck e manda seme e ordine; poi si scambiano solo le scelte (core/motore.js, «DUELLO A DUE»)
   - La musica è la stessa, nello stesso punto
   - Se una finestra si chiude o si ricarica, l'altra aspetta: rientrando, il duello si ricostruisce dalle scelte già fatte
   ============================================================ */
import * as M from '../core/motore.js';
import * as K from './mazzi.js';
import { APP_VERSION, PREFIX } from '../config.js';
import { picked } from './menu.js';
import { sleeveDi } from './sleeve.js';
import { openSheet, closeSheet, dismissSheet, toast } from './scelte.js';
import { musicaInsieme } from './audio.js';
import { apriStanza, pulisci } from './stanza-locale.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FORMATO = { edison: 'Edison (2010)', modern: 'Modern' };
const MEM = PREFIX + 'sfida';   // sessionStorage: il duello in corso in QUESTA finestra, per rientrare dopo una ricarica
let app = null;                 // { parti(cfg, rete), menu(salva) } da app.js
let P = null;                   // partita: { stanza, lato, me, altro (dati dell'altro), attivo, aspetta, sveglia }

const ricorda = v => { try { if (v) sessionStorage.setItem(MEM, JSON.stringify(v)); else sessionStorage.removeItem(MEM); } catch {} };
const ricordata = () => { try { return JSON.parse(sessionStorage.getItem(MEM)); } catch { return null; } };
export const inCorso = () => !!(P && P.attivo);

/* avvio dell'app. Ritorna true se si apre una finestra della sfida (niente «Accedi» sopra) */
export function initSfida(ganci) {
  app = ganci;
  $('sfidabtn').addEventListener('click', crea);
  addEventListener('pagehide', () => { if (inCorso()) P.stanza.scrivi({ via: true }); });
  addEventListener('pageshow', e => { if (e.persisted && inCorso()) P.stanza.scrivi({ via: false }); });
  const codice = new URLSearchParams(location.search).get('sfida');
  if (codice) { ricorda(null); entra(codice.replace(/[^\w]/g, '').slice(0, 12)); return true; }
  const r = ricordata();
  if (r) { riprendi(r); return true; }
  return false;
}

/* ---------- scelta del deck ---------- */
function selectDeck(rules) {
  const tutti = K.allDecks(), giusti = rules ? tutti.filter(d => d.rules === rules) : tutti, l = giusti.length ? giusti : tutti, mio = picked().mine.id;
  return `<label class="sf-r"><span>Il tuo deck</span><select class="field" data-deck>${l.map(d => `<option value="${esc(d.id)}"${d.id === mio ? ' selected' : ''}>${esc(d.name)} · ${FORMATO[d.rules]}</option>`).join('')}</select></label>`;
}
const deckPer = d => Object.assign(K.forEngine(d, ''), sleeveDi(d), { nome: d.name });
function finestra(html, annulla) {
  const s = openSheet(html, { onClose: annulla }), x = s.querySelector('.sheet-x');
  x.textContent = '✕'; x.setAttribute('aria-label', 'Chiudi');
  return s;
}

/* ---------- chi crea la sfida ---------- */
function crea() {
  const s = openSheet(`<h2 class="q">Duello a due</h2>
    <p class="muted small">Prova su questo dispositivo: l'altro giocatore usa una seconda finestra dello stesso browser. Tieni visibili tutte e due, una accanto all'altra.</p>
    ${selectDeck()}
    <label class="sf-r"><span>Chi inizia</span><select class="field" data-primo><option value="caso">A caso</option><option value="h">Io</option><option value="g">L'altro giocatore</option></select></label>
    <button class="btn primary" data-via>Apri la seconda finestra</button>`);
  s.querySelector('[data-via]').onclick = () => {
    const d = K.findDeck(s.querySelector('[data-deck]').value), primo = s.querySelector('[data-primo]').value;
    if (!d) return;
    pulisci();
    const codice = Math.random().toString(36).slice(2, 8).toUpperCase(), stanza = apriStanza(codice, 'h');
    try { localStorage.setItem(PREFIX + 'prova-spazio', '1'); localStorage.removeItem(PREFIX + 'prova-spazio'); } catch { toast('Memoria del dispositivo piena: togli qualche replay'); return; }
    stanza.scrivi({ at: Date.now(), app: APP_VERSION, rv: M.RULES_V, rules: d.rules, primo: primo === 'caso' ? (Math.random() < 0.5 ? 'h' : 'g') : primo, deck: deckPer(d) });
    apri(stanza);
    const url = `${location.origin}${location.pathname}?sfida=${codice}`, w = Math.round(screen.availWidth / 2);
    const f = open(url, '_blank', `popup,width=${w},height=${screen.availHeight},left=${w},top=0`);
    dismissSheet();
    const a = finestra(`<h2 class="q">Aspetto l'altro giocatore…</h2>
      <p class="muted small">${f ? 'Scegli il deck nella seconda finestra: il duello parte da solo.' : 'Il browser ha bloccato la seconda finestra: aprila tu con questo link.'}</p>
      <p class="sf-link"><a href="${esc(url)}" target="_blank" rel="noopener">${esc(url)}</a></p><button class="btn ghost" data-no>Annulla</button>`, annulla);
    a.querySelector('[data-no]').onclick = closeSheet;
  };
}
function annulla() { if (P) { P.stanza.scrivi({ chiusa: true }); lascia(); } }

/* ---------- chi entra ---------- */
async function entra(codice) {
  const stanza = apriStanza(codice, 'g'), { h, g } = await stanza.leggi();
  const url = () => history.replaceState(null, '', location.pathname + location.hash);
  const no = !h || h.chiusa ? 'Questa sfida non c\'è più: creane una nuova.' : g ? 'In questa sfida ci sono già due giocatori.' : h.app !== APP_VERSION ? 'Le due finestre hanno versioni diverse dell\'app: ricaricale tutte e due.' : '';
  if (no) { url(); toast(no); return; }
  apri(stanza); P.altro = h;
  const s = finestra(`<h2 class="q">Duello a due</h2><p class="muted small">Formato: <b>${FORMATO[h.rules]}</b> · ${h.primo === 'g' ? 'inizi tu' : 'inizia l\'altro giocatore'}</p>
    ${selectDeck(h.rules)}<button class="btn primary" data-via>Entra nel duello</button>`, () => { url(); lascia(); });
  s.querySelector('[data-via]').onclick = async () => {
    const d = K.findDeck(s.querySelector('[data-deck]').value);
    if (!d || !P) return;
    url();
    await stanza.scrivi({ app: APP_VERSION, deck: deckPer(d) });
    dismissSheet();
    prepara();
  };
}

/* ---------- rientro dopo una ricarica ---------- */
async function riprendi({ codice, lato }) {
  const stanza = apriStanza(codice, lato), t = await stanza.leggi(), mio = t[lato], altro = t[lato === 'h' ? 'g' : 'h'];
  if (!mio || !altro || !t.h.setup || mio.resa || altro.resa || altro.chiusa || mio.chiusa || mio.guasto || altro.guasto || mio.app !== APP_VERSION) { ricorda(null); return; }
  const s = openSheet(`<h2 class="q">Hai un duello in corso</h2><p class="muted small">Puoi rientrare e riprendere da dove eravate.</p>
    <div class="quit-acts"><button class="btn primary" data-si>Rientra nel duello</button><button class="btn" data-no>Abbandona (perdi il duello)</button></div>`);
  s.querySelector('[data-si]').onclick = () => { closeSheet(); apri(stanza); prepara(); };
  s.querySelector('[data-no]').onclick = () => { closeSheet(); stanza.scrivi({ resa: true }); ricorda(null); };
}

/* ---------- la stanza ---------- */
function apri(stanza) {
  lascia();
  P = { stanza, lato: stanza.lato, altro: null, attivo: false, aspetta: false, sveglia: null };
  const mia = P;
  stanza.ascolta(async e => {
    if (P !== mia) return;
    if (e.tipo === 'mossa') { if (P.attivo) arrivata(e.n, e.t); return; }
    const t = await stanza.leggi();
    if (P !== mia) return;
    P.altro = t[P.lato === 'h' ? 'g' : 'h'];
    if (P.sveglia) P.sveglia();
    if (!P.attivo) { if (P.lato === 'h' && P.altro && P.altro.deck && !P.prepara) { dismissSheet(); prepara(); } return; }
    novita();
  });
}
function lascia() { if (P) { P.stanza.chiudi(); P = null; } clearTimeout(tAtt); $('thinking').hidden = true; }
function arrivata(n, t) { try { M.ricevi(n, M.leggiScelta(t)); } catch (e) { console.error('[sfida]', e); guasto('È arrivata una scelta illeggibile'); } }
/* i dati dell'altro sono cambiati durante il duello */
function novita() {
  const D = M.getDuel(), a = P.altro || {};
  scritta();
  musicaInsieme(a.musica);
  if (!D || D.over) { if (a.finita && P.finita) P.stanza.cancella(); return; }
  if (a.resa) M.resa(1 - P.me);
  else if (a.guasto) guasto('L\'altro dispositivo ha trovato un errore');
  else if (a.chiusa) guasto('L\'avversario ha chiuso il duello mentre eri scollegato');
}
function finoA(ok) {   // aspetta che i dati dell'altro soddisfino ok()
  return new Promise((si, no) => {
    const mia = P, t = setTimeout(() => no(new Error('l\'altro giocatore non risponde')), 180000);
    const guarda = () => {
      if (P !== mia) { clearTimeout(t); return no(new Error('sfida chiusa')); }
      if (P.altro && P.altro.chiusa) { clearTimeout(t); return no(new Error('l\'altro giocatore ha chiuso la sfida')); }
      if (ok()) { clearTimeout(t); P.sveglia = null; si(); }
    };
    P.sveglia = guarda; guarda();
  });
}
async function prepara() {
  const mia = P, { stanza, lato } = P, host = lato === 'h';
  P.prepara = true;
  $('menu').hidden = true; $('loading').hidden = false;
  const log = $('loadlog'); log.innerHTML = '';
  const progress = t => log.insertAdjacentHTML('beforeend', `<div>${esc(t)}</div>`);
  try {
    let { h, g } = await stanza.leggi();
    const mio = host ? h : g, suo = host ? g : h;
    P.altro = suo; P.me = (h.primo === lato) ? 0 : 1;
    const lat = (d, name) => ({ ...d.deck, name });
    const { cfg, missing } = await M.prepareDuel({ rules: h.rules, rv: h.rv, ai: 'off', speed: 'fast', rete: true, mine: lat(mio, 'Tu'), opp: lat(suo, 'Avversario') }, progress);
    if (P !== mia) return;
    if (missing.length) toast(`Carte non trovate nel motore: ${missing.slice(0, 4).join(', ')}`);
    const dati = M.improntaDati(cfg);
    await stanza.scrivi(Object.assign({ dati, via: false }, host && !h.setup && { setup: M.setupRete(cfg, P.me) }));
    progress('Aspetto l\'altro giocatore…');
    await finoA(() => P.altro && P.altro.dati !== undefined && (host || P.altro.setup));
    if (P.altro.dati !== dati) throw new Error('le carte o gli effetti scaricati non sono uguali. Chiudete e riaprite l\'app tutti e due, poi riprovate');
    ({ h, g } = await stanza.leggi());
    const mosse = await stanza.mosse(), storia = [];
    while (mosse.has(storia.length)) storia.push(M.leggiScelta(mosse.get(storia.length)).r);
    if (P !== mia) return;
    ricorda({ codice: stanza.codice, lato });
    P.attivo = true;
    let musica = (host ? h : g).musica;   // musica uguale per tutti e due (audio.js, «MUSICA INSIEME»)
    const radio = { capo: host, ora: () => stanza.ora(), manda: m => { musica = m; stanza.scrivi({ musica: m }).catch(() => {}); },
      stato: () => { const l = [musica, P === mia && P.altro && P.altro.musica].filter(Boolean); return l.sort((x, y) => y.n - x.n || y.capo - x.capo)[0] || null; } };
    await app.parti(cfg, { setup: { me: P.me, seed: h.setup.seed, orders: h.setup.orders }, storia, radio,
      manda: (n, x) => stanza.mossa(n, M.scriviScelta(x)).catch(e => { console.error('[sfida]', e); guasto('Non riesco a mandare la scelta: memoria piena?'); }) });
    // quello che è arrivato mentre si preparava il campo
    for (const [n, t] of await stanza.mosse()) if (P === mia) arrivata(n, t);
    if (P === mia) novita();
  } catch (e) {
    if (P !== mia) return;
    console.error(e);
    stanza.scrivi({ chiusa: true }); ricorda(null); lascia();
    log.insertAdjacentHTML('beforeend', `<div class="err">Il duello non è partito: ${esc(e.message || e)}.</div><button class="btn" id="back">Torna indietro</button>`);
    $('back').onclick = () => app.menu();
  }
}

/* ---------- durante il duello ---------- */
let tAtt = 0;
/* dal motore: (on) tocca all'altro. La scritta compare solo se ci mette un po', altrimenti lampeggerebbe a ogni «passo» */
export function attesa(on) {
  if (!P) return;
  P.aspetta = on; clearTimeout(tAtt);
  if (on) tAtt = setTimeout(scritta, 700); else scritta();
}
function scritta() {
  const el = $('thinking'), D = M.getDuel(), via = P && P.altro && P.altro.via;
  if (!P || !P.attivo || !D || D.over || !(via || P.aspetta)) { el.hidden = true; return; }
  el.innerHTML = `<i class="spin"></i> ${via ? 'L\'avversario si è scollegato: aspetto che rientri…' : 'L\'avversario sta scegliendo…'}`;
  el.hidden = false;
}
/* ✕ Esci durante un duello a due */
export function chiediUscita() {
  const D = M.getDuel(), via = P.altro && P.altro.via;
  if (!D || D.over) { app.menu(); return; }
  const s = openSheet(via ? `<h3>Chiudere il duello?</h3><p class="muted small">L'avversario è scollegato. Se chiudi, il duello resta senza vincitore e non potrà rientrare.</p>
      <div class="quit-acts"><button class="btn primary" data-q="stay">Continua ad aspettare</button><button class="btn" data-q="chiudi">Chiudi e salva il replay</button></div>`
    : `<h3>Vuoi arrenderti?</h3><p class="muted small">Il duello finisce e vince l'avversario.</p>
      <div class="quit-acts"><button class="btn primary" data-q="stay">Continua il duello</button><button class="btn" data-q="resa">🏳️ Mi arrendo</button></div>`);
  s.querySelector('.quit-acts').onclick = e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    closeSheet();
    if (!P || b.dataset.q === 'stay') return;
    if (b.dataset.q === 'resa') { P.stanza.scrivi({ resa: true }); M.resa(P.me); }
    else { P.stanza.scrivi({ chiusa: true }); app.menu(true); }
  };
}
/* il duello è finito (vittoria, sconfitta o resa) */
export function finita() {
  if (!inCorso()) return;
  P.finita = true; ricorda(null); scritta();
  P.stanza.scrivi({ finita: true });
  if (P.altro && P.altro.finita) P.stanza.cancella();
}
/* si torna al menu: si lascia la stanza */
export function uscito() { if (P) { ricorda(null); lascia(); } }
export function guasto(testo) {
  if (!inCorso() || P.guasto) return;
  P.guasto = true; ricorda(null);
  P.stanza.scrivi({ guasto: true });
  const s = finestra(`<h2 class="q">Il duello si ferma qui</h2><p>${esc(testo)}.</p><p class="muted small">Nessuno dei due perde. Puoi salvare il replay fino a questo punto.</p>
    <div class="quit-acts"><button class="btn primary" data-s="1">Salva il replay ed esci</button><button class="btn" data-s="">Esci senza salvare</button></div>`, () => app.menu(true));
  s.querySelector('.quit-acts').onclick = e => { const b = e.target.closest('[data-s]'); if (b) { dismissSheet(); app.menu(!!b.dataset.s); } };
}

/* ============================================================
   Duelist Lab 3D · DUELLO A DUE
   Due modi, stesso duello, cambia solo la stanza dove ci si scambiano i dati:
   - online con un amico (stanza-online.js): tasto «Sfida» in Amici; all'altro compare l'invito in alto
   - prova su un dispositivo (stanza-locale.js): due finestre dello stesso browser, si entra col link …/?sfida=CODICE
   Come va:
   - Chi crea sceglie deck e chi inizia, l'altro accetta e sceglie il suo deck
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
import { musicaInsieme, play } from './audio.js';
import { apriStanza, pulisci } from './stanza-locale.js';
import * as O from './stanza-online.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FORMATO = { edison: 'Edison (2010)', modern: 'Modern' };
const MEM = PREFIX + 'sfida';   // il duello in corso, per rientrare: sessionStorage per la prova in locale (vale per QUESTA finestra), localStorage online (anche dopo aver chiuso l'app)
const INVITO = 180e3;           // quanto resta valido un invito senza risposta
let app = null;                 // { parti(cfg, rete), menu(salva) } da app.js
let P = null;                   // partita: { stanza, lato, me, oppo (nome dell'amico), altro (dati dell'altro), attivo, aspetta, sveglia }

const ricorda = v => { try { sessionStorage.removeItem(MEM); if (!v || v.online) localStorage.removeItem(MEM); if (v) (v.online ? localStorage : sessionStorage).setItem(MEM, JSON.stringify(v)); } catch {} };
const ricordata = dove => { try { return JSON.parse(dove.getItem(MEM)); } catch { return null; } };
const scrive = (stanza, pezzo) => stanza.scrivi(pezzo).catch(e => console.warn('[sfida]', e));   // scritture che possono anche non riuscire (stanza già cancellata)
export const inCorso = () => !!(P && P.attivo);

/* avvio dell'app. Ritorna true se si apre una finestra della sfida (niente «Accedi» sopra) */
export function initSfida(ganci) {
  app = ganci;
  $('sfidabtn').addEventListener('click', crea);
  addEventListener('pagehide', () => { if (inCorso()) scrive(P.stanza, { via: true }); });
  addEventListener('pageshow', e => { if (e.persisted && inCorso()) scrive(P.stanza, { via: false }); });
  document.addEventListener('visibilitychange', () => { if (inCorso() && P.stanza.online) scrive(P.stanza, { via: document.hidden }); });
  const codice = new URLSearchParams(location.search).get('sfida');
  if (codice) { ricorda(null); entra(apriStanza(codice.replace(/[^\w]/g, '').slice(0, 12), 'g')); return true; }
  const r = ricordata(sessionStorage);   // quello online si riprende quando si sa chi è collegato: amici()
  if (r) { riprendi(r); return true; }
  return false;
}

/* ---------- scelta del deck ---------- */
function selectDeck(rules) {
  const tutti = K.allDecks(), giusti = rules ? tutti.filter(d => d.rules === rules) : tutti, l = giusti.length ? giusti : tutti, mio = picked().mine.id;
  return `<label class="sf-r"><span>Il tuo deck</span><select class="field" data-deck>${l.map(d => `<option value="${esc(d.id)}"${d.id === mio ? ' selected' : ''}>${esc(d.name)} · ${FORMATO[d.rules]}</option>`).join('')}</select></label>`;
}
/* deck arrivato dall'altro dispositivo: si tiene solo quello che serve, nella forma giusta */
const deckDi = (d, name) => {
  if (!d || !Array.isArray(d.cards) || d.cards.length > 120) throw new Error('il deck dell\'altro giocatore non è leggibile');
  return { ...d, cards: d.cards.map(Number).filter(Number.isSafeInteger), sleeve: String(d.sleeve || ''), holo: !!d.holo, name };
};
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
function annulla() { if (P) { const s = P.stanza; if (s.online) s.cancella(); else scrive(s, { chiusa: true }); lascia(); } }

/* ---------- chi entra ---------- */
async function entra(stanza, oppo = '') {
  const { h, g } = await stanza.leggi();
  const url = () => history.replaceState(null, '', location.pathname + location.hash);
  const no = !h || h.chiusa ? 'Questa sfida non c\'è più: creane una nuova.' : g && g.deck ? 'In questa sfida ci sono già due giocatori.' : h.app !== APP_VERSION ? 'Avete versioni diverse dell\'app: chiudetela e riapritela tutti e due.' : '';
  if (no) { url(); toast(no); if (h && h.app !== APP_VERSION) scrive(stanza, { no: 'versione' }); return; }
  apri(stanza, oppo); P.altro = h;
  const s = finestra(`<h2 class="q">${oppo ? `${esc(oppo)} ti sfida` : 'Duello a due'}</h2><p class="muted small">Formato: <b>${FORMATO[h.rules] || '?'}</b> · ${h.primo === 'g' ? 'inizi tu' : `inizia ${oppo ? esc(oppo) : 'l\'altro giocatore'}`}</p>
    ${selectDeck(h.rules)}<button class="btn primary" data-via>${oppo ? 'Accetta la sfida' : 'Entra nel duello'}</button>`, () => { url(); if (oppo) scrive(stanza, { no: 'rifiuta' }); lascia(); });
  s.querySelector('[data-via]').onclick = async () => {
    const d = K.findDeck(s.querySelector('[data-deck]').value);
    if (!d || !P) return;
    url();
    const mia = P, b = s.querySelector('[data-via]'); b.disabled = true;
    try { await (stanza.online ? stanza.entra({ app: APP_VERSION, deck: deckPer(d) }) : stanza.scrivi({ app: APP_VERSION, deck: deckPer(d) })); }
    catch (e) { console.error('[sfida]', e); if (P === mia) { toast(`Non riuscito: ${e.message || e}`); dismissSheet(); lascia(); } return; }
    if (P !== mia) return;
    dismissSheet();
    prepara();
  };
}

/* ---------- rientro dopo una ricarica ---------- */
async function riprendi({ codice, lato, online, oppo = '' }) {
  const stanza = online ? await O.apriStanza(codice, lato) : apriStanza(codice, lato), t = await stanza.leggi(), mio = t[lato], altro = t[lato === 'h' ? 'g' : 'h'];
  if (!mio || !altro || !t.h.setup || mio.resa || altro.resa || altro.chiusa || mio.chiusa || mio.guasto || altro.guasto || mio.app !== APP_VERSION) {
    ricorda(null);
    if (!online) return;
    const finito = !mio || !altro || mio.resa || mio.chiusa || mio.guasto || altro.guasto;
    toast(altro && altro.resa ? `${oppo} si è arreso: hai vinto` : !t.h || (altro && altro.chiusa) ? `Il duello con ${oppo} è stato chiuso` : finito ? 'Quel duello è finito' : 'L\'app si è aggiornata: il duello di prima non può riprendere');
    if (!finito && !altro.resa && !altro.chiusa) scrive(stanza, { chiusa: true });
    return;
  }
  if (P || M.getDuel()) return;   // nel frattempo hai iniziato altro: te lo richiede alla prossima apertura
  const s = openSheet(`<h2 class="q">Hai un duello in corso${oppo ? ` con ${esc(oppo)}` : ''}</h2><p class="muted small">Puoi rientrare e riprendere da dove eravate.</p>
    <div class="quit-acts"><button class="btn primary" data-si>Rientra nel duello</button><button class="btn" data-no>Abbandona (perdi il duello)</button></div>`);
  s.querySelector('[data-si]').onclick = () => { closeSheet(); if (P || M.getDuel()) return; apri(stanza, oppo); prepara(); };
  s.querySelector('[data-no]').onclick = () => { closeSheet(); scrive(stanza, { resa: true }); ricorda(null); };
}

/* ---------- ONLINE: sfide tra amici ---------- */
let io = null, elenco = new Map(), smetti = null, giroInviti = 0, invito = null, ripreso = false;
const nomeDi = uid => elenco.get(uid) || 'Il tuo amico';
/* da amici.js, a ogni lettura: chi è collegato e i suoi amici accettati */
export function amici(uid, lista) {
  if (uid !== io) { fermaInviti(); io = uid; ripreso = false; }
  elenco = new Map(lista);
  if (!io || !elenco.size) { fermaInviti(); return; }
  avviaInviti();
  if (ripreso) return;
  ripreso = true;
  const r = ricordata(localStorage);
  if (r && r.online && r.codice.split('_')[r.lato === 'h' ? 0 : 1] === io) altraScheda().then(si => { if (!si && !P && !M.getDuel()) return riprendi(r); }).catch(e => { ripreso = false; console.warn('[sfida]', e); });
}
/* lo stesso duello è già aperto in un'altra scheda di questo browser? */
const altraScheda = async () => !!(navigator.locks && (await navigator.locks.query()).held.some(l => l.name === MEM));
function avviaInviti() {
  if (smetti || !io || !elenco.size || inCorso()) return;
  const g = ++giroInviti; let stop = null;
  smetti = () => { giroInviti++; if (stop) stop(); };
  const errore = e => { console.warn('[inviti]', e); if (g === giroInviti) smetti = null; };   // ci riprova alla prossima lettura degli amici
  O.inviti(io, l => { if (g === giroInviti) arrivati(l); }, errore).then(f => { if (g === giroInviti) stop = f; else f(); }, errore);
}
function fermaInviti() { if (smetti) smetti(); smetti = null; mostraInvito(null); }
function arrivati(l) {
  const x = l.find(x => x.users[1] === io && elenco.has(x.users[0]) && x.h && x.h.vivo && !x.h.chiusa && !(x.g && (x.g.deck || x.g.no)) && Date.now() - x.h.vivo < INVITO + 60e3);
  if (!x) return mostraInvito(null);
  if (P && P.stanza.codice === x.codice) return mostraInvito(null);        // lo sto già guardando
  if (P && P.lato === 'h' && !P.prepara && P.amico === x.users[0]) {        // ci siamo sfidati nello stesso momento: resta la sfida di uno solo
    if (io < P.amico) return;
    dismissSheet(); annulla(); toast(`Anche ${nomeDi(x.users[0])} ti ha sfidato`);
  }
  const D = M.getDuel();
  if (P || (D && !D.over) || !$('loading').hidden) {                        // stai già giocando: chi sfida lo sa subito
    if (invito !== x.codice) { invito = x.codice; toast(`⚔ ${nomeDi(x.users[0])} ti ha sfidato: finisci il duello e poi sfidalo tu`); O.apriStanza(x.codice, 'g').then(s => scrive(s, { no: 'occupato' })).catch(() => {}); }
    return;
  }
  mostraInvito(x);
}
/* l'invito in alto, sopra qualunque schermata */
function mostraInvito(x) {
  let el = $('invito');
  if (!x) { invito = null; if (el) el.remove(); return; }
  if (el && invito === x.codice) return;
  if (el) el.remove();
  invito = x.codice; el = document.createElement('div'); el.id = 'invito'; el.setAttribute('role', 'alert');
  const nome = nomeDi(x.users[0]);
  el.innerHTML = `<span>⚔ <b>${esc(nome)}</b> ti sfida a duello</span><button class="btn primary" data-i="si">Rispondi</button><button class="btn ghost" data-i="no" aria-label="Rifiuta la sfida">✕</button>`;
  document.body.appendChild(el); play('ui');
  el.onclick = async e => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    el.remove();
    try {
      const s = await O.apriStanza(x.codice, 'g');
      if (b.dataset.i === 'no') { await s.scrivi({ no: 'rifiuta' }); return; }
      if (P) return;
      if (!$('game').hidden) app.menu();
      await entra(s, nome);
    } catch (e) { console.error('[sfida]', e); toast('Non riesco ad aprire la sfida: controlla la connessione'); }
  };
}
/* tasto «Sfida» accanto a un amico */
export function sfidaAmico(uid) {
  if (P || M.getDuel()) return;
  const nome = nomeDi(uid), s = openSheet(`<h2 class="q">Sfida ${esc(nome)}</h2>
    ${selectDeck()}<p class="muted small">Il formato è quello del tuo deck: ${esc(nome)} sceglierà un deck dello stesso formato.</p>
    <label class="sf-r"><span>Chi inizia</span><select class="field" data-primo><option value="caso">A caso</option><option value="h">Io</option><option value="g">${esc(nome)}</option></select></label>
    <button class="btn primary" data-via>Manda la sfida</button>`), b = s.querySelector('[data-via]');
  b.onclick = async () => {
    const d = K.findDeck(s.querySelector('[data-deck]').value), primo = s.querySelector('[data-primo]').value;
    if (!d) return;
    if (!navigator.onLine) return toast('Serve la connessione a internet');
    b.disabled = true; b.textContent = 'Mando la sfida…';
    let stanza;
    try { stanza = await O.creaStanza(io, uid, { app: APP_VERSION, rv: M.RULES_V, rules: d.rules, primo: primo === 'caso' ? (Math.random() < 0.5 ? 'h' : 'g') : primo, deck: deckPer(d) }); }
    catch (e) {
      console.error('[sfida]', e); b.disabled = false; b.textContent = 'Manda la sfida';
      return toast(e.code === 'permission-denied' ? 'Mancano le regole delle sfide su Firebase, o non siete più amici' : `Sfida non partita: ${e.message || e}`);
    }
    if (!b.isConnected || !s.classList.contains('open') || P) return stanza.cancella();   // finestra chiusa mentre partiva
    apri(stanza, nome); P.amico = uid;
    dismissSheet();
    const mia = P, a = finestra(`<h2 class="q">Aspetto ${esc(nome)}…</h2><p class="muted small">Gli è comparso l'invito: appena accetta, il duello parte da solo. Tieni aperta l'app.</p>
      <p><i class="spin"></i></p><button class="btn ghost" data-no>Annulla la sfida</button>`, annulla);
    a.querySelector('[data-no]').onclick = closeSheet;
    P.scade = setTimeout(() => { if (P === mia && !P.prepara) { dismissSheet(); annulla(); toast(`${nome} non ha risposto. Se riprovate, controllate di avere tutti e due l'app aggiornata`); } }, INVITO);
  };
}

/* ---------- la stanza ---------- */
function apri(stanza, oppo = '') {
  lascia();
  P = { stanza, lato: stanza.lato, oppo, altro: null, attivo: false, aspetta: false, sveglia: null };
  const mia = P;
  stanza.ascolta(async e => {
    if (P !== mia) return;
    if (e.tipo === 'mossa') { if (P.attivo) arrivata(e.n, e.t); return; }
    const t = await stanza.leggi();
    if (P !== mia) return;
    P.altro = t[P.lato === 'h' ? 'g' : 'h'];
    if (stanza.online && !t.h) P.altro = { ...P.altro, chiusa: true };   // stanza cancellata
    if (P.sveglia) P.sveglia();
    if (P.attivo) return novita();
    const a = P.altro;
    if (P.prepara || !a) return;
    if (P.lato === 'g') { if (a.chiusa) { dismissSheet(); lascia(); toast(oppo ? `${oppo} ha annullato la sfida` : 'La sfida è stata annullata'); } }
    else if (a.no) { dismissSheet(); annulla(); toast(a.no === 'occupato' ? `${oppo} sta giocando un altro duello: riprova tra poco` : a.no === 'versione' ? 'Avete versioni diverse dell\'app: chiudetela e riapritela tutti e due' : `${oppo} ha rifiutato la sfida`); }
    else if (a.deck) { dismissSheet(); prepara(); }
  });
  if (stanza.online) P.giro = setInterval(scritta, 8000);   // chi sparisce di colpo non avvisa: si guarda ogni tanto
}
function lascia() { if (P) { P.stanza.chiudi(); clearInterval(P.giro); clearTimeout(P.scade); if (P.molla) P.molla(); P = null; avviaInviti(); } clearTimeout(tAtt); $('thinking').hidden = true; }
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
  P.prepara = true; clearTimeout(P.scade);
  $('menu').hidden = true; $('loading').hidden = false;
  const log = $('loadlog'); log.innerHTML = '';
  const progress = t => log.insertAdjacentHTML('beforeend', `<div>${esc(t)}</div>`);
  try {
    let { h, g } = await stanza.leggi();
    const mio = host ? h : g, suo = host ? g : h;
    P.altro = suo; P.me = (h.primo === lato) ? 0 : 1;
    const { cfg, missing } = await M.prepareDuel({ rules: h.rules, rv: h.rv, ai: 'off', speed: 'fast', rete: true, mine: deckDi(mio.deck, 'Tu'), opp: deckDi(suo.deck, P.oppo || 'Avversario') }, progress);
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
    ricorda({ codice: stanza.codice, lato, online: !!stanza.online, oppo: P.oppo });
    P.attivo = true;
    if (stanza.online) { fermaInviti(); if (navigator.locks) navigator.locks.request(MEM, () => new Promise(f => { if (P === mia) mia.molla = f; else f(); })).catch(() => {}); }
    let musica = (host ? h : g).musica;   // musica uguale per tutti e due (audio.js, «MUSICA INSIEME»)
    const radio = { capo: host, ora: () => stanza.ora(), manda: m => { musica = m; scrive(stanza, { musica: m }); },
      stato: () => { const l = [musica, P === mia && P.altro && P.altro.musica].filter(Boolean); return l.sort((x, y) => y.n - x.n || y.capo - x.capo)[0] || null; } };
    await app.parti(cfg, { setup: { me: P.me, seed: h.setup.seed, orders: h.setup.orders }, storia, radio,
      manda: (n, x) => stanza.mossa(n, M.scriviScelta(x)).catch(e => { console.error('[sfida]', e); guasto(stanza.online ? 'Non riesco a mandare la scelta' : 'Non riesco a mandare la scelta: memoria piena?'); }) });
    // quello che è arrivato mentre si preparava il campo
    for (const [n, t] of await stanza.mosse()) if (P === mia) arrivata(n, t);
    if (P === mia) novita();
  } catch (e) {
    if (P !== mia) return;
    console.error(e);
    scrive(stanza, { chiusa: true }); ricorda(null); lascia();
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
const assente = () => {   // l'altro non è davanti al duello; P.viaDa = da quando
  const a = P.altro, si = !!(a && (a.via || (P.stanza.online && P.stanza.sparito(a))));
  if (!si) P.viaDa = 0; else if (!P.viaDa) P.viaDa = Date.now();
  return si;
};
function scritta() {
  const el = $('thinking'), D = M.getDuel(), solo = P && P.stanza.online && P.stanza.isolato(), via = solo || (P && assente()), chi = P && P.oppo ? esc(P.oppo) : 'L\'avversario';
  if (!P || !P.attivo || !D || D.over || !(via || P.aspetta)) { el.hidden = true; return; }
  el.innerHTML = `<i class="spin"></i> ${solo ? 'Sei senza connessione: aspetto la rete…' : via ? (P.stanza.online && !P.stanza.sparito(P.altro) ? `${chi} è uscito un momento dall'app…` : `${chi} si è scollegato: aspetto che rientri…`) : `${chi} sta scegliendo…`}`;
  el.hidden = false;
}
/* ✕ Esci durante un duello a due */
export function chiediUscita() {
  const D = M.getDuel(), via = assente() && (!P.stanza.online || (!P.stanza.isolato() && (P.stanza.sparito(P.altro) || Date.now() - P.viaDa > 60e3)));   // online: chi guarda un messaggio non perde il duello
  if (!D || D.over) { app.menu(); return; }
  const s = openSheet(via ? `<h3>Chiudere il duello?</h3><p class="muted small">L'avversario è scollegato. Se chiudi, il duello resta senza vincitore e non potrà rientrare.</p>
      <div class="quit-acts"><button class="btn primary" data-q="stay">Continua ad aspettare</button><button class="btn" data-q="chiudi">Chiudi e salva il replay</button></div>`
    : `<h3>Vuoi arrenderti?</h3><p class="muted small">Il duello finisce e vince l'avversario.</p>
      <div class="quit-acts"><button class="btn primary" data-q="stay">Continua il duello</button><button class="btn" data-q="resa">🏳️ Mi arrendo</button></div>`);
  s.querySelector('.quit-acts').onclick = e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    closeSheet();
    if (!P || b.dataset.q === 'stay') return;
    if (b.dataset.q === 'resa') { scrive(P.stanza, { resa: true }); M.resa(P.me); }
    else { scrive(P.stanza, { chiusa: true }); app.menu(true); }
  };
}
/* il duello è finito (vittoria, sconfitta o resa) */
export function finita() {
  if (!inCorso()) return;
  P.finita = true; ricorda(null); scritta();
  scrive(P.stanza, { finita: true });
  if (P.altro && P.altro.finita) P.stanza.cancella();
}
/* si torna al menu: si lascia la stanza */
export function uscito() { if (P) { ricorda(null); lascia(); } }
export function guasto(testo) {
  if (!inCorso() || P.guasto) return;
  P.guasto = true; ricorda(null);
  scrive(P.stanza, { guasto: true });
  const s = finestra(`<h2 class="q">Il duello si ferma qui</h2><p>${esc(testo)}.</p><p class="muted small">Nessuno dei due perde. Puoi salvare il replay fino a questo punto.</p>
    <div class="quit-acts"><button class="btn primary" data-s="1">Salva il replay ed esci</button><button class="btn" data-s="">Esci senza salvare</button></div>`, () => app.menu(true));
  s.querySelector('.quit-acts').onclick = e => { const b = e.target.closest('[data-s]'); if (b) { dismissSheet(); app.menu(!!b.dataset.s); } };
}

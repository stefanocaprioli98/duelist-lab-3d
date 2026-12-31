/* ============================================================
   Duelist Lab 3D · DUELLO A DUE
   Due modi, stesso duello, cambia solo la stanza dove ci si scambiano i dati:
   - online con un amico (stanza-online.js): tasto «Sfida» in Amici; all'altro compare l'invito in alto
   - prova su un dispositivo (stanza-locale.js): due finestre dello stesso browser, si entra col link …/?sfida=CODICE
   Come va:
   - Chi crea sceglie formato (Edison o Modern: da lì le regole), deck di quel formato e tipo di partita; l'altro accetta e sceglie il suo deck
   - Tutti e due preparano le stesse carte e confrontano un'impronta di carte ed effetti: se è diversa non si parte
   - Chi crea mescola i due deck e manda seme e ordine; poi si scambiano solo le scelte (core/motore.js, «DUELLO A DUE»)
   - Match al meglio di 3: tra un duello e l'altro il Side (side.js), chi ha perso sceglie chi inizia; duello singolo o match finiti: rivincita
     Stato nella stanza (ognuno il suo): serie = quale match (1, poi +1 a ogni rivincita) · esiti = { s, base, l: ['h','g','-'…] } duelli finiti di quel match
     pronto = { k, cards, primo } deck per il duello k · resa = k · abbandono = serie lasciata · uscito = andato via a match finito
     k conta i duelli di tutta la stanza: le scelte del duello k partono dal numero (k-1)*10000
   - Chat: 💬 (chat.js); emote: 😜 (emote.js)
   - La musica se la sceglie ognuno per conto suo (🔊)
   - Se una finestra si chiude o si ricarica, l'altra aspetta: rientrando, il duello si ricostruisce dalle scelte già fatte
   ============================================================ */
import * as M from '../core/motore.js';
import * as K from './mazzi.js';
import { APP_VERSION, PREFIX } from '../config.js';
import { picked } from './menu.js';
import { sleeveDi } from './sleeve.js';
import { openSheet, closeSheet, dismissSheet, toast } from './scelte.js';
import { play } from './audio.js';
import { apriStanza, pulisci } from './stanza-locale.js';
import * as O from './stanza-online.js';
import { rollDice, lanci } from './dado.js';
import { apriSide } from './side.js';
import { initChat, iniziaChat, fineChat, arrivati as chatArrivata, apriChat } from './chat.js';
import { initEmote, iniziaEmote, fineEmote, emoteArrivata, apriEmote } from './emote.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FORMATO = { edison: 'Edison (2010)', modern: 'Modern' };
const MEM = PREFIX + 'sfida';   // il duello in corso, per rientrare: sessionStorage per la prova in locale (vale per QUESTA finestra), localStorage online (anche dopo aver chiuso l'app)
const PASSO = 10000, TSIDE = 180e3;   // numeri riservati alle scelte di ogni duello; tempo per il Side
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
  initChat(); initEmote();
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
/* solo i deck del formato della partita: con le regole dell'altro formato non avrebbe senso */
function selectDeck(rules) {
  const l = K.allDecks().filter(d => d.rules === rules), mio = picked().mine.id;
  return l.length ? `<label class="sf-r"><span>Il tuo deck</span><select class="field" data-deck>${l.map(d => `<option value="${esc(d.id)}"${d.id === mio ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>`
    : `<p class="err small">Non hai deck ${FORMATO[rules]}: creane uno nella sezione Deck.</p>`;
}
/* «A cosa volete giocare?»: parte dal formato del tuo deck scelto; cambiandolo cambiano i deck tra cui scegliere */
const sceltaFormato = `<p class="sf-chiedi" id="sf-fmt">A cosa volete giocare?</p>
    <div class="seg sf-fmt" role="group" aria-labelledby="sf-fmt"><button data-fmt="edison">Edison</button><button data-fmt="modern">Modern</button></div><div data-decks></div>`;
function attivaFormato(s) {
  const metti = r => {
    s.querySelectorAll('[data-fmt]').forEach(b => { const si = b.dataset.fmt === r; b.classList.toggle('on', si); b.setAttribute('aria-pressed', si); });
    s.querySelector('[data-decks]').innerHTML = selectDeck(r); s.querySelector('[data-via]').disabled = !s.querySelector('[data-deck]');
  };
  s.querySelectorAll('[data-fmt]').forEach(b => { b.onclick = () => metti(b.dataset.fmt); });
  metti((picked().mine || {}).rules === 'edison' ? 'edison' : 'modern');
}
/* deck arrivato dall'altro dispositivo: si tiene solo quello che serve, nella forma giusta */
const deckDi = (d, name) => {
  if (!d || !Array.isArray(d.cards) || d.cards.length > 120) throw new Error('il deck dell\'altro giocatore non è leggibile');
  return { ...d, cards: d.cards.map(Number).filter(Number.isSafeInteger), sleeve: String(d.sleeve || ''), holo: !!d.holo, name };
};
const deckPer = d => Object.assign(K.forEngine(d, ''), sleeveDi(d), { nome: d.name, sez: K.sections(d) });
/* scelte di chi crea la sfida, uguali online e in locale */
const opzioni = `<label class="sf-r"><span>Partita</span><select class="field" data-bo><option value="1">Duello singolo</option><option value="3">Al meglio di 3, con Side Deck</option></select></label>
    <p class="muted small">🎲 Chi inizia si decide coi dadi, quando siete collegati tutti e due.</p>`;
const datiSfida = (s, d) => ({ app: APP_VERSION, rv: M.RULES_V, rules: d.rules, bo: +s.querySelector('[data-bo]').value === 3 ? 3 : 1, inizio: { s: 1, lanci: lanci() }, deck: deckPer(d) });
const cosa = h => `Formato: <b>${FORMATO[h.rules] || '?'}</b> · <b>${h.bo === 3 ? 'al meglio di 3, con Side' : 'duello singolo'}</b> · 🎲 chi inizia si decide coi dadi`;
function finestra(html, annulla) {
  const s = openSheet(html, { onClose: annulla }), x = s.querySelector('.sheet-x');
  x.textContent = '✕'; x.setAttribute('aria-label', 'Chiudi');
  return s;
}

/* ---------- chi crea la sfida ---------- */
function crea() {
  const s = openSheet(`<h2 class="q">Duello a due</h2>
    <p class="muted small">Prova su questo dispositivo: l'altro giocatore usa una seconda finestra dello stesso browser. Tieni visibili tutte e due, una accanto all'altra.</p>
    ${sceltaFormato}${opzioni}
    <button class="btn primary" data-via>Apri la seconda finestra</button>`);
  attivaFormato(s);
  s.querySelector('[data-via]').onclick = () => {
    const d = K.findDeck(s.querySelector('[data-deck]').value);
    if (!d) return;
    pulisci();
    const codice = Math.random().toString(36).slice(2, 8).toUpperCase(), stanza = apriStanza(codice, 'h');
    try { localStorage.setItem(PREFIX + 'prova-spazio', '1'); localStorage.removeItem(PREFIX + 'prova-spazio'); } catch { toast('Memoria del dispositivo piena: togli qualche replay'); return; }
    stanza.scrivi({ at: Date.now(), ...datiSfida(s, d) });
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
  const s = finestra(`<h2 class="q">${oppo ? `${esc(oppo)} ti sfida` : 'Duello a due'}</h2><p class="muted small">${cosa(h)}</p>
    ${selectDeck(h.rules)}<button class="btn primary" data-via>${oppo ? 'Accetta la sfida' : 'Entra nel duello'}</button>`, () => { url(); if (oppo) scrive(stanza, { no: 'rifiuta' }); lascia(); });
  s.querySelector('[data-via]').disabled = !s.querySelector('[data-deck]');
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
  const via = testo => { ricorda(null); if (online && testo) toast(testo); }, suo = lato === 'h' ? 'g' : 'h', chi = oppo || 'L\'avversario';
  if (!t.h || !mio || !altro) return via(`La sfida con ${chi} non c'è più`);
  const m = leggiMatch(t.h, t.g);
  if (altro.abbandono === m.s) return via(`${chi} ha lasciato: hai vinto`);
  if (altro.chiusa) return via(`Il duello con ${chi} è stato chiuso`);
  if (mio.chiusa || mio.guasto || altro.guasto || mio.abbandono === m.s) return via('Quel duello è finito');
  if (mio.app !== APP_VERSION) { scrive(stanza, { chiusa: true }); return via('L\'app si è aggiornata: il duello di prima non può riprendere'); }
  const k = m.base + m.l.length + 1;
  if (altro.resa === k) m.l.push(lato); else if (mio.resa === k) m.l.push(suo);   // resa mentre non c'eri
  if (finitoM(t.h.bo, m.l)) { scrive(stanza, { uscito: true }); return via(altro.resa === k ? `${chi} si è arreso: hai vinto` : 'Quel duello è finito'); }
  if (P || M.getDuel()) return;   // nel frattempo hai iniziato altro: te lo richiede alla prossima apertura
  const s = openSheet(`<h2 class="q">Hai un duello in corso${oppo ? ` con ${esc(oppo)}` : ''}</h2><p class="muted small">${t.h.bo === 3 ? `Al meglio di 3: ${punti(m.l, lato).join(' – ')}. ` : ''}Puoi rientrare e riprendere da dove eravate.</p>
    <div class="quit-acts"><button class="btn primary" data-si>Rientra nel duello</button><button class="btn" data-no>Abbandona (perdi ${t.h.bo === 3 ? 'il match' : 'il duello'})</button></div>`);
  s.querySelector('[data-si]').onclick = () => { closeSheet(); if (P || M.getDuel()) return;
    apri(stanza, oppo); P.altro = altro; P.bo = t.h.bo || 1; P.m = m; P.k = m.base + m.l.length + 1; P.pronto = mio.pronto || null; P.sez = sezDa(mio);
    scrive(stanza, { esiti: { s: m.s, base: m.base, l: m.l }, via: false });
    const pronti = [mio, altro].every(x => x.pronto && x.pronto.k === P.k);
    if (m.l.length && !pronti) { P.k--; attiva(); $('menu').hidden = true; passaggio(); } else prepara();
  };
  s.querySelector('[data-no]').onclick = () => { closeSheet(); scrive(stanza, { resa: m.base + m.l.length + 1, abbandono: m.s }); ricorda(null); };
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
    ${sceltaFormato}
    ${opzioni}
    <button class="btn primary" data-via>Manda la sfida</button>`), b = s.querySelector('[data-via]');
  attivaFormato(s);
  b.onclick = async () => {
    const d = K.findDeck(s.querySelector('[data-deck]').value);
    if (!d) return;
    if (!navigator.onLine) return toast('Serve la connessione a internet');
    b.disabled = true; b.textContent = 'Mando la sfida…';
    let stanza;
    try { stanza = await O.creaStanza(io, uid, datiSfida(s, d)); }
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

/* ---------- il match ---------- */
const punti = (l, lato) => [l.filter(x => x === lato).length, l.filter(x => x !== lato && x !== '-').length];
const finitoM = (bo, l) => bo === 3 ? punti(l, 'h').some(n => n >= 2) : l.length > 0;   // un pareggio nel match non dà punti: si continua
/* a che punto è il match: chi si è scollegato può avere un duello in meno, vale l'elenco più lungo */
function leggiMatch(h, g) {
  const s = Math.min((h && h.serie) || 1, (g && g.serie) || 1), e = [h, g].map(x => x && x.esiti).filter(x => x && x.s === s && Array.isArray(x.l)).sort((x, y) => y.l.length - x.l.length)[0];
  return { s, base: e ? e.base : 0, l: e ? e.l.slice() : [] };
}
const sezDa = x => x.pronto && x.pronto.sez ? x.pronto.sez : null;   // il deck come l'ho lasciato all'ultimo Side
const chiE = () => P.oppo || 'L\'avversario';

/* ---------- la stanza ---------- */
function apri(stanza, oppo = '') {
  lascia();
  P = { stanza, lato: stanza.lato, oppo, altro: null, attivo: false, aspetta: false, sveglia: null, bo: 1, m: { s: 1, base: 0, l: [] }, k: 1, pronto: null, sez: null, gioca: false };
  const mia = P;
  stanza.ascolta(async e => {
    if (P !== mia) return;
    if (e.tipo === 'mossa') { if (P.gioca) arrivata(e.n, e.t); return; }
    const t = await stanza.leggi();
    if (P !== mia) return;
    P.altro = t[P.lato === 'h' ? 'g' : 'h'];
    if (stanza.online && !t.h) P.altro = { ...P.altro, chiusa: true };   // stanza cancellata
    if (P.insieme && P.altro) { chatArrivata(P.altro.chat, P.altro.letti); emoteArrivata(P.altro.emote); }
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
function lascia() { fineChat(); fineEmote(); $('duetasti').hidden = true; if (P) { P.stanza.chiudi(); clearInterval(P.giro); clearTimeout(P.scade); clearTimeout(P.avanti); if (P.side) P.side.chiudi(); if (P.molla) P.molla(); P = null; avviaInviti(); } clearTimeout(tAtt); $('thinking').hidden = true; }
function arrivata(n, t) { const i = n - (P.k - 1) * PASSO; if (i < 0 || i >= PASSO) return; try { M.ricevi(i, M.leggiScelta(t)); } catch (e) { console.error('[sfida]', e); guasto('È arrivata una scelta illeggibile'); } }
/* i dati dell'altro sono cambiati durante il duello */
function novita() {
  const D = M.getDuel(), a = P.altro || {};
  scritta();
  if (P.finito) { if (P.fine) P.fine(); return; }
  const inGioco = P.gioca && D && !D.over;
  if (a.abbandono === P.m.s) {
    if (inGioco) M.resa(1 - P.me);
    else if (!P.gioca) { const mio = P.stanza.lato; P.finito = true; ricorda(null); if (P.side) { P.side.chiudi(); P.side = null; } $('end').hidden = true;
      const s = finestra(`<h2 class="q">Hai vinto il match!</h2><p>${esc(chiE())} ha lasciato il match sul ${punti(P.m.l, mio).join(' – ')}.</p><button class="btn primary" data-ok>Menu</button>`, () => app.menu()); s.querySelector('[data-ok]').onclick = closeSheet; }
  }
  else if (P.gioca === null) return;   // si sta preparando il prossimo duello: ci pensa prepara()
  else if (inGioco && a.resa === P.k) M.resa(1 - P.me);
  else if (a.guasto) guasto('L\'altro dispositivo ha trovato un errore');
  else if (a.chiusa) guasto(P.stanza.online ? `${chiE()} ha chiuso il duello mentre eri scollegato` : 'L\'avversario ha chiuso il duello mentre eri scollegato');
  else if (!P.gioca) { if (P.side) P.side.aggiorna(); prontiTutti(); }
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
  $('menu').hidden = true; $('end').hidden = true; $('game').hidden = true; $('loading').hidden = false;
  const log = $('loadlog'); log.innerHTML = '';
  const progress = t => log.insertAdjacentHTML('beforeend', `<div>${esc(t)}</div>`);
  try {
    let { h, g } = await stanza.leggi();
    const mio = host ? h : g, suo = host ? g : h;
    if (P !== mia) return;
    P.altro = suo; P.bo = h.bo === 3 ? 3 : 1; insieme();
    const k = P.k, m = P.m, altroLato = host ? 'g' : 'h', con = x => ({ ...x.deck, ...(m.l.length && x.pronto && x.pronto.k === k && { cards: x.pronto.cards }) });   // dal secondo duello: deck dopo il Side
    if (P.bo === 3) progress(`Duello ${m.l.length + 1} · ${punti(m.l, lato).join(' – ')}`);
    const { cfg, missing } = await M.prepareDuel({ rules: h.rules, rv: h.rv, ai: 'off', speed: 'fast', rete: true, mine: deckDi(con(mio), 'Tu'), opp: deckDi(con(suo), P.oppo || 'Avversario') }, progress);
    if (P !== mia) return;
    if (missing.length) toast(`Carte non trovate nel motore: ${missing.slice(0, 4).join(', ')}`);
    if (P.bo === 3) cfg.punti = punti(m.l, lato);
    const dati = M.improntaDati(cfg);
    await stanza.scrivi({ dati: { k, v: dati }, via: false });
    progress('Aspetto l\'altro giocatore…');
    await finoA(() => P.altro && P.altro.dati && P.altro.dati.k === k);
    if (P.altro.dati.v !== dati) throw new Error('le carte o gli effetti scaricati non sono uguali. Chiudete e riaprite l\'app tutti e due, poi riprovate');
    const primo = await chiInizia(k);
    if (P !== mia) return;
    P.me = primo === lato ? 0 : 1;
    ({ h } = await stanza.leggi());
    if (host && !(h.setup && h.setup.k === k)) await stanza.scrivi({ setup: { k, ...M.setupRete(cfg, P.me) } });
    if (!host) await finoA(() => P.altro && P.altro.setup && P.altro.setup.k === k);
    ({ h, g } = await stanza.leggi());
    const da = (k - 1) * PASSO, mosse = await stanza.mosse(), storia = [];
    while (mosse.has(da + storia.length)) storia.push(M.leggiScelta(mosse.get(da + storia.length)).r);
    if (P !== mia) return;
    if (!P.attivo) attiva();
    P.gioca = true;
    await app.parti(cfg, { setup: { me: P.me, seed: h.setup.seed, orders: h.setup.orders }, storia,
      manda: (n, x) => stanza.mossa(da + n, M.scriviScelta(x)).catch(e => { console.error('[sfida]', e); guasto(stanza.online ? 'Non riesco a mandare la scelta' : 'Non riesco a mandare la scelta: memoria piena?'); }) });
    // quello che è arrivato mentre si preparava il campo
    for (const [n, t] of await stanza.mosse()) if (P === mia) arrivata(n, t);
    if (P === mia && m.l.length) toast(`${P.me === 0 ? 'Inizi tu' : 'Inizia l\'oppo'}`);   // dal secondo duello non ci sono i dadi
    if (P === mia) novita();
  } catch (e) {
    if (P !== mia) return;
    console.error(e);
    scrive(stanza, { chiusa: true }); ricorda(null); lascia();
    log.insertAdjacentHTML('beforeend', `<div class="err">Il duello non è partito: ${esc(e.message || e)}.</div><button class="btn" id="back">Torna indietro</button>`);
    $('back').onclick = () => app.menu();
  }
}

/* chat ed emote: da quando ci sono tutti e due (già durante caricamento e dadi) a quando si esce */
function insieme() {
  if (P.insieme) return;
  P.insieme = true; $('duetasti').hidden = false;
  iniziaChat(P.stanza, P.lato, P.oppo); iniziaEmote(P.stanza, P.oppo, (P.altro || {}).emote);
}
/* il match è cominciato (o ripreso): da qui si può rientrare dopo aver chiuso */
function attiva() {
  const mia = P;
  P.attivo = true; insieme();
  ricorda({ codice: P.stanza.codice, lato: P.lato, online: !!P.stanza.online, oppo: P.oppo });
  if (P.stanza.online) { fermaInviti(); if (navigator.locks) navigator.locks.request(MEM, () => new Promise(f => { if (P === mia) mia.molla = f; else f(); })).catch(() => {}); }
}
/* chi inizia il duello k ('h' o 'g'): primo del match = dadi, e chi li vince decide; poi sceglie chi ha perso; dopo un pareggio, a caso */
async function chiInizia(k) {
  const { lato, stanza, m } = P, altroLato = lato === 'h' ? 'g' : 'h', valido = x => x === 'h' || x === 'g' ? x : 'h';
  const { h, g } = await stanza.leggi(), di = { h, g };
  if (m.l.length) { const v = m.l[m.l.length - 1]; return valido(v === '-' ? h.pronto.caso : di[v === 'h' ? 'g' : 'h'].pronto.primo); }
  await finoA(() => lato === 'h' || (P.altro && P.altro.inizio && P.altro.inizio.s === m.s));
  const i = (lato === 'h' ? (await stanza.leggi()).h : P.altro).inizio;
  const l = i.lanci.map(([x, y]) => lato === 'h' ? [x, y] : [y, x]), mio = l[l.length - 1][0] > l[l.length - 1][1], fatta = x => x && x.sceglie && x.sceglie.k === k ? valido(x.sceglie.primo) : null;
  const gia = fatta(mio ? di[lato] : P.altro); if (gia) return gia;   // rientro: dadi già lanciati
  const r = await rollDice({ lanci: l, nome: P.oppo || 'Oppo', attendi: async () => { await finoA(() => fatta(P.altro)); return fatta(P.altro) === lato ? 'me' : 'opp'; } }), primo = r === 'me' ? lato : altroLato;
  if (mio) await stanza.scrivi({ sceglie: { k, primo } });
  return primo;
}

/* ---------- tra un duello e l'altro ---------- */
function passaggio() {
  if (!P || P.side || P.finito) return;
  clearTimeout(P.avanti);
  const mia = P, { lato, stanza, m } = P, k = P.k + 1, v = m.l[m.l.length - 1];
  P.scadeSide = Math.min(P.scadeSide || Infinity, Date.now() + TSIDE);
  stanza.leggi().then(({ h, g }) => {
    if (P !== mia || P.side || P.finito || P.gioca) return;
    const mio = lato === 'h' ? h : g, sez = mio.deck.sez || { main: mio.deck.cards, extra: [], side: [] };
    $('end').hidden = true; dismissSheet();
    P.side = apriSide({ deck: mio.deck, sez, adesso: P.sez, rules: h.rules, rv: h.rv, titolo: `Duello ${m.l.length + 1} · ${punti(m.l, lato).join(' – ')}`, scegli: v !== '-' && v !== lato, scade: P.scadeSide,
      stato: () => { const fatto = !!(P && P.pronto && P.pronto.k === k), a = P && P.altro, suo = !!(a && a.pronto && a.pronto.k === k);
        return { fatto, testo: !P ? '' : stanza.online && stanza.isolato() ? 'Sei senza connessione…' : assente() ? `${chiE()} si è scollegato: aspetto che rientri…` : fatto ? `Aspetto ${P.oppo || 'l\'altro giocatore'}…` : suo ? `${chiE()} è pronto.` : '' }; },
      pronto: (z, primo) => {
        P.sez = z; P.pronto = { k, sez: z, cards: [...z.main, ...z.extra], primo: primo === 'io' ? lato : lato === 'h' ? 'g' : 'h', caso: Math.random() < 0.5 ? 'h' : 'g' };
        scrive(stanza, { pronto: P.pronto }); prontiTutti();
      }, lascia: chiediUscita, chat: apriChat, emote: apriEmote });
    chatArrivata((P.altro || {}).chat, (P.altro || {}).letti); prontiTutti();
  }).catch(e => { console.error('[sfida]', e); if (P === mia) P.avanti = setTimeout(passaggio, 3000); });
}
function prontiTutti() {
  const k = P.k + 1, a = P.altro;
  if (P.gioca || P.finito || !P.side || !(P.pronto && P.pronto.k === k && a && a.pronto && a.pronto.k === k)) return;
  P.side.chiudi(); P.side = null; P.scadeSide = 0; P.k = k; P.gioca = null;   // null: sta per cominciare
  setTimeout(() => { if (P) prepara(); }, 0);
}
/* rivincita: parte quando la vogliono tutti e due; stesso deck, chi inizia lo decidono i dadi */
function rivincita() {
  if (!P || !P.finito) return;
  const s = P.m.s + 1, a = P.altro || {};
  if (a.uscito) return;
  if (P.vuole !== s) { P.vuole = s; scrive(P.stanza, { serie: s, esiti: { s, base: P.m.base + P.m.l.length, l: [] }, pronto: null, ...(P.lato === 'h' && { inizio: { s, lanci: lanci() } }) }); }
  P.fine();
}
function fineAggiorna() {
  const b = $('rivinc'), a = P && P.altro || {}; if (!P || !P.finito) return;
  const s = P.m.s + 1, lui = a.serie === s, io = P.vuole === s;
  if (lui && io) { P.m = { s, base: P.m.base + P.m.l.length, l: [] }; P.k = P.m.base + 1; P.finito = false; P.sez = P.pronto = null; P.gioca = null; ricorda({ codice: P.stanza.codice, lato: P.lato, online: !!P.stanza.online, oppo: P.oppo }); setTimeout(() => { if (P) prepara(); }, 0); return; }
  if (!b) return;
  if (lui && !P.avvisato) { P.avvisato = true; toast(`${chiE()} vuole la rivincita`); play('ui'); }
  b.disabled = io || !!a.uscito;
  b.textContent = a.uscito ? `${chiE()} è uscito` : io ? 'Aspetto…' : lui ? 'Accetta la rivincita' : 'Rivincita';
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
  if (P && P.side) P.side.aggiorna();
  if (!P || !P.gioca || !D || D.over || !(via || P.aspetta)) { el.hidden = true; return; }
  el.innerHTML = `<i class="spin"></i> ${solo ? 'Sei senza connessione: aspetto la rete…' : via ? (P.stanza.online && !P.stanza.sparito(P.altro) ? `${chi} è uscito un momento dall'app…` : `${chi} si è scollegato: aspetto che rientri…`) : `${chi} sta scegliendo…`}`;
  el.hidden = false;
}
/* ✕ Esci durante un duello a due */
export function chiediUscita() {
  const D = M.getDuel(), via = assente() && (!P.stanza.online || (!P.stanza.isolato() && (P.stanza.sparito(P.altro) || Date.now() - P.viaDa > 60e3)));   // online: chi guarda un messaggio non perde il duello
  const inGioco = P.gioca && D && !D.over, bo3 = P.bo === 3;
  if (P.finito || (!inGioco && !bo3)) { app.menu(); return; }
  const s = openSheet(via ? `<h3>Chiudere il ${bo3 ? 'match' : 'duello'}?</h3><p class="muted small">L'avversario è scollegato. Se chiudi, il ${bo3 ? 'match' : 'duello'} resta senza vincitore e non potrà rientrare.</p>
      <div class="quit-acts"><button class="btn primary" data-q="stay">Continua ad aspettare</button><button class="btn" data-q="chiudi">Chiudi${inGioco ? ' e salva il replay' : ''}</button></div>`
    : `<h3>${inGioco ? 'Vuoi arrenderti?' : 'Lasciare il match?'}</h3><p class="muted small">${!inGioco ? 'Il match finisce e vince l\'avversario.' : bo3 ? 'Se ti arrendi perdi questo duello e il match continua. Se lasci il match, vince l\'avversario.' : 'Il duello finisce e vince l\'avversario.'}</p>
      <div class="quit-acts"><button class="btn primary" data-q="stay">Continua ${inGioco ? 'il duello' : 'il match'}</button>${inGioco ? '<button class="btn" data-q="resa">🏳️ Mi arrendo</button>' : ''}${bo3 ? '<button class="btn" data-q="lascia">Lascia il match</button>' : ''}</div>`);
  s.querySelector('.quit-acts').onclick = e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    closeSheet();
    if (!P || b.dataset.q === 'stay') return;
    const D = M.getDuel(), gioco = P.gioca && D && !D.over;
    if (b.dataset.q === 'resa') { if (gioco) { scrive(P.stanza, { resa: P.k }); M.resa(P.me); } }
    else if (b.dataset.q === 'lascia') { P.lasciato = P.m.s; scrive(P.stanza, { abbandono: P.m.s }); if (gioco) M.resa(P.me); else { P.finito = true; app.menu(); } }
    else { scrive(P.stanza, { chiusa: true }); app.menu(true); }
  };
}
/* il duello è finito (vittoria, sconfitta o resa). Ritorna cosa mostrare nella schermata finale (scelte.js, showEnd) */
export function finita() {
  const D = M.getDuel(), { lato, m } = P, altroLato = lato === 'h' ? 'g' : 'h';
  P.gioca = false; scritta();
  if (m.base + m.l.length < P.k) m.l.push(D.over.winner < 0 ? '-' : D.over.winner === P.me ? lato : altroLato);
  scrive(P.stanza, { esiti: { s: m.s, base: m.base, l: m.l.slice() } });
  const lasciato = P.lasciato === m.s ? altroLato : (P.altro || {}).abbandono === m.s ? lato : '', p = punti(m.l, lato);
  P.finito = !!lasciato || finitoM(P.bo, m.l);
  if (!P.finito) {
    P.scadeSide = Date.now() + TSIDE + 20e3; P.avanti = setTimeout(passaggio, 20e3);
    return { riga: `Match: ${p.join(' – ')}`, tasti: [['Continua', passaggio, 'avantib'], ['Lascia il match', chiediUscita, 'lasciab']] };
  }
  ricorda(null); P.avvisato = false; P.fine = fineAggiorna;
  const mia = P; setTimeout(() => { if (P === mia && P.finito) P.fine(); }, 0);
  return { riga: P.bo === 3 ? `Match ${p.join(' – ')}: ${(lasciato || (p[0] > p[1] ? lato : altroLato)) === lato ? 'hai vinto' : 'hai perso'} il match${lasciato ? ' per abbandono' : ''}` : '', tasti: [['Rivincita', rivincita, 'rivinc'], ['Menu', () => app.menu(), 'menub']] };
}
/* si torna al menu: si lascia la stanza; l'ultimo che esce la cancella */
export function uscito() {
  if (!P) return;
  const { stanza, attivo, finito, lato } = P;
  ricorda(null); lascia();
  if (attivo && finito) stanza.scrivi({ uscito: true }).then(() => stanza.leggi()).then(t => { const a = t[lato === 'h' ? 'g' : 'h']; if (t.h && a && a.uscito) stanza.cancella(); }).catch(() => {});
}
export function guasto(testo) {
  if (!inCorso() || P.guasto || P.finito) return;
  P.guasto = true; ricorda(null); if (P.side) { P.side.chiudi(); P.side = null; }
  scrive(P.stanza, { guasto: true });
  const s = finestra(`<h2 class="q">Il duello si ferma qui</h2><p>${esc(testo)}.</p><p class="muted small">Nessuno dei due perde. Puoi salvare il replay fino a questo punto.</p>
    <div class="quit-acts"><button class="btn primary" data-s="1">Salva il replay ed esci</button><button class="btn" data-s="">Esci senza salvare</button></div>`, () => app.menu(true));
  s.querySelector('.quit-acts').onclick = e => { const b = e.target.closest('[data-s]'); if (b) { dismissSheet(); app.menu(!!b.dataset.s); } };
}

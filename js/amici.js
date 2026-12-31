/* ============================================================
   Duelist Lab 3D · AMICI
   Pulsante «Amici» accanto all'account: apre un piccolo pannello con chi è online e chi no, più le richieste da accettare.
   Tutto il resto sta nell'ingranaggio: interruttori «Visibile» e «Mostra ultimo accesso», il tuo codice, invito, aggiungi, nome, togli un amico.
   Le amicizie sono le stesse di Duelist Lab (stesso account, stesse raccolte Firestore; regole in firestore.rules):
     social/{uid}       { name, code, hide }                 solo tuo, vale su tutti i tuoi dispositivi
     codes/{codice}     { uid, name }                        si legge solo conoscendo il codice
     friendships/{a_b}  { users, from, status, names, at }   a_b = i due id in ordine alfabetico
     presence/{uid}     { name, on, seen }                   leggibile solo dagli amici accettati
   Ultimo accesso: chi lo mostra, andando OFF lascia nella presenza l'orario dell'ultima conferma; chi non lo mostra (o è nascosto) lo cancella.
   La scelta sta nelle impostazioni dell'app (amUltimo, seguono l'account): le regole Firestore non ammettono altri campi.
   «⚔ Sfida» accanto a chi è ON: duello online (sfida.js, stanza-online.js).
   Firestore «lite» non avvisa dei cambiamenti: si rilegge ogni 20 secondi a pannello aperto,
   ogni 2 minuti a pannello chiuso (solo le richieste, per il numero sul pulsante), mai durante un duello.
   ============================================================ */
import { DUELIST_LAB, PREFIX } from '../config.js';
import * as K from './mazzi.js';
import * as C from './cloud.js';
import * as M from '../core/motore.js';
import { toast } from './scelte.js';
import * as SF from './sfida.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COLPO = 60e3;       // ogni quanto l'app aperta conferma «sono online» (anche durante un duello)
const SCADE = 210e3;      // senza conferme per questo tempo l'amico risulta offline (app chiusa di colpo); uguale a Duelist Lab
const LETTERE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // senza I, O, 0 e 1, che si confondono
const K_INVITO = PREFIX + 'invito';

const vuoto = () => ({ uid: null, prof: null, letto: false, legami: [], pres: new Map(), err: '', on: null, crea: null, invita: false, giro: null, ancora: false, chiuso: false });
let st = vuoto(), aperto = false, opzioni = false;

const pulito = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const mostra = c => c.slice(0, 4) + '-' + c.slice(4);
const altro = l => l.users.find(u => u !== st.uid);
const amici = () => st.legami.filter(l => l.status === 'accepted');
const arrivate = () => st.legami.filter(l => l.status === 'pending' && l.from !== st.uid);
const mandate = () => st.legami.filter(l => l.status === 'pending' && l.from === st.uid);
const nome = l => st.pres.get(altro(l))?.name || l.names?.[altro(l)] || 'Duellante';
const online = l => { const p = st.pres.get(altro(l)); return !!(p && p.on && p.seen && Date.now() - p.seen.toMillis() < SCADE); };
/* ultimo accesso di chi è OFF. Con on ancora acceso (app chiusa di colpo) non si sa se vuole mostrarlo: niente orario */
const ultimo = l => {
  const p = st.pres.get(altro(l));
  if (!p || p.on || !p.seen) return '';
  const m = Math.max(1, Math.floor((Date.now() - p.seen.toMillis()) / 60e3)), h = Math.floor(m / 60), g = Math.floor(h / 24);
  return m < 60 ? `${m} min fa` : h < 24 ? `${h} h fa` : g < 31 ? `${g} g fa` : 'oltre un mese fa';
};
const mostroUltimo = () => M.getSettings().amUltimo !== false;   // acceso di base: chi non lo vuole lo spegne dall'ingranaggio
async function base() { const { F, db } = await K.firebase(); return { F, db, doc: (...p) => F.doc(db, ...p) }; }

/* ---------- account collegato o uscito ---------- */
function account() {
  const u = C.info().user;
  if ((u ? u.uid : null) === st.uid) return;
  st = vuoto(); st.uid = u ? u.uid : null;
  if (!u) { chiudi(); SF.amici(null, []); }
  disegna();
  if (u) leggi();
}

/* ---------- lettura ----------
   Una alla volta: se arriva un'altra richiesta mentre legge, rilegge alla fine */
function leggi() {
  const s = st;
  if (!s.uid || !navigator.onLine) { disegna(); return Promise.resolve(); }
  if (s.giro) { s.ancora = true; return s.giro; }
  s.giro = (async () => {
    do {
      s.ancora = false;
      try {
        const { F, db, doc } = await base();
        const [p, l] = await Promise.all([
          F.getDoc(doc('social', s.uid)),
          F.getDocs(F.query(F.collection(db, 'friendships'), F.where('users', 'array-contains', s.uid)))
        ]);
        if (p.exists()) s.prof = p.data();
        s.legami = l.docs.map(d => Object.assign({ id: d.id }, d.data()));
        s.letto = true; s.err = '';
        if (s === st && aperto) await Promise.allSettled(amici().map(async x => {
          const o = altro(x), d = await F.getDoc(doc('presence', o));
          s.pres.set(o, d.exists() ? d.data() : null);
        }));
      } catch (e) { s.err = (e && e.code) || 'errore'; console.warn('amici', e); }
    } while (s.ancora && s === st);
  })().finally(() => { s.giro = null; if (s === st) { disegna(); perSfida(); usaInvito(); if (s.on === null) colpo(); } });   // primo amico appena scoperto: online subito
  return s.giro;
}

/* chi può sfidarti e come si chiama (sfida.js) */
const perSfida = () => { if (st.letto) SF.amici(st.uid, amici().map(l => [altro(l), nome(l)])); };

/* ---------- il tuo stato ---------- */
/* scrive online / offline. Da nascosto scrive offline, identico a chi ha chiuso l'app. Senza amici non scrive niente. */
async function colpo() {
  const s = st;
  if (!s.uid || !s.prof || s.chiuso || !navigator.onLine || !amici().length) return;
  if (document.hidden) return;                       // ci ha già pensato saluta()
  try {
    const { F, doc } = await base();
    const p = await F.getDoc(doc('social', s.uid));  // «Nascosto» può essere stato scelto su un altro dispositivo
    if (!p.exists() || s !== st || s.chiuso || document.hidden) return;
    s.prof = p.data();
    const on = !s.prof.hide;
    if (!on && s.on === false) return;
    s.on = on;
    await F.setDoc(doc('presence', s.uid), Object.assign({ name: s.prof.name, on }, on ? { seen: F.serverTimestamp() } : {}));
  } catch (e) { console.warn('stato', e); }
}
/* app chiusa o messa da parte: offline subito (senza orario, se non vuoi mostrare l'ultimo accesso), con una richiesta che parte anche mentre la pagina si chiude */
async function saluta() {
  const s = st;
  if (!s.uid || !s.on) return;
  s.on = null;
  try {
    const t = (await K.firebase()).auth.currentUser?.accessToken;
    if (!t) return;
    await fetch(`https://firestore.googleapis.com/v1/projects/${DUELIST_LAB.firebase.projectId}/databases/(default)/documents/presence/${s.uid}?updateMask.fieldPaths=on${mostroUltimo() ? '' : '&updateMask.fieldPaths=seen'}&currentDocument.exists=true`,
      { method: 'PATCH', keepalive: true, headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: '{"fields":{"on":{"booleanValue":false}}}' });
  } catch { /* scade da solo */ }
}
/* prima di uscire dall'account (menu.js): poi non si avrebbe più il permesso di scrivere */
export async function esci() {
  st.chiuso = true;
  SF.amici(null, []);
  await Promise.race([saluta(), new Promise(r => setTimeout(r, 1500))]);
}

/* ---------- nome e codice ---------- */
function profilo() {
  const s = st;
  if (s.prof || !s.uid || !s.letto) return Promise.resolve();
  if (!s.crea) s.crea = (async () => {
    const { F, db, doc } = await base();
    for (let i = 0; ; i++) {
      const code = [...crypto.getRandomValues(new Uint8Array(8))].map(b => LETTERE[b % 32]).join('');
      const nuovo = { name: 'Duellante ' + code.slice(0, 4), code, hide: false };   // mai l'email: gli amici non devono vederla
      try {
        s.prof = await F.runTransaction(db, async t => {
          const c = await t.get(doc('social', s.uid));
          if (c.exists()) return c.data();            // già creato da un altro dispositivo o da Duelist Lab
          t.set(doc('codes', code), { uid: s.uid, name: nuovo.name });
          t.set(doc('social', s.uid), nuovo);
          return nuovo;
        });
        return;
      } catch (e) { if (i >= 2) throw e; }            // codice già usato: ne prova un altro
    }
  })().finally(() => { s.crea = null; });
  return s.crea;
}

/* ---------- aggiungi, accetta, togli ---------- */
async function aggiungi(scritto, chiedi) {            // ritorna il messaggio da mostrare
  const code = pulito(scritto);
  if (code.length !== 8) return 'Il codice ha 8 caratteri, per esempio ABCD-2345.';
  if (code === st.prof.code) return 'Questo è il tuo codice: mandalo a un amico.';
  const { F, doc } = await base(), d = await F.getDoc(doc('codes', code));
  if (!d.exists()) return 'Nessun duellante con questo codice.';
  const { uid: o, name } = d.data(), c = st.legami.find(l => altro(l) === o);
  if (c && c.status === 'accepted') return `${name} è già tra i tuoi amici.`;
  if (c && c.from === st.uid) return `Hai già mandato la richiesta a ${name}.`;
  if (chiedi && !confirm(`Vuoi aggiungere ${name} agli amici?`)) return '';
  if (c) { await accetta(c.id); return `Ora tu e ${name} siete amici.`; }
  const users = [st.uid, o].sort((a, b) => (a < b ? -1 : 1));
  await F.setDoc(doc('friendships', users.join('_')), { users, from: st.uid, status: 'pending', names: { [st.uid]: st.prof.name, [o]: name }, at: F.serverTimestamp() });
  await leggi();
  return `Richiesta inviata a ${name}: quando accetta, lo vedi nell'elenco.`;
}
async function accetta(id) { const { F, doc } = await base(); await F.updateDoc(doc('friendships', id), { status: 'accepted' }); await leggi(); await colpo(); }
async function togli(id) { const { F, doc } = await base(); await F.deleteDoc(doc('friendships', id)); await leggi(); }

/* ---------- invito: …/#amico=CODICE (resta salvato finché non si accede) ---------- */
function leggiInvito() {
  const m = location.hash.match(/^#amico=([\w-]+)$/);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  try { localStorage.setItem(K_INVITO, pulito(m[1])); } catch {}
  if (st.uid) usaInvito(); else toast('Accedi per aggiungere il tuo amico');
}
async function usaInvito() {
  let code = null; try { code = localStorage.getItem(K_INVITO); } catch {}
  const s = st;
  if (!code || s.invita || !s.uid || !s.letto || !navigator.onLine) return;
  s.invita = true;
  try {
    await profilo();
    localStorage.removeItem(K_INVITO);
    const msg = await aggiungi(code, true);
    if (msg) toast(msg);
  } catch (e) { console.warn('invito', e); toast('Invito non riuscito: scrivi il codice nell\'ingranaggio di Amici'); }
  finally { s.invita = false; }
}
async function invita() {
  const testo = `Aggiungimi su Duelist Lab 3D! Il mio codice amico è ${mostra(st.prof.code)}`, url = `${location.origin}${location.pathname}#amico=${st.prof.code}`;
  if (navigator.share) {
    try { await navigator.share({ title: 'Duelist Lab 3D', text: testo, url }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  copia(`${testo}\n${url}`, 'Invito copiato: incollalo in chat');
}
async function copia(t, ok) { try { await navigator.clipboard.writeText(t); toast(ok); } catch { toast('Copia non riuscita: scrivi il codice a mano'); } }

/* ---------- pannello ---------- */
function apri() { aperto = true; opzioni = false; $('amici').hidden = false; $('amicibtn').setAttribute('aria-expanded', 'true'); disegna(); leggi(); }
function chiudi() { aperto = opzioni = false; $('amici').hidden = true; $('amopz').innerHTML = ''; $('amicibtn').setAttribute('aria-expanded', 'false'); }

const metti = (el, html) => { if (el._h !== html) { el.innerHTML = html; el._h = html; } };   // niente ridisegni a vuoto
const riga = (l, bott) => `<div class="am-riga"><b>${esc(nome(l))}</b>${bott.map(([a, t, c]) => `<button class="btn ${c}" data-am="${a}" data-id="${esc(l.id)}">${t}</button>`).join('')}</div>`;
const gruppo = (t, ls, bott) => ls.length ? `<h3>${t}</h3>${ls.map(l => riga(l, bott)).join('')}` : '';

function disegna() {
  const b = $('amicibtn'), n = arrivate().length;
  b.hidden = !st.uid;
  metti(b, `<span aria-hidden="true">👥</span><span class="am-t">Amici</span>${n ? `<em>${n}</em>` : ''}`);
  b.setAttribute('aria-label', n ? `Amici, ${n} richieste da accettare` : 'Amici');
  if (!aperto) return;
  $('amnasc').hidden = !st.prof?.hide;
  $('amingr').hidden = !st.letto || !!st.err;
  $('amingr').setAttribute('aria-expanded', opzioni);
  $('amlista').hidden = opzioni; $('amopz').hidden = !opzioni;
  let h;
  if (st.err && !st.letto) h = `<p class="small muted">${st.err === 'permission-denied' ? 'Mancano le regole degli amici su Firebase.' : 'Non riesco a leggere gli amici: riprovo tra poco.'}</p>`;
  else if (!navigator.onLine) h = '<p class="small muted">Sei offline: lo stato degli amici si vede con la connessione.</p>';
  else if (!st.letto) h = '<p class="small muted">Carico gli amici…</p>';
  else {
    const ls = amici().map(l => ({ id: l.id, n: nome(l), on: online(l), u: ultimo(l) })).sort((a, z) => (z.on - a.on) || a.n.localeCompare(z.n));
    h = gruppo('Richieste', arrivate(), [['accetta', 'Accetta', 'primary'], ['rifiuta', 'Rifiuta', 'ghost']])
      + (ls.length ? ls.map(f => `<div class="am-riga am-${f.on ? 'on' : 'off'}"><i></i><b>${esc(f.n)}</b>${!f.on && f.u ? `<small>${f.u}</small>` : ''}<span>${f.on ? 'ON' : 'OFF'}</span>${f.on ? `<button class="btn" data-am="sfida" data-id="${esc(f.id)}" aria-label="Sfida ${esc(f.n)}">⚔ Sfida</button>` : ''}</div>`).join('')
        : arrivate().length ? '' : '<p class="small muted">Ancora nessun amico.</p><button class="btn primary" data-am="opzioni">Invita un amico</button>');
  }
  metti($('amlista'), h);
  if (opzioni && $('amgest')) {
    metti($('amgest'), gruppo('Richieste inviate', mandate(), [['annulla', 'Annulla', 'ghost']]) + gruppo('I tuoi amici', amici(), [['togli', 'Togli', 'ghost']]));
    const hide = !!st.prof.hide, vis = $('amvis'), ult = $('amult');
    vis.checked = !hide; $('amvist').textContent = hide ? 'Nascosto' : 'Visibile';
    ult.checked = mostroUltimo(); ult.disabled = hide;   // da nascosto l'orario non si vede comunque
  }
}

async function apriOpzioni() {
  if (opzioni) { opzioni = false; $('amopz').innerHTML = ''; return disegna(); }
  if (!st.prof && !navigator.onLine) return toast('Serve la connessione a internet');
  try { await profilo(); } catch (e) { console.warn('amici', e); }
  if (!st.prof) return toast('Non riuscito: riprova tra poco');
  if (!aperto) return;
  opzioni = true;
  $('amopz').innerHTML = `<h3>Il tuo stato</h3>
    <label class="tgl"><input type="checkbox" id="amvis" data-am="stato" aria-label="Visibile agli amici"><i aria-hidden="true"></i><span><b id="amvist"></b><small>Da nascosto gli amici ti vedono sempre OFF</small></span></label>
    <label class="tgl"><input type="checkbox" id="amult" data-am="ultimo"><i aria-hidden="true"></i><span><b>Mostra ultimo accesso</b><small>Gli amici vedono da quanto sei OFF, per esempio «2 h fa»</small></span></label>
    <h3>Il tuo codice</h3>
    <div class="am-cod"><b>${mostra(st.prof.code)}</b><button class="btn" data-am="copia">Copia</button></div>
    <button class="btn primary" data-am="invita">Invita un amico</button>
    <h3><label for="amcod">Aggiungi con il codice</label></h3>
    <form data-f="aggiungi"><input id="amcod" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" placeholder="ABCD-2345"><button class="btn">Aggiungi</button></form>
    <p class="small" id="ammsg" role="status"></p>
    <h3><label for="amnome">Il tuo nome</label></h3>
    <form data-f="nome"><input id="amnome" autocomplete="off" spellcheck="false" maxlength="24" value="${esc(st.prof.name)}"><button class="btn">Salva</button></form>
    <div id="amgest"></div>`;
  disegna();
}
async function fai(btn, f) {                          // un tocco alla volta, errori sempre visibili
  if (!navigator.onLine) return toast('Serve la connessione a internet');
  btn.disabled = true;
  try { await f(); } catch (e) { console.warn('amici', e); toast('Non riuscito: riprova'); }
  btn.disabled = false; disegna();
}
const AZIONI = {
  opzioni: () => apriOpzioni(),
  sfida: (b, l) => { chiudi(); SF.sfidaAmico(altro(l)); },
  copia: () => copia(mostra(st.prof.code), 'Codice copiato'),
  invita: () => invita(),
  stato: b => fai(b, async () => {
    const hide = !b.checked, { F, doc } = await base();
    await F.updateDoc(doc('social', st.uid), { hide });
    st.prof = { ...st.prof, hide }; st.on = null;
    await colpo();
  }),
  ultimo: b => { M.setSettings({ amUltimo: b.checked }); disegna(); },
  accetta: (b, l) => fai(b, () => accetta(l.id)),
  rifiuta: (b, l) => fai(b, () => togli(l.id)),
  annulla: (b, l) => fai(b, () => togli(l.id)),
  togli: (b, l) => confirm(`Togliere ${nome(l)} dagli amici?`) && fai(b, () => togli(l.id))
};
const MODULI = {
  async aggiungi(f) {
    const m = $('ammsg'); m.textContent = 'Cerco…';
    try { m.textContent = await aggiungi(f.elements[0].value); } catch (e) { m.textContent = ''; throw e; }
  },
  async nome(f) {
    const name = f.elements[0].value.trim();
    if (!name) return toast('Scrivi un nome');
    const { F, db, doc } = await base(), b = F.writeBatch(db);
    b.update(doc('social', st.uid), { name }); b.update(doc('codes', st.prof.code), { name });
    await b.commit();
    st.prof = { ...st.prof, name }; st.on = null;
    toast('Nome salvato');
    await colpo();
  }
};

export function initAmici() {
  const p = $('amici');
  $('amicibtn').addEventListener('click', () => aperto ? chiudi() : apri());
  $('amx').addEventListener('click', chiudi);
  $('amingr').addEventListener('click', apriOpzioni);
  p.addEventListener('click', e => {
    const b = e.target.closest('[data-am]');
    if (b) AZIONI[b.dataset.am](b, st.legami.find(l => l.id === b.dataset.id));
  });
  p.addEventListener('submit', e => { e.preventDefault(); fai(e.target.querySelector('button'), () => MODULI[e.target.dataset.f](e.target)); });
  // tocco fuori o Esc: si chiude
  addEventListener('pointerdown', e => { if (aperto && !e.target.closest('#amici,#amicibtn,#toasts')) chiudi(); });
  addEventListener('keydown', e => { if (aperto && e.key === 'Escape') { chiudi(); $('amicibtn').focus(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) saluta(); else { colpo(); leggi(); } });
  addEventListener('pagehide', saluta);
  addEventListener('online', leggi);
  addEventListener('offline', disegna);
  addEventListener('hashchange', leggiInvito);
  setInterval(colpo, COLPO);
  setInterval(() => { if (aperto && !document.hidden && !$('menu').hidden) leggi(); }, 20e3);
  setInterval(() => { if (!aperto && !document.hidden && !$('menu').hidden) leggi(); }, 120e3);
  C.onStatus(account);
  account(); disegna(); leggiInvito();
}

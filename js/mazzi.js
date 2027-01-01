/* ============================================================
   Duelist Lab 3D · DECK
   Da dove arrivano i deck del duello:
   - il deck classico di prova (sempre disponibile)
   - i deck di Duelist Lab salvati su questo dispositivo (stesso sito: si leggono e basta)
   - i deck dell'account di Duelist Lab (accesso con email e password, SOLO LETTURA)
   - i file .ydk importati
   Duelist Lab non viene mai modificato: niente scritture nelle sue chiavi, né nelle sue combo e nei suoi deck online.
   (I dati di Duelist Lab 3D vanno nell'account in una sezione tutta loro, users/<id>/dl3d: vedi cloud.js)
   ============================================================ */
import { KEY, DUELIST_LAB } from '../config.js';

/* forma comune di un deck per il duello:
   { id, name, src: 'sample'|'device'|'account'|'ydk', rules: 'edison'|'modern', cards: [codici Main+Extra],
     names: { codice: [nomi] }, versions: {...}|null, cover: codice, counts: [main, extra, side] } */

export const SAMPLE = {
  id: 'sample', name: 'Deck classico di prova', src: 'sample', rules: 'edison', names: {}, versions: null,
  cards: [46986414, 46986414, 89631139, 89631139, 70781052, 70781052, 91152256, 91152256, 6368038, 6368038,
    40640057, 40640057, 38982356, 38982356, 15025844, 15025844, 77585513, 77585513, 4031928, 4031928,
    83764718, 12580477, 5318639, 5318639, 53129443, 19613556, 66788016, 66788016, 44095762, 44095762,
    62279055, 62279055, 97077563, 97077563, 4206964, 4206964, 72302403, 72302403, 25652259, 25652259],
  cover: 89631139, counts: [40, 0, 0]
};

const readJSON = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } };
const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); saved(k); return true; } catch { return false; } };
/* avvisa cloud.js che un dato è cambiato (per salvarlo anche nell'account) */
export const saved = k => { try { globalThis.dispatchEvent && globalThis.dispatchEvent(new CustomEvent('dl3d-save', { detail: k })); } catch {} };

/* ---------- conversione dal formato di Duelist Lab ---------- */
const SECTIONS = ['main', 'extra', 'side'];
const isSpellTrap = c => /spell|trap/i.test((c && (c.frame || c.type)) || '');
/* immagine del deck come in Duelist Lab: quella scelta, altrimenti il mostro del Main con più copie (a parità il più forte) */
function coverOf(d) {
  if (d.duelCover && SECTIONS.some(s => (d[s] || []).some(e => +e.card.id === +d.duelCover))) return +d.duelCover;
  const mons = (d.main || []).filter(e => e.card && !isSpellTrap(e.card));
  mons.sort((a, b) => (b.qty || 1) - (a.qty || 1) || (+b.card.atk || 0) - (+a.card.atk || 0));
  const e = mons[0] || (d.main || [])[0] || (d.extra || [])[0];
  return e ? +e.card.id : 0;
}
export function fromDuelistLab(d, src) {
  if (!d || d.game === 'mtg' || !SECTIONS.every(s => Array.isArray(d[s]))) return null;
  const list = s => d[s].flatMap(e => (e && e.card && +e.card.id ? Array(e.qty || 1).fill(+e.card.id) : []));
  const cards = [...list('main'), ...list('extra')];
  if (!cards.length) return null;
  const names = {};
  for (const s of SECTIONS) for (const e of d[s]) if (e && e.card) names[+e.card.id] = [e.card.name, e.card.altName].filter(Boolean);
  return {
    id: src + ':' + d.id, name: String(d.name || 'Deck senza nome'), src,
    rules: d.format === 'edison' ? 'edison' : 'modern',
    cards, names, versions: d.versions && Object.keys(d.versions).length ? d.versions : null,
    main: list('main'), extra: list('extra'), side: list('side'),
    cover: coverOf(d), counts: [list('main').length, list('extra').length, list('side').length],
    updated: +d.updated || 0
  };
}

/* ---------- 1) Duelist Lab su questo dispositivo ---------- */
export function deviceDecks() {
  const data = readJSON(DUELIST_LAB.dataKey, null);
  if (!data || !Array.isArray(data.decks)) return [];
  return data.decks.map(d => fromDuelistLab(d, 'device')).filter(Boolean).sort((a, b) => b.updated - a.updated);
}

/* ---------- 2) account di Duelist Lab (Firebase) ----------
   App Firebase con un nome tutto suo ("dl3d"): non tocca l'accesso di Duelist Lab sullo stesso sito.
   L'accesso resta attivo tra una visita e l'altra (Firebase tiene il suo "gettone" in IndexedDB,
   firebaseLocalStorageDb, alla voce dell'app "dl3d"); la password non viene mai salvata.
   Combo e deck di Duelist Lab si leggono e basta; dei deck letti si tiene una copia in dl3d-deck-account
   (così si gioca anche offline). Lo stesso account si può creare anche da qui: vale anche per Duelist Lab. */
let fb = null;
const RELOAD_FLAG = 'dl3d-fb-reload';   // sessionStorage: la pagina è già stata ricaricata una volta per questo
export async function firebase() {
  if (fb) return fb;
  let A0, A, F;
  try {
    [A0, A, F] = await Promise.all([
      import('../vendor/firebase/firebase-app.js'), import('../vendor/firebase/firebase-auth.js'), import('../vendor/firebase/firebase-firestore-lite.js')
    ]);
    try { sessionStorage.removeItem(RELOAD_FLAG); } catch {}
  } catch (e) {
    // Safari ("Importing a module script failed"): se un file non arriva (rete lenta, aggiornamento del sito a metà)
    // si ricorda l'errore finché la pagina resta aperta e ogni nuovo tentativo fallisce. Si ricarica la pagina una volta.
    let again = false;
    try { again = !sessionStorage.getItem(RELOAD_FLAG); if (again) sessionStorage.setItem(RELOAD_FLAG, '1'); } catch {}
    if (again) { location.reload(); await new Promise(() => {}); }
    throw new Error('Non riesco a caricare l\'accesso all\'account: controlla la connessione, poi chiudi e riapri il sito');
  }
  const app = A0.getApps().find(a => a.name === 'dl3d') || A0.initializeApp(DUELIST_LAB.firebase, 'dl3d');
  const auth = A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.inMemoryPersistence] });
  fb = { A, F, auth, db: F.getFirestore(app) };
  return fb;
}
/* Firestore in versione completa: avvisa subito quando un dato cambia (stanza-online.js). Pesa molto, quindi si carica solo quando serve */
let vivo = null;
export function firestoreVivo() {
  return vivo = vivo || (async () => {
    const { auth } = await firebase(), F = await import('../vendor/firebase/firebase-firestore.js');
    return { F, auth, db: F.initializeFirestore(auth.app, { ignoreUndefinedProperties: true }) };
  })().catch(e => { vivo = null; throw e; });
}
/* utente collegato adesso (null se nessuno), quando Firebase ha finito di controllare */
export async function authUser() {
  const { A, auth } = await firebase();
  await auth.authStateReady();
  return auth.currentUser;
}
export function accountDecks() { return (readJSON(KEY.deckAccount, null) || {}).decks || []; }
export function accountInfo() { const a = readJSON(KEY.deckAccount, null); return a ? { email: a.email, when: a.when, n: (a.decks || []).length } : null; }
const AUTH_ERR = {
  'auth/invalid-credential': 'Email o password sbagliate',
  'auth/wrong-password': 'Password sbagliata',
  'auth/user-not-found': 'Nessun account con questa email',
  'auth/invalid-email': 'Email non valida',
  'auth/email-already-in-use': 'Esiste già un account con questa email: usa «Accedi»',
  'auth/weak-password': 'Password troppo debole: almeno 6 caratteri',
  'auth/too-many-requests': 'Troppi tentativi: riprova tra qualche minuto',
  'auth/network-request-failed': 'Serve la connessione a internet'
};
const authMsg = (e, what) => new Error(AUTH_ERR[e.code] || what + ': ' + (e.code || e.message));
/* accesso, poi lettura dei deck di Duelist Lab */
export async function loadAccount(email, pass) {
  const { A, auth } = await firebase();
  try {
    await A.signInWithEmailAndPassword(auth, email.trim(), pass);
  } catch (e) { throw authMsg(e, 'Accesso non riuscito'); }
  return refreshAccountDecks();
}
/* rilegge i deck di Duelist Lab con l'accesso già fatto */
export async function refreshAccountDecks() {
  const { F, auth, db } = await firebase();
  const user = auth.currentUser;
  if (!user) throw new Error('Accedi di nuovo');
  try {
    const snap = await F.getDocs(F.collection(db, 'users', user.uid, 'decks'));
    const decks = snap.docs.map(doc => fromDuelistLab(Object.assign({ id: doc.id }, doc.data()), 'account')).filter(Boolean)
      .sort((a, b) => b.updated - a.updated);
    writeJSON(KEY.deckAccount, { email: user.email, when: Date.now(), decks });
    return decks;
  } catch (e) {
    throw new Error(e.code === 'permission-denied' ? 'L\'account non permette di leggere i deck' : 'Lettura dei deck non riuscita: ' + (e.code || e.message));
  }
}
/* password dimenticata: Firebase manda un'email con il link per sceglierne una nuova (deck e account non cambiano) */
export async function resetPassword(email) {
  const { A, auth } = await firebase();
  try { await A.sendPasswordResetEmail(auth, String(email || '').trim()); }
  catch (e) { throw authMsg(e, 'Invio non riuscito'); }
}
/* esci: si chiude l'accesso e si toglie la copia dei deck di Duelist Lab (i tuoi deck .ydk, replay e impostazioni restano qui) */
export async function logout() {
  forgetAccount();
  if (!fb) return;
  await fb.A.signOut(fb.auth).catch(() => {});
}
export function forgetAccount() { try { localStorage.removeItem(KEY.deckAccount); } catch {} }

/* ---------- 3) file .ydk (EDOPro, YGOPRODeck, Duelist Lab…) ---------- */
export function parseYdk(text) {
  const sec = { main: [], extra: [], side: [] };
  let cur = 'main';
  for (const raw of String(text).split(/\r\n|\r|\n/)) {
    const l = raw.trim();
    if (/^#main/i.test(l)) cur = 'main';
    else if (/^#extra/i.test(l)) cur = 'extra';
    else if (/^!side/i.test(l)) cur = 'side';
    else if (/^\d+$/.test(l)) sec[cur].push(+l);
  }
  return sec;
}
/* codice ydke:// (YGOPRODeck, EDOPro: tre elenchi di numeri a 32 bit in base64) → testo .ydk; il resto resta com'è */
export function testoYdk(text) {
  const m = /ydke:\/\/([\w+/=-]*)!([\w+/=-]*)!([\w+/=-]*)!?/.exec(String(text)); if (!m) return String(text);
  try {
    const l = b => { const s = atob(b.replace(/-/g, '+').replace(/_/g, '/')), o = []; for (let i = 0; i + 3 < s.length; i += 4) o.push((s.charCodeAt(i) | s.charCodeAt(i + 1) << 8 | s.charCodeAt(i + 2) << 16 | s.charCodeAt(i + 3) << 24) >>> 0); return o; };
    return ['#main', ...l(m[1]), '#extra', ...l(m[2]), '!side', ...l(m[3])].join('\n');
  } catch { return ''; }
}
export function ydkDecks() { return readJSON(KEY.deckYdk, []); }
export function addYdk(text, fileName, rules = 'modern') {
  const sec = parseYdk(text);
  const cards = [...sec.main, ...sec.extra];
  if (!cards.length) throw new Error('File .ydk vuoto o non valido');
  const d = {
    id: newDeckId(), name: String(fileName || 'Deck importato').replace(/\.ydk$/i, '').slice(0, 60), src: 'ydk',
    rules, cards, names: {}, versions: null, main: sec.main, extra: sec.extra, side: sec.side,
    cover: sec.main[0] || cards[0], counts: [sec.main.length, sec.extra.length, sec.side.length],
    updated: Date.now()
  };
  const list = ydkDecks();
  list.unshift(d);
  if (!writeJSON(KEY.deckYdk, list)) throw new Error('Spazio del browser esaurito');
  return d;
}
/* ---------- i tuoi deck (file .ydk importati e deck creati o copiati nella sezione Deck) ----------
   Main, Extra e Side separati; "cards" (Main + Extra) e "counts" sono quelli che usa il motore. */
export const newDeckId = () => 'ydk:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
export function sections(d) {
  if (Array.isArray(d.main)) return { main: d.main.slice(), extra: (d.extra || []).slice(), side: (d.side || []).slice() };
  const n = (d.counts && d.counts[0]) ?? d.cards.length;
  return { main: d.cards.slice(0, n), extra: d.cards.slice(n), side: [] };
}
/* salva (o aggiunge) uno dei tuoi deck: ricalcola le carte per il motore, i conteggi e l'immagine
   (la copertina scelta resta finché la carta è nel deck, anche nel Side) */
export function saveMyDeck(d) {
  const { main, extra, side } = sections(d);
  const all = [...main, ...extra];
  const out = Object.assign({}, d, { src: 'ydk', main, extra, side, cards: all, counts: [main.length, extra.length, side.length],
    cover: [...all, ...side].includes(+d.cover) ? +d.cover : (main[0] || extra[0] || side[0] || 0), updated: Date.now(), names: d.names || {}, versions: d.versions || null });
  const list = ydkDecks(), i = list.findIndex(x => x.id === out.id);
  if (i >= 0) list[i] = out; else list.unshift(out);
  if (!writeJSON(KEY.deckYdk, list)) throw new Error('Spazio del browser esaurito');
  return out;
}
export const isMine = d => d && d.src === 'ydk';
export function removeYdk(id) { writeJSON(KEY.deckYdk, ydkDecks().filter(d => d.id !== id)); }

/* ---------- tutto insieme ---------- */
export const SRC_LABEL = { sample: 'Prova', device: 'Duelist Lab su questo dispositivo', account: 'Account di Duelist Lab', ydk: 'I miei deck' };
/* deck di Duelist Lab modificati qui: la versione modificata è un deck tuo con "of" = id dell'originale.
   L'originale (in Duelist Lab) non si tocca mai: qui viene solo nascosto e sostituito dalla tua versione. */
export const isLab = d => d && (d.src === 'device' || d.src === 'account');
/* lo stesso deck di Duelist Lab può arrivare sia da questo dispositivo ("device:123") sia dall'account ("account:123"):
   è lo stesso deck, conta il numero dopo i due punti */
const rawId = id => String(id || '').replace(/^(device|account):/, '');
const editedIds = () => new Set(ydkDecks().map(d => d.of).filter(Boolean).map(rawId));
const sameCards = (a, b) => ['main', 'extra', 'side'].every(s => (a[s] || []).slice().sort().join() === (b[s] || []).slice().sort().join());
export function labDecks() {
  const ed = editedIds(), seen = new Set(), mine = myDecks().filter(d => !d.of);
  return [...accountDecks(), ...deviceDecks()].filter(d => {
    const r = rawId(d.id);
    if (ed.has(r) || seen.has(r)) return false;                                   // modificato qui, eliminato qui, o già in elenco
    seen.add(r);
    return !mine.some(m => m.name === d.name && sameCards(m, d));                 // un tuo deck identico (stesso nome e carte): basta quello
  });
}
export function labOriginal(id) { const r = rawId(id); return [...accountDecks(), ...deviceDecks()].find(d => rawId(d.id) === r) || null; }
export function editLab(d) {
  const old = ydkDecks().find(x => x.of === d.id); if (old) return old;
  const S = sections(d);
  return saveMyDeck({ id: newDeckId(), of: d.id, name: d.name, rules: d.rules, main: S.main, extra: S.extra, side: S.side, cover: d.cover, names: d.names, versions: d.versions });
}
/* deck eliminati: i tuoi spariscono; quelli di Duelist Lab restano nell'altro sito e qui si nascondono
   con un segnaposto { of, hidden: true } (si sincronizza con l'account come gli altri tuoi deck) */
export const myDecks = () => ydkDecks().filter(d => !d.hidden);
export function deleteDeck(d) {
  if (isMine(d) && !d.of) return removeYdk(d.id);
  const of = d.of || d.id;
  if (!isMine(d) && !isLab(d) && d.src !== 'sample') return;
  saveMyDeck({ id: isMine(d) ? d.id : newDeckId(), of, hidden: true, name: d.name, rules: d.rules, main: [], extra: [], side: [] });
}
export const sampleHidden = () => ydkDecks().some(d => d.hidden && d.of === SAMPLE.id);
export const fallbackDeck = () => allDecks()[0] || SAMPLE;   // deck di riserva: il deck di prova, o il primo che hai se l'hai eliminato
export function allDecks() { return [...(sampleHidden() ? [] : [SAMPLE]), ...labDecks(), ...myDecks()]; }
export function findDeck(id) {   // un deck di Duelist Lab modificato porta alla tua versione (anche per il deck scelto nel menu)
  const all = allDecks();
  return all.find(d => d.id === id) || all.find(d => d.of && rawId(d.of) === rawId(id)) || all.find(d => isLab(d) && rawId(d.id) === rawId(id)) || (id === SAMPLE.id && fallbackDeck() === SAMPLE ? SAMPLE : null);   // il deck di prova nascosto vale solo se non c'è nient'altro
}
/* { mine, opp, modern: { mine, opp }, edison: { mine, opp } }: deck sul tavolo e ultimi due usati in ogni formato */
export function lastPick() { return readJSON(KEY.deckPick, {}); }
export function savePick(p) { if (JSON.stringify(p) !== JSON.stringify(lastPick())) writeJSON(KEY.deckPick, p); }   // solo se cambia (conta come modifica per l'account)
/* configurazione per il motore (come la passa Duelist Lab) */
export function forEngine(d, who) {
  return { name: who, cards: d.cards.slice(), names: d.names || {}, versions: d.versions || undefined };
}

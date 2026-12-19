/* ============================================================
   Duelist Lab 3D · DECK
   Da dove arrivano i deck del duello:
   - il deck classico di prova (sempre disponibile)
   - i deck di Duelist Lab salvati su questo dispositivo (stesso sito: si leggono e basta)
   - i deck dell'account di Duelist Lab (accesso con email e password, SOLO LETTURA)
   - i file .ydk importati
   Duelist Lab non viene mai modificato: niente scritture nelle sue chiavi né nel suo account.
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
const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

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

/* ---------- 2) account di Duelist Lab (Firebase, sola lettura) ----------
   App Firebase con un nome tutto suo ("dl3d") e accesso tenuto solo in memoria:
   non tocca l'accesso di Duelist Lab e non salva password o sessioni nel browser.
   Dei deck letti si tiene una copia in dl3d-deck-account, così si gioca anche offline. */
let fb = null;
async function firebase() {
  if (fb) return fb;
  const [A0, A, F] = await Promise.all([
    import('../vendor/firebase/firebase-app.js'), import('../vendor/firebase/firebase-auth.js'), import('../vendor/firebase/firebase-firestore-lite.js')
  ]);
  const app = A0.getApps().find(a => a.name === 'dl3d') || A0.initializeApp(DUELIST_LAB.firebase, 'dl3d');
  const auth = A.initializeAuth(app, { persistence: A.inMemoryPersistence });
  fb = { A, F, auth, db: F.getFirestore(app) };
  return fb;
}
export function accountDecks() { return (readJSON(KEY.deckAccount, null) || {}).decks || []; }
export function accountInfo() { const a = readJSON(KEY.deckAccount, null); return a ? { email: a.email, when: a.when, n: (a.decks || []).length } : null; }
const AUTH_ERR = {
  'auth/invalid-credential': 'Email o password sbagliate',
  'auth/wrong-password': 'Password sbagliata',
  'auth/user-not-found': 'Nessun account con questa email',
  'auth/invalid-email': 'Email non valida',
  'auth/too-many-requests': 'Troppi tentativi: riprova tra qualche minuto',
  'auth/network-request-failed': 'Serve la connessione a internet'
};
export async function loadAccount(email, pass) {
  const { A, F, auth, db } = await firebase();
  let user;
  try { user = (await A.signInWithEmailAndPassword(auth, email.trim(), pass)).user; }
  catch (e) { throw new Error(AUTH_ERR[e.code] || 'Accesso non riuscito: ' + (e.code || e.message)); }
  try {
    const snap = await F.getDocs(F.collection(db, 'users', user.uid, 'decks'));
    const decks = snap.docs.map(doc => fromDuelistLab(Object.assign({ id: doc.id }, doc.data()), 'account')).filter(Boolean)
      .sort((a, b) => b.updated - a.updated);
    writeJSON(KEY.deckAccount, { email: user.email, when: Date.now(), decks });
    return decks;
  } catch (e) {
    throw new Error(e.code === 'permission-denied' ? 'L\'account non permette di leggere i deck' : 'Lettura dei deck non riuscita: ' + (e.code || e.message));
  } finally {
    A.signOut(auth).catch(() => {});   // la copia è salvata: la sessione non serve più
  }
}
/* password dimenticata: Firebase manda un'email con il link per sceglierne una nuova (deck e account non cambiano) */
export async function resetPassword(email) {
  const { A, auth } = await firebase();
  try { await A.sendPasswordResetEmail(auth, String(email || '').trim()); }
  catch (e) { throw new Error(AUTH_ERR[e.code] || 'Invio non riuscito: ' + (e.code || e.message)); }
}
export function forgetAccount() { try { localStorage.removeItem(KEY.deckAccount); } catch {} }

/* ---------- 3) file .ydk (EDOPro, YGOPRODeck, Duelist Lab…) ---------- */
export function parseYdk(text) {
  const sec = { main: [], extra: [], side: [] };
  let cur = 'main';
  for (const raw of String(text).split(/\r?\n/)) {
    const l = raw.trim();
    if (/^#main/i.test(l)) cur = 'main';
    else if (/^#extra/i.test(l)) cur = 'extra';
    else if (/^!side/i.test(l)) cur = 'side';
    else if (/^\d+$/.test(l)) sec[cur].push(+l);
  }
  return sec;
}
export function ydkDecks() { return readJSON(KEY.deckYdk, []); }
export function addYdk(text, fileName, rules = 'modern') {
  const sec = parseYdk(text);
  const cards = [...sec.main, ...sec.extra];
  if (!cards.length) throw new Error('File .ydk vuoto o non valido');
  const d = {
    id: 'ydk:' + Date.now().toString(36), name: String(fileName || 'Deck importato').replace(/\.ydk$/i, '').slice(0, 60), src: 'ydk',
    rules, cards, names: {}, versions: null, cover: sec.main[0] || cards[0], counts: [sec.main.length, sec.extra.length, sec.side.length],
    updated: Date.now()
  };
  const list = ydkDecks();
  list.unshift(d);
  if (!writeJSON(KEY.deckYdk, list)) throw new Error('Spazio del browser esaurito');
  return d;
}
export function removeYdk(id) { writeJSON(KEY.deckYdk, ydkDecks().filter(d => d.id !== id)); }

/* ---------- tutto insieme ---------- */
export const SRC_LABEL = { sample: 'Prova', device: 'Duelist Lab su questo dispositivo', account: 'Account di Duelist Lab', ydk: 'File .ydk' };
export function allDecks() { return [SAMPLE, ...deviceDecks(), ...accountDecks(), ...ydkDecks()]; }
export function findDeck(id) { return allDecks().find(d => d.id === id) || null; }
export function lastPick() { return readJSON(KEY.deckPick, {}); }
export function savePick(p) { writeJSON(KEY.deckPick, p); }
/* configurazione per il motore (come la passa Duelist Lab) */
export function forEngine(d, who) {
  return { name: who, cards: d.cards.slice(), names: d.names || {}, versions: d.versions || undefined };
}

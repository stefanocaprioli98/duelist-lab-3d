/* ============================================================
   Duelist Lab 3D · DATI NELL'ACCOUNT (stessi su iPhone, PC, tablet…)
   Con l'accesso fatto, questi dati si salvano anche nell'account e si ritrovano su ogni dispositivo:
   - impostazioni (regole, CPU, grafica, velocità…) e ultimi deck scelti   → documento "settings"
   - deck importati da file .ydk                                          → documento "ydk"
   - replay delle ultime 20 partite                                       → un documento "rp-<id>" per replay
   - combo caricate (Deck › Combo)                                        → un documento "cb-<id>" per combo, tolte in "combo"
   - situazioni della Modalità Sperimentale e di Test mani                → documento "sandbox"
   Tutto sta in users/<id utente>/dl3d: una sezione che Duelist Lab non legge e non tocca
   (le sue combo e i suoi deck restano solo in lettura).
   Ogni dato è salvato come testo JSON (Firestore non accetta liste dentro liste).
   Come si mettono d'accordo due dispositivi:
   - impostazioni: vince la modifica più recente;
   - deck .ydk, combo e replay: si uniscono (un deck o una combo tolti su un dispositivo spariscono anche dagli altri);
   - situazioni: per ogni coppia di deck vince la più recente;
   - è tutto automatico: all'avvio, 3 secondi dopo ogni modifica, subito se chiudi o cambi app, quando torna la rete
     e quando riapri l'app; se non riesce riprova da solo. I deck di Duelist Lab si rileggono all'avvio e quando riapri l'app.
   ============================================================ */
import { KEY } from '../config.js';
import * as K from './mazzi.js';
import * as M from '../core/motore.js';

const REPLAY_MAX = 20;
/* impostazioni salvate prima della 0.88: se nell'account queste voci mancano, chi lo usa aveva i valori di allora
   (non quelli di partenza di un dispositivo nuovo) */
/* «Grafica enhanced» vale solo per questo dispositivo: si può tenere spenta sul telefono e accesa sul PC */
const senzaLocali = ({ terrRicca, ...s }) => s;
const PRIMA_088 = { terrExp: false, terreno: 'acciaio', terrFx: true, terrMagia: true };
const readJSON = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } };
const writeRaw = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

/* stato locale: quando sono cambiati impostazioni e deck, quali deck .ydk sono stati tolti, chi è collegato */
let meta = Object.assign({ at: {}, del: [], delCb: [], uid: null, last: 0 }, readJSON(KEY.cloud, {}));
const saveMeta = () => writeRaw(KEY.cloud, meta);

let ready = false;   // le scritture fatte all'avvio (valori di partenza) non contano come modifiche tue
let attesa = false, tentativi = 0;   // attesa: ci sono modifiche non ancora mandate
let user = null, status = 'off', errMsg = '', timer = null, running = null, again = false, applying = false;
const listeners = new Set();
export const onStatus = fn => { listeners.add(fn); return () => listeners.delete(fn); };
let onApplied = () => {};
const tell = (st, msg = '') => { status = st; errMsg = msg; listeners.forEach(f => { try { f(); } catch {} }); };
/* 'off' (nessun accesso) · 'wait' (modifiche in partenza) · 'sync' (sto salvando) · 'ok' · 'err' (errMsg dice perché) */
export const info = () => ({ user: user ? { email: user.email, uid: user.uid } : null, status, errMsg, last: meta.last });

/* ---------- cosa è cambiato su questo dispositivo ---------- */
let ydkIds = new Set(K.ydkDecks().map(d => d.id));
const combo = () => { const l = readJSON(KEY.combo, []); return Array.isArray(l) ? l.filter(c => c && c.id) : []; };
const quando = c => c.up || c.at || 0;
let cbIds = new Set(combo().map(c => c.id));
addEventListener('dl3d-save', e => {
  const k = e.detail;
  if (k === KEY.deckYdk) {                            // un deck tolto va ricordato, sennò tornerebbe dall'account
    const now = new Set(K.ydkDecks().map(d => d.id));
    if (!applying) for (const id of ydkIds) if (!now.has(id) && !meta.del.includes(id)) meta.del.push(id);
    ydkIds = now;
  }
  if (k === KEY.combo) {                              // lo stesso per le combo eliminate
    const now = new Set(combo().map(c => c.id));
    if (!applying) for (const id of cbIds) if (!now.has(id) && !meta.delCb.includes(id)) meta.delCb.push(id);
    cbIds = now;
  }
  if (applying || !ready) return;
  if (k === KEY.settings || k === KEY.deckPick) meta.at.settings = Date.now();
  else if (k === KEY.deckYdk) meta.at.ydk = Date.now();
  else if (k !== KEY.replays && k !== KEY.combo && k !== KEY.sandbox) return;
  saveMeta();
  if (!user) return;
  attesa = true; tentativi = 0;
  if (status !== 'sync') tell('wait');
  later();
});
function later(ms = 3000) { if (!user) return; clearTimeout(timer); timer = setTimeout(() => sync().catch(() => {}), ms); }

/* ---------- avvio: se c'era un accesso, Firebase lo ritrova da solo ---------- */
export async function init(cb) {
  if (cb) onApplied = cb;
  ready = true;
  addEventListener('online', () => later(500));
  const subito = () => { if (attesa && user) { clearTimeout(timer); sync().catch(() => {}); } };   // chiudi o cambi app: non si aspettano i 3 secondi
  addEventListener('pagehide', subito);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return subito();
    if (attesa || Date.now() - meta.last > 20000) later(500);
    leggiDuelistLab();
  });
  if (!meta.uid && !K.accountInfo()) return;          // mai fatto l'accesso: Firebase non si carica nemmeno
  try {
    const u = await K.authUser();
    setUser(u);
    if (u) { leggiDuelistLab(); await sync(); }
  } catch { tell(user ? 'err' : 'off', 'Sei offline: salvo nell\'account quando torna la rete'); }
}
/* deck di Duelist Lab (sola lettura): si rileggono da soli, al massimo ogni 5 minuti */
let lettiAt = 0;
async function leggiDuelistLab() {
  if (!user || !navigator.onLine || Date.now() - lettiAt < 300000) return;
  lettiAt = Date.now();
  const prima = JSON.stringify(K.accountDecks());
  try { await K.refreshAccountDecks(); if (JSON.stringify(K.accountDecks()) !== prima) onApplied(['duelistlab']); } catch { lettiAt = 0; }
}
/* dopo l'accesso (o la creazione dell'account) da menu.js */
export async function loggedIn() { setUser(await K.authUser()); return sync(); }
export async function logout() {
  clearTimeout(timer);
  if (attesa) await sync().catch(() => {});          // le ultime modifiche partono prima di uscire
  clearTimeout(timer); attesa = false;
  await K.logout();
  user = null; meta = { at: meta.at, del: [], delCb: [], uid: null, last: 0 }; saveMeta();
  tell('off');
}
function setUser(u) {
  user = u || null;
  if (user && meta.uid !== user.uid) {               // un altro account su questo dispositivo: niente cancellazioni ereditate
    meta.del = []; meta.delCb = []; meta.uid = user.uid; meta.last = 0; saveMeta();
  }
  if (!user) { if (meta.uid) { meta.uid = null; saveMeta(); } tell('off'); }
}

/* ---------- sincronizzazione: leggo l'account, unisco, scrivo dove serve ---------- */
export function sync() {
  if (!user) return Promise.resolve(false);
  if (running) { again = true; return running; }
  running = doSync().finally(() => { running = null; if (again) { again = false; later(300); } });
  return running;
}
async function doSync() {
  attesa = false; tell('sync');
  try {
    const { F, db } = await K.firebase();
    const uid = user.uid, col = F.collection(db, 'users', uid, 'dl3d');
    const snap = await F.getDocs(col);
    const remote = {}, rps = new Map(), cbs = new Map();
    snap.docs.forEach(d => {
      let v = null; try { v = JSON.parse(d.data().json); } catch {}
      if (v == null) return;
      if (d.id.startsWith('rp-')) rps.set(d.id.slice(3), v); else if (d.id.startsWith('cb-')) cbs.set(d.id.slice(3), v); else remote[d.id] = { v, at: d.data().at || 0, del: d.data().del || [] };
    });
    const batch = F.writeBatch(db), ref = id => F.doc(db, 'users', uid, 'dl3d', id);
    let writes = 0, changed = [];
    applying = true;
    try {
      // 1) impostazioni e deck scelti: vince la modifica più recente
      const rs = remote.settings, la = meta.at.settings || 0;
      if (rs && rs.at > la) {
        if (rs.v.settings) M.setSettings({ ...PRIMA_088, ...senzaLocali(rs.v.settings) });
        if (rs.v.pick) writeRaw(KEY.deckPick, rs.v.pick);
        meta.at.settings = rs.at; changed.push('settings');
      } else if (!rs || la > rs.at) {
        const at = la || 1;                           // mai cambiate qui: valgono meno di qualsiasi modifica vera
        batch.set(ref('settings'), { json: JSON.stringify({ settings: senzaLocali(M.getSettings()), pick: K.lastPick() }), at }); writes++;
        meta.at.settings = at;
      }
      // 2) deck .ydk: unione, meno quelli tolti
      const ry = remote.ydk, del = [...new Set([...meta.del, ...(ry ? ry.del : [])])];
      const local = K.ydkDecks(), byId = new Map();
      for (const d of [...(ry ? ry.v : []), ...local]) if (d && d.id && !del.includes(d.id)) {
        const o = byId.get(d.id); if (!o || (d.updated || 0) >= (o.updated || 0)) byId.set(d.id, d);
      }
      const merged = [...byId.values()].sort((a, b) => (b.updated || 0) - (a.updated || 0));
      const sig = l => l.map(d => d.id + ':' + (d.updated || 0)).join(',');
      if (sig(merged) !== sig(local)) { writeRaw(KEY.deckYdk, merged); ydkIds = new Set(merged.map(d => d.id)); changed.push('ydk'); }
      if (!ry || sig(merged) !== sig(ry.v) || del.length !== ry.del.length) {
        batch.set(ref('ydk'), { json: JSON.stringify(merged), del: del.slice(-200), at: Date.now() }); writes++;
      }
      meta.del = del.slice(-200);
      // 3) replay: unione delle ultime 20 partite
      const lr = M.loadReplays(), all = new Map();
      for (const r of [...rps.values(), ...lr]) if (r && r.id) all.set(r.id, r);
      const keep = [...all.values()].sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, REPLAY_MAX);
      const ids = l => l.map(r => r.id).join(',');
      if (ids(keep) !== ids(lr)) {
        for (let n = keep.length; n >= 0; n--) if (writeRaw(KEY.replays, keep.slice(0, n))) break;   // spazio pieno: meno replay qui
        changed.push('replays');
      }
      const keepIds = new Set(keep.map(r => r.id));
      for (const r of keep) if (!rps.has(r.id)) { batch.set(ref('rp-' + r.id), { json: JSON.stringify(r), at: r.at || Date.now() }); writes++; }
      for (const id of rps.keys()) if (!keepIds.has(id)) { batch.delete(ref('rp-' + id)); writes++; }
      // 4) combo: unione (di ognuna la versione più recente), meno quelle eliminate
      const rc = remote.combo, via = [...new Set([...meta.delCb, ...(rc ? rc.del : [])])].slice(-200);
      const lc = combo(), cb = new Map();
      for (const c of [...cbs.values(), ...lc]) if (c && c.id && !via.includes(c.id)) { const o = cb.get(c.id); if (!o || quando(c) >= quando(o)) cb.set(c.id, c); }
      const uc = [...cb.values()].sort((a, b) => (b.at || 0) - (a.at || 0)), sc = l => l.map(c => c.id + ':' + quando(c)).sort().join(',');
      if (sc(uc) !== sc(lc) && writeRaw(KEY.combo, uc)) { cbIds = new Set(uc.map(c => c.id)); changed.push('combo'); }
      for (const c of uc) { const r = cbs.get(c.id); if (!r || quando(r) < quando(c)) { batch.set(ref('cb-' + c.id), { json: JSON.stringify(c), at: quando(c) }); writes++; } }
      for (const id of cbs.keys()) if (via.includes(id)) { batch.delete(ref('cb-' + id)); writes++; }
      if (via.length && (!rc || via.length !== rc.del.length || via.some(x => !rc.del.includes(x)))) { batch.set(ref('combo'), { json: '[]', del: via, at: Date.now() }); writes++; }
      meta.delCb = via;
      // 5) situazioni della Modalità Sperimentale: per ogni coppia di deck la più recente (nell'account al massimo ~700 KB, prima le nuove)
      const ls = readJSON(KEY.sandbox, {}), rsb = (remote.sandbox && remote.sandbox.v) || {}, sb = {};
      let peso = 0;
      const tutte = new Map(); let nuove = false, daScrivere = false;
      for (const [k, x] of [...Object.entries(rsb), ...Object.entries(ls)]) if (x && (!tutte.has(k) || (x.at || 0) >= (tutte.get(k).at || 0))) tutte.set(k, x);
      for (const [k, x] of tutte) if (!ls[k] || (ls[k].at || 0) < (x.at || 0)) nuove = true;
      if (nuove && writeRaw(KEY.sandbox, Object.fromEntries(tutte))) changed.push('sandbox');
      for (const [k, x] of [...tutte].sort((a, b) => (b[1].at || 0) - (a[1].at || 0))) { peso += JSON.stringify(x).length + k.length; if (peso > 700000) break; sb[k] = x; }
      for (const k in sb) if (!rsb[k] || (rsb[k].at || 0) < (sb[k].at || 0)) daScrivere = true;
      if (daScrivere) { batch.set(ref('sandbox'), { json: JSON.stringify(sb), at: Date.now() }); writes++; }
    } finally { applying = false; }
    if (writes) await batch.commit();
    meta.last = Date.now(); saveMeta(); tentativi = 0;
    tell(attesa ? 'wait' : 'ok');
    if (changed.length) onApplied(changed);
    return true;
  } catch (e) {
    const code = e && e.code;
    attesa = true;
    if (navigator.onLine && code !== 'permission-denied' && tentativi++ < 5) later(15000 * tentativi);   // riprova da solo
    tell('err', code === 'permission-denied' ? 'L\'account non permette di salvare i dati di Duelist Lab 3D'
      : code === 'unavailable' || !navigator.onLine ? 'Sei offline: salvo nell\'account quando torna la rete'
      : 'Salvataggio non riuscito: ' + (code || (e && e.message) || e));
    return false;
  }
}

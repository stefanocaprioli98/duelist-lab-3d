/* ============================================================
   Duelist Lab 3D · DATI NELL'ACCOUNT (stessi su iPhone, PC, tablet…)
   Con l'accesso fatto, questi dati si salvano anche nell'account e si ritrovano su ogni dispositivo:
   - impostazioni (regole, CPU, grafica, velocità…) e ultimi deck scelti   → documento "settings"
   - deck importati da file .ydk                                          → documento "ydk"
   - replay delle ultime 20 partite                                       → un documento "rp-<id>" per replay
   Tutto sta in users/<id utente>/dl3d: una sezione che Duelist Lab non legge e non tocca
   (le sue combo e i suoi deck restano solo in lettura).
   Ogni dato è salvato come testo JSON (Firestore non accetta liste dentro liste).
   Come si mettono d'accordo due dispositivi:
   - impostazioni: vince la modifica più recente;
   - deck .ydk e replay: si uniscono (un deck tolto su un dispositivo sparisce anche dagli altri);
   - si sincronizza all'avvio, 3 secondi dopo ogni modifica, quando torna la rete e quando riapri l'app.
   ============================================================ */
import { KEY } from '../config.js';
import * as K from './mazzi.js';
import * as M from '../core/motore.js';

const REPLAY_MAX = 20;
const readJSON = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } };
const writeRaw = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

/* stato locale: quando sono cambiati impostazioni e deck, quali deck .ydk sono stati tolti, chi è collegato */
let meta = Object.assign({ at: {}, del: [], uid: null, last: 0 }, readJSON(KEY.cloud, {}));
const saveMeta = () => writeRaw(KEY.cloud, meta);

let ready = false;   // le scritture fatte all'avvio (valori di partenza) non contano come modifiche tue
let user = null, status = 'off', errMsg = '', timer = null, running = null, again = false, applying = false;
const listeners = new Set();
export const onStatus = fn => { listeners.add(fn); return () => listeners.delete(fn); };
let onApplied = () => {};
const tell = (st, msg = '') => { status = st; errMsg = msg; listeners.forEach(f => { try { f(); } catch {} }); };
/* 'off' (nessun accesso) · 'sync' (sto salvando) · 'ok' · 'err' (errMsg dice perché) */
export const info = () => ({ user: user ? { email: user.email, uid: user.uid } : null, status, errMsg, last: meta.last });

/* ---------- cosa è cambiato su questo dispositivo ---------- */
let ydkIds = new Set(K.ydkDecks().map(d => d.id));
addEventListener('dl3d-save', e => {
  const k = e.detail;
  if (k === KEY.deckYdk) {                            // un deck tolto va ricordato, sennò tornerebbe dall'account
    const now = new Set(K.ydkDecks().map(d => d.id));
    if (!applying) for (const id of ydkIds) if (!now.has(id) && !meta.del.includes(id)) meta.del.push(id);
    ydkIds = now;
  }
  if (applying || !ready) return;
  if (k === KEY.settings || k === KEY.deckPick) meta.at.settings = Date.now();
  else if (k === KEY.deckYdk) meta.at.ydk = Date.now();
  else if (k !== KEY.replays) return;
  saveMeta();
  later();
});
function later(ms = 3000) { if (!user) return; clearTimeout(timer); timer = setTimeout(() => sync().catch(() => {}), ms); }

/* ---------- avvio: se c'era un accesso, Firebase lo ritrova da solo ---------- */
export async function init(cb) {
  if (cb) onApplied = cb;
  ready = true;
  addEventListener('online', () => later(500));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - meta.last > 60000) later(500); });
  if (!meta.uid && !K.accountInfo()) return;          // mai fatto l'accesso: Firebase non si carica nemmeno
  try {
    const u = await K.authUser();
    setUser(u);
    if (u) await sync();
  } catch { tell(user ? 'err' : 'off', 'Sei offline: salvo nell\'account quando torna la rete'); }
}
/* dopo l'accesso (o la creazione dell'account) da menu.js */
export async function loggedIn() { setUser(await K.authUser()); return sync(); }
export async function logout() {
  clearTimeout(timer);
  await K.logout();
  user = null; meta = { at: meta.at, del: [], uid: null, last: 0 }; saveMeta();
  tell('off');
}
function setUser(u) {
  user = u || null;
  if (user && meta.uid !== user.uid) {               // un altro account su questo dispositivo: niente cancellazioni ereditate
    meta.del = []; meta.uid = user.uid; meta.last = 0; saveMeta();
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
  tell('sync');
  try {
    const { F, db } = await K.firebase();
    const uid = user.uid, col = F.collection(db, 'users', uid, 'dl3d');
    const snap = await F.getDocs(col);
    const remote = {}, rps = new Map();
    snap.docs.forEach(d => {
      let v = null; try { v = JSON.parse(d.data().json); } catch {}
      if (v == null) return;
      if (d.id.startsWith('rp-')) rps.set(d.id.slice(3), v); else remote[d.id] = { v, at: d.data().at || 0, del: d.data().del || [] };
    });
    const batch = F.writeBatch(db), ref = id => F.doc(db, 'users', uid, 'dl3d', id);
    let writes = 0, changed = [];
    applying = true;
    try {
      // 1) impostazioni e deck scelti: vince la modifica più recente
      const rs = remote.settings, la = meta.at.settings || 0;
      if (rs && rs.at > la) {
        if (rs.v.settings) M.setSettings(rs.v.settings);
        if (rs.v.pick) writeRaw(KEY.deckPick, rs.v.pick);
        meta.at.settings = rs.at; changed.push('settings');
      } else if (!rs || la > rs.at) {
        const at = la || 1;                           // mai cambiate qui: valgono meno di qualsiasi modifica vera
        batch.set(ref('settings'), { json: JSON.stringify({ settings: M.getSettings(), pick: K.lastPick() }), at }); writes++;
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
    } finally { applying = false; }
    if (writes) await batch.commit();
    meta.last = Date.now(); saveMeta();
    tell('ok');
    if (changed.length) onApplied(changed);
    return true;
  } catch (e) {
    const code = e && e.code;
    tell('err', code === 'permission-denied' ? 'L\'account non permette di salvare i dati di Duelist Lab 3D'
      : code === 'unavailable' || !navigator.onLine ? 'Sei offline: salvo nell\'account quando torna la rete'
      : 'Salvataggio non riuscito: ' + (code || (e && e.message) || e));
    return false;
  }
}

/* ============================================================
   Duelist Lab 3D · STANZA DEL DUELLO A DUE, versione online
   Stesse funzioni di stanza-locale.js, ma tra due dispositivi qualunque: passa da Firestore (versione completa, che avvisa da sola).
   Regole in firestore.rules («sfide tra amici»): entrano solo i due amici, ognuno scrive solo la sua parte.
     sfide/{idChiSfida_idAmico_CODICE}   { users, at, h: {dati di chi sfida}, g: {dati dell'amico} }
     sfide/…/mosse/{n}                   { u, t: [scelta n, n+1, …] }   una scelta fatta non si cambia più
   - Scelte: mentre una viaggia le successive si raccolgono e partono insieme (meno scritture, stesso ordine)
   - Battito: ogni 25 secondi ognuno scrive l'ora del server (vivo). Da lì si capisce chi è sparito e quanto è avanti o indietro
     l'orologio di questo dispositivo: ora() dà l'ora del server
   - Oggetti e liste viaggiano come testo JSON: Firestore non accetta liste dentro liste
   ============================================================ */
import * as K from './mazzi.js';

const BATTITO = 25e3, SPARITO = 80e3, VITA = 6 * 3600e3;
const LETTERE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const metti = v => v && typeof v === 'object' ? 'json:' + JSON.stringify(v) : v;
const togli = v => typeof v === 'string' && v.startsWith('json:') ? JSON.parse(v.slice(5)) : v && v.toMillis ? v.toMillis() : v;
const lato_ = o => { if (!o) return null; const r = {}; for (const k in o) try { r[k] = togli(o[k]); } catch { /* dato rovinato: come se mancasse */ } return r; };
const dati = d => d.exists() ? { h: lato_(d.data().h) || {}, g: lato_(d.data().g) } : { h: null, g: null };
/* senza rete Firestore aspetta all'infinito: qui dopo un po' si dice che non va */
const entro = (p, ms = 20000) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('non riesco a collegarmi: controlla la connessione')), ms); })]).finally(() => clearTimeout(t)); };

async function svuota(id) {
  const { F, db } = await K.firestoreVivo(), ref = F.doc(db, 'sfide', id), l = (await F.getDocs(F.collection(ref, 'mosse'))).docs.map(d => d.ref);
  while (l.length) { const b = F.writeBatch(db); l.splice(0, 400).forEach(r => b.delete(r)); await b.commit(); }
  await F.deleteDoc(ref);
}
/* chi sfida: crea la stanza coi suoi dati */
export async function creaStanza(io, amico, h) {
  const { F, db } = await entro(K.firestoreVivo());
  const id = `${io}_${amico}_${[...crypto.getRandomValues(new Uint8Array(8))].map(b => LETTERE[b % 32]).join('')}`, m = { vivo: F.serverTimestamp() };
  for (const k in h) m[k] = metti(h[k]);
  await entro(F.setDoc(F.doc(db, 'sfide', id), { users: [io, amico], at: F.serverTimestamp(), h: m }));
  return apriStanza(id, 'h');
}
/* stanze in cui ci sono anch'io, a ogni cambiamento: f([{ codice, users, h, g }]). Ritorna la funzione per smettere */
export async function inviti(io, f, errore) {
  const { F, db } = await K.firestoreVivo(), via = new Set();
  return F.onSnapshot(F.query(F.collection(db, 'sfide'), F.where('users', 'array-contains', io)), s => {
    const l = [];
    for (const d of s.docs) {
      const x = d.data(), at = x.at ? x.at.toMillis() : Date.now();
      if (Date.now() - at > VITA) { if (!via.has(d.id)) { via.add(d.id); svuota(d.id).catch(() => {}); } continue; }   // duelli lasciati a metà da ore
      l.push({ codice: d.id, users: x.users, ...dati(d) });
    }
    f(l);
  }, errore);
}

export async function apriStanza(codice, lato) {
  const { F, db } = await entro(K.firestoreVivo()), ref = F.doc(db, 'sfide', codice), io = codice.split('_')[lato === 'h' ? 0 : 1];
  const mappa = new Map();
  let ora0 = null, stacca = [], pronte = null, tB = 0;
  let scarto = 0, miglior = Infinity, giro = null, vistoVivo = 0, ultimoOk = Date.now();
  let coda = [], volo = null, miei = {};   // miei: quello che ho scritto io vale subito, anche se il server non me l'ha ancora rimandato

  /* orologio: l'ora del server vale per metà del viaggio andata e ritorno; si tiene la misura col viaggio più corto */
  const conta = () => {
    if (!giro || !giro.t1 || !giro.v) return;
    const v = giro.t1 - giro.t0;
    if (v <= miglior) { miglior = v; scarto = giro.v - (giro.t0 + giro.t1) / 2; }
    giro = null;
  };
  const batti = async () => {
    if (document.hidden) return;
    const g = giro = { t0: Date.now(), t1: 0, v: 0 };
    try { await F.updateDoc(ref, { [lato + '.vivo']: F.serverTimestamp() }); g.t1 = ultimoOk = Date.now(); if (giro === g) conta(); } catch { /* stanza cancellata */ }
  };
  const spedisci = async () => {
    while (coda.length) {
      let k = 1; while (k < coda.length && k < 500 && coda[k].n === coda[k - 1].n + 1) k++;   // insieme solo quelle di fila (il duello dopo riparte da un altro numero)
      const l = coda.splice(0, k);
      await F.setDoc(F.doc(ref, 'mosse', String(l[0].n)), { u: io, t: l.map(x => x.t) });
    }
  };
  const torna = () => { if (!document.hidden) batti(); };
  const st = {
    codice, lato, online: true,
    ora: () => Date.now() + scarto,
    async leggi() { const t = ora0 || dati(await entro(F.getDocFromServer(ref))); return t.h ? { ...t, [lato]: t[lato] || Object.keys(miei).length ? { ...t[lato], ...miei } : null } : t; },
    scrivi(pezzo) { Object.assign(miei, pezzo); const o = {}; for (const k in pezzo) o[`${lato}.${k}`] = metti(pezzo[k]); return F.updateDoc(ref, o); },
    /* l'amico accetta: solo se non l'ha già fatto da un altro suo dispositivo */
    entra(pezzo) {
      const o = {}; for (const k in pezzo) o[`g.${k}`] = metti(pezzo[k]);
      return entro(F.runTransaction(db, async t => {
        const d = await t.get(ref);
        if (!d.exists()) throw new Error('questa sfida non c\'è più');
        if ((d.data().g || {}).deck) throw new Error('hai già risposto da un altro dispositivo');
        t.update(ref, o);
      })).then(() => { Object.assign(miei, pezzo); });
    },
    mossa(n, t) { mappa.set(n, t); coda.push({ n, t }); return volo = volo || spedisci().finally(() => { volo = null; }); },
    async mosse() { if (pronte) await entro(pronte, 40000); return new Map(mappa); },
    ascolta(f) {
      this.chiudi();
      stacca.push(F.onSnapshot(ref, d => {
        if (!d.exists() && d.metadata.fromCache) return;   // ancora senza rete: non vuol dire che è stata cancellata
        ora0 = dati(d);
        const v = (ora0[lato] || {}).vivo;
        if (v && v !== vistoVivo) { vistoVivo = v; if (giro) { giro.v = v; conta(); } }
        f({ tipo: 'dati' });
      }, e => console.warn('[stanza]', e)));
      pronte = new Promise(si => stacca.push(F.onSnapshot(F.collection(ref, 'mosse'), { includeMetadataChanges: true }, s => {
        const nuove = [];
        for (const c of s.docChanges()) if (c.type === 'added') {
          const x = c.doc.data(), da = +c.doc.id;
          (x.t || []).forEach((t, i) => { if (!mappa.has(da + i)) { mappa.set(da + i, t); if (x.u !== io) nuove.push([da + i, t]); } });
        }
        nuove.sort((a, b) => a[0] - b[0]).forEach(([n, t]) => f({ tipo: 'mossa', n, t }));
        if (!s.metadata.fromCache) si();
      }, e => console.warn('[stanza]', e))));
      batti(); setTimeout(() => { if (stacca.length) batti(); }, 4000); tB = setInterval(batti, BATTITO);
      document.addEventListener('visibilitychange', torna); addEventListener('online', torna);
    },
    sparito: a => !!(a && a.vivo && st.ora() - a.vivo > SPARITO),      // l'altro non dà più segni di vita
    isolato: () => !navigator.onLine || Date.now() - ultimoOk > SPARITO,   // sono io a essere senza rete
    chiudi() { stacca.forEach(x => x()); stacca = []; ora0 = null; pronte = null; clearInterval(tB); document.removeEventListener('visibilitychange', torna); removeEventListener('online', torna); },
    cancella() { this.chiudi(); svuota(codice).catch(e => console.warn('[stanza]', e)); }
  };
  return st;
}

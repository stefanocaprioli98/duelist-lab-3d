/* ============================================================
   Duelist Lab 3D · STANZA DEL DUELLO A DUE, versione locale
   Dove i due giocatori si scambiano dati e scelte. Questa funziona tra due finestre dello stesso browser: scrive in
   localStorage e l'altra finestra se ne accorge con l'evento «storage». Serve a provare il duello a due senza Firebase.
   La versione online avrà le stesse funzioni, tutte asincrone:
     leggi()        → { h, g }       dati di chi ha creato la sfida (h) e di chi è entrato (g)
     scrivi(pezzo)                   aggiunge campi ai miei dati
     mossa(n, testo)                 la mia scelta numero n
     mosse()        → Map n → testo  tutte le scelte fatte finora
     ascolta(f)                      f({ tipo: 'dati' }) oppure f({ tipo: 'mossa', n, t }) quando scrive l'altro
     ora()                           orologio comune ai due (ms). Online: quello del server, perché i telefoni possono avere ore diverse
     chiudi() / cancella()
   Una chiave per lato e una per scelta: così i due non si sovrascrivono mai a vicenda.
   ============================================================ */
import { PREFIX } from '../config.js';

const BASE = PREFIX + 'stanza-', DURATA = 6 * 3600e3;
const leggiJ = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const chiavi = pre => Object.keys(localStorage).filter(k => k.startsWith(pre));

/* via le stanze lasciate lì da più di 6 ore */
export function pulisci() {
  for (const k of chiavi(BASE)) if (/-h$/.test(k) && !((leggiJ(k) || {}).at > Date.now() - DURATA)) chiavi(k.slice(0, -1)).forEach(x => localStorage.removeItem(x));
}
export function apriStanza(codice, lato) {
  const pre = `${BASE}${codice}-`;
  let mio = null, senti = null;
  return {
    codice, lato,
    ora: () => Date.now(),
    async leggi() { return { h: leggiJ(pre + 'h'), g: leggiJ(pre + 'g') }; },
    async scrivi(pezzo) { mio = Object.assign(mio || leggiJ(pre + lato) || {}, pezzo); localStorage.setItem(pre + lato, JSON.stringify(mio)); },
    async mossa(n, t) { localStorage.setItem(`${pre}m${n}`, t); },
    async mosse() { return new Map(chiavi(pre + 'm').map(k => [+k.slice(pre.length + 1), localStorage.getItem(k)])); },
    ascolta(f) {
      this.chiudi();
      senti = e => {
        if (e.storageArea !== localStorage || !e.key || !e.key.startsWith(pre) || e.newValue == null) return;
        const k = e.key.slice(pre.length);
        f(k[0] === 'm' ? { tipo: 'mossa', n: +k.slice(1), t: e.newValue } : { tipo: 'dati' });
      };
      addEventListener('storage', senti);
    },
    chiudi() { if (senti) removeEventListener('storage', senti); senti = null; },
    cancella() { this.chiudi(); chiavi(pre).forEach(k => localStorage.removeItem(k)); }
  };
}

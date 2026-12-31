/* ============================================================
   Duelist Lab 3D · MOTORE DEL DUELLO (senza grafica)
   Estratto da duel.js di Duelist Lab v141 (commit 2e3c8c3): dati delle carte, regole Edison,
   ciclo del motore, CPU (Facile/Normale/Difficile), Battle Phase passo per passo, replay.
   Il codice delle regole e della CPU è quello originale, senza modifiche: è stata tolta solo la grafica.

   Come si usa da una vista (2D, 3D o nessuna):
   - setUI({...}) collega i "ganci" dell'interfaccia: render, ask, toast, showEnd, …
     Senza vista i ganci non fanno niente e il motore gira lo stesso.
   - Il motore annuncia cosa succede in getDuel().fx (eventi: summon, chain, attack, move, negate,
     target, banner, resolve, …): la vista li consuma in render() e li svuota.
   - readState() dà la fotografia del campo; getDuel().req è la domanda in attesa;
     answer(risposta) risponde e fa ripartire il motore.
   - setFxBusy(t) dice al motore fino a quando (vnow()) le animazioni sono in corso:
     la CPU aspetta che finiscano prima della mossa successiva.
   ============================================================ */
import { NOMI_UFFICIALI } from '../js/nomi-carte.js';
import createCore, { OcgDuelMode, OcgProcessResult, cardMatchesOpcode } from '../engine/index.js';
import { KEY } from '../config.js';
import { COMBOS, CODA_FS, NON_SCARTARE, COMBO_CARDS as CC } from './combo-libro.js';
import { H } from './combo-destiny.js';

/* ---------- ganci dell'interfaccia (li imposta la vista con setUI) ---------- */
const noop = () => {};
export const UI = {
  render: noop,            // ridisegna il campo e consuma getDuel().fx
  ask: noop,               // apre la scelta per la richiesta req (risposta con answer)
  toast: noop,             // messaggio breve
  dismissSheet: noop,      // chiude una finestra aperta
  closeZoom: noop,         // chiude la carta ingrandita
  attesa: noop,            // (on) duello a due: tocca all'altro giocatore
  reteGuasto: noop,        // (testo) duello a due: non si può continuare
  cpuThinking: noop,       // (on) la CPU Difficile sta pensando
  cpuCaption: noop,        // didascalia della mossa della CPU
  drawPrompt: go => setTimeout(go, 0),  // pescata manuale: chiamare go() quando il giocatore pesca
  replayBar: noop, watchEnd: noop, pauseUI: noop, bpUI: noop,
  showEnd: noop,           // (vinto) fine del duello
  speedAnims: noop,        // il replay cambia velocità
  story: noop,             // (messaggio, duello) → cronologia dettagliata, dopo che il messaggio è stato applicato
  sfx: noop,               // (nome) suono
  locEl: () => null,       // (luogo del motore) → elemento della vista, se c'è
  cardRect: () => null,    // (elemento) → rettangolo sullo schermo
  rectOfKey: () => null    // ("giocatore|luogo|zona") → rettangolo sullo schermo
};
export function setUI(hooks) { Object.assign(UI, hooks); }
/* aggiorna la fotografia del campo (D.state, che serve anche alle regole: bersagli, Battle Phase) e ridisegna.
   In Duelist Lab era la prima riga di render(): qui sta nel motore, così funziona anche senza grafica */
function render() {
  if (!D || !E) return;
  if (!D.stash || !D.state) D.state = readState();   // passo della battaglia in pausa: il motore è già avanti, si mostra lo stato di prima
  UI.render();
}
export function setFxBusy(t) { fxBusyUntil = t; }

/* ---------- impostazioni del duello (salvate con il prefisso dl3d-) ---------- */
let settings = (() => { try { return JSON.parse(localStorage.getItem(KEY.settings)) || {}; } catch { return {}; } })();
export function getSettings() { return settings; }
export function setSettings(patch) {
  settings = Object.assign({}, settings, patch);
  const scrivi = () => { try { localStorage.setItem(KEY.settings, JSON.stringify(settings)); return true; } catch { return false; } };
  let ok = scrivi();   // memoria del dispositivo piena: si tolgono i replay più vecchi, le impostazioni restano sempre
  for (let l = ok ? [] : loadReplays(); !ok && l.length; ok = scrivi()) { l = l.slice(0, -1); try { localStorage.setItem(KEY.replays, JSON.stringify(l)); } catch { break; } }
  if (ok) savedEv(KEY.settings);
}
/* avvisa cloud.js (salvataggio nell'account); in Node, nei test, non c'è e non succede niente */
function savedEv(k) { try { globalThis.dispatchEvent && globalThis.dispatchEvent(new CustomEvent('dl3d-save', { detail: k })); } catch {} }


const RAW = 'https://raw.githubusercontent.com/ProjectIgnis';
const CDB_URL = `${RAW}/BabelCDB/master/cards.cdb`;
const STR_URL = `${RAW}/Distribution/master/config/strings.conf`;
const SCRIPT_URL = `${RAW}/CardScripts/master/`;
const SQLJS = new URL('../vendor/sqljs/', import.meta.url).href;   // sql.js 1.10.3 in locale (offline)
const ROOT_SCRIPTS = ['proc_unofficial.lua', 'archetype_setcode_constants.lua', 'card_counter_constants.lua', 'cards_specific_functions.lua', 'chain.lua',
  'constant.lua', 'debug_utility.lua', 'deprecated_functions.lua', 'proc_equip.lua', 'proc_fusion.lua', 'proc_fusion_spell.lua',
  'proc_gemini.lua', 'proc_link.lua', 'proc_maximum.lua', 'proc_normal.lua', 'proc_pendulum.lua', 'proc_persistent.lua',
  'proc_ritual.lua', 'proc_rush.lua', 'proc_skill.lua', 'proc_spirit.lua', 'proc_synchro.lua', 'proc_union.lua',
  'proc_workaround.lua', 'proc_xyz.lua', 'utility.lua'];

// luoghi del motore
const L = { DECK: 1, HAND: 2, MZONE: 4, SZONE: 8, GRAVE: 16, REMOVED: 32, EXTRA: 64, OVERLAY: 128 };
const LOC_NAME = { 1: 'Deck', 2: 'Mano', 4: 'Campo', 8: 'Campo', 16: 'Cimitero', 32: 'Bandita', 64: 'Extra Deck', 128: 'Materiale' };
const PHASE_NAME = { 1: 'Draw Phase', 2: 'Standby Phase', 4: 'Main Phase 1', 8: 'Battle Phase', 16: 'Battle Phase', 32: 'Battle Phase',
  64: 'Battle Phase', 128: 'Battle Phase', 256: 'Main Phase 2', 512: 'End Phase' };
const SELECTS = new Set([10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, 23, 24, 25, 26, 132, 140, 141, 142, 143]);
const QF = 1 | 2 | 8 | 16 | 32 | 256 | 512 | 1024 | 2048 | 65536 | 8388608 | 1048576 | 524288 | 262144; // codice, posizione, tipo, livello, rango, ATK, DEF, ATK/DEF originali, materiali, link, carta pubblica, stato (bit 1 = negata), proprietario
const T = { MONSTER: 0x1, SPELL: 0x2, TRAP: 0x4, NORMAL: 0x10, EFFECT: 0x20, FUSION: 0x40, RITUAL: 0x80, SYNCHRO: 0x2000,
  TOKEN: 0x4000, XYZ: 0x800000, PENDULUM: 0x1000000, LINK: 0x4000000 };
const isExtraType = t => (t & (T.FUSION | T.SYNCHRO | T.XYZ | T.LINK)) !== 0;
/* immagini da YGOPRODeck: per le carte nuove il motore usa un numero provvisorio (pre-release),
   quindi per l'immagine si usa il numero ufficiale della carta del deck */
const imgId = new Map();
/* artwork scelto dal giocatore (Deck Builder → scheda della carta): settings.arts = { codice carta: id dell'immagine }.
   Vale per quella carta ovunque (tavolo, mano, finestre), per tutti e due i giocatori.
   Valori speciali, carte intere messe online dall'automazione (da Yugipedia: YGOPRODeck non le ha):
   'ea' = EXTENDED ART (il disegno esce dal riquadro), in img/ea/; 'st' = STAMP ART (timbro coi kanji, Rarity Collection 5), in img/st/. Per l'illustrazione ritagliata (ologrammi) si usa quella normale */
export const setImg = (code, off) => { if (!imgId.has(+code)) imgId.set(+code, +off); };
const baseImg = code => imgId.get(+code) || +code;
export const VERSIONI = ['ea', 'st'];
/* versione speciale scelta per questa carta: 'ea', 'st' oppure null */
export const versione = code => { const a = settings.arts, v = a && a[baseImg(code)]; return VERSIONI.includes(v) ? v : null; };
export const artPick = code => { const r = baseImg(code), a = settings.arts; return (a && +a[r]) || r; };
const verUrl = code => new URL(`../img/${versione(code)}/${baseImg(code)}.webp?v=2`, import.meta.url).href;
const imgS = code => versione(code) ? verUrl(code) : `https://images.ygoprodeck.com/images/cards_small/${artPick(code)}.jpg`;
const imgL = code => versione(code) ? verUrl(code) : `https://images.ygoprodeck.com/images/cards/${artPick(code)}.jpg`;
const imgArt = code => `https://images.ygoprodeck.com/images/cards_cropped/${artPick(code)}.jpg`;

/* ---------- dati (caricati una volta) ---------- */
let E = null;            // { core, db, stCard, sys, dbs… }
const cardCache = new Map();
const scripts = new Map();

function loadSqlJs() {
  if (typeof initSqlJs === 'function') return Promise.resolve();
  if (typeof document === 'undefined') {     // dentro il Worker: si carica il file e lo si esegue nello spazio globale
    return fetchOk(SQLJS + 'sql-wasm.js').then(code => { (0, eval)(code + '\n;self.initSqlJs = initSqlJs;'); });
  }
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = SQLJS + 'sql-wasm.js';
    s.onload = res; s.onerror = () => rej(new Error('sql.js non caricato'));
    document.head.appendChild(s);
  });
}
async function fetchOk(url, as = 'text') {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url.split('/').pop()}`);
  return as === 'buf' ? r.arrayBuffer() : r.text();
}

async function loadData(progress) {
  if (E) return E;
  progress('Avvio il motore delle regole…');
  const corePromise = createCore({ sync: true });
  const strP = fetchOk(STR_URL).catch(() => '');
  progress('Scarico il database delle carte (8 MB, solo la prima volta)…');
  const [core, , buf, strText] = await Promise.all([corePromise, loadSqlJs(), fetchOk(CDB_URL, 'buf'), strP]);
  const SQL = await initSqlJs({ locateFile: f => SQLJS + f });
  const db = new SQL.Database(new Uint8Array(buf));
  const strCols = Array.from({ length: 16 }, (_, i) => `t.str${i + 1}`).join(', ');
  const stCard = db.prepare(`SELECT d.id, d.alias, d.type, d.atk, d.def, d.level, d.race, d.attribute,
    d.setcode & 65535 AS s0, (d.setcode >> 16) & 65535 AS s1, (d.setcode >> 32) & 65535 AS s2, (d.setcode >> 48) & 65535 AS s3,
    t.name, t.desc, ${strCols} FROM datas d JOIN texts t ON t.id = d.id WHERE d.id = ?`);
  const sys = new Map();
  for (const line of strText.split('\n')) {
    const m = line.match(/^!system (\d+) (.*)$/);
    if (m) sys.set(+m[1], m[2].trim());
  }
  const prep = d => ({
    db: d,
    stCard: d.prepare(`SELECT d.id, d.alias, d.type, d.atk, d.def, d.level, d.race, d.attribute,
      d.setcode & 65535 AS s0, (d.setcode >> 16) & 65535 AS s1, (d.setcode >> 32) & 65535 AS s2, (d.setcode >> 48) & 65535 AS s3,
      t.name, t.desc, ${strCols} FROM datas d JOIN texts t ON t.id = d.id WHERE d.id = ?`),
    stName: d.prepare(`SELECT d.id FROM datas d JOIN texts t ON t.id = d.id WHERE lower(t.name) = lower(?) ORDER BY d.alias = 0 DESC LIMIT 1`)
  });
  const dbs = [prep(db)];
  const bufs = [buf];
  progress('Controllo le carte appena uscite…');
  const extras = await extraDbNames();
  for (const b of await Promise.all(extras.map(n => fetchOk(`${RAW}/BabelCDB/master/${n}`, 'buf').catch(() => null)))) {
    if (b) { try { dbs.push(prep(new SQL.Database(new Uint8Array(b)))); bufs.push(b); } catch {} }
  }
  E = { core: edisonCore(core), db, stCard, sys, dbs, SQL, prep, bufs };
  return E;
}
/* carte non ufficiali (versioni pre-errata): il loro database si scarica solo se un deck le usa */
async function loadUnofficial(progress) {
  if (E.unofficial) return;
  progress('Scarico le versioni originali (pre-errata) delle carte…');
  const b = await fetchOk(`${RAW}/BabelCDB/master/cards-unofficial.cdb`, 'buf');
  E.dbs.push(E.prep(new E.SQL.Database(new Uint8Array(b))));
  E.bufs.push(b);
  E.unofficial = true;
  cardCache.clear();
}

/* elenco dei database delle carte nuove (pre-release e release): li cambia Project Ignis a ogni set */
const EXTRA_DBS = ['release-betb.cdb', 'release-dbgv.cdb', 'prerelease-27pp.cdb', 'prerelease-betb-en.cdb', 'prerelease-imph-en.cdb',
  'prerelease-imph.cdb', 'prerelease-mvb1.cdb', 'prerelease-others.cdb', 'prerelease-paso.cdb', 'prerelease-rv02.cdb', 'prerelease-yac1.cdb'];
async function extraDbNames() {
  try {
    const r = await fetch('https://api.github.com/repos/ProjectIgnis/BabelCDB/contents/');
    if (!r.ok) throw new Error();
    const list = (await r.json()).map(x => x.name).filter(n => /^(pre)?release-.*\.cdb$/.test(n) && !/rush/.test(n));
    if (list.length) { try { localStorage.setItem(KEY.duelDbs, JSON.stringify(list)); } catch {} }
    return list.length ? list : EXTRA_DBS;
  } catch {
    // offline: l'elenco dell'ultima volta (quei file sono già salvati sul dispositivo)
    try { const l = JSON.parse(localStorage.getItem(KEY.duelDbs) || 'null'); if (Array.isArray(l) && l.length) return l; } catch {}
    return EXTRA_DBS;
  }
}
/* id del motore per una carta cercata per nome (per le carte nuove che hanno un numero provvisorio) */
function idByName(name) {
  if (!name) return 0;
  for (const x of E.dbs) {
    x.stName.bind([name]);
    const id = x.stName.step() ? x.stName.get()[0] : 0;
    x.stName.reset();
    if (id) return id;
  }
  return 0;
}
const needsOriginals = (x, rules, rv) => !!(x.versions && Object.keys(x.versions).length)
  || x.cards.some(c => c > 511000000 && c < 512000000 || VERSIONI_ED.has(+c) || (rules === 'edison' && edOrig(c, rv)));
/* converte i codici del deck in quelli del motore; restituisce anche i nomi delle carte non trovate */
function resolveDeck(deck, rules, rv) {
  const missing = [], map = new Map();
  const versions = deck.versions || {};
  const conv = code => {
    // versione scelta nel deck (per esempio l'effetto originale, pre-errata)
    // Dalle regole versione 14 decide solo il formato: Edison = effetto di allora, Modern = effetto di oggi (deciso con l'utente)
    const ver = rv >= 14 ? (rules === 'edison' ? edOrig(code, rv) : DI_OGGI[code]) : +versions[code] || (rules === 'edison' && edOrig(code, rv));
    if (ver && info(ver)) { imgId.set(ver, +code); return ver; }
    if (map.has(code)) return map.get(code);
    let out = code;
    if (!info(code)) {
      const names = [].concat((deck.names && deck.names[code]) || []);
      out = 0;
      if (!names.length) { const u = NOMI_UFFICIALI.find(x => x[2] === +code); if (u) names.push(u[1]); }   // file .ydk: solo numeri
      for (const n of names) { const id = idByName(n); if (id) { imgId.set(+id, +code); out = id; break; } }
      // illustrazione alternativa che il database non conosce (codice della carta +1, +2…): si usa la carta base
      if (!out) out = [1, 2, 3, 4, 5].map(k => code - k).find(c => { const ci = info(c); return ci && !ci.data.alias; }) || 0;
      if (!out) { missing.push(names[0] || `#${code}`); out = code; }
    }
    map.set(code, out);
    return out;
  };
  const cards = deck.cards.map(conv);
  const hand = (deck.hand || []).map(conv);
  // Modalità Sperimentale: carte già sul campo e nel Cimitero
  let board = null;
  if (deck.board) {
    const b = deck.board, z = x => (x && x.id ? { id: conv(+x.id), pos: x.pos, np: !!x.np } : null);
    const gid = x => +(x && typeof x === 'object' ? x.id : x);
    board = { lp: b.lp, mz: (b.mz || []).map(z), sz: (b.sz || []).map(z), fz: z(b.fz), gy: (b.gy || []).map(x => conv(gid(x))),
      // rivincita e replay ripartono da una situazione già letta: gyNp c'è già
      gyNp: b.gyNp || (b.gy || []).filter(x => x && typeof x === 'object' && x.np).map(x => conv(gid(x))), rem: (b.rem || []).map(z) };
  }
  return { cards, missing: [...new Set(missing)], hand, board };
}

/* dati di una carta dal database (con nome, testo e stringhe degli effetti) */
function info(code) {
  code = +code;
  if (!code) return null;
  if (cardCache.has(code)) return cardCache.get(code);
  let v = null;
  for (const x of E.dbs || [{ stCard: E.stCard }]) {
  const st = x.stCard;
  st.bind([code]);
  if (st.step()) {
    const r = st.getAsObject();
    const isLink = (r.type & T.LINK) !== 0;
    v = {
      data: {
        code: r.id, alias: r.alias, setcodes: [r.s0, r.s1, r.s2, r.s3].filter(Boolean),
        type: r.type, level: r.level & 0xff, attribute: r.attribute, race: BigInt(r.race),
        attack: r.atk, defense: isLink ? 0 : r.def, lscale: (r.level >>> 24) & 0xff, rscale: (r.level >>> 16) & 0xff,
        link_marker: isLink ? r.def : 0
      },
      name: r.name, desc: r.desc || '',
      strs: Array.from({ length: 16 }, (_, i) => r[`str${i + 1}`] || '')
    };
  }
  st.reset();
  if (v) break;
  }
  cardCache.set(code, v);
  return v;
}
const UFFICIALI = new Map(NOMI_UFFICIALI.map(x => [x[0], x[1]]));   // nome ufficiale dove il database ha ancora quello provvisorio
const nameOf = code => (UFFICIALI.get(+code) || (info(code) || {}).name || 'Carta coperta').replace(/ \(Pre-Errata\)$/i, '');
const needsScript = c => !(c.data.type & T.TOKEN) && !((c.data.type & T.NORMAL) && !(c.data.type & T.PENDULUM));

/* testo di una descrizione del motore: stringa di sistema o stringa dell'effetto di una carta */
/* traduzione italiana delle domande e dei suggerimenti più frequenti del motore */
const SYS_IT = {
  1: "Evocazione Normale", 2: "Evocazione Speciale", 3: "Evocazione di Scoperta", 7: "Attiva",
  10: "Rimuovi i segnalini", 11: "Paga LP", 12: "Stacca i materiali",
  30: "Si è verificato un replay: continuare l'attacco?", 31: "Attaccare direttamente?", 32: "Condurre un'altra Battle Phase?",
  64: "Gemini", 65: "Usa l'effetto", 66: "Lasciala rivelata",
  90: "Evocazione Normale senza Tributi?", 91: "Usare l'Evocazione Normale aggiuntiva?", 92: "Usare un mostro dell'avversario?",
  93: "Continuare a scegliere i materiali?", 94: "Attivare ora l'effetto di questa carta?", 95: "Usare l'effetto di «%ls»?",
  96: "Usare l'effetto di «%ls» per evitare la distruzione?", 97: "Mettere «%ls» nella Zona Magie & Trappole?", 98: "Applicare un effetto che sostituisce il costo?",
  200: "Usare l'effetto di «%ls» da [%ls]?", 202: "Controllare il terreno?", 203: "Attivare una carta o un effetto?",
  205: "Scegli l'ordine (dall'alto verso il basso)", 206: "Scegli l'ordine degli anelli della catena", 210: "Continuare a selezionare carte?",
  218: "Pagare LP con l'effetto di «%ls» invece?", 219: "Staccare materiali Xyz con l'effetto di «%ls» invece?",
  221: "Attivare l'effetto innescato di «%ls» da [%ls]?", 222: "Attivare un effetto innescato?",
  500: "Scegli i Tributi", 501: "Scegli le carte da scartare", 502: "Scegli le carte da distruggere", 503: "Scegli le carte da bandire",
  504: "Scegli le carte da mandare al Cimitero", 505: "Scegli le carte da far tornare in mano", 506: "Scegli le carte da aggiungere alla mano",
  507: "Scegli le carte da rimettere nel Deck", 508: "Scegli la carta da Evocare Normalmente", 509: "Scegli le carte da Evocare Specialmente",
  510: "Scegli le carte da posizionare", 511: "Scegli i materiali da Fusione", 512: "Scegli i materiali Synchro", 513: "Scegli i materiali Xyz",
  514: "Scegli carte scoperte", 515: "Scegli carte coperte", 516: "Scegli mostri in Posizione di Attacco", 517: "Scegli mostri in Posizione di Difesa",
  518: "Scegli la carta da equipaggiare", 519: "Scegli i materiali Xyz da staccare", 520: "Scegli i mostri di cui prendere il controllo",
  521: "Scegli le carte da sostituire", 526: "Scegli le carte da rivelare", 527: "Scegli le carte da mettere sul terreno",
  528: "Scegli il mostro di cui cambiare posizione", 529: "Scegli una tua carta", 530: "Scegli una carta dell'avversario",
  531: "Scegli i mostri per l'Evocazione tramite Tributo", 532: "Scegli il mostro da cui staccare materiali Xyz", 533: "Scegli i materiali Link",
  534: "Scegli le carte da tenere sul terreno", 549: "Scegli il bersaglio dell'attacco", 550: "Scegli l'effetto da attivare",
  551: "Scegli i bersagli dell'effetto", 552: "Scegli testa o croce", 553: "Scegli il risultato del dado", 554: "Dichiara un tipo di carta",
  555: "Scegli un'opzione", 556: "Scegli l'effetto da applicare", 560: "Scegli", 561: "Scegli la posizione", 562: "Dichiara un Attributo",
  563: "Dichiara un Tipo", 564: "Dichiara il nome di una carta", 565: "Dichiara un numero", 566: "Scegli l'effetto da attivare",
  567: "Dichiara un Livello/Rango", 568: "Scegli la carta da risolvere", 569: "Scegli la zona dove mettere «%ls»",
  570: "Scegli le zone da rendere inutilizzabili", 571: "Scegli la zona in cui spostare la carta", 572: "Scegli le carte su cui mettere un segnalino",
  573: "Aggiungi le carte alla mano", 574: "Manda le carte al Cimitero", 575: "Scegli le carte da annullare",
  576: "Scegli le carte a cui cambiare ATK/DEF", 577: "Scegli le carte a cui applicare l'effetto", 578: "Scegli le carte da collegare come materiale",
  579: "Scegli le carte da far tornare al Cimitero"
};
const LOC_IT = { 1: 'Deck', 2: 'mano', 4: 'Zona Mostri', 8: 'Zona Magie & Trappole', 16: 'Cimitero', 32: 'bandite', 64: 'Extra Deck', 128: 'materiali Xyz', 256: 'Zona Magia Terreno', 512: 'Zona Pendulum' };

/* testo di una descrizione del motore: stringa di sistema (in italiano se possibile) o stringa dell'effetto di una carta.
   I segnaposto %ls diventano, nell'ordine, il nome della carta e il luogo. */
function descText(desc, code, loc) {
  const d = BigInt(desc || 0);
  let s = '';
  if (d === 0n) s = '';
  else if (d < 10000n) s = SYS_IT[Number(d)] || E.sys.get(Number(d)) || '';
  else {
    const c = info(Number(d >> 20n));
    s = (c && c.strs[Number(d & 0xfffffn)]) || (c ? c.name : '');
  }
  if (code) s = s.replace('%ls', nameOf(code));
  if (loc) s = s.replace('%ls', LOC_IT[loc & 0x3ff] || '');
  return s.replace(/\s*\[%ls\]|%ls/g, '').replace(/%d/g, '');
}

async function fetchScripts(list) {
  const todo = [...list].filter(n => !scripts.has(n));
  let i = 0;
  const worker = async () => {
    while (i < todo.length) {
      const n = todo[i++];
      const isCard = /^c\d+\.lua$/.test(n);
      const dirs = !isCard ? ['', 'unofficial/'] : +n.slice(1, -4) >= 100000000 ? ['pre-release/', 'official/', 'pre-errata/'] : ['official/', 'pre-release/', 'pre-errata/'];
      let txt = null;
      for (const d of dirs) { try { txt = await fetchOk(SCRIPT_URL + d + n); break; } catch {} }
      scripts.set(n, txt);
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
}

async function prepareScripts(codes) {
  const need = new Set(ROOT_SCRIPTS);
  const add = code => { const c = info(code); if (c && needsScript(c)) need.add(`c${c.data.code}.lua`); return c; };
  for (const code of codes) { const c = add(code); if (c && c.data.alias) add(c.data.alias); }
  await fetchScripts(need);
  // carte e script citati dagli script dei deck (token, carte evocate da effetti, ecc.)
  const more = new Set();
  for (const [n, txt] of scripts) {
    if (!txt || !/^c\d+\.lua$/.test(n)) continue;
    for (const m of txt.matchAll(/LoadScript\("([^"]+)"\)/g)) more.add(m[1].replace(/^.*[\\/]/, ''));
    for (const m of txt.matchAll(/\b(\d{5,9})\b/g)) {
      const c = info(+m[1]);
      if (c && needsScript(c)) more.add(`c${c.data.code}.lua`);
    }
  }
  await fetchScripts(more);
}

/* ---------- stato del duello ---------- */
let D = null;

/* orologio del duello: a 1x coincide col tempo reale; nel replay (0,5x…2x) rallenta o accelera tutto insieme:
   animazioni, pause tra le mosse, fasce delle fasi, conteggi dei LP */
let TS = 1, vBase = 0, pBase = 0;
const vnow = () => vBase + (performance.now() - pBase) / TS;
function setTimeScale(speed) {
  const v = vnow();
  pBase = performance.now(); vBase = v;
  TS = 1 / speed;
  UI.speedAnims();
}
const later = (fn, ms = 0) => setTimeout(TS === 1 ? fn : () => { fn(); UI.speedAnims(); }, (+ms || 0) * TS);

const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const r64 = () => (BigInt(Math.floor(Math.random() * 2 ** 32)) << 32n | BigInt(Math.floor(Math.random() * 2 ** 32))) || 1n;
const who = p => p === D.me ? 'Tu' : 'Avversario';

/* ============================================================
   REGOLE EDISON (aprile 2010)
   cfg.rv = versione delle regole con cui è stato giocato un duello: i replay vecchi si rigiocano con le loro.
   Fonti: regolamento Konami 7.0, documenti ufficiali dei ruling 2009-2010, edisonformat.com, edisonformat.net.
   ============================================================ */
const RULES_V = 14;
const ED = {
  MARK: 1n << 50n,               // bit che il motore ignora: serve solo a ritrovare gli interruttori in memoria
  ZERO_ATK: 0x10000000n,         // due mostri con 0 ATK in Attacco si distruggono a vicenda
  REPOS: 0x80000000n,            // posso cambiare posizione a un mostro che questo turno ha evocato l'avversario
  FIRST_TRIGGER: 0x200000000n,   // catene: chi si è innescato prima va prima (Sangan, poi Caius)
  ANY_PLACE: 0x20n,              // un effetto innescato si attiva anche se la carta ha cambiato posto
  IGN_ANYWHERE: 0x400000000n     // priorità Ignizione anche dal Cimitero (Plaguespreader, Malicious)
};
const edisonFlags = rv => rv >= 3 ? OcgDuelMode.MODE_MR1 | ED.MARK | ED.ZERO_ATK | ED.REPOS | ED.FIRST_TRIGGER | ED.ANY_PLACE | ED.IGN_ANYWHERE
  : rv >= 2 ? OcgDuelMode.MODE_MR1 : OcgDuelMode.MODE_MR1 & ~0x100n;

/* Damage Step del 2010: dal timing 4 in poi una sola catena per timing, e il 5 (danno) separato dal 6 (FLIP e "dopo il calcolo").
   Il motore ha gli interruttori per farlo, ma accesi per tutto il duello chiuderebbero le finestre dei timing 1-3:
   qui si accendono solo dopo il timing 3 e si spengono a fine Damage Step. Dipende solo dai messaggi, quindi i replay tornano uguali. */
const ED_LATE = 0x8 | 0x40000000;
const edSwitch = new WeakMap();
let edWhere = null;
function findSwitch(core, h, flags) {
  try {
    const sym = Object.getOwnPropertySymbols(h)[0], at = h[sym].handle >>> 2;
    const U = new Uint32Array(core[Symbol.for('OcgCoreInternal')].module.HEAPU8.buffer);
    const lo = Number(flags & 0xffffffffn), hi = Number(flags >> 32n);
    const ok = (i, o) => { const q = U[at + i]; return q && !(q & 3) && (q >>> 2) + o + 1 < U.length && U[(q >>> 2) + o] === lo && U[(q >>> 2) + o + 1] === hi; };
    if (edWhere && ok(...edWhere)) return (U[at + edWhere[0]] >>> 2) + edWhere[1];
    for (let i = 0; i < 400; i++) for (let o = 0; o < 4000; o++) if (ok(i, o)) { edWhere = [i, o]; return (U[at + i] >>> 2) + o; }
  } catch (e) { console.warn('regole Edison:', e); }
  console.warn('regole Edison: interruttori del Damage Step non trovati, i timing 5 e 6 restano uniti');
  return 0;
}
/* Early Trigger (regole versione 11, edisonformat.net): tra gli effetti obbligatori va prima quello che si e' innescato prima, anche se e'
   dell'avversario; a parita' di momento, prima il giocatore di turno. Il motore lo fa solo tra gli effetti dello stesso giocatore: mentre compone
   la catena EDISON_LUA11 ci avvisa e qui scegliamo di chi e' la prossima voce. Posizioni in parole da 4 byte, valide per il motore in engine/,
   contate dagli interruttori del duello: elenco degli effetti in attesa (new_fchain_s) e giocatore che sta scegliendo (current_player). */
const ET_LIST = -197, ET_CUR = 30, ET_CODE = 33, ET_REASON = 32, ET_PLAYER = 38, ET_ID = 48;
const ET_MOVE = c => c >= 1010 && c <= 1030;   // spostamenti: distrutto, mandato al Cimitero, lasciato il Terreno…
function earlyTrigger(U, at, turn) {
  const list = at + ET_LIST, head = list << 2, size = U[list + 2], nodes = [];
  if ((U[at + ET_CUR] & 0xff) > 1 || !size || size > 64) return;
  for (let q = U[list + 1]; q !== head; q = U[(q >>> 2) + 1]) {
    const i = q >>> 2, p = U[i + ET_PLAYER] >>> 8 & 0xff;
    if (!q || q & 3 || i >= U.length || p > 1 || nodes.length >= size) return;
    nodes.push({ p, id: U[i + ET_ID], code: U[i + ET_CODE], why: U[i + ET_REASON] });
  }
  if (nodes.length !== size) return;
  const a = nodes.reduce((x, y) => y.id < x.id ? y : x);
  // lo stesso spostamento lancia piu' eventi di fila (lascia il Terreno, va nel Cimitero…): contano come un momento solo
  const same = b => b.id === a.id || ET_MOVE(a.code) && ET_MOVE(b.code) && a.why === b.why && b.id - a.id <= 8;
  U[at + ET_CUR] = U[at + ET_CUR] & ~0xff | (nodes.some(b => b.p === turn && same(b)) ? turn : 1 - turn);
}
function edisonCore(core) {
  const U = () => new Uint32Array(core[Symbol.for('OcgCoreInternal')].module.HEAPU8.buffer);
  return Object.assign({}, core, {
    createDuel(o) {
      const h = core.createDuel(Object.assign({}, o, { errorHandler: (type, text) => {
        if (!String(text).startsWith('DL3D_ET|')) return o.errorHandler(type, text);
        const at = edSwitch.get(h);
        if (at) earlyTrigger(U(), at, +String(text).slice(8));
      } }));
      if (h && o.flags & ED.MARK) { const at = findSwitch(core, h, o.flags); if (at) edSwitch.set(h, at); }
      return h;
    },
    duelGetMessage(h) {
      const msgs = [...core.duelGetMessage(h)], at = edSwitch.get(h);
      if (at) for (const m of msgs) {
        if (m.type === 2 && m.hint_type === 1 && Number(m.hint) === 41) U()[at] |= ED_LATE;
        else if (m.type === 114 || m.type === 113 || m.type === 41) U()[at] &= ~ED_LATE;
      }
      return msgs;
    }
  });
}

/* regole che il motore non ha come interruttore, scritte nel suo linguaggio (Lua) */
const EDISON_LUA = `
-- non si può pagare un costo che porta i Life Points a 0
local check_lp=Duel.CheckLPCost
Duel.CheckLPCost=function(tp,val,...)
	if not check_lp(tp,val,...) then return false end
	return val<=0 or check_lp(tp,val+1,...)
end
-- effetti obbligatori di una fase (Lightsworn, Spirit): se viene negata l'ATTIVAZIONE si attivano di nuovo
local e1=Effect.GlobalEffect()
e1:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
e1:SetCode(EVENT_CHAIN_NEGATED)
e1:SetOperation(function(e,tp,eg,ep,ev,re,r,rp)
	if not (re and re:IsHasType(EFFECT_TYPE_TRIGGER_F) and (re:GetCode()&0xfffff000)==EVENT_PHASE) then return end
	local left,max,code,flag=re:GetCountLimit()
	if not max or max==0 then return end
	if code==0 and flag==0 then re:SetCountLimit(max) else re:RestoreCountLimit(rp) end
end)
Duel.RegisterEffect(e1,0)
-- scarto di fine turno: e' l'ultima azione. Restano solo effetti obbligatori, Trappole Contro ed effetti che negano
local function closed(e,re,tp)
	if re:IsHasType(EFFECT_TYPE_TRIGGER_F+EFFECT_TYPE_QUICK_F) then return false end
	if re:IsHasType(EFFECT_TYPE_ACTIVATE) and re:IsActiveType(TYPE_COUNTER) then return false end
	return not (Duel.GetCurrentChain()>0 and re:IsHasCategory(CATEGORY_NEGATE+CATEGORY_DISABLE))
end
for _,code in ipairs({EVENT_TO_GRAVE,EVENT_REMOVE}) do
	local e2=Effect.GlobalEffect()
	e2:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
	e2:SetCode(code)
	e2:SetOperation(function(e,tp,eg,ep,ev,re,r,rp)
		if Duel.GetCurrentPhase()~=PHASE_END or not eg:IsExists(function(c) return c:IsReason(REASON_ADJUST) and c:IsReason(REASON_DISCARD) end,1,nil) then return end
		local e3=Effect.GlobalEffect()
		e3:SetType(EFFECT_TYPE_FIELD)
		e3:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
		e3:SetCode(EFFECT_CANNOT_ACTIVATE)
		e3:SetTargetRange(1,1)
		e3:SetValue(closed)
		e3:SetReset(RESET_PHASE+PHASE_END)
		Duel.RegisterEffect(e3,0)
	end)
	Duel.RegisterEffect(e2,0)
end
`;

const EDISON_LUA12 = `
-- Evocazioni eseguite da un effetto (Ultimate Offering, Mausoleum of the Emperor, Urgent Tuning, Gemini Summoner, Cry Havoc!):
-- Solemn Judgment, Thunder King Rai-Oh e simili non possono annullarle. Si puo' ancora annullare l'attivazione della carta
local protetti={}
local function proteggi(c,code)
	local e1=Effect.CreateEffect(c)
	e1:SetType(EFFECT_TYPE_SINGLE)
	e1:SetProperty(EFFECT_FLAG_CANNOT_DISABLE+EFFECT_FLAG_IGNORE_IMMUNE+EFFECT_FLAG_UNCOPYABLE+EFFECT_FLAG_SET_AVAILABLE)
	e1:SetCode(code)
	e1:SetReset(RESET_EVENT|(RESETS_STANDARD&~RESET_TOFIELD)|RESET_PHASE|PHASE_END)
	c:RegisterEffect(e1,true)
	table.insert(protetti,e1)
end
for nome,code in pairs({Summon=EFFECT_CANNOT_DISABLE_SUMMON,SynchroSummon=EFFECT_CANNOT_DISABLE_SPSUMMON}) do
	local evoca=Duel[nome]
	Duel[nome]=function(tp,c,...)
		if Duel.GetCurrentChain()>0 and type(c)=="Card" then proteggi(c,code) end
		return evoca(tp,c,...)
	end
end
-- a evocazione riuscita la protezione finisce: le prossime si annullano come sempre
for _,code in ipairs({EVENT_SUMMON_SUCCESS,EVENT_SPSUMMON_SUCCESS}) do
	local e2=Effect.GlobalEffect()
	e2:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
	e2:SetCode(code)
	e2:SetOperation(function()
		for _,e in ipairs(protetti) do e:Reset() end
		protetti={}
	end)
	Duel.RegisterEffect(e2,0)
end
`;

const EDISON_LUA11 = `
-- Early Trigger: avvisa l'app ogni volta che il motore controlla un effetto obbligatorio (non vieta nulla), vedi earlyTrigger
local e1=Effect.GlobalEffect()
e1:SetType(EFFECT_TYPE_FIELD)
e1:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
e1:SetCode(EFFECT_CANNOT_ACTIVATE)
e1:SetTargetRange(1,1)
e1:SetValue(function(e,re,tp)
	if re:IsHasType(EFFECT_TYPE_TRIGGER_F) then Debug.Message('DL3D_ET|'..Duel.GetTurnPlayer()) end
	return false
end)
Duel.RegisterEffect(e1,0)
`;

const EDISON_LUA4 = `
-- un mostro puo' avere una sola Union alla volta; staccandosi torna in Attacco.
-- Solo queste sei salvano il mostro anche dagli effetti, le altre solo dalla battaglia
local full={[67159705]=true, [31768112]=true, [23265594]=true, [65685470]=true, [42940404]=true, [78349103]=true}
local add_union=Auxiliary.AddUnionProcedure
Auxiliary.AddUnionProcedure=function(c,f)
	return add_union(c,f,true,not full[c:GetOriginalCode()])
end
-- se un effetto distrugge insieme il mostro e la Union, la Union non puo' salvarlo
local doomed=nil
local destroy=Duel.Destroy
Duel.Destroy=function(g,...)
	local prev=doomed
	doomed=g
	local ct=destroy(g,...)
	doomed=prev
	return ct
end
local replace=Auxiliary.UnionReplace
Auxiliary.UnionReplace=function(...)
	local f=replace(...)
	return function(e,re,r,rp)
		if (r&REASON_EFFECT)~=0 and type(doomed)=="Group" and doomed:IsContains(e:GetHandler()) then return false end
		return f(e,re,r,rp)
	end
end
-- Soul Exchange vale anche per le Evocazioni Rituali (solo mostri scoperti)
local ritual=Duel.GetRitualMaterial
Duel.GetRitualMaterial=function(tp,...)
	local g=ritual(tp,...)
	g:Merge(Duel.GetMatchingGroup(function(c) return c:IsFaceup() and c:GetFlagEffectLabel(68005187)==tp and c:HasLevel() and c:IsReleasable() end,tp,0,LOCATION_MZONE,nil))
	return g
end
`;

/* carte il cui script segue la regola di oggi. Honest e Kalut nel 2010 si potevano usare prima del calcolo dei danni E durante il calcolo */
const inCalc = t => t.replace('phase~=PHASE_DAMAGE or', '(phase~=PHASE_DAMAGE and phase~=PHASE_DAMAGE_CAL) or')
  .replace('SetProperty(EFFECT_FLAG_DAMAGE_STEP)', 'SetProperty(EFFECT_FLAG_DAMAGE_STEP+EFFECT_FLAG_DAMAGE_CAL)')
  .replace('SetHintTiming(TIMING_DAMAGE_STEP)', 'SetHintTiming(TIMING_DAMAGE_STEP+TIMING_DAMAGE_CAL)');
const ED_SOUL = 68005187;
const EDISON_SCRIPT = {
  'c37742478.lua': inCalc, 'c85215458.lua': inCalc,
  // limiti per turno aggiunti dalle errata
  'c88264978.lua': t => t.replace(/^.*SetCountLimit\(1,id,EFFECT_COUNT_CODE_OATH\).*$/m, '').replace('SetCountLimit(1,{id,1})', 'SetCountLimit(1)'),   // Red-Eyes Darkness Metal Dragon
  'c41006930.lua': t => t.replace('SetCountLimit(1,id)', 'SetCountLimit(1)'),        // Strike Ninja
  'c12538374.lua': t => t.replace(/^\s*e1:SetCountLimit\(1\).*$/m, ''),              // Treeborn Frog
  'c76263644.lua': t => t.replace(/^\s*e3:SetCountLimit\(1\).*$/m, '')               // Destiny End Dragoon
};
/* effetto del timing 5 (subito dopo il calcolo dei danni, in una catena prima dei FLIP): lo script di oggi lo mette al timing 6 */
const afterCalc = (t, cond) => t.replace('e1:SetCode(EVENT_BATTLED)', 'e1:SetProperty(EFFECT_FLAG_DAMAGE_STEP)\n\te1:SetCode(EVENT_CUSTOM+id)')
  .replace(`e1:SetCondition(${cond})`, '').replace('c:RegisterEffect(e1)', `c:RegisterEffect(e1)
	local e0=Effect.CreateEffect(c)
	e0:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
	e0:SetProperty(EFFECT_FLAG_CANNOT_DISABLE)
	e0:SetCode(EVENT_ADJUST)
	e0:SetRange(LOCATION_MZONE)
	e0:SetCondition(function(e,...)
		return Duel.GetCurrentPhase()==PHASE_DAMAGE and Duel.IsDamageCalculated() and e:GetHandler():GetFlagEffect(id+900000000)==0 and ${cond}(e,...)
	end)
	e0:SetOperation(function(e,tp)
		local rc=e:GetHandler()
		rc:RegisterFlagEffect(id+900000000,RESET_EVENT|RESETS_STANDARD|RESET_PHASE|PHASE_DAMAGE,0,1)
		Duel.RaiseSingleEvent(rc,EVENT_CUSTOM+id,e,0,tp,tp,0)
	end)
	c:RegisterEffect(e0)`);
const onField = (t, rv) => rv < 6 ? t : t.replace(/if chk==0 then(\s+)return (Duel\.GetAttackTarget\(\)~=nil|[^\n]+\n[^\n]+)/, 'if chk==0 then$1return e:GetHandler():IsLocation(LOCATION_MZONE) and ($2)');
/* carte controllate una per una sui testi e sui ruling del 2010 (dalle regole versione 4) */
const EDISON_V4 = {
  // Soul Exchange: POSSO offrire il mostro avversario, non sono obbligato; vale anche se viene coperto
  // Per le Evocazioni per Tributo: ogni carta in mano riceve "puoi offrire anche i mostri scelti da Soul Exchange", cosi' due copie si sommano.
  // (regole versione 4: un solo mostro avversario per evocazione, resta per rivedere i replay della v135)
  'c68005187.lua': (t, rv) => t.replace(/e1:SetCode\(EFFECT_EXTRA_RELEASE\)\s*e1:SetReset\(RESETS_STANDARD_PHASE_END\)\s*tc:RegisterEffect\(e1\)/,
    `e1:SetCode(EFFECT_EXTRA_RELEASE_NONSUM)
		e1:SetValue(1)
		e1:SetReset(RESETS_STANDARD_PHASE_END&~RESET_TURN_SET)
		tc:RegisterEffect(e1)
		tc:RegisterFlagEffect(${ED_SOUL},RESETS_STANDARD_PHASE_END&~RESET_TURN_SET,0,1,tp)
` + (rv >= 5 ? `		if Duel.GetFlagEffect(tp,${ED_SOUL})>0 then return end
		Duel.RegisterFlagEffect(tp,${ED_SOUL},RESET_PHASE|PHASE_END,0,1)
		local e2=Effect.CreateEffect(e:GetHandler())
		e2:SetType(EFFECT_TYPE_SINGLE)
		e2:SetCode(EFFECT_ADD_EXTRA_TRIBUTE)
		e2:SetTargetRange(0,LOCATION_MZONE)
		e2:SetTarget(function(te,c) return c:GetFlagEffectLabel(${ED_SOUL})==tp end)
		e2:SetValue(POS_FACEUP|POS_FACEDOWN)
		local e3=Effect.CreateEffect(e:GetHandler())
		e3:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_GRANT)
		e3:SetTargetRange(LOCATION_HAND,0)
		e3:SetTarget(function(te,c) return c:IsMonster() end)
		e3:SetLabelObject(e2)
		e3:SetReset(RESET_PHASE|PHASE_END)
		Duel.RegisterEffect(e3,tp)` : `		local e2=e1:Clone()
		e2:SetCode(EFFECT_EXTRA_RELEASE_SUM)
		tc:RegisterEffect(e2)`)),
  // Red Dragon Archfiend distrugge i mostri in Difesa subito dopo il calcolo dei danni, prima che si attivino i FLIP; Marshmallon agisce nello stesso momento
  'c70902743.lua': (t, rv) => rv < 6 ? t : afterCalc(t, 's.condition1'),
  'c31305911.lua': (t, rv) => rv < 6 ? t : afterCalc(t, 's.condition'),
  // D.D. Warrior Lady, D.D. Warrior, D.D. Assailant: si attivano al momento dei FLIP e solo se sono ancora sul Terreno
  'c7572887.lua': onField, 'c37043180.lua': onField, 'c70074904.lua': onField,
  // My Body as a Shield: non nel Damage Step
  'c69279219.lua': t => t.replace(/^.*SetProperty\(EFFECT_FLAG_DAMAGE_STEP\+EFFECT_FLAG_DAMAGE_CAL\).*$/m, ''),
  // Ancient Fairy Dragon: una volta per turno per copia, e può cercare una Magia Terreno con lo stesso nome
  'c25862681.lua': t => t.replace('SetCountLimit(1,{id,0})', 'SetCountLimit(1)').replace('SetCountLimit(1,{id,1})', 'SetCountLimit(1)')
    .replace(' and not og:IsExists(Card.IsCode,1,nil,c:GetCode())', ''),
  // Armory Arm: danno pari all'ATK che il mostro aveva sul Terreno, anche se lascia il Cimitero
  'c29071332.lua': t => t.replace('bc:CreateEffectRelation(e)', 'local atk=math.max(0,bc:GetPreviousAttackOnField())\n\tDuel.SetTargetParam(atk)')
    .replace('1-tp,bc:GetAttack())', '1-tp,atk)')
    .replace(/function s\.damop\([\s\S]*$/, 'function s.damop(e,tp,eg,ep,ev,re,r,rp)\n\tlocal p,d=Duel.GetChainInfo(0,CHAININFO_TARGET_PLAYER,CHAININFO_TARGET_PARAM)\n\tif d>0 then Duel.Damage(p,d,REASON_EFFECT) end\nend\n'),
  // Swap Frog: ogni copia può riprendere un mostro in mano; l'evocazione in più resta una sola
  'c9126351.lua': t => t.replace('Duel.GetFlagEffect(tp,id)==0 and ', '').replace(' and Duel.IsPlayerCanAdditionalSummon(tp)', '')
    .replace('function s.exop(e,tp,eg,ep,ev,re,r,rp)', 'function s.exop(e,tp,eg,ep,ev,re,r,rp)\n\tif Duel.GetFlagEffect(tp,id)>0 then return end'),
  // Caius: nessun danno se il mostro si bandisce per una sua condizione (Battle Fader, Plaguespreader)
  'c9748752.lua': t => t.replace('Duel.Remove(tc,POS_FACEUP,REASON_EFFECT)', 'local own=tc:IsHasEffect(EFFECT_LEAVE_FIELD_REDIRECT)\n\t\tDuel.Remove(tc,POS_FACEUP,REASON_EFFECT)')
    .replace('if tc:IsLocation(LOCATION_REMOVED) and', 'if not own and tc:IsLocation(LOCATION_REMOVED) and'),
  // Thestalos: danno solo se la carta scartata arriva davvero nel Cimitero
  'c26205777.lua': t => t.replace('if tc:IsMonster() then', 'if tc:IsMonster() and tc:IsLocation(LOCATION_GRAVE) then'),
  // Mind Crush: se la carta non c'è, l'avversario mostra la mano
  'c15800838.lua': t => t.replace(/else\s*local sg=Duel\.GetFieldGroup\(tp,LOCATION_HAND,0\)/, 'else\n\t\tlocal hg=Duel.GetFieldGroup(tp,0,LOCATION_HAND)\n\t\tif #hg>0 then Duel.ConfirmCards(tp,hg) Duel.ShuffleHand(1-tp) end\n\t\tlocal sg=Duel.GetFieldGroup(tp,LOCATION_HAND,0)')
};
/* versioni originali ritoccate sui ruling di edisonformat.com (dalle regole versione 7) */
/* Regole versione 9 (0.99.6): Future Fusion mostra solo mostri che si possono davvero evocare per Fusione (non quelli per contatto come Gyzarus)
   e non si attiva se è bloccata l'Evocazione Speciale. */
const EDISON_V9 = {
  'c511002997.lua': t => t.replace('function s.filter2(c,m)', 'function s.filter2(c,m,e,tp)')
    .replace('and not c:IsForbidden()', 'and not c:IsForbidden() and c:IsCanBeSpecialSummoned(e,SUMMON_TYPE_FUSION,tp,false,false)')
    .replace('LOCATION_EXTRA,0,1,nil,mg)', 'LOCATION_EXTRA,0,1,nil,mg,e,tp)').replace('LOCATION_EXTRA,0,nil,mg)', 'LOCATION_EXTRA,0,nil,mg,e,tp)')
};
/* Regole versione 10 (0.100.2): Prohibition in Edison vieta la carta dichiarata in mano, nell'Extra Deck e sul Terreno, ma la lascia evocare
   da Cimitero, Deck e bandite (poi: niente effetti, attacchi, cambi di posizione, materiale Fusione/Synchro). Fuori dal Terreno blocca solo
   l'attivazione dei suoi effetti. Le carte gia' sul Terreno sono libere, anche la prima volta che vanno nel Cimitero o vengono bandite. */
const EDISON_V10 = {
  'c43711255.lua': t => t.replace('e2:SetTargetRange(0x7f,0x7f)', 'e2:SetTargetRange(LOCATION_HAND|LOCATION_EXTRA|LOCATION_ONFIELD,LOCATION_HAND|LOCATION_EXTRA|LOCATION_ONFIELD)')
    .replace('e2:SetLabelObject(e1)\n\tc:RegisterEffect(e2)', `e2:SetLabelObject(e1)
	c:RegisterEffect(e2)
	local e3=Effect.CreateEffect(c)
	e3:SetType(EFFECT_TYPE_FIELD)
	e3:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
	e3:SetCode(EFFECT_CANNOT_ACTIVATE)
	e3:SetRange(LOCATION_SZONE)
	e3:SetTargetRange(1,1)
	e3:SetLabelObject(e1)
	e3:SetValue(s.actlimit)
	c:RegisterEffect(e3)`)
    .replace('Duel.AdjustInstantly(e:GetHandler())', `local libere={}
	for tc in Duel.GetMatchingGroup(function(c) return c:IsOriginalCodeRule(ac) end,tp,LOCATION_ONFIELD,LOCATION_ONFIELD,nil):Iter() do libere[tc:GetCardID()]=true end
	s.libere[e:GetHandler():GetCardID()]=libere
	Duel.AdjustInstantly(e:GetHandler())`) + `
-- carte gia' sul Terreno all'attivazione, per ogni copia di Prohibition; se tornano sul Terreno dopo non sono piu' libere
s.libere={}
function s.bantg(e,c)
	if not c:IsOriginalCodeRule(e:GetLabelObject():GetLabel()) then return false end
	if not c:IsOnField() then return true end
	if c:GetRealFieldID()<=e:GetFieldID() then return false end
	local libere=s.libere[e:GetHandler():GetCardID()]
	if libere then libere[c:GetCardID()]=nil end
	return true
end
function s.actlimit(e,re,tp)
	local c=re:GetHandler()
	if not c:IsOriginalCodeRule(e:GetLabelObject():GetLabel()) or not c:IsLocation(LOCATION_DECK|LOCATION_GRAVE|LOCATION_REMOVED) then return false end
	local libere=s.libere[e:GetHandler():GetCardID()]
	return not (libere and libere[c:GetCardID()] and c:IsPreviousLocation(LOCATION_ONFIELD))
end
`,
  // Elemental HERO Prisma: nessun costo, si mostra il mostro Fusione e si manda il materiale nel Cimitero alla risoluzione, solo se Prisma e' ancora scoperto
  'c89312388.lua': t => t.replace('e1:SetCost(s.coscost)', 'e1:SetCategory(CATEGORY_TOGRAVE)\n\te1:SetTarget(s.costg)').replace('c:IsAbleToGraveAsCost()', 'c:IsAbleToGrave()') + `
function s.costg(e,tp,eg,ep,ev,re,r,rp,chk)
	if chk==0 then return Duel.IsExistingMatchingCard(s.filter1,tp,LOCATION_EXTRA,0,1,nil,tp) end
	Duel.SetOperationInfo(0,CATEGORY_TOGRAVE,nil,1,tp,LOCATION_DECK)
end
local nome=s.cosoperation
function s.cosoperation(e,tp,eg,ep,ev,re,r,rp)
	local c=e:GetHandler()
	if not c:IsRelateToEffect(e) or c:IsFacedown() then return end
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_CONFIRM)
	local fc=Duel.SelectMatchingCard(tp,s.filter1,tp,LOCATION_EXTRA,0,1,1,nil,tp):GetFirst()
	if not fc then return end
	Duel.ConfirmCards(1-tp,fc)
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TOGRAVE)
	local mc=Duel.SelectMatchingCard(tp,s.filter2,tp,LOCATION_DECK,0,1,1,nil,fc):GetFirst()
	if not mc or Duel.SendtoGrave(mc,REASON_EFFECT)==0 or not mc:IsLocation(LOCATION_GRAVE) then return end
	e:SetLabel(mc:GetCode())
	nome(e,tp,eg,ep,ev,re,r,rp)
end
`
};
/* Regole versione 8 (0.99.5): Necrovalley in Edison annulla solo gli effetti che bersagliano carte nel Cimitero, più quattro eccezioni
   (Question, Agido, Penguin Knight, Fiber Jar). Goyo Guardian, Red-Eyes Darkness Metal Dragon e Treeborn Frog non bersagliano: funzionano. */
const EDISON_V8 = {
  'c511002998.lua': t => t.replace(/c:RegisterEffect\(e[6-9]\)/g, '') + `
s.sempre={[38723936]=true,[16135253]=true,[36039163]=true,[78706415]=true}
function s.disop(e,tp,eg,ep,ev,re,r,rp)
	if not Duel.IsChainDisablable(ev) or re:GetHandler():IsHasEffect(EFFECT_NECRO_VALLEY_IM) then return end
	local res=false
	if s.sempre[re:GetHandler():GetCode()] and re:IsMonsterEffect() then res=true end
	if not res and re:IsHasProperty(EFFECT_FLAG_CARD_TARGET) then
		local g=Duel.GetChainInfo(ev,CHAININFO_TARGET_CARDS)
		res=g and g:IsExists(function(c) return c:IsLocation(LOCATION_GRAVE) and not Duel.IsPlayerAffectedByEffect(c:GetControler(),EFFECT_NECRO_VALLEY_IM) end,1,nil)
	end
	if res then Duel.NegateEffect(ev) end
end
`
};
const EDISON_V7 = {
  // Twin-Headed Behemoth: effetto obbligatorio, una volta per duello per ogni copia (il segno resta sulla carta anche se torna in mano o nel Deck)
  'c511000868.lua': t => t.replace('EFFECT_TYPE_FIELD+EFFECT_TYPE_TRIGGER_O', 'EFFECT_TYPE_FIELD+EFFECT_TYPE_TRIGGER_F')
    .replace('e1:SetCost(s.spcost)', 'e1:SetCondition(function(e) return e:GetHandler():GetFlagEffect(id)==0 end)\n\t\te1:SetCost(s.spcost)'),
  // Ultimate Tyranno: conta solo se è scoperto in Attacco all'inizio della Battle Phase
  'c511003009.lua': t => t.replace(/(function s\.regop\([^\n]*\n)/, '$1\tif not e:GetHandler():IsPosition(POS_FACEUP_ATTACK) then return end\n'),
  // Swords of Concealing Light: i Segna-Mostro non si possono coprire, passano in Difesa
  'c511003008.lua': t => t.replace("local s,id=GetID()", 'local s,id=GetID()\nfunction s.posfilter(c) return c:IsCanTurnSet() or c:IsType(TYPE_TOKEN) and c:IsAttackPos() end')
    .replaceAll('Duel.GetMatchingGroup(Card.IsCanTurnSet,', 'Duel.GetMatchingGroup(s.posfilter,')
    .replace('Duel.ChangePosition(sg,POS_FACEDOWN_DEFENSE)', 'local tk=sg:Filter(Card.IsType,nil,TYPE_TOKEN)\n\t\tsg:Sub(tk)\n\t\tif #tk>0 then Duel.ChangePosition(tk,POS_FACEUP_DEFENSE) end\n\t\tif #sg>0 then Duel.ChangePosition(sg,POS_FACEDOWN_DEFENSE) end'),
  // Cyber Blader con 3 mostri avversari: annulla ciò che si attiva o è attivo sul Terreno (Magie Terreno comprese), non Sangan o D.D. Survivor
  'c511002991.lua': t => t.replace('(tl==LOCATION_MZONE or tl==LOCATION_SZONE)', '(tl&LOCATION_ONFIELD)~=0')
};
/* regole della v132 (replay salvati allora): Honest e Kalut solo durante il calcolo */
const EDISON_CALC = new Set(['c37742478.lua', 'c85215458.lua']);
/* Fishborg Blaster: nella raccolta degli script il limite «due volte per turno» è finito nella versione vecchia invece che in quella di oggi.
   Quando lo sistemeranno queste due righe non cambieranno più niente */
const fishborg = (key, txt) => key === 'c93369364.lua' ? txt.replace(/[ \t]*e1:SetCountLimit\(2,id\)\n/, '')
  : key === 'c93369354.lua' && !/SetCountLimit/.test(txt) ? txt.replace('e1:SetRange(LOCATION_GRAVE)', 'e1:SetRange(LOCATION_GRAVE)\n\te1:SetCountLimit(2,id)') : txt;
function edisonScript(key, txt, rv) {
  if (rv >= 13) txt = fishborg(key, txt);
  if (rv >= 10 && EDISON_V10[key]) return EDISON_V10[key](txt);
  if (rv >= 9 && EDISON_V9[key]) return EDISON_V9[key](txt);
  if (rv >= 8 && EDISON_V8[key]) return EDISON_V8[key](txt);
  if (rv >= 7 && EDISON_V7[key]) return EDISON_V7[key](txt);
  if (rv >= 3) return EDISON_SCRIPT[key] ? EDISON_SCRIPT[key](txt) : rv >= 4 && EDISON_V4[key] ? EDISON_V4[key](txt, rv) : txt;
  if (!EDISON_CALC.has(key)) return txt;
  return txt.replace('phase~=PHASE_DAMAGE or', 'phase~=PHASE_DAMAGE_CAL or')
    .replace('SetProperty(EFFECT_FLAG_DAMAGE_STEP)', 'SetProperty(EFFECT_FLAG_DAMAGE_STEP+EFFECT_FLAG_DAMAGE_CAL)')
    .replace('SetHintTiming(TIMING_DAMAGE_STEP)', 'SetHintTiming(TIMING_DAMAGE_CAL)');
}
/* carte che in Edison avevano un altro effetto e che hanno la versione originale nel motore: nei duelli Edison si usa quella
   (elenco da edisonformat.com, "Relevant Functional Errata"). Nel deck si può scegliere comunque quella di oggi (versione -1) */
const ED_ORIG = { 87910978: 511002995, 50321796: 511002993, 95727991: 511000228, 80168720: 511003028, 77565204: 511002997, 7391448: 511002994,
  47355498: 511002998, 14878871: 511002992, 21502796: 511003007, 26202165: 511002631, 80604091: 511003023 };
/* dalle regole versione 7: Twin-Headed Behemoth, Ultimate Tyranno, Swords of Concealing Light, Gilasaurus, Cyber Blader */
const ED_ORIG7 = { 43586926: 511000868, 15894048: 511003009, 12923641: 511003008, 45894482: 511003006, 10248389: 511002991 };
/* dalle regole versione 13: Dandylion, Level Eater, Fishborg Blaster e Cyber-Stein, cambiate da un'errata recente */
const ED_ORIG13 = { 15341821: 15341831, 57421866: 57421876, 93369354: 93369364, 69015963: 69015973 };
/* dalle regole versione 14: carte vietate in Edison ma cambiate dopo, per i deck fuori lista: Chaos Emperor Dragon, Crush Card Virus,
   Dark Magician of Chaos, Dark Strike Fighter, Disk Commander, Exchange of the Spirit, Imperial Order, Makyura, Ring of Destruction, Sinister Serpent, Witch */
const ED_ORIG14 = { 82301904: 511000819, 57728570: 511000822, 40737112: 511001039, 32646477: 511000229, 56570271: 511003116, 17484499: 511000820, 61740673: 511002996, 21593977: 21593987, 83555666: 511000824, 8131171: 511000818, 78010363: 511003012 };
export const ED_VERSIONI = { ...ED_ORIG, ...ED_ORIG7, ...ED_ORIG13, ...ED_ORIG14 };   // carta di oggi → versione originale usata in Edison (riquadro Edison / Modern, js/formati.js)
const VERSIONI_ED = new Set(Object.values(ED_VERSIONI));
const edOrig = (code, rv) => rv >= 3 && ED_ORIG[code] || rv >= 7 && ED_ORIG7[code] || rv >= 13 && ED_ORIG13[code] || rv >= 14 && ED_ORIG14[code] || 0;
/* versione originale → carta di oggi: nei deck Modern si usa sempre l'effetto recente */
const DI_OGGI = Object.fromEntries(Object.entries(ED_VERSIONI).map(([o, e]) => [e, +o]));

function createDuel(cfg, first, setup) {
  const { core } = E;
  const me = setup ? setup.me : first === 'opp' ? 1 : 0;
  const seed = setup ? setup.seed : [r64(), r64(), r64(), r64()];
  const orders = setup ? setup.orders : {};
  // Life Points e carte in mano iniziali (Modalità Sperimentale: per giocatore)
  const boardOf = p => (p === me ? cfg.mine.board : cfg.opp.board) || null;
  const teamOf = p => {
    const b = boardOf(p), hand = (p === me ? cfg.mine.hand : cfg.opp.hand) || [];
    const fill = !!(p === me ? cfg.mine.fill : cfg.opp.fill);   // «Completa la mano a caso»: le carte scelte + altre dal Deck fino a 5 (i replay di prima non ce l'hanno: mano esatta)
    const lp = b && b.lp > 0 ? Math.min(999999, Math.round(b.lp)) : 8000;
    return { drawCountPerTurn: 1, startingDrawCount: cfg.sandbox && hand.length ? Math.max(fill ? 5 : 1, Math.min(10, hand.length)) : 5, startingLP: lp };
  };
  const missing = new Set();
  const soli = cfg.rete ? scriptDi([...cfg.mine.cards, ...cfg.opp.cards]) : null;   // duello a due: gli stessi script sui due dispositivi, anche se uno ne ha altri in memoria
  const h = core.createDuel({
    // Edison: regole del 2010 (Master Rule 1 di EDOPro), compresa la priorità degli effetti Ignizione dopo un'evocazione (0x100).
    // I replay salvati prima della v132 (senza cfg.rv) si rigiocano con le impostazioni di allora. Si pesca al primo turno, una sola Magia Terreno per i due campi,
    // niente Extra Monster Zone né Zone Pendulum. Altrimenti le regole attuali (Master Rule 5).
    flags: cfg.rules === 'edison' ? edisonFlags(cfg.rv) : OcgDuelMode.MODE_MR5,
    seed,
    team1: teamOf(0), team2: teamOf(1),
    cardReader: code => { const c = info(code); return c ? c.data : null; },
    scriptReader: name => {
      const key = name.replace(/^.*[\\/]/, '');
      const v = soli && !soli.has(key) ? null : scripts.get(key);
      if (v == null) missing.add(key);
      return v != null && cfg.rules === 'edison' && cfg.rv >= 2 ? edisonScript(key, v, cfg.rv) : v != null && cfg.rv >= 13 ? fishborg(key, v) : v ?? null;
    },
    errorHandler: (type, text) => { if (String(text).startsWith('DL3D_LNG|')) lngOut.push(String(text).split('|').slice(1)); else console.warn('[motore]', text); }
  });
  if (!h) throw new Error('Il motore non ha creato il duello');
  core.loadScript(h, 'constant.lua', scripts.get('constant.lua'));
  core.loadScript(h, 'utility.lua', scripts.get('utility.lua'));
  if (cfg.rules === 'edison' && cfg.rv >= 3) core.loadScript(h, 'edison.lua', EDISON_LUA);
  if (cfg.rules === 'edison' && cfg.rv >= 4) core.loadScript(h, 'edison4.lua', EDISON_LUA4);
  if (cfg.rules === 'edison' && cfg.rv >= 11) core.loadScript(h, 'edison11.lua', EDISON_LUA11);
  if (cfg.rules === 'edison' && cfg.rv >= 12) core.loadScript(h, 'edison12.lua', EDISON_LUA12);
  core.loadScript(h, 'dl3d_lingering.lua', LNG_LUA);   // effetti ancora attivi (⏳)
  let skipped = 0;
  const addDeck = (p, codes) => {
    let main = [], extra = [];
    if (orders[p]) ({ main, extra } = orders[p]);
    else {
      for (const code of codes) {
        const c = info(code);
        if (!c) { skipped++; continue; }
        (isExtraType(c.data.type) ? extra : main).push(c.data.code);
      }
      shuffle(main);
      // le carte messe sul campo o nel Cimitero non stanno più nel Deck
      const b = boardOf(p);
      if (b) for (const x of [...b.mz, ...b.sz, b.fz].filter(Boolean).map(x => x.id).concat(b.gy, b.rem.map(x => x.id))) {
        let i = main.indexOf(+x);
        if (i >= 0) { main.splice(i, 1); continue; }
        i = extra.indexOf(+x);
        if (i >= 0) extra.splice(i, 1);
      }
      const wanted = (p === me ? cfg.mine.hand : cfg.opp.hand) || [];
      if (wanted.length) {
        const top = [];
        for (const code of wanted.slice(0, 10)) {
          const i = main.indexOf(+code);
          if (i >= 0) top.push(main.splice(i, 1)[0]);
        }
        // l'ultima carta aggiunta è quella in cima al Deck: le scelte vanno in fondo all'elenco
        main.push(...top.reverse());
      }
      orders[p] = { main, extra };
    }
    for (const code of main) core.duelNewCard(h, { team: p, duelist: 0, code, controller: p, location: L.DECK, sequence: 0, position: 8 });
    for (const code of extra) core.duelNewCard(h, { team: p, duelist: 0, code, controller: p, location: L.EXTRA, sequence: 0, position: 8 });
  };
  // l'ordine conta per il motore: nel duello a due è lo stesso sui due dispositivi (giocatore 0, poi 1), altrimenti prima il mio
  for (const p of cfg.rete ? [0, 1] : [me, 1 - me]) addDeck(p, p === me ? cfg.mine.cards : cfg.opp.cards);
  // Modalità Sperimentale: carte già sul campo (mostri, Magie/Trappole, Terreno) e nel Cimitero
  for (const p of [0, 1]) {
    const b = boardOf(p);
    if (!b) continue;
    const put = (code, location, sequence, position) => { if (code && info(code)) core.duelNewCard(h, { team: p, duelist: 0, code: +code, controller: p, location, sequence, position }); };
    b.mz.forEach((x, i) => x && (i < 5 || cfg.rules === 'modern') && put(x.id, L.MZONE, i, x.pos || 1));   // 5–6: Zone Mostri Extra (solo regole moderne)
    b.sz.forEach((x, i) => x && put(x.id, L.SZONE, i, x.pos || 0xA));
    if (b.fz) put(b.fz.id, L.SZONE, 5, b.fz.pos || 1);
    b.gy.forEach(id => put(id, L.GRAVE, 0, 1));
    b.rem.forEach(x => put(x.id, L.REMOVED, 0, x.pos || 1));
  }
  sandboxProc(core, h, boardOf, cfg.rules === 'modern');
  const lp0 = teamOf(0).startingLP, lp1 = teamOf(1).startingLP;
  D = { h, me, cfg, fx: [], prev: new Map(), prevHand: new Map(), lp: [lp0, lp1], turn: 0, tp: 0, phase: 0, req: null, lastReq: null, hint: '', log: [], over: null,
    mode: null, picks: [], minimized: false, botRetry: 0, missing, busy: false,
    setup: { me, seed, orders }, history: [], checkpoints: [], chainLinks: {} };
  core.startDuel(h);
  if (skipped && !setup) UI.toast(`${skipped} carte non trovate nel database del motore: saltate`);
}

/* Modalità Sperimentale: le carte messe direttamente sul campo o nel Cimitero contano come "evocate correttamente"
   (così i mostri Extra Deck / Rituali / evocabili solo in modo speciale si possono rianimare, e sul campo risultano
   Synchro/Fusion/Xyz/Link/Rituale Evocati), tranne quelli che hai segnato come "non evocati correttamente". */
function sandboxProc(core, h, boardOf, modern) {
  const lines = [];
  for (const p of [0, 1]) {
    const b = boardOf(p);
    if (!b) continue;
    b.mz.forEach((x, i) => { if (x && !x.np && info(x.id) && (i < 5 || modern)) lines.push(`fix(Duel.GetFieldCard(${p},LOCATION_MZONE,${i}),true)`); });
    for (const [loc, ids, bad] of [['LOCATION_GRAVE', b.gy, b.gyNp || []], ['LOCATION_REMOVED', b.rem, b.rem.filter(x => x.np).map(x => x.id)]]) {
      if (!ids.length) continue;
      const np = {};
      for (const c of bad) np[c] = (np[c] || 0) + 1;
      lines.push(`do local np={${Object.entries(np).map(([c, n]) => `[${+c}]=${n}`).join(',')}} local g=Duel.GetFieldGroup(${p},${loc},0) local tc=g:GetFirst()
  while tc do local k=tc:GetOriginalCode() if np[k] and np[k]>0 then np[k]=np[k]-1 else fix(tc,false) end tc=g:GetNext() end end`);
    }
  }
  if (!lines.length) return;
  const src = `local function st(c)
  if c:IsType(TYPE_FUSION) then return SUMMON_TYPE_FUSION,LOCATION_EXTRA end
  if c:IsType(TYPE_SYNCHRO) then return SUMMON_TYPE_SYNCHRO,LOCATION_EXTRA end
  if c:IsType(TYPE_XYZ) then return SUMMON_TYPE_XYZ,LOCATION_EXTRA end
  if c:IsType(TYPE_LINK) then return SUMMON_TYPE_LINK,LOCATION_EXTRA end
  if c:IsType(TYPE_RITUAL) then return SUMMON_TYPE_RITUAL,LOCATION_HAND end
  return nil
end
local function fix(c,field)
  if not c or not c:IsType(TYPE_MONSTER) then return end
  pcall(function() c:CompleteProcedure() end)
  if field and Debug and Debug.PreSummon then local t,l=st(c) if t then pcall(Debug.PreSummon,c,t,l) end end
end
${lines.join('\n')}`;
  try { core.loadScript(h, 'sandbox_proc.lua', src); } catch (e) { console.warn('sandbox proc', e); }
}

function log(text, cls = '') { D.log.push({ text, cls }); }

/* CPU: un errore in una regola o in un calcolo non deve fermare il duello, si passa alla scelta più semplice */
function prova(f, nome) { try { return f(); } catch (e) { console.error('[IA] errore:', nome, e); return null; } }
const nonRiuscito = e => { console.error('[IA] calcolo non riuscito:', e); return null; };

/* ---------- ciclo del motore ---------- */
function step(resumeSt) {
  const { core } = E;
  for (let guard = 0; guard < 20000; guard++) {
    let st;
    if (resumeSt !== undefined) { st = resumeSt; resumeSt = undefined; }
    else {
      let msgs;
      if (D.stash) { ({ st, msgs } = D.stash); D.stash = null; }
      else {
        if (D.cfg.steps && D.bp && D.bp.pend && !D.sim && !D.replay && !D.watch) D.state = readState();
        st = core.duelProcess(D.h); msgs = [...core.duelGetMessage(D.h)];
      }
      // Duella Enhanced: ci si ferma nel passo della battaglia appena iniziato, prima che succeda altro
      if (D.cfg.steps && bpHold(msgs)) { D.stash = { st, msgs }; render(); return bpPause(); }
      for (const m of msgs) onMsg(m);
      // pescata manuale: ci si ferma finché non tocchi lo schermo
      if (D.pendingDraw) {
        if (D.replay || D.sim || D.watch || !manualDraw()) D.pendingDraw = null;
        else {
          const s2 = st, myD = D;
          render();
          UI.drawPrompt(() => { if (D === myD && !(D.over && D.over.reason === 'resa')) step(s2); });
          return;
        }
      }
    }
    if (D.over || st === OcgProcessResult.END) { render(); return finish(); }
    if (st !== OcgProcessResult.WAITING) continue;
    const req = D.req;
    if (!req) { console.warn('in attesa senza richiesta'); render(); return; }
    // rigioco dopo "Annulla": le risposte registrate vengono rimandate uguali
    if (D.replay && D.replay.length) { D.state = readState(); send(D.replay.shift()); continue; }   // (fotografia del campo aggiornata: serve alla cronologia)
    if (D.replay) { D.replay = null; D.fx = []; D.shownLp = [...D.lp]; D.lpDisp = [...D.lp]; D.lpPend = [0, 0]; D.prevHand = new Map(); D.silent = true; D.uiPhase = D.uiTurn = D.uiTp = undefined; }
    // replay: si rigiocano le scelte registrate, una alla volta, con le animazioni
    if (D.watch) {
      const W = D.watch;
      if (!W.q.length) { render(); return UI.watchEnd(); }
      if (D.paused && !W.one) {
        const s2 = st, myD = D;
        render(); UI.replayBar();
        D.onResume = () => { if (D === myD && !D.over) step(s2); };
        return;
      }
      W.one = false;
      send(W.q.shift()); W.n++;
      if (D.fx.some(f => f.kind !== 'sound')) return afterWatchMove();
      continue;
    }
    const isCpu = req.player !== D.me;
    // pausa: la CPU si ferma prima della prossima mossa e riparte quando togli la pausa
    if (isCpu && D.paused && !D.sim) {
      const s2 = st, myD = D;
      render();
      D.onResume = () => { if (D === myD && !D.over) step(s2); };
      return;
    }
    // la CPU non gioca finché non sono finite le fasce delle fasi e le animazioni in coda:
    // prima il campo pulito, poi Turno › Draw › Standby › Main Phase 1, e solo dopo le sue mosse
    if (isCpu && !D.sim && (D.fx.some(f => f.kind !== 'sound') || fxBusyUntil > vnow() + 30)) {
      const s2 = st, myD = D;
      render();
      later(() => { if (D === myD && !D.over) step(s2); }, Math.max(0, fxBusyUntil - vnow()) + 350);
      return;
    }
    // duello a due: la scelta arriva dall'altro giocatore; se non c'è ancora si aspetta
    if (isCpu && D.rete) {
      const x = D.rete.coda.get(D.history.length);
      if (!x) {
        const s2 = st, myD = D;
        render();
        D.silent = false;
        UI.attesa(true);
        D.rete.sveglia = () => { if (D === myD && !D.over) step(s2); };
        return;
      }
      D.rete.coda.delete(D.history.length);
      UI.attesa(false);
      if (x.i !== D.impronta) return guasto('I due duelli non sono più uguali');
      try { send(x.r); } catch (e) { console.error('[rete] scelta non valida', e); return guasto('È arrivata una scelta non valida'); }
      if (D.fx.some(f => f.kind !== 'sound')) return afterCpuMove();
      continue;
    }
    // CPU Difficile: regole scritte a mano (docs/cpu-istruzioni.md), prima di tutto il resto
    if (isCpu && D.cfg.ai === 'hard' && !D.sim && !askForOpp(req, true)) {
      const r = prova(() => hardRules(req), 'regole');
      if (r) {
        send(r);
        if (D.fx.some(f => f.kind !== 'sound')) return afterCpuMove();
        continue;
      }
    }
    // CPU Difficile: combo del libro (core/combo-libro.js), se ha in mano le carte giuste
    if (isCpu && D.cfg.ai === 'hard' && !D.sim) {
      const r = prova(() => comboAnswer(req), 'combo');
      if (r) {
        send(r);
        if (D.fx.some(f => f.kind !== 'sound')) return afterCpuMove();
        continue;
      }
    }
    if (isCpu && D.cfg.ai === 'hard' && !D.sim && req.type === 11 && !(D.aiStepTurn === D.turn && (D.aiSteps || 0) > 70)) {
      const bumpSteps = () => { D.aiSteps = (D.aiStepTurn === D.turn ? D.aiSteps || 0 : 0) + 1; D.aiStepTurn = D.turn; };
      // piano già pronto: la prossima mossa si gioca subito
      if (planValid()) {
        const f = idleFind(req, D.cpuPlan.seq[0]);
        if (f) {
          console.debug(`[IA] piano: seguo ${D.cpuPlan.seq[0].split(':').slice(0, 2).join(':')} (restano ${D.cpuPlan.seq.length - 1})`);
          D.cpuPlan.seq.shift(); bumpSteps();
          if (f.c) aiMark(f.c);
          send(f.resp);
          if (D.fx.some(x => x.kind !== 'sound')) return afterCpuMove();
          continue;
        }
        console.debug('[IA] piano: mossa non più possibile, ripianifico');
        D.cpuPlan = null;
      }
      // nuovo piano (al massimo qualche volta per turno, poi si va con le scelte mossa per mossa)
      if ((D.planTurn === D.turn ? D.planCount || 0 : 0) < PLAN_MAX_PER_TURN && simW && !simW.dead) {
        D.planCount = (D.planTurn === D.turn ? D.planCount || 0 : 0) + 1; D.planTurn = D.turn;
        const myD = D;
        render();
        UI.cpuThinking(true);
        planTurn(D.planCount > 1 ? PLAN_BUDGET_AGAIN : PLAN_BUDGET).catch(nonRiuscito).then(p => {
          if (D !== myD || D.over || D.req !== req) return;
          UI.cpuThinking(false);
          let f = null;
          if (p && p.plan.length) {
            D.cpuPlan = { turn: D.turn, humanActs: D.humanActs || 0, seq: p.plan.slice() };
            f = idleFind(req, D.cpuPlan.seq[0]);
            if (f) D.cpuPlan.seq.shift(); else D.cpuPlan = null;
          }
          bumpSteps();
          if (f) { if (f.c) aiMark(f.c); send(f.resp); }
          else send(prova(() => cpuAnswer(req), 'risposta') || bot(req));
          afterCpuMove();
        });
        return;
      }
    }
    // CPU Difficile: il piano dice anche quale carta scegliere dentro un effetto
    if (isCpu && D.cfg.ai === 'hard' && !D.sim && planValid() && branchSel(req) && String(D.cpuPlan.seq[0]).startsWith('c:')) {
      const f = selFind(req, D.cpuPlan.seq[0]);
      if (f) {
        console.debug(`[IA] piano: scelgo ${nameOf(+D.cpuPlan.seq[0].slice(2))}`);
        D.cpuPlan.seq.shift();
        send(f.resp);
        if (D.fx.some(x => x.kind !== 'sound')) return afterCpuMove();
        continue;
      }
      D.cpuPlan = null;
    }
    // con un piano attivo le scelte intermedie restano quelle usate per calcolarlo (altrimenti la partita devia dal piano);
    // le risposte alle tue giocate invece si valutano sempre
    if (isCpu && D.cfg.ai === 'hard' && !D.sim && !askForOpp(req, true) && !(planValid() && D.chainBy !== D.me)) {
      const cands = prova(() => hardCandidates(req), 'alternative');
      if (cands && cands.length > 1) {
        const myD = D;
        render();
        UI.cpuThinking(true);
        planHard(cands).catch(nonRiuscito).then(best => {
          if (D !== myD || D.over || D.req !== req) return;
          UI.cpuThinking(false);
          if (req.type === 11) { D.aiSteps = (D.aiStepTurn === D.turn ? D.aiSteps || 0 : 0) + 1; D.aiStepTurn = D.turn; }
          let resp = best ? best.resp : null;
          // risposta: se non conviene interrompere, magari è il momento di Maxx "C" / Mulcharmy
          if (cands.mode === 'chain' && resp && resp.index === null) {
            const j = req.selects.findIndex(c => effTags(c.code).staple === 'draw' && aiCanUse(c, 1));
            if (j >= 0 && D.tp !== aiCpu() && D.phase >= 4) { resp = { type: 8, index: j }; aiMark(req.selects[j]); best = null; }
          }
          if (best && best.c) aiMark(best.c);
          send(resp || prova(() => cpuAnswer(req), 'risposta') || bot(req));
          afterCpuMove();
        });
        return;
      }
    }
    const both = isCpu && askForOpp(req);               // Sperimentale: le risposte dell'avversario le scegli tu
    D.askOpp = both ? req : null;
    const auto = both ? null : isCpu ? prova(() => cpuAnswer(req), 'risposta') || bot(req) : autoMine(req);
    if (auto) {
      send(auto);
      // dopo una mossa della CPU che ha prodotto animazioni, si aspetta prima di continuare
      if (isCpu && D.fx.some(f => f.kind !== 'sound')) return afterCpuMove();
      continue;
    }
    D.minimized = false;
    // punto a cui si può tornare con "Annulla": ogni volta che tocca a me scegliere una mossa sul tavolo
    if ((req.type === 10 || req.type === 11) && D.checkpoints[D.checkpoints.length - 1] !== D.history.length) D.checkpoints.push(D.history.length);
    render();
    D.silent = false;
    // lascia finire l'animazione delle carte attivate prima di aprire la finestra di scelta
    const wait = fxBusyUntil - vnow();
    if (wait > 0) later(() => { if (D && D.req === req) UI.ask(req); }, wait + 200);
    else UI.ask(req);
    return;
  }
  render();
}
/* replay: dopo una mossa con animazioni si aspetta che finiscano, più una piccola pausa */
function afterWatchMove() {
  render(); UI.replayBar();
  const myD = D;
  later(() => { if (D === myD && !D.over) step(); }, Math.max(350, fxBusyUntil - vnow() + 550));
}
/* dopo una mossa della CPU: mostra le animazioni e aspetta prima di continuare */
function afterCpuMove() {
  if (!D.fx.some(f => f.kind !== 'sound')) return step();
  render();
  UI.cpuCaption();
  const myD = D;
  const pause = { slow: 2600, normal: 1500, fast: 700 }[D.cfg.speed || 'slow'] || 2600;
  // dopo una battaglia i tempi sono già quelli giusti (attacco successivo 1,5 s dopo il danno)
  const wait = D.fxBattle ? Math.max(150, fxBusyUntil - vnow())
    : Math.max(D.cfg.ai === 'off' ? 400 : pause, fxBusyUntil - vnow() + pause * 0.6);
  later(() => { if (D === myD && !D.over) step(); }, wait);
}
/* guardiano (js/app.js): la CPU è ferma da troppo tempo senza animazioni né pausa → risponde con la scelta più semplice e si riparte */
export function sblocca() {
  if (!D || D.over || D.rete || D.watch || D.paused || D.pendingDraw || D.stash || !D.req || D.req.player === D.me || D.askOpp === D.req) return false;
  const req = D.req;
  console.error('[motore] CPU ferma: si riparte, richiesta', req.type);
  UI.cpuThinking(false);
  send(prova(() => cpuAnswer(req), 'sblocco') || bot(req));
  afterCpuMove();
  return true;
}
function togglePause() {
  if (!D || D.over) return;
  D.paused = !D.paused;
  sfx('tap');
  UI.pauseUI(); UI.replayBar();
  if (!D.paused && D.onResume) { const f = D.onResume; D.onResume = null; f(); }
}
/* ---------- effetti usati e «esauriti» ----------
   Ogni uso: { p, code, desc, turn, gen } (gen = quale copia: cambia quando la carta lascia il campo).
   Un effetto è esaurito (giallo nella scheda) solo se nel turno non si può più usare:
   - «Once/Twice per turn» all'inizio dell'effetto (soft): conta gli usi di QUESTA copia;
   - «You can only use this effect of "X" once/twice/thrice per turn» o «each effect of "X" …» (hard): conta per nome, tutte le copie;
   - «You can only use 1 "X" effect per turn»: un uso qualsiasi le esaurisce tutte;
   - «You can only activate 1 "X" per turn»: l'attivazione della carta;
   senza limiti scritti l'effetto si può riusare: resta bianco. */
const NUM = { once: 1, twice: 2, thrice: 3 };
function effLimits(text, seg) {
  const head = seg.replace(/^\s*(\(\d+\)\s*:|[①-⑳]\s*[:：]?)\s*/, '').replace(/^●\s*/, '');
  const so = head.match(/^(once|twice) per turn\b/i);
  let hard = 0, any = false;
  const h1 = seg.match(/you can only use this effect of "[^"]+" (once|twice|thrice) per turn/i)
    || text.match(/you can only use each (?:of the following )?effects? of "[^"]+" (once|twice|thrice) per turn/i);
  if (h1) hard = NUM[h1[1].toLowerCase()];
  if (/you can only use 1 "[^"]+" effect per turn/i.test(text)) { hard = 1; any = true; }
  if (/you can only activate 1 "[^"]+" per turn/i.test(seg)) hard = hard || 1;
  return { soft: so ? NUM[so[1].toLowerCase()] : 0, hard, any };
}
function effLeave(player, code) {
  const g = D.effGen || (D.effGen = {}), k = `${player}|${code}`;
  g[k] = (g[k] || 0) + 1;   // copia nuova: i limiti «Once per turn» ripartono, quelli per nome no
}
export function effUse(D, player, code, desc) {
  const k = `${player}|${code}`;
  (D.effLog || (D.effLog = [])).push({ p: player, code, desc, turn: D.turn, gen: (D.effGen && D.effGen[k]) || 0 });
}
/* effetti usati e non più riattivabili in questo turno, per la copia attuale della carta: elenco di desc (uno per pezzo di testo) */
export function effSpent(player, code) {
  if (!D || !D.effLog) return [];
  const ci = info(code), text = ci ? ci.desc || '' : '', gen = (D.effGen && D.effGen[`${player}|${code}`]) || 0;
  const uses = D.effLog.filter(u => u.p === player && u.code === code && u.turn === D.turn).map(u => {
    let r = null; try { const h = effectHighlight(code, u.desc); r = h && h.range; } catch {}
    return r ? { ...u, key: `${r.s}-${r.e}`, seg: text.slice(r.s, r.e) } : null;
  }).filter(Boolean);
  const out = [], seen = new Set();
  for (const u of uses) {
    if (seen.has(u.key)) continue;
    const L = effLimits(text, u.seg);
    const same = uses.filter(x => x.key === u.key);
    const spent = (L.soft && same.filter(x => x.gen === gen).length >= L.soft)
      || (L.hard && (L.any ? uses.length : same.length) >= L.hard);
    if (spent) { seen.add(u.key); out.push(u.desc); }
  }
  return out;
}
function send(resp) {
  // CPU Difficile: le regole di docs/cpu-istruzioni.md possono vietare la risposta scelta (mai nei replay e nelle simulazioni)
  if (D.cfg.ai === 'hard' && !D.sim && !D.watch && !D.replay && !oppHook && D.req && D.req.player !== D.me && D.askOpp !== D.req) resp = hardVeto(D.req, resp);
  // Duella Enhanced: lasciando il Battle Step (Main Phase 2 o End Phase) si passa dall'End Step della Battle Phase
  if (D.cfg.steps && D.req && D.req.type === 10 && resp && (resp.action === 2 || resp.action === 3)) { D.bp = {}; bpEnter('end'); }
  D.prioAsk = false;
  // «Vuoi usare l'effetto di …?» (SELECT_EFFECTYN) con sì: effetto usato anche se non passa dalla catena
  // (es. Perfect Toon World che bandisce un Toon prima della risoluzione): così la scheda lo evidenzia
  if (D.req && D.req.type === 12 && resp && resp.yes && !D.sim && D.req.code)
    effUse(D, D.req.player, D.req.code, `${D.req.description ?? ''}@${D.req.location ?? 0}@yn`);
  const mia = D.rete && !D.replay && D.req && D.req.player === D.me, n = D.history.length;
  D.history.push(resp);
  E.core.duelSetResponse(D.h, resp);
  if (mia) D.rete.manda(n, { r: resp, i: D.impronta });   // duello a due: la mia scelta va all'altro giocatore
  D.lastReq = D.req; D.req = null;
}
/* risposta del giocatore */
function answer(resp) {
  if (!D || !D.req || D.watch) return;
  UI.dismissSheet();
  UI.closeZoom();
  D.mode = null; D.picks = []; D.hint = ''; D.tsel = null;
  send(resp);
  step();
}

/* ogni messaggio del motore: prima lo stato del duello, poi (fuori dalle simulazioni della CPU) la cronologia dettagliata */
function onMsg(m) {
  // 160 e 165 sono solo scritte (suggerimenti su carte e giocatori): il motore può toglierle in ordine diverso sui due dispositivi
  if (D.rete && m.type !== 160 && m.type !== 165) D.impronta = fnv(JSON.stringify(m, grandi), D.impronta);
  onMsgCore(m);
  if ((!D.sim || D.logAll) && UI.story !== noop) try { UI.story(m, D); } catch (e) { console.warn('cronologia', e); }
}
/* nomi dichiarati i cui effetti sono negati adesso (Mind Scan…): [{ key: carta che nega, code: nome negato, by }] */
const NEGA_NOME = /declare 1 [^.]*name[^.]*negate [^.]*effects? /i;
function nomiNegati() {
  if (!D || !D.nomi) return [];
  return [...D.nomi].map(([key, n]) => ({ key, ...n })).filter(n => { const r = D.state && cardAt(n.key), c = r && r.c; return exists(c) && !(c.position & 0xA) && c.code === n.by; });
}
const nomeBase = code => { const c = info(code); return (c && c.data.alias) || code; };
/* chi nega gli effetti delle carte con questo nome (codice della carta), oppure 0 */
function nomeNegato(code, lista = nomiNegati()) { if (!code || !lista.length) return 0; const b = nomeBase(code), n = lista.find(x => nomeBase(x.code) === b); return n ? n.by : 0; }
function onMsgCore(m) {
  switch (m.type) {
    case 1: // RETRY: risposta non valida
      D.req = D.lastReq;
      if (D.req && D.req.player === D.me && !D.sim) UI.toast('Scelta non valida, riprova');
      else D.botRetry++;
      break;
    case 2: // HINT
      if (D.cfg.steps && bpHintKey(m)) { bpEnter(bpHintKey(m)); break; }
      if (m.player !== D.me) { if (m.hint_type === 3) D.aiHint = Number(BigInt(m.hint) < 10000n ? m.hint : 0n); break; }
      if (m.hint_type === 3) D.hint = descText(m.hint);
      else if (m.hint_type === 2 && !D.sim) { const t = descText(m.hint); if (t) UI.toast(t); }
      break;
    case 5: D.over = { winner: m.player, reason: m.reason }; log(m.player === D.me ? 'Hai vinto!' : 'Hai perso', 'big'); break;
    case 72: { // CHAIN_SOLVING: si risolve l'anello n (dall'ultimo al primo)
      D.solving = m.chain_size;
      const link = D.chainLinks[m.chain_size];
      if ((D.chainMax || 0) >= 2 && link) D.fx.push({ kind: 'resolve', n: m.chain_size, code: link.code, key: link.key, mine: link.mine, total: D.chainMax });
      break;
    }
    case 73: D.solving = 0; D.fx.push({ kind: 'resolved', n: m.chain_size }); (D.solvedDone || (D.solvedDone = new Set())).add(m.chain_size); D.solved = Math.max(D.solved || 0, m.chain_size); break;
    case 74: D.tornate = null; D.presi = null; D.solving = 0; D.rqDone = null; D.chainBy = null; D.chainMax = 0; D.solvedDone = null; D.solved = 0; D.fx.push({ kind: 'chainend' });
      // interruzione della CPU finita (S:P e Perfectron: dopo la catena dei loro effetti innescati)
      if (D.rq && (D.rq.ends = (D.rq.ends || 0) + 1) >= (D.rq.kind === 'sp' || D.rq.kind === 'perfectron' ? 2 : 1)) D.rq = null;
      break;
    case 40: D.oppEvent = D.meEvent = false; D.atkBy = null; D.turn++; D.tp = m.player; log(`Turno ${D.turn} · ${who(m.player)}`, 'turn'); D.fx.push({ kind: 'sound', name: 'turn' }); D.fx.push({ kind: 'banner', turn: D.turn, mine: m.player === D.me }); break;
    case 41:
      if (D.atkPose || D.fx.some(f => f.kind === 'attack')) D.fx.push({ kind: 'atkcancel' });   // fase finita: niente colpo in sospeso
      D.atk = null;
      D.phase = m.phase; D.ignPrio = D.sumPrio = false;
      if (D.cfg.steps) { D.bp = {}; if (m.phase === 8) bpEnter('start'); }
      if (m.phase >= 4) D.fx.push({ kind: 'sound', name: 'phase' });
      if (PHASE_BANNER[m.phase]) D.fx.push({ kind: 'banner', phase: m.phase, mine: D.tp === D.me });
      else D.fx.push({ kind: 'phaseui', phase: m.phase });
      break;
    case 90:
      if (m.player === D.me && D.phase === 1 && D.turn > 0) D.pendingDraw = { codes: m.drawn.map(c => c.code) };
      if (!D.sim && D.turn > 0) D.fx.push({ kind: 'draw', player: m.player, codes: m.drawn.map(c => c.code), mine: m.player === D.me });
      log(m.player === D.me ? `Peschi: ${m.drawn.map(c => nameOf(c.code)).join(', ')}` : `L'avversario pesca ${m.drawn.length}`); break;
    case 60: case 62: case 64:
      if (m.controller !== D.me) D.oppEvent = true; else D.meEvent = true;
      if (m.controller === D.me && D.tp === D.me) D.ignPrio = D.sumPrio = true;   // dopo una mia evocazione ho io la priorità (in Edison anche con un effetto Ignizione)
      // evocato da Fallen Paradise: immune alle Magie/Trappole attivate dall'avversario (la CPU non ci spreca Impermanence)
      if (m.type === 62 && D.solving && (D.chainLinks[D.solving] || {}).code === CC.paradiso) (D.immuni || (D.immuni = new Set())).add(keyOf(m.controller, m.location, m.sequence));
      if (m.type === 60) D.normTurn = D.turn;                                                     // Evocazione Normale già usata
      if (m.controller === D.me && m.code === H.dreadmaster) D.dreadTurn = D.turn;               // i Destiny HERO avversari non si possono distruggere per questo turno
      log(`${who(m.controller)}: ${{ 60: 'Evocazione Normale', 62: 'Evocazione Speciale', 64: 'Evocazione di Scoperta' }[m.type]} di ${nameOf(m.code)}`);
      if (m.type === 64) pushFlip(keyOf(m.controller, m.location, m.sequence), m.code);
      // evocazioni Normali e Speciali dell'avversario in questo turno (contatore su Nibiru in mano)
      if (m.controller !== D.me && m.type !== 64) { if (!D.oppSum || D.oppSum.turn !== D.turn) D.oppSum = { turn: D.turn, n: 0 }; D.oppSum.n++; }
      D.fx.push({ kind: 'summon', key: keyOf(m.controller, m.location, m.sequence), code: m.code, how: m.type, mine: m.controller === D.me,
        oppSum: D.oppSum && D.oppSum.turn === D.turn ? D.oppSum.n : 0 });
      break;
    case 53: // POS_CHANGE: una carta coperta viene scoperta: si gira in 3D
      if ((m.location === L.MZONE || m.location === L.SZONE) && (m.prev_position & 0xA) && (m.position & 0x5)) {
        pushFlip(keyOf(m.controller, m.location, m.sequence), m.code);
        if (D.cfg.steps && D.bp && D.bp.cur === 'ds1' && !D.chainMax && D.bp.t === keyOf(m.controller, m.location, m.sequence)) bpEnter('reveal');
      }
      break;
    case 160: {   // CARD_HINT: nome dichiarato scritto sulla carta (es. Mind Scan). 0 = scaduto
      if (m.card_hint !== 2) break;
      const k = keyOf(m.controller, m.location, m.sequence), code = Number(m.description), link = D.chainLinks[D.solving], cell = D.state && cardAt(k), c = link && link.key === k ? link.code : (cell && cell.c && cell.c.code) || 0, nomi = D.nomi || (D.nomi = new Map());
      if (!code || !info(code)) { nomi.delete(k); break; }
      if (!NEGA_NOME.test((info(c) || {}).desc || '')) break;   // altre carte dichiarano un nome senza negarne gli effetti
      nomi.set(k, { code, by: c });
      log(`${nameOf(c)}: negati gli effetti di ${nameOf(code)}`, 'chain');
      if (!D.sim) D.fx.push({ kind: 'nomeneg', code, key: k, by: c, mine: m.controller === D.me });
      break;
    }
    case 56: D.locked = m.field_mask >>> 0; break;   // zone che il motore non lascia usare
    case 54: log(m.controller === D.me && m.code ? `Tu: posizioni ${nameOf(m.code)} (coperta)` : `${who(m.controller ?? D.tp)}: posiziona una carta coperta`); break;   // le carte coperte dell'avversario restano segrete
    case 70:
      D.ignPrio = D.sumPrio = false;
      D.chainBy = m.controller;
      if (m.controller === D.me) D.humanActs = (D.humanActs || 0) + 1;
      if (m.controller === D.me && D.tp === D.me) D.oppActs = (D.oppActsTurn === D.turn ? D.oppActs || 0 : 0) + 1, D.oppActsTurn = D.turn;
      D.chainLinks[m.chain_size] = { code: m.code, key: keyOf(m.controller, m.location, m.sequence), mine: m.controller === D.me, desc: `${m.description ?? ''}@${m.location}`, n: m.chain_size };
      if (D.handToST && D.handToST === D.chainLinks[m.chain_size].key) D.chainLinks[m.chain_size].fromHand = true;
      D.handToST = null;
      D.lastLink = D.chainLinks[m.chain_size];
      D.chainMax = Math.max(D.chainMax || 0, m.chain_size);
      if (m.controller !== D.me) D.oppEvent = true; else D.meEvent = true;
      if (m.controller === D.me && m.code === CC.fuwalos) D.fuwTurn = D.turn;   // Fuwalos attivata dall'avversario: combo senza Deck ed Extra Deck
      if (m.controller === D.me && m.code === CC.purulia) D.purTurn = D.turn;
      if (m.controller === D.me && m.code === H.droll) D.drollTurn = D.turn;
      if (m.controller === D.me && m.code === RC.e4) D.e4Turn = D.turn;   // regole CPU: Angelechy Opening to e4 attivata dall'avversario della CPU
      log(`Catena ${m.chain_size}: ${nameOf(m.code)} (${who(m.controller)})`, 'chain');
      D.fx.push({ kind: 'chain', key: keyOf(m.controller, m.location, m.sequence), code: m.code, n: m.chain_size, mine: m.controller === D.me, desc: `${m.description ?? ''}@${m.location}` });
      break;
    case 75: case 76: {
      const link = D.chainLinks[m.chain_size];
      if (link && link.mine && link.code === CC.fuwalos) D.fuwTurn = 0;
      if (link && link.mine && link.code === CC.purulia) D.purTurn = 0;   // negata: si torna alla combo normale
      log(`  …${link ? nameOf(link.code) + ': ' : ''}${m.type === 75 ? 'attivazione annullata' : 'effetto annullato'}`, 'chain');
      // l'animazione va sulla carta negata; il raggio parte dalla carta che nega (l'anello che si sta risolvendo)
      if (link) {
        const key = link.key, kl = +String(key).split('|')[1];
        // posizione della carta adesso (a fine catena potrebbe essere già nel Cimitero)
        const rect = !D.sim && (kl === L.MZONE || kl === L.SZONE) ? UI.rectOfKey(key) : null;
        D.fx.push({ kind: 'negate', code: link.code, key, rect,
          mine: link.mine, n: m.chain_size, act: m.type === 75,
          by: D.solving && D.solving !== m.chain_size && D.chainLinks[D.solving] ? (({ key, code, mine }) => ({ key, code, mine }))(D.chainLinks[D.solving]) : null });
      }
      break;
    }
    case 91: D.lp[m.player] = Math.max(0, D.lp[m.player] - m.amount); log(`${who(m.player)}: −${m.amount} LP`, 'dmg'); break;
    case 92: D.lp[m.player] += m.amount; log(`${who(m.player)}: +${m.amount} LP`); break;
    case 94: D.lp[m.player] = m.lp; break;
    case 100: D.lp[m.player] = Math.max(0, D.lp[m.player] - m.amount); log(`${who(m.player)} paga ${m.amount} LP`); break;
    case 110:
      D.atkBy = m.card.controller;
      D.atk = { p: m.card.controller, seq: m.card.sequence, bers: m.target && m.target.location ? m.target.sequence : null };   // attacco in corso (regole CPU Edison)
      if (m.card.controller !== D.me) D.oppEvent = true;
      {
        // nome di chi attacca e del bersaglio (dalla fotografia del campo; coperto = "un mostro coperto")
        const nm = c => { const x = c && D.state && D.state[c.controller] && (D.state[c.controller].m || [])[c.sequence]; return x && x.code && !(x.position & 0xA) ? nameOf(x.code) : 'un mostro coperto'; };
        log(`${who(m.card.controller)}: ${nm(m.card)} attacca ${m.target && m.target.location ? nm(m.target) : 'direttamente'}`, 'atk');
      }
      if (D.cfg.steps) {
        const a = keyOf(m.card.controller, m.card.location, m.card.sequence), old = D.bp;
        // lo stesso attacco che riparte con un altro bersaglio è un replay, non una nuova dichiarazione
        const again = !!(old && old.a === a && ['attack', 'rep', 'pre'].includes(old.cur));
        D.bp = { a, skip: again && old.skip, t: m.target && m.target.location ? keyOf(m.target.controller, m.target.location, m.target.sequence) : null };
        const tc = m.target && m.target.location && !D.sim && D.state ? (D.state[m.target.controller].m || [])[m.target.sequence] : null;
        D.bp.hid = !!(tc && tc.position & 0xA);
        bpEnter(again ? 'rep' : 'attack');
      }
      D.fx.push({ kind: 'attack', key: keyOf(m.card.controller, m.card.location, m.card.sequence),
        tkey: m.target ? keyOf(m.target.controller, m.target.location, m.target.sequence) : null, attacker: m.card.controller,
        lethal: predictLethal(m) });
      break;
    case 83: { // BECOME_TARGET: carte prese come bersaglio o scelte da un effetto (distruggere, bandire…)
      D.presi = (D.presi || []).concat((m.cards || []).map(c => ({ n: D.chainMax || 0, p: c.controller, loc: c.location & 0x3ff, seq: c.sequence })));
      if (D.sim) break;
      const by = D.lastReq ? D.lastReq.player : D.tp;
      for (const c of m.cards || []) {
        const el = UI.locEl(c);
        const loc = c.location & 0x3ff;
        const cell = loc === L.MZONE || loc === L.SZONE || !D.state ? null : cardAt(keyOf(c.controller, loc, c.sequence));
        D.fx.push({ kind: 'target', key: loc === L.MZONE || loc === L.SZONE ? keyOf(c.controller, loc, c.sequence) : null,
          p: c.controller, loc, seq: c.sequence, pcode: cell && cell.c ? cell.c.code || 0 : 0, ppos: cell && cell.c ? cell.c.position || 0 : 0,
          rect: el ? UI.cardRect(el) : null, mine: by === D.me, hold: D.chainBy !== null && D.chainBy !== undefined, link: D.chainMax || 0, code: c.code,
          label: D.chainBy !== null && D.chainBy !== undefined ? targetLabel(c) : '' });   // per l'anello della catena nel 3D
      }
      // il bersaglio si scrive anche nell'anello della catena, così si legge nella finestra "Vuoi attivare…"
      const link = D.chainBy !== null && D.chainBy !== undefined && D.chainLinks[D.chainMax];
      if (link) for (const c of m.cards || []) { const t = targetLabel(c); if (t && !(link.targets || (link.targets = [])).includes(t)) link.targets.push(t); }
      break;
    }
    case 113: D.atk = null; if (!D.cfg.steps) D.fx.push({ kind: 'strike' }); break;          // DAMAGE_STEP_START: l'attacco va a segno
    case 111:   // BATTLE: calcolo dei danni. In Duella Enhanced il colpo arriva qui, nel momento reale
      if (D.cfg.steps) { D.fx.push({ kind: 'strike' }); if (D.bp) { D.bp.struck = true; D.bp.res = m; } }
      break;
    case 114:   // DAMAGE_STEP_END: si torna al Battle Step
      if (D.cfg.steps) { if (!D.bp || !D.bp.struck) D.fx.push({ kind: 'atkcancel' }); D.bp = { cur: 'battle' }; }
      break;
    case 112: D.atk = null; D.fx.push({ kind: 'atkcancel' }); break;       // ATTACK_DISABLED: attacco annullato
    case 31: // CONFIRM_CARDS: carte rivelate
      if (m.player === D.me && m.cards.some(c => c.controller !== D.me)) {
        const t = 'Carte rivelate: ' + m.cards.map(c => nameOf(c.code)).join(', ');
        log(t); if (!D.sim) UI.toast(t);
      }
      break;
    case 50: { // MOVE: una carta cambia posto
      const { from, to } = m;
      if (from && m.card && (from.location === L.MZONE || from.location === L.SZONE) && from.overlay_sequence === undefined && (!to || to.location !== from.location)) effLeave(from.controller, m.card);
      if (D.immuni && from) {   // l'immunità segue il mostro se cambia zona, e finisce quando lascia il campo
        const k = keyOf(from.controller, from.location, from.sequence);
        if (D.immuni.delete(k) && to && to.location === L.MZONE) D.immuni.add(keyOf(to.controller, to.location, to.sequence));
      }
      if (D.nomi && from) D.nomi.delete(keyOf(from.controller, from.location, from.sequence));   // via la carta, via la negazione
      if (!from || !to || !from.location || !to.location) break;
      // Magia/Trappola attivata dalla mano: si sposta sul campo subito prima dell'anello (regole CPU: non è «una carta già sul terreno»)
      D.handToST = from.location === L.HAND && to.location === L.SZONE ? keyOf(to.controller, to.location, to.sequence) : null;
      if (to.location === L.DECK && from.location !== L.DECK) (D.tornate = D.tornate || new Set()).add(to.controller);   // carta rimessa nel Deck: se poi il motore lo mescola, si vede
      const el = UI.locEl(from);
      if (!D.sim) D.fx.push({ kind: 'move', code: m.card, from, to, rect: el ? UI.cardRect(el) : null, reason: m.reason });
      if ((to.location === L.GRAVE || to.location === L.REMOVED) && from.location !== to.location && m.card)
        log(`${nameOf(m.card)} → ${to.location === L.GRAVE ? 'Cimitero' : 'bandita'}`);
      break;
    }
    case 32:   // SHUFFLE_DECK: si mostra solo dopo che una carta è tornata nel Deck (non dopo ogni ricerca)
      if (D.tornate && D.tornate.delete(m.player) && !D.sim) D.fx.push({ kind: 'shuffle', player: m.player });
      break;
    case 130: log('Lancio di una moneta'); break;
    case 131: log('Lancio di un dado'); break;
    default:
      if (SELECTS.has(m.type)) D.req = m;
      if (m.type === 10 || m.type === 11) D.ignPrio = D.sumPrio = false;   // la finestra dopo l'evocazione è passata
  }
}

/* Edison, priorità: ho appena evocato nella mia Main Phase e ho un effetto di mostro sul campo da usare prima dell'avversario */
function ignPriority(req) {
  if (!D.ignPrio || D.cfg.rules !== 'edison' || !(D.cfg.rv >= 2)) return false;
  if (D.tp !== D.me || !(D.phase === 4 || D.phase === 256) || D.chainMax) return false;
  if (!req.selects.some(c => c.controller === D.me && (c.location === L.MZONE || (D.cfg.rv >= 3 && c.location === L.GRAVE)))) return false;
  D.ignPrio = D.sumPrio = false;
  return D.prioAsk = true;
}
/* catene su Auto: ho appena evocato nella mia Main Phase e posso attivare qualcosa, quindi tocca a me decidere per primo */
function sumPriority() {
  if (!D.sumPrio || D.tp !== D.me || !(D.phase === 4 || D.phase === 256) || D.chainMax) return false;
  D.sumPrio = false; D.prioAsk = 'sum';
  return true;
}

/* ============================================================
   DUELLA ENHANCED: la Battle Phase passo per passo.
   I passi non sono simulati: li annuncia il motore (HINT_EVENT 24, 40-44, inizio fase, attacco, carta scoperta).
   Quando ne inizia uno ci si ferma prima che succeda altro; se hai carte attivabili si apre direttamente la scelta.
   ============================================================ */
const BP_HINT = { 24: 'pre', 40: 'ds1', 41: 'ds3', 42: 'ds4', 43: 'ds5', 44: 'ds7', 45: 'ds5' };
const bpEd = () => D.cfg.rules === 'edison';
/* Edison: timing 5 (danno) e 6 (FLIP, "dopo il calcolo") separati. Nei duelli salvati prima della v133 sono uniti */
const bpSplit = () => bpEd() && edSwitch.has(D.h);
const bpOrder = () => ['attack', 'pre', 'ds1', 'reveal', 'ds3', 'ds4', 'ds5', ...(bpSplit() ? ['ds6'] : []), 'ds7'];
const BP_TXT = {
  start: { n: 'Start Step', t: 'Inizio della Battle Phase', h: 'Si entra nella Battle Phase. Nessun attacco è stato ancora dichiarato.',
    c: 'Magie Rapide, Trappole ed effetti rapidi (es. Threatening Roar).' },
  attack: { n: 'Battle Step', t: "Dichiarazione d'attacco", h: "L'attacco è dichiarato e il bersaglio è scelto.",
    c: "Carte che rispondono all'attacco (es. Mirror Force), Magie Rapide, Trappole ed effetti rapidi." },
  pre: { n: 'Battle Step', t: 'Prima del Damage Step', h: "Ultimo momento per fermare l'attacco prima del Damage Step. Mirror Force non si può più attivare.",
    c: 'Magie Rapide, Trappole ed effetti rapidi (es. Book of Moon, Mystical Space Typhoon).' },
  ds1: { n: '1', t: 'Inizio del Damage Step', h: 'Un mostro attaccato coperto è ancora COPERTO.',
    c: 'Effetti "all\'inizio del Damage Step" (es. Catastor), carte che cambiano ATK/DEF (es. Shrink), Trappole Contro, effetti di mostro che negano un\'attivazione.' },
  reveal: { n: '2', t: 'Il mostro coperto viene scoperto', h: 'Il mostro attaccato si gira. I suoi effetti Continui valgono subito; gli effetti FLIP aspettano il passo dopo il calcolo.',
    c: 'Niente in questo istante.' },
  ds3: { n: '3', t: 'Prima del calcolo dei danni', h: 'I due mostri sono scoperti. Ultima occasione per le carte come Shrink o Rush Recklessly.',
    c: 'Carte che cambiano ATK/DEF, effetti "prima del calcolo dei danni", Trappole Contro, effetti di mostro che negano un\'attivazione.' },
  ds4: { n: '4', t: 'Calcolo dei danni', h: 'Si confrontano ATK e DEF, poi si infligge il danno. Shrink e simili qui non si possono attivare.',
    c: 'Solo effetti "durante il calcolo dei danni" (es. Kuriboh), Trappole Contro ed effetti di mostro che negano un\'attivazione.' },
  ds5: { n: '5', t: 'Dopo il calcolo dei danni', h: 'Il danno è stato inflitto. Un mostro distrutto in battaglia resta ancora sul campo.',
    c: 'Effetti FLIP (es. Ryko), effetti che scattano con il danno o dopo il calcolo, Trappole Contro, effetti di mostro che negano un\'attivazione.' },
  rep: { n: 'Battle Step', t: "Replay dell'attacco", h: "I mostri dell'avversario sono cambiati: l'attacco continua con il bersaglio scelto adesso. Non è una nuova dichiarazione d'attacco.",
    c: "Magie Rapide, Trappole ed effetti rapidi, effetti che scattano quando un mostro viene scelto come bersaglio. Mirror Force e le altre risposte alla dichiarazione non si possono più attivare." },
  ds6: { n: '6', t: 'Effetti dopo il calcolo dei danni', h: 'Si attivano gli effetti FLIP e quelli "dopo il calcolo dei danni". I mostri distrutti in battaglia sono ancora sul campo, ma i loro effetti Continui non valgono più.',
    c: 'Effetti FLIP (es. Ryko), effetti "dopo il calcolo dei danni", Trappole Contro, effetti di mostro che negano un\'attivazione.' },
  off: { n: '', t: 'Battaglia interrotta', h: '',
    c: 'Effetti innescati, Trappole Contro, effetti di mostro che negano un\'attivazione.' },
  ds7: { n: '6', t: 'Fine del Damage Step', h: 'I mostri distrutti in battaglia vanno al Cimitero.',
    c: 'Effetti "quando viene distrutto in battaglia" (es. Giant Rat) o "quando distrugge un mostro in battaglia", Trappole Contro, effetti di mostro che negano un\'attivazione.' },
  end: { n: 'End Step', t: 'Fine della Battle Phase', h: 'Non ci sono altri attacchi: la Battle Phase sta per finire.',
    c: 'Magie Rapide, Trappole ed effetti rapidi, effetti "alla fine della Battle Phase".' }
};
/* numero del passo nel Damage Step: 7 tempi nel 2010, 5 oggi (scoprire il mostro fa parte del "prima del calcolo") */
const bpNum = k => (bpEd() ? { ds1: '1', reveal: '2', ds3: '3', ds4: '4', ds5: bpSplit() ? '5' : '5-6', ds6: '6', off: D.bp && D.bp.hid ? '6' : '7', ds7: '7' } : { ds1: '1', reveal: '2', ds3: '2', ds4: '3', ds5: '4', off: '4-5', ds7: '5' })[k];
const bpIsDs = k => k === 'reveal' || k === 'off' || /^ds/.test(k);
const bpTitle = k => bpIsDs(k) ? `Damage Step ${bpNum(k)} di ${bpEd() ? 7 : 5}` : BP_TXT[k].n;
/* cosa succede: il testo cambia se l'attacco è diretto o se il bersaglio era coperto */
const bpWhat = k => {
  const b = D.bp;
  if (k === 'off') return "Un effetto ha interrotto la battaglia prima del calcolo dei danni: niente danno e nessun mostro distrutto in battaglia."
    + (!b.hid ? '' : bpEd() ? " In Edison l'effetto FLIP del mostro scoperto si attiva lo stesso, anche se la carta non è più sul campo."
      : " Oggi l'effetto FLIP del mostro scoperto si attiva solo se la carta è ancora sul campo.");
  if (k === 'ds5' && bpSplit()) return b.t ? 'Il danno è stato inflitto. Gli effetti FLIP non si attivano ancora: aspettano il timing 6.' : 'Il danno è stato inflitto.';
  if (k === 'ds6' && !b.t) return 'Si attivano gli effetti "dopo il calcolo dei danni".';
  if (!b.t) {
    if (k === 'attack') return "L'attacco diretto è dichiarato.";
    if (k === 'ds1') return 'Attacco diretto: comincia il Damage Step.';
    if (k === 'ds3') return "Ultima occasione per cambiare l'ATK del mostro che attacca con carte come Shrink o Rush Recklessly.";
    if (k === 'ds4') return "Si calcola il danno dell'attacco diretto, poi lo si infligge. Shrink e simili qui non si possono attivare.";
    if (k === 'ds5') return 'Il danno è stato inflitto.';
    if (k === 'ds7') return "Il Damage Step finisce e si torna al Battle Step.";
  }
  if (k === 'ds1') return b.hid ? 'Il mostro attaccato è ancora COPERTO: gli effetti che controllano il suo Attributo o il suo Tipo, come Catastor, non si attivano.' : 'Comincia il Damage Step: i due mostri sono scoperti.';
  return BP_TXT[k].h;
};
const bpCan = k => k === 'ds5' && bpSplit() ? 'Effetti che scattano con il danno da combattimento (es. Don Zaloog, Gorz, Tragoedia), Trappole Contro, effetti di mostro che negano un\'attivazione.'
  : k === 'ds4' && bpEd() ? BP_TXT.ds4.c.replace('(es. Kuriboh)', '(es. Kuriboh, Honest, Kalut)') : BP_TXT[k].c;
const bpHintKey = m => {
  const k = m.type === 2 && m.hint_type === 1 ? BP_HINT[Number(m.hint)] || null : null;
  if (k === 'ds7' && D.bp && D.bp.a && !D.bp.calc) return 'off';          // fine del Damage Step senza calcolo dei danni
  return k === 'ds5' && Number(m.hint) === 43 && bpSplit() ? 'ds6' : k;
};
const bpOn = () => !!(D.cfg.steps && D.bp && D.bp.cur && (D.phase & (8 | 16 | 32 | 64 | 128)));
function bpEnter(key) {
  const b = D.bp || (D.bp = {});
  if (b.cur === key) return;                      // stesso passo ancora aperto (per esempio dopo una catena)
  b.cur = key; b.none = false; b.pend = !b.skip;
  if (key === 'ds4') b.calc = true;
  log(`▸ ${bpTitle(key)} · ${BP_TXT[key].t}`, 'bpstep');
}
/* true: il passo annunciato va mostrato adesso, prima di questi messaggi */
function bpHold(msgs) {
  const b = D.bp;
  if (!b || !b.pend) return false;
  if (D.sim || D.replay || D.watch) { b.pend = false; return false; }
  for (const m of msgs) {
    if (m.type === 2) { const k = bpHintKey(m); if (k && k !== b.cur) return true; continue; }
    if (m.type === 3) continue;
    if (m.type === 16 && !m.selects.length) { if (m.player === D.me) b.none = true; continue; }
    if (m.type === 16 && (m.player === D.me || (D.cfg.both && D.tp === D.me))) { b.pend = false; return false; }   // si apre subito la scelta
    return true;
  }
  return false;
}
function bpPause() {
  const myD = D, b = D.bp;
  b.pend = false; b.wait = true;
  b.go = () => { if (D !== myD || !b.wait) return; b.wait = false; UI.bpUI(); step(); };
  later(() => { if (D === myD && b.wait) { b.ready = true; UI.bpUI(); } }, Math.max(0, fxBusyUntil - vnow()) + 120);
}
function bpCardText(key, res) {
  const [p, loc, seq] = key.split('|').map(Number);
  const c = loc === L.MZONE && D.state && D.state[p] ? (D.state[p].m || [])[seq] : null;
  if (!c || !(c.code || c.position)) return 'non più sul campo';
  if (c.position & 0xA) return p === D.me ? `${nameOf(c.code)} (coperto)` : 'Mostro coperto';
  return `${nameOf(c.code)} · ${c.position & 0x1 ? 'ATK ' + (c.attack || 0) : 'DEF ' + (c.defense || 0)}${res && res.destroyed ? ' · distrutto' : ''}`;
}

/* risposte automatiche per me: niente da attivare in catena, ordinamenti, carta/forbice */
function autoMine(req) {
  switch (req.type) {
    case 16: {
      if (!req.selects.length) return { type: 8, index: null };
      if (req.forced && req.selects.length === 1) return { type: 8, index: 0 };
      if (req.forced) return null;
      if (bpOn()) { D.oppEvent = false; return null; }   // Duella Enhanced: nella battaglia si chiede sempre
      const mode = chainMode();
      if (mode !== 'never' && ignPriority(req)) { D.oppEvent = false; return null; }
      if (mode === 'never') return { type: 8, index: null };
      if (mode === 'auto' && sumPriority()) { D.oppEvent = false; return null; }
      // Auto: chiede solo se l'avversario ha appena fatto qualcosa (evocazione, attivazione, attacco)
      // o se c'è un effetto innescato da usare; altrimenti si va avanti da soli
      if (mode === 'auto' && !req.spe_count && !D.oppEvent) return { type: 8, index: null };
      D.oppEvent = false;
      return null;
    }
    case 21: case 25: return { type: 15, order: null };
    case 132: return { type: 20, value: 1 + rnd(3) };
    case 22: return counterAuto(req);
    case 14: return req.options.length === 1 ? { type: 4, index: 0 } : null;
  }
  return null;
}
function counterAuto(req) {
  let left = req.count;
  return { type: 13, counters: req.cards.map(c => { const n = Math.min(c.count, left); left -= n; return n; }) };
}

/* ============================================================
   IA dell'avversario (CPU)
   - 'off'    : fermo, pesca e passa
   - 'easy'   : gioca le carte in modo semplice, con un po' di casualità
   - 'normal' : sceglie bersagli e momenti in modo sensato, usa le hand trap
   ============================================================ */
/* Modalità Sperimentale, "Decido io per l'avversario": le sue risposte (catene, effetti innescati, bersagli) le scegli tu,
   così puoi provocare replay e catene particolari. Nel suo turno le mosse della Main Phase e gli attacchi restano alla CPU */
const ASK_OPP = new Set([12, 13, 14, 15, 16, 19, 20, 23, 26, 140, 141, 142, 143]);
function askForOpp(req, peek) {
  if (!D.cfg.both || D.sim || D.replay || D.watch || oppHook || !ASK_OPP.has(req.type)) return false;
  if (req.type !== 16) return D.tp === D.me;
  if (!req.selects.length) return false;
  // come per te: si chiede nella battaglia, quando c'è un effetto innescato o quando hai appena fatto qualcosa
  const yes = D.tp === D.me && (req.forced ? req.selects.length > 1 : bpOn() || !!req.spe_count || D.meEvent || D.chainMax > 0 || chainMode() === 'always');
  if (yes && !peek) D.meEvent = false;
  return yes;
}
let oppHook = null;   // solo per i test: risposte dell'avversario decise da fuori
function cpuAnswer(req) {
  if (oppHook && !D.sim) { const r = oppHook(req); if (r) return r; }
  const lvl = D.cfg.ai || 'off';
  if (lvl === 'off') return bot(req);
  try {
    const r = aiAnswer(req, lvl);
    if (r) return r;
  } catch (e) { console.warn('IA:', e); }
  return bot(req);
}

const aiCpu = () => 1 - D.me;
const chance = p => Math.random() < p;
const cardType = code => { const c = info(code); return c ? c.data.type : 0; };

/* ---------- staple del gioco moderno: quando usarle, scritto a mano (il testo da solo le fa capire male) ----------
   draw:   "pescano" se l'avversario continua a giocare (Maxx "C", Mulcharmy): appena possibile nel turno avversario
   punish: si attivano solo quando l'avversario ha già fatto qualcosa che le rende possibili (Nibiru, Droll): sempre
   neg:    interruzioni (Ash, Veiler, Imperm, Ghost…): solo sulla giocata che conta (le valuta chainThreat / la simulazione) */
const STAPLE = new Map([
  [23434538, 'draw'], [84192580, 'draw'], [42141493, 'draw'],
  [27204311, 'punish'], [94145021, 'punish'],
  [14558127, 'neg'], [97268402, 'neg'], [10045474, 'neg'], [59438930, 'neg'], [73642296, 'neg'], [52038441, 'neg'],
  [24508238, 'neg'], [24224830, 'neg'], [38814750, 'neg'], [65681983, 'neg'], [24299458, 'neg']
]);

/* ---------- cosa fa una carta, letto dal suo testo (una volta sola per carta) ---------- */
const TAGS = new Map();
function effTags(code) {
  if (TAGS.has(code)) return TAGS.get(code);
  const ci = info(code);
  const d = ci ? String(ci.desc || '').toLowerCase() : '';
  const t = ci ? ci.data.type : 0;
  const g = {
    search: /add (?:1|one|up to \w+|\w+)?[^.]{0,80}from your (?:deck|gy|graveyard)[^.]{0,30} to your hand|from your deck to your hand/.test(d),
    summon: /special summon/.test(d),
    fromDeckSS: /special summon[^.]{0,80}from your deck/.test(d),
    draw: /\bdraw (?:1|2|3|one|two|three)\b/.test(d),
    negate: /\bnegate\b/.test(d),
    destroy: /\bdestroy\b/.test(d),
    banish: /\bbanish\b/.test(d),
    bounce: /return[^.]{0,40}to the hand/.test(d),
    quick: /quick effect|during (?:either player's|your opponent's) turn/.test(d) || (t & T.TRAP) !== 0 || (t & 0x10000) !== 0,
    fromHand: /(?:discard this card|from your hand|send this card from (?:your|the) hand|reveal this card in your hand)/.test(d),
    onSummon: /if this card is (?:normal|special) summoned|when this card is (?:normal|special) summoned/.test(d),
    onNormal: /if this card is normal summoned|when this card is normal summoned/.test(d),
    gyEffect: /if this card is sent to the (?:gy|graveyard)|if this card is (?:destroyed|discarded|banished)|while this card is in your (?:gy|graveyard)|you can banish this card from your (?:gy|graveyard)/.test(d),
    oncePerTurn: /only use (?:this|each) effect/.test(d),
    lpCost: /pay \d+ lp/.test(d)
  };
  g.handtrap = !!(t & T.MONSTER) && g.quick && g.fromHand && (g.negate || g.destroy || g.banish || g.summon || g.draw);
  const st = STAPLE.get(code);
  if (st) { if (t & T.MONSTER) g.handtrap = true; if (st === 'neg') g.interrupt = true; g.staple = st; }
  g.interrupt = g.negate || ((g.destroy || g.banish || g.bounce) && g.quick);
  g.starter = g.search || g.fromDeckSS || g.draw;
  /* CPU Difficile: etichette più precise (Normale e Facile restano identiche a Duelist Lab).
     - un mostro che "si evoca da solo dalla mano" con un Quick Effect (Diabellstar…) NON è una hand trap: va giocato nel proprio turno
     - le staple che negano (Ash, Veiler…) restano interruzioni */
  const ht1 = g.handtrap, int1 = g.interrupt;
  const selfSS = /special summon this card(?: from your hand)?|special summon it/.test(d) && !/from your deck/.test(d);
  const ht2 = st ? !!(t & T.MONSTER) : !!(t & T.MONSTER) && g.quick && g.fromHand && !selfSS && (g.negate || g.destroy || g.banish || g.draw);
  const int2 = int1 || st === 'neg';
  delete g.handtrap; delete g.interrupt;
  Object.defineProperty(g, 'handtrap', { get: () => smartAI() ? ht2 : ht1, enumerable: true });
  Object.defineProperty(g, 'interrupt', { get: () => smartAI() ? int2 : int1, enumerable: true });
  TAGS.set(code, g);
  return g;
}
/* la CPU Difficile usa le regole migliorate (anche dentro i suoi duelli "ombra", che hanno la stessa configurazione) */
const smartAI = () => !!(D && D.cfg && D.cfg.ai === 'hard');

/* valore di una carta: più è alto, più conviene tenerla (o eliminarla all'avversario) */
function cardValue(cl) {
  const ci = info(cl.code);
  if (!ci) return 1200;                       // carta coperta o sconosciuta
  const t = ci.data.type, g = effTags(cl.code);
  let v = t & T.MONSTER ? Math.max(ci.data.attack, ci.data.defense * 0.8) + ci.data.level * 60 : 1400;
  if (t & T.MONSTER && isExtraType(t)) v += 600;
  if (g.interrupt) v += 700;                  // chi nega o toglie carte vale molto
  if (g.starter) v += 450;
  if (g.summon) v += 250;
  if ((cl.location & 0x3ff) === L.MZONE || (cl.location & 0x3ff) === L.SZONE) v += 300;   // sul terreno conta di più
  return v;
}
/* statistiche attuali di un mostro sul terreno */
function fieldMon(p, seq) {
  const list = E.core.duelQueryLocation(D.h, { flags: 1 | 2 | 8 | 256 | 512, controller: p, location: L.MZONE }) || [];
  return list[seq] || null;
}
function monsters(p) {
  return (E.core.duelQueryLocation(D.h, { flags: 1 | 2 | 8 | 256 | 512, controller: p, location: L.MZONE }) || [])
    .map((c, seq) => exists(c) ? Object.assign({ seq }, c) : null).filter(Boolean);
}
const handCodes = p => (E.core.duelQueryLocation(D.h, { flags: 1, controller: p, location: L.HAND }) || []).filter(exists).map(c => c.code);
const fieldCount = p => {
  const m = (E.core.duelQueryLocation(D.h, { flags: 1, controller: p, location: L.MZONE }) || []).filter(exists).length;
  const s = (E.core.duelQueryLocation(D.h, { flags: 1, controller: p, location: L.SZONE }) || []).filter(exists).length;
  return { m, s, all: m + s };
};
/* quanto "regge" un mostro bersaglio in battaglia */
function defenderStat(c, lvl) {
  if (c.position & 0xA) return lvl === 'easy' ? 0 : 1500;      // coperto: valore stimato
  return c.position & 0x1 ? c.attack : c.defense;
}
function aiUsedKey(c) { return `${D.turn}|${c.code}|${c.location}|${c.sequence}|${c.description}`; }
function aiCanUse(c, max = 2) { return ((D.aiUsed || (D.aiUsed = new Map())).get(aiUsedKey(c)) || 0) < max; }
function aiMark(c) { const m = D.aiUsed || (D.aiUsed = new Map()); m.set(aiUsedKey(c), (m.get(aiUsedKey(c)) || 0) + 1); }
const pickMax = (arr, f) => arr.reduce((b, x) => (b === null || f(x) > f(b) ? x : b), null);

/* indici ordinati per una selezione di carte, secondo il motivo della scelta (suggerimento del motore) */
const H_HARMFUL = [502, 503, 505, 507, 520, 549, 551, 575, 576, 577, 530];   // contro l'avversario
const H_COSTS = [500, 501, 511, 512, 513, 519, 531, 532, 533];                // costi e materiali: carte meno preziose
const fieldCard = c => [L.MZONE, L.SZONE].includes(c.location & 0x3ff) ? Object.assign({ seq: c.sequence }, q(c.controller, c.location & 0x3ff)[c.sequence]) : null;
function aiRank(list, hint, lvl) {
  const cpu = aiCpu();
  const idx = list.map((c, i) => i);
  if (lvl === 'easy' && chance(0.5)) return shuffle(idx);
  const allMine = list.every(c => c.controller === cpu);
  const inHand = new Map();
  if (hint === 506) for (const code of handCodes(cpu)) inHand.set(code, (inHand.get(code) || 0) + 1);
  const score = i => {
    const c = list[i], mine = c.controller === cpu, v = cardValue(c), g = effTags(c.code);
    // costi, materiali, scarti: prima le carte che hanno un effetto quando vanno al Cimitero, poi le meno preziose
    if (H_COSTS.includes(hint)) return mine ? -v - (D.cfg.ai === 'hard' && !D.sim && TESORI.includes(c.code) ? 20000 : 0) + (g.gyEffect ? 1500 : 0) : -99999;
    // mandare al Cimitero le proprie carte (dal Deck): quelle con effetti nel Cimitero
    if (hint === 504 && allMine) return (g.gyEffect ? 3000 : 0) + (g.summon ? 300 : 0) - v * 0.2;
    if (hint === 502 && cpuEd() && edVantaggio(fieldCard(c), c.controller)) return mine ? 2600 : -40000;   // Edison: Geartown e simili
    if (H_HARMFUL.includes(hint) || hint === 504) return mine ? -50000 - v : v;
    // aggiungere alla mano: chi fa partire la combo e non è già in mano
    if (hint === 506) {
      const dup = inHand.get(c.code) || 0;
      return (g.starter ? 2500 : 0) + (g.summon ? 1200 : 0) + (g.handtrap ? 900 : 0) + v * 0.3 - dup * 2200;
    }
    // evocare: il mostro più forte e con più effetti
    if (hint === 509 || hint === 508) return v + (g.onSummon ? 800 : 0) + (g.interrupt ? 600 : 0);
    return mine ? v : v * 0.5;
  };
  return idx.sort((a, b) => score(b) - score(a));
}

/* minaccia dell'ultima carta che l'avversario ha messo in catena (per decidere se interromperla) */
function chainThreat() {
  const l = D.chainBy === D.me ? D.lastLink : null;
  if (!l || !l.mine) return D.atkBy === D.me ? 2 : 0;
  const g = effTags(l.code), t = cardType(l.code);
  let th = 1;
  if (g.search || g.fromDeckSS || g.draw) th += 2;
  if ((g.search || g.fromDeckSS) && (D.oppActs || 0) <= 2) th += 1;   // primi passi della combo: lo starter
  if (g.summon) th += 1;
  if (g.negate || g.destroy || g.banish || g.bounce) th += 2;
  if (isExtraType(t)) th += 1;
  return th;
}

/* Evocazione Normale / posizionamento sensati per il gioco moderno:
   - gli hand trap (Ash Blossom, Maxx "C"…) restano in mano, non si evocano né si coprono;
   - un mostro senza effetti utili all'evocazione non si mette in Attacco se non batte nulla;
   - un mostro coperto solo a fine turno (Main Phase 2, o turno 1 senza battaglia) e solo se non ha effetti dalla mano */
function aiSummonOk(c, kind, req, lvl, anyPhase = false) {
  if (lvl === 'easy') return true;
  const g = effTags(c.code), ci = info(c.code), t = cardType(c.code);
  if (g.handtrap) return false;
  if (kind === 'summon') {
    if (g.onNormal || g.starter || g.summon || g.search) return true;
    if (!ci) return true;
    // senza effetti all'evocazione: va bene se regge in battaglia o se serve come materiale (c'è già qualcosa sul campo)
    const foes = monsters(D.me).filter(m => !(m.position & 0xA)).map(m => (m.position & 0x1 ? m.attack : m.defense) || 0);
    const best = Math.max(0, ...foes);
    if (ci.data.attack >= 1600 && ci.data.attack > best) return true;
    return monsters(aiCpu()).length > 0 && !(g.quick && g.fromHand);
  }
  // kind === 'set'
  // si copre in Main Phase 2 (o al turno 1, che non ha battaglia); anyPhase: solo "si potrebbe coprire?"
  const endOfTurn = D.phase === 256 || D.turn === 1 || !req.to_bp;
  if (!endOfTurn && !anyPhase) return false;
  if (g.fromHand && g.quick) return false;
  return !!(t & 0x200000) || !ci || ci.data.defense >= 1500;   // Scoperta (FLIP) o un buon muro
}

/* mossa della Main Phase: ogni azione possibile riceve un punteggio, si fa la migliore */
function aiIdle(req, lvl) {
  const cpu = aiCpu();
  D.aiSteps = (D.aiStepTurn === D.turn ? D.aiSteps || 0 : 0) + 1;
  D.aiStepTurn = D.turn;
  const oppField = fieldCount(D.me), myMons = monsters(cpu);
  const endOrBattle = () => {
    const canAttack = req.to_bp && D.turn > 1 && myMons.some(m => m.position & 0x1 && m.attack > 0);
    // qualcosa da coprire a fine turno: si passa per la Battle Phase fino alla Main Phase 2, come al tavolo
    const toSet = lvl !== 'easy' && req.to_bp && D.turn > 1 && (req.monster_sets.some(c => aiSummonOk(c, 'set', req, lvl, true))
      || req.spell_sets.some(c => cardType(c.code) & (T.TRAP | 0x10000)) || edBluff(req) >= 0);
    return { type: 1, action: (canAttack || toSet) && D.phase !== 256 ? 6 : 7, index: null };
  };
  if (D.aiSteps > (lvl === 'easy' ? 25 : 70)) return endOrBattle();
  const main2 = D.phase === 256;
  // ha già il danno per vincere (campo avversario vuoto): subito in battaglia
  if (!main2 && lvl !== 'easy' && req.to_bp && D.turn > 1 && !oppField.m) {
    const dmg = myMons.filter(m => m.position & 0x1).reduce((t, m) => t + (m.attack || 0), 0);
    if (dmg >= D.lp[D.me]) return { type: 1, action: 6, index: null };
  }
  const opts = [];
  const add = (sc, resp, c) => { if (sc > 0) opts.push({ sc, resp, c }); };
  req.activates.forEach((c, i) => {
    if (!aiCanUse(c) || edNo(c, 'idle')) return;
    const g = effTags(c.code), t = cardType(c.code), loc = c.location & 0x3ff;
    let sc = 40;
    if (g.search) sc += 45;
    if (g.fromDeckSS) sc += 40;
    if (g.draw) sc += 35;
    if (g.summon) sc += 25;
    if ((t & 0x80000) && loc === L.HAND) sc += 55;                       // Magia Terreno dalla mano
    if ((g.destroy || g.banish || g.bounce) && !g.summon && !g.search) sc += oppField.all || (cpuEd() && edColpo(c.code, c.description)) ? 30 : -60;   // rimozione: solo se c'è qualcosa (Edison: o se conviene, già visto da edNo)
    if (g.handtrap && loc === L.HAND && lvl !== 'easy') return;         // gli hand trap si tengono per il turno avversario
    if (g.handtrap && loc === L.HAND) sc -= 70;
    if (g.negate && !g.summon && !g.search) sc -= 40;                    // una negazione si usa in risposta
    if ((t & T.TRAP) && !(g.summon || g.search)) sc -= 30;               // trappole: meglio nel turno avversario
    if (g.lpCost && D.lp[cpu] < 2000) sc -= 50;
    add(sc, { type: 1, action: 5, index: i }, c);
  });
  req.special_summons.forEach((c, i) => {
    if (!aiCanUse(c, 1)) return;
    const g = effTags(c.code), t = cardType(c.code);
    let sc = 55 + cardValue(c) / 120;
    if (isExtraType(t)) sc += 8;
    if (g.onSummon) sc += 12;
    add(sc, { type: 1, action: 1, index: i }, c);
  });
  if (!main2 || lvl !== 'easy') {
    let summonable = 0;
    req.summons.forEach((c, i) => {
      if (!aiSummonOk(c, 'summon', req, lvl)) return;
      const g = effTags(c.code);
      summonable++;
      add(38 + cardValue(c) / 250 + (g.onNormal ? 30 : 0) + (g.starter ? 18 : 0) + (g.summon ? 10 : 0), { type: 1, action: 0, index: i }, null);
    });
    // mostro coperto: solo come ultima cosa del turno, mai in Main Phase 1 prima della battaglia
    if (!summonable) req.monster_sets.forEach((c, i) => { if (aiSummonOk(c, 'set', req, lvl)) add(cardType(c.code) & 0x200000 ? 10 : 4, { type: 1, action: 3, index: i }, null); });
  }
  // Trappole e Magie Rapide: si coprono, prima di passare il turno
  req.spell_sets.forEach((c, i) => {
    const t = cardType(c.code);
    // come si gioca oggi: le carte si coprono a fine turno (Main Phase 2), non prima di attaccare
    if ((t & T.TRAP) || (t & 0x10000)) add(main2 || !req.to_bp || D.turn === 1 ? 12 : lvl === 'easy' ? 6 : 0, { type: 1, action: 4, index: i }, null);
  });
  if (lvl !== 'easy' && (main2 || !req.to_bp || D.turn === 1)) { const i = edBluff(req); if (i >= 0) add(3, { type: 1, action: 4, index: i }, null); }
  if (!opts.length) return endOrBattle();
  opts.sort((a, b) => b.sc - a.sc);
  let pick = opts[0];
  if (lvl === 'easy') {
    if (!chance(0.75)) return endOrBattle();
    pick = opts[rnd(Math.min(3, opts.length))];
  }
  if (pick.c) aiMark(pick.c);
  return pick.resp;
}

function aiBattle(req, lvl) {
  const cpu = aiCpu();
  D.aiAtk = (D.aiAtkTurn === D.turn ? D.aiAtk || 0 : 0) + 1;
  D.aiAtkTurn = D.turn;
  const leave = { type: 0, action: req.to_m2 && lvl !== 'easy' ? 2 : 3, index: null };
  if (D.aiAtk > 12) return leave;
  // effetti rapidi in battaglia
  const chains = req.chains.map((c, i) => ({ c, i })).filter(({ c }) => aiCanUse(c, 1) && !effTags(c.code).handtrap && !edNo(c, 'battle'));
  if (chains.length && chance(lvl === 'easy' ? 0.3 : 0.5)) { aiMark(chains[0].c); return { type: 0, action: 0, index: chains[0].i }; }
  const foes = monsters(D.me);
  const opLp = D.lp[D.me];
  // colpo finale: se gli attacchi diretti bastano, si attacca diretto
  const directAtk = req.attacks.filter(a => a.can_direct).map(a => (fieldMon(cpu, a.sequence) || {}).attack || 0);
  const lethalNow = !foes.length && directAtk.reduce((s, x) => s + x, 0) >= opLp;
  let best = null;
  req.attacks.forEach((a, i) => {
    const me = fieldMon(cpu, a.sequence);
    if (!me) return;
    const atk = me.attack || 0;
    if (a.can_direct && !foes.length) { const sc = 100000 + atk + (lethalNow ? 50000 : 0); if (!best || sc > best.sc) best = { i, sc, atk }; return; }
    if (a.can_direct && atk >= opLp) { const sc = 200000; if (!best || sc > best.sc) best = { i, sc, atk }; return; }
    const beatable = foes.filter(f => atk > defenderStat(f, lvl) || (lvl === 'easy' && chance(0.15)));
    if (a.can_direct && lvl !== 'easy' && !beatable.length && atk > 0) { const sc = 50000 + atk; if (!best || sc > best.sc) best = { i, sc, atk }; return; }
    if (!beatable.length) return;
    // il bersaglio più prezioso; a parità, quello che fa più danno (mostri in Attacco)
    const val = f => cardValue(Object.assign({ location: L.MZONE }, f)) + (f.position & 0x1 ? (atk - f.attack) / 4 : 0);
    const tgt = pickMax(beatable, val);
    const sc = val(tgt) + (atk - defenderStat(tgt, lvl)) / 10;
    if (!best || sc > best.sc) best = { i, sc, atk };
  });
  if (best) { D.aiAtkVal = best.atk; return { type: 0, action: 1, index: best.i }; }
  return leave;
}

function aiChain(req, lvl) {
  if (req.forced) return { type: 8, index: 0 };
  const cpu = aiCpu();
  const opts = req.selects.map((c, i) => ({ c, i })).filter(({ c }) => aiCanUse(c, 1) && !edNo(c, 'chain'));
  if (!opts.length) return { type: 8, index: null };
  if (lvl === 'easy') {
    if (!chance(0.35)) return { type: 8, index: null };
    const o = opts[rnd(opts.length)]; aiMark(o.c); return { type: 8, index: o.i };
  }
  const reacting = D.chainBy === D.me || (D.atkBy === D.me && D.phase >= 8 && D.phase <= 128);
  const ownTurn = D.tp === cpu;
  const threat = reacting ? chainThreat() : 0;
  const atkThreat = D.atkBy === D.me && D.phase >= 8 && D.phase <= 128;
  const score = ({ c }) => {
    const g = effTags(c.code), t = cardType(c.code), loc = c.location & 0x3ff;
    // Maxx "C" / Mulcharmy: in risposta a una giocata dell'avversario in Main Phase (non a vuoto in Standby);
    // sotto un'interruzione su una giocata importante
    if (g.staple === 'draw') return !ownTurn && D.phase >= 4 && D.chainBy === D.me ? 100 : -1;
    if (g.staple === 'punish') return !ownTurn ? 140 : -1;
    if (c.code === ECON && cpuEd()) return 60;        // Edison: qui ci arriva solo quando serve (ecPiano)
    if (reacting) {
      // le interruzioni (hand trap, negazioni, rimozioni) si usano solo su qualcosa che conta
      if (g.handtrap || g.negate) return threat >= 3 ? 90 + threat * 5 : threat >= 2 && !ownTurn ? 40 : -1;
      if (g.destroy || g.banish || g.bounce) return threat >= 2 || atkThreat ? 70 : 20;
      return 30;                                     // altri effetti rapidi
    }
    // nel proprio turno: effetti innescati di mostri e carte nel Cimitero/mano (non le trappole)
    if (ownTurn && (loc === L.MZONE || loc === L.GRAVE || loc === L.HAND || loc === L.REMOVED || loc === L.SZONE) && !(t & T.TRAP)) {
      if (g.handtrap && loc === L.HAND) return -1;
      return 50 + (g.starter ? 20 : 0) + (g.summon ? 10 : 0);
    }
    // turno avversario, nessuna minaccia: trappole che evocano o pescano alla fine del turno
    if (!ownTurn && D.phase === 512 && (t & T.TRAP) && (g.summon || g.draw || g.search)) return 25;
    return -1;
  };
  const best = pickMax(opts, score);
  if (!best || score(best) <= 0) return { type: 8, index: null };
  aiMark(best.c);
  return { type: 8, index: best.i };
}

function aiSum(req) {
  const val = c => c.amount & 0xffff, val2 = c => c.amount >>> 16;
  const must = req.selects_must.reduce((a, c) => a + val(c), 0);
  const n = req.selects.length;
  const order = req.selects.map((c, i) => i).sort((a, b) => cardValue(req.selects[a]) - cardValue(req.selects[b]));
  if (n <= 14) {
    let best = null;
    for (let mask = 1; mask < (1 << n); mask++) {
      let sum = must, cnt = req.selects_must.length, cost = 0;
      const ids = [];
      for (let i = 0; i < n; i++) if (mask & (1 << i)) {
        const c = req.selects[i];
        sum += val(c); cnt++; cost += cardValue(c) - (effTags(c.code).gyEffect ? 900 : 0); ids.push(i);
      }
      const ok = req.select_max ? sum >= req.amount : (sum === req.amount);
      if (!ok || (req.max && (cnt < req.min || cnt > req.max))) continue;
      if (!best || cost < best.cost) best = { ids, cost };
    }
    if (best) return { type: 14, indicies: best.ids };
  }
  let sum = must; const pick = [];
  for (const i of order) { if (sum >= req.amount) break; pick.push(i); sum += val(req.selects[i]) || val2(req.selects[i]); }
  return { type: 14, indicies: pick.sort((a, b) => a - b) };
}

function aiAnswer(req, lvl) {
  const hint = D.aiHint || 0;
  const ed = edScelta(req);
  if (ed) return ed;
  switch (req.type) {
    case 11: return aiIdle(req, lvl);
    case 10: return aiBattle(req, lvl);
    case 16: return aiChain(req, lvl);
    case 12: {
      // "vuoi usare l'effetto?": sì, tranne gli hand trap fuori luogo nel proprio turno
      if (lvl === 'easy') return { type: 2, yes: chance(0.7) };
      const g = effTags(req.code);
      return { type: 2, yes: !(g.handtrap && D.tp === aiCpu() && (!smartAI() || (req.location & 0x3ff) === L.HAND)) };
    }
    case 13: return { type: 3, yes: lvl === 'easy' ? chance(0.6) : true };
    case 14: return { type: 4, index: lvl === 'easy' ? rnd(req.options.length) : 0 };
    case 15: {
      const n = Math.max(req.min, 1);
      if (hint === 549 && D.aiAtkVal !== undefined) {   // bersaglio dell'attacco: il più prezioso tra quelli che batte
        const ok = req.selects.map((c, i) => ({ c, i })).filter(({ c }) => {
          const f = fieldMon(c.controller, c.sequence);
          return f && D.aiAtkVal > defenderStat(f, lvl);
        });
        if (ok.length) return { type: 5, indicies: [pickMax(ok, ({ c }) => cardValue(c)).i] };
      }
      return { type: 5, indicies: aiRank(req.selects, hint, lvl).slice(0, n).sort((a, b) => a - b) };
    }
    case 20: return { type: 12, indicies: aiRank(req.selects, 500, lvl).slice(0, req.min).sort((a, b) => a - b) };
    case 23: return aiSum(req);
    case 26: {
      if (req.can_finish && req.unselect_cards.length >= Math.max(req.min, 1)) return { type: 7, index: null };
      if (!req.select_cards.length) return { type: 7, index: null };
      return { type: 7, index: aiRank(req.select_cards, hint, lvl)[0] };
    }
    case 19: {
      const ci = info(req.code);
      const strongest = Math.max(0, ...monsters(D.me).filter(m => !(m.position & 0xA)).map(m => m.attack || 0));
      // in Attacco se regge il confronto con i tuoi mostri, altrimenti in Difesa
      const atkPos = !ci || (ci.data.attack >= ci.data.defense && ci.data.attack >= Math.min(strongest, 2400)) || ci.data.attack >= 2500;
      const order = atkPos ? [1, 4, 2, 8] : [4, 1, 8, 2];
      for (const p of order) if (req.positions & p) return { type: 11, position: p };
      return null;
    }
    case 142: { // dichiara una carta: una del tuo deck che rispetta le condizioni
      for (const code of new Set(D.cfg.mine.cards)) {
        const c = info(code);
        try { if (c && (!req.opcodes || !req.opcodes.length || cardMatchesOpcode(c.data, req.opcodes))) return { type: 18, card: c.data.code }; } catch {}
      }
      return null;
    }
  }
  return null;
}

/* ============================================================
   CPU IN EDISON, tutti i livelli (richieste dell'utente del 30/12/2026, docs/cpu-istruzioni.md)
   1. Non distrugge (né bandisce) le proprie carte, a meno che ne ricavi un vantaggio vero (es. Geartown).
   2. Enemy Controller si posiziona coperta e si usa sul mostro che attacca, non a caso nel proprio turno.
   Funzioni: edNo (perché non si attiva), edColpo e edSpacco (chi verrebbe distrutto), edVantaggio (la carta propria che conviene
   distruggere), edBluff (la Magia da posizionare per bluff), ecPiano (quando e su chi si usa Enemy Controller), edScelta (le scelte dentro l'effetto).
   ============================================================ */
let edCpu = true;   // si spegne solo in tests/confronto.mjs, che confronta con Duelist Lab v141
const cpuEd = () => edCpu && bpEd();
const ECON = 98045062, GEARTOWN = 37694547, TREEBORN = 12538374;
/* cosa colpisce la carta, dal testo: { tipo: 'st' | 'm' | 'c', tutti, scoperti, altre }; null = non distrugge «una carta sul terreno» qualsiasi.
   desc = descrizione dell'effetto: per i mostri con più effetti dice se è proprio quello che distrugge */
function edColpo(code, desc) {
  const ci = info(code);
  if (!ci) return null;
  const d = String(ci.desc || '').toLowerCase(), t = ci.data.type;
  const TIPO = '((?:other )?(?:face-up |face-down |set )?)(spells?(?:\\/| and | or )traps?(?: cards?)?|spell cards?|monsters?|cards?)';
  const tutti = new RegExp(`(?:destroy|banish) (?:all|every) ${TIPO} on the field`).exec(d);
  const uno = tutti ? null : new RegExp(`target (?:1|up to (?:\\d|two|three)|\\d) ${TIPO} on the field[^.●]*?(?:destroy|banish)`).exec(d)
    || new RegExp(`(?:destroy|banish) (?:1|up to (?:\\d|two|three)|\\d) ${TIPO} on the field`).exec(d);
  const m = tutti || uno;
  if (!m) return null;
  if ((t & T.MONSTER) && desc) {   // Black Rose Dragon ha due effetti: conta quello che si sta attivando
    const x = descText(desc);
    if (x && x !== ci.name && !/destroy|banish|distrugg|bandi/i.test(x)) return null;
  }
  return { tipo: /^spell/.test(m[2]) ? 'st' : /^monster/.test(m[2]) ? 'm' : 'c', tutti: !!tutti, scoperti: /face-up/.test(m[1]), altre: /other/.test(m[1]), bandisce: !/destroy/.test(m[0]) };
}
/* distruggere questa propria carta sul terreno porta subito un mostro in campo (Geartown…). «Quando… puoi» perde il tempismo
   se la distruzione non è l'ultima cosa che succede: con una catena già aperta non conta. Vale anche al contrario (p = l'avversario):
   la sua Geartown scoperta non si distrugge, evocherebbe lui (il suo Deck la CPU non lo guarda: lo dà per scontato) */
function edVantaggio(c, p = aiCpu()) {
  const cpu = aiCpu();
  if (!c || !c.code || D.chainMax > 1 || (D.chainMax === 1 && D.chainBy !== cpu) || monsters(p).filter(m => m.seq < 5).length >= 5) return false;
  if (c.code === GEARTOWN && p !== cpu) return !(c.position & 0xA);
  if (c.code === GEARTOWN) return [L.HAND, L.DECK, L.GRAVE].some(l => q(cpu, l).some(x => {
    const ci = x && x.code ? info(x.code) : null;
    return ci && (ci.data.type & T.MONSTER) && /^Ancient Gear/.test(ci.name) && !/cannot be (?:normal summoned\/set\. must be )?special summoned/i.test(ci.desc || '');
  }));
  const ci = info(c.code);
  return !(c.position & 0xA) && !!ci && /(?:if|when) this (?:face-up )?card[^.:;●]{0,60} is (?:destroyed|sent)(?![^.:;●]*by battle(?! or))[^.:;●]*[:,;][^.●]*special summon/i.test(ci.desc || '');
}
/* perché quella carta non va attivata: colpirebbe solo carte della CPU, o più le sue che quelle dell'avversario (null = va bene) */
function edSpacco(c, desc) {
  const k = edColpo(c.code, desc);
  if (!k) return null;
  const cpu = aiCpu(), inCatena = new Set();
  // le Magie/Trappole Normali già attivate si risolvono lo stesso: distruggerle non serve
  for (let i = 1; i <= (D.chainMax || 0); i++) { const li = linkInfo(D.chainLinks[i]); if (normalSTLink(li)) inCatena.add(li.seq); }
  const carte = p => {
    const l = [];
    if (k.tipo !== 'st') l.push(...monsters(p).map(m => ({ ...m, loc: L.MZONE })));
    if (k.tipo !== 'm') l.push(...q(p, L.SZONE).map((x, seq) => ({ ...x, seq, loc: L.SZONE })).filter(x => exists(x) && !(p === D.me && inCatena.has(x.seq))));
    return l.filter(x => !(k.scoperti && (x.position & 0xA))
      && !(p === cpu && c.controller === cpu && x.loc === (c.location & 0x3ff) && x.seq === c.sequence && !(k.tutti && !k.altre && x.loc === L.MZONE)));
  };
  const sue = carte(D.me), mie = carte(cpu), rende = (x, p) => !k.bandisce && edVantaggio(x, p);   // bandita, Geartown non evoca
  if (!k.tutti) return sue.some(x => !rende(x, D.me)) || mie.some(x => rende(x, cpu)) ? null : sue.length ? 'aiuterebbe l\'avversario' : 'colpirebbe solo carte proprie';
  // distrugge tutto: conviene se l'avversario perde più della CPU (Magie/Trappole: a numero; con i mostri: a valore)
  const v = x => k.tipo === 'st' ? 1 : cardValue(Object.assign({}, x, { location: x.loc }));
  const conta = (l, p) => l.reduce((n, x) => n + (rende(x, p) ? -v(x) : v(x)), 0), perde = conta(mie, cpu), toglie = conta(sue, D.me);
  return toglie > perde ? null : sue.some(x => rende(x, D.me)) ? 'aiuterebbe l\'avversario' : 'distruggerebbe più carte proprie che dell\'avversario';
}
/* bluff (partita del 30/12/2026): una Magia come Heavy Storm che adesso non conviene si posiziona coperta, come fosse una Trappola.
   Solo a fine turno, se l'avversario ha mostri e la CPU non ha altre carte coperte; non con Treeborn Frog nel Cimitero, che non tornerebbe */
function edBluff(req) {
  if (!cpuEd() || D.tp !== aiCpu() || !monsters(D.me).length) return -1;
  const cpu = aiCpu();
  if (q(cpu, L.SZONE).some(x => exists(x) && (x.position & 0xA)) || inLoc(L.GRAVE, TREEBORN)) return -1;
  return (req.spell_sets || []).findIndex(c => (cardType(c.code) & T.SPELL) && !(cardType(c.code) & (LASTING | 0x10000)) && edSpacco(c));
}
/* Enemy Controller: { op: 0 cambia posizione | 1 prende il controllo, seq: zona del mostro avversario } o null (meglio tenerla) */
function ecPiano(c, kind) {
  const cpu = aiCpu(), foes = monsters(D.me).filter(m => !(m.position & 0xA));
  if (!foes.length) return null;
  if (kind === 'chain') {
    const ultimo = D.chainMax ? linkInfo(D.chainLinks[D.chainMax]) : null;
    if (ultimo && ultimo.p === cpu) return null;   // la CPU ha già risposto
    // la stanno distruggendo coperta: tanto vale usarla sul mostro in Attacco più forte
    const k = ultimo && ultimo.p === D.me && D.tp === D.me ? edColpo(ultimo.code) : null;
    const colpita = k && k.tipo !== 'm' && (c.location & 0x3ff) === L.SZONE && (k.tutti
      || (D.presi || []).some(x => x.n === D.chainMax && x.p === cpu && x.loc === L.SZONE && x.seq === c.sequence));
    if (colpita && D.phase < 256) {
      const att = pickMax(foes.filter(m => m.position & 0x1), m => m.attack || 0);
      if (att) return { op: 0, seq: att.seq };
    }
    // un mostro dell'avversario sta attaccando e farebbe danno: si mette in Difesa e l'attacco si ferma
    if (D.tp !== D.me || !D.atk || D.atk.p !== D.me) return null;
    const a = foes.find(m => m.seq === D.atk.seq);
    if (!a || !(a.position & 0x1)) return null;
    const t = D.atk.bers === null ? null : fieldMon(cpu, D.atk.bers), at = a.attack || 0;
    const male = t && exists(t) ? at > ((t.position & 0x1 ? t.attack : t.defense) || 0) : at >= 1000 || at >= D.lp[cpu];
    return male ? { op: 0, seq: a.seq } : null;
  }
  // nel proprio turno solo se un mostro della CPU può approfittarne subito in battaglia
  if (D.tp !== cpu || D.turn < 2 || (kind === 'idle' && D.phase !== 4)) return null;
  const miei = monsters(cpu).filter(m => (m.position & 0x1) && m.attack > 0);
  if (!miei.length) return null;
  const somma = miei.reduce((n, m) => n + m.attack, 0), debole = Math.min(...miei.map(m => m.attack)), solo = monsters(D.me);
  // prendere l'unico mostro avversario offrendo il più debole, se così si vince
  if (kind === 'idle' && solo.length === 1 && (foes[0].position & 0x1) && somma - debole + foes[0].attack >= D.lp[D.me]) return { op: 1, seq: foes[0].seq };
  const forte = Math.max(...miei.map(m => m.attack)), ora = m => (m.position & 0x1 ? m.attack : m.defense) || 0, poi = m => (m.position & 0x1 ? m.defense : m.attack) || 0;
  const b = pickMax(foes.filter(m => forte <= ora(m) && forte > poi(m)), m => cardValue(Object.assign({}, m, { location: L.MZONE })));
  return b ? { op: 0, seq: b.seq } : null;
}
/* perché in Edison la CPU non attiva questa carta adesso (null = può) */
function edNo(c, kind) {
  if (!c || !cpuEd()) return null;
  if (c.code === ECON) {
    const pi = ecPiano(c, kind);
    if (!pi) return 'si tiene coperta per la Battle Phase dell\'avversario';
    D.ec = { turn: D.turn, ...pi };
    return null;
  }
  return edSpacco(c, c.description);
}
/* le scelte dentro gli effetti: opzione e bersaglio di Enemy Controller; «vuoi distruggere?» solo se non si perde */
function edScelta(req) {
  if (!cpuEd()) return null;
  if (req.type === 12) return edSpacco({ code: req.code, controller: req.controller ?? aiCpu(), location: req.location || 0, sequence: req.sequence }, req.description) ? { type: 2, yes: false } : null;
  if (req.type === 13) {   // Ryko: «vuoi distruggere una carta?» mentre l'effetto si risolve
    const li = D.solving ? linkInfo(D.chainLinks[D.solving]) : null;
    return li && li.p === aiCpu() && edSpacco({ code: li.code, controller: li.p, location: li.loc, sequence: li.seq }) ? { type: 3, yes: false } : null;
  }
  if (!D.ec || D.ec.turn !== D.turn) return null;
  if (req.type === 14) {
    const i = (req.options || []).findIndex(o => BigInt(o) === (BigInt(ECON) << 20n) + BigInt(1 + D.ec.op));
    return i >= 0 ? { type: 4, index: i } : null;
  }
  const li = D.chainMax ? linkInfo(D.chainLinks[D.chainMax]) : null;
  if (req.type === 15 && li && li.p === aiCpu() && li.code === ECON) {
    const i = req.selects.findIndex(c => c.controller === D.me && (c.location & 0x3ff) === L.MZONE && c.sequence === D.ec.seq);
    if (i >= 0) return { type: 5, indicies: [i] };
  }
  return null;
}

/* ============================================================
   REGOLE DELLA CPU DIFFICILE scritte a mano (le istruzioni sono in docs/cpu-istruzioni.md)
   - Una Magia/Trappola Normale già attivata non si spacca in risposta: l'effetto si risolve lo stesso.
     Spaccare serve sulle carte che restano: Continue, Equipaggiamenti, Terreno (e i mostri messi come Magie Continue).
   - Uria (Inferno of the Sacred Beasts): il suo effetto che spacca si usa solo se l'avversario ha una di queste carte
     scoperta, e si sceglie quella (prima la Magia Terreno). Le carte coperte non si toccano.
   - Ghost Ogre & Snow Rabbit: se l'avversario ha attivato Angelechy Opening to e4 in questo turno, appena si attiva
     l'effetto di un mostro Angelechy piazzato nella zona Magie/Trappole, Ghost Ogre lo spacca (la combo si ferma subito).
   - Danni che farebbero perdere: se attivare una carta farebbe arrivare la CPU a 0 LP (Angelechy Destrier fa 500 danni
     a ogni attivazione; costi «paga X LP»), non la attiva. Può ancora evocare e attaccare senza attivare effetti;
     a fine turno mette in Difesa i mostri in Attacco che i mostri avversari batterebbero.
   hardRules: mosse che le regole impongono. hardVeto (chiamata da send): toglie una risposta vietata e ne sceglie un'altra.
   ============================================================ */
const RC = { uria: 23856331, ogre: 59438930, e4: 80565021, destrier: 55393975 };
const LASTING = 0x20000 | 0x40000 | 0x80000;   // Continua, Equipaggiamento, Terreno
function ruleLog(t) { if (COMBO_DBG) console.log('[regole] ' + t); else console.debug('[IA] regola: ' + t); }
/* carta scoperta nella zona Magie/Trappole che funziona finché resta lì */
function lastingST(c) {
  if (!exists(c) || !c.code || (c.position & 0xA)) return false;
  const t = (c.type || 0) | cardType(c.code);
  return !!(t & T.MONSTER) || !!(t & LASTING);
}
/* le carte di quel tipo dell'avversario della CPU (con la zona), la Magia Terreno per prima */
function oppLasting() {
  return q(D.me, L.SZONE).map((c, seq) => ({ c, seq })).filter(({ c }) => lastingST(c) && c.code !== H.city)   // Dark City distrutta evoca Dreadmaster: meglio lasciarla stare
    .sort((a, b) => (b.seq === 5) - (a.seq === 5));
}
function linkInfo(link) {
  if (!link) return null;
  const [p, loc, seq] = link.key.split('|').map(Number);
  return { p, loc, seq, code: link.code, t: cardType(link.code), fromHand: !!link.fromHand };
}
/* l'ultimo anello è una Magia/Trappola che non resta sul campo (Normale, Rapida, Contro) attivata dall'avversario della CPU */
const normalSTLink = li => !!li && li.p === D.me && !!(li.t & (T.SPELL | T.TRAP)) && !(li.t & LASTING) && !(li.t & T.MONSTER);
/* danni che la CPU subisce ogni volta che attiva una carta o un effetto */
function burnPerAct() {
  let n = 0;
  for (const c of q(D.me, L.SZONE)) if (exists(c) && c.code === RC.destrier && !(c.position & 0xA)) n += 500;
  return n;
}
function lpCost(code) { const ci = info(code); const m = ci && /pay (\d+) (?:Life Points|LP)/i.exec(ci.desc || ''); return m ? +m[1] : 0; }
const burnLethal = () => { const b = burnPerAct(); return b > 0 && D.lp[aiCpu()] <= b; };
const isUriaDestroy = c => !!c && c.code === RC.uria && (c.location & 0x3ff) === L.MZONE;
/* mostro con un effetto che si attiva per forza quando viene evocato («If this card is Normal Summoned: …» senza «You can») */
function forcedOnSummon(code) {
  const ci = info(code);
  return !!ci && /(?:If|When) this card is (?:Normal |Special |Flip |Tribute )?(?:or (?:Normal |Special |Flip )?)?Summoned[^:.]*:(?!\s*You can)/i.test(ci.desc || '');
}
/* perché una carta non si può attivare adesso (null: si può) */
function ruleBlocks(c, kind) {
  // Sacred Beast (22/12/2026): Fallen Paradise si paga solo dentro una combo o una tattica (mai mandando via mostri buoni);
  // Combined Assault dal Cimitero → The Chaotic Phantasmal solo dopo gli effetti di Raviel e Uria
  if (c && c.code === CC.paradiso && kind === 'idle' && effIdx(c) === 0 && (c.location & 0x3ff) === L.SZONE && !D.combo && inLoc(L.SZONE, CC.paradiso)) return 'Fallen Paradise si paga solo con Magie di troppo';
  if (c && c.code === CC.assalto && (c.location & 0x3ff) === L.GRAVE && !effettiSBUsati()) return 'prima gli effetti di Raviel e Uria';
  if (c && c.code === CC.desirae && (c.location & 0x3ff) === L.GRAVE && !fieldCount(D.me).all) return 'Desirae: nessuna carta avversaria, colpirebbe le proprie';
  if (c && c.code === CC.raviel && (c.location & 0x3ff) === L.MZONE && !D.combo && !(D.rq && D.rq.kind === 'raviel') && !ravielCost()) return 'Raviel offre solo Martyr ed Evocatore';
  if (!c) return null;
  { const no = edNo(c, kind); if (no) return no; }
  { const no = vietatoSB(c, kind); if (no) return no; }
  { const no = vietatoDH(c, kind); if (no) return no; }
  // Desirae (partita del 26/12/2026): non si spreca nel proprio turno, né contro effetti dalla mano o dal Cimitero, che non può fermare
  if (c.code === CC.desirae && (c.location & 0x3ff) === L.MZONE && effIdx(c) === 0 && !D.rq && !(D.combo && (comboStep() || {}).negaOppo)) {
    const li = D.chainBy === D.me && D.chainMax ? linkInfo(D.chainLinks[D.chainMax]) : null;
    if (!li || li.fromHand || (li.loc !== L.MZONE && li.loc !== L.SZONE)) return 'Desirae nega solo carte già sul terreno';
  }
  // Sequence fuori dalle combo: decidono le tattiche (Chaotic, Desirae, o Fiendsmith's Lacrima solo se poi evoca qualcosa)
  if (c.code === CC.sequence && kind === 'idle' && effIdx(c) === 0 && !D.combo) return 'Sequence: nessuna fusione utile';
  // A Bao A Qu: non si spacca una propria carta quando l'avversario non ne ha
  if (c.code === IC.abao && (c.location & 0x3ff) === L.MZONE && !fieldCount(D.me).all) return 'A Bao A Qu: l\'avversario non ha carte da distruggere';
  if (burnLethal()) return 'i danni per l\'attivazione la porterebbero a 0 LP';
  const cost = lpCost(c.code);
  if (cost && D.lp[aiCpu()] <= cost) return 'il costo in LP la porterebbe a 0';
  if (isUriaDestroy(c) && !oppLasting().length) return 'Uria: nessuna Continua/Equipaggiamento/Terreno scoperta da spaccare';
  if (kind === 'chain' && D.chainBy === D.me && D.chainMax) {
    const li = linkInfo(D.chainLinks[D.chainMax]);
    const g = effTags(c.code);
    if (normalSTLink(li) && g.destroy && !g.negate && !isUriaDestroy(c)) return 'non si spacca una Magia/Trappola Normale già attivata';
  }
  return null;
}
/* ---------- PARTITE DEL 29/12/2026 (docs/cpu-istruzioni.md, stessa data) ---------- */
/* mostro avversario che conta: dall'Extra Deck o da 2500 ATK in su */
const oppGrossi = () => monsters(D.me).filter(m => !(m.position & 0xA) && ((m.attack || 0) >= 2500 || isExtraType(cardType(m.code))));
/* Combined Assault nega e distrugge solo se, dopo la sua evocazione, ci sono 2 Sacred Beast di Livello 10 */
const assaltoNega = () => faceUpMine(SB).length >= 1 && SB.some(c => inLoc(L.HAND, c) + inLoc(L.GRAVE, c) > 0);
/* Magia attivata dalla mano che va a prendere carte nel Deck (es. Sacred Beasts Released): mentre si risolve è scoperta sul terreno */
const magiaCheCerca = li => !!li && li.loc === L.SZONE && !!(li.t & T.SPELL) && /from your Deck/i.test((info(li.code) || {}).desc || '');
function vietatoSB(c, kind) {
  const loc = c.location & 0x3ff, cpu = aiCpu();
  const li = kind === 'chain' && D.chainBy === D.me && D.chainMax ? linkInfo(D.chainLinks[D.chainMax]) : null;
  // Combined Assault coperta: solo per negare una carta avversaria sul terreno (o per fermare un attacco diretto)
  if (c.code === CC.assalto && loc === L.SZONE && !(D.atkBy === D.me && !monsters(cpu).length)
    && !(li && li.p === D.me && (li.loc === L.MZONE || li.loc === L.SZONE) && assaltoNega())) return 'Combined Assault si tiene per negare una carta sul terreno';
  // S:P (secondo effetto): serve un mostro avversario da bandire, mai due propri
  if (c.code === IC.sp && loc === L.MZONE && effIdx(c) === 1 && !monsters(D.me).some(m => !(m.position & 0xA))) return 'S:P: l\'avversario non ha mostri da bandire';
  // Infinite Impermanence: in risposta a un mostro sul terreno che attiva il suo effetto, non durante gli attacchi
  if (c.code === H.impermanence && kind === 'chain' && D.tp === D.me && !(li && li.p === D.me && li.loc === L.MZONE)) return 'Impermanence si tiene per l\'effetto di un mostro';
  if (c.code === H.impermanence && kind === 'chain' && li && D.immuni && D.immuni.has(D.chainLinks[D.chainMax].key)) return `${nameOf(li.code)} è immune: l'ha evocato Fallen Paradise`;
  // Lacrima nel turno avversario riporta Requiem: da solo non ferma niente
  if (c.code === CC.lacrima && loc === L.GRAVE && D.tp === D.me) return 'Requiem nel turno dell\'avversario non serve';
  return null;
}
/* evocazioni che non portano a niente: Relinquished Anima senza un mostro da prendere; Martyr da solo senza un Sacred Beast grande o Released */
function evocaInutile(c) {
  if (!c || D.combo || D.sim) return false;
  const cpu = aiCpu();
  if (c.code === CC.anima) return true;   // la evoca solo la tattica che le fa prendere un mostro
  if (c.code === CC.gustavMax) return D.lp[D.me] > 2000;   // fuori dalle combo userebbe due mostri di Livello 10 che servono di più: solo se i 2000 danni fanno vincere
  if (c.code !== CC.martire || (c.location & 0x3ff) !== L.HAND) return false;
  const st = q(cpu, L.SZONE).filter(x => x && x.code).map(x => x.code);
  return !SB.some(x => inLoc(L.HAND, x) + inLoc(L.GRAVE, x) + faceUpMine([x]).length) && !faceUpMine(SBMIN).length && !st.includes(CC.rombo) && !st.includes(CC.paradiso)
    && ![CC.rilascio, CC.rombo, CC.paradiso].some(x => inLoc(L.HAND, x));
}
/* a fine turno i mostri con poco ATK (Martyr, Uria piccola…) vanno in Difesa, se si può */
function deboleInDifesa(req) {
  const i = (req.pos_changes || []).findIndex(c => { const m = fieldMon(aiCpu(), c.sequence); return m && (m.position & 0x1) && !(cardType(m.code) & 0x4000000) && (m.attack || 0) <= 1000; });
  return i < 0 ? null : { type: 1, action: 2, index: i };
}
/* Fiendsmith's Lacrima mandata al Cimitero infligge 1200 danni: se bastano a vincere diventa materiale Link */
function colpoLacrima(req) {
  if (D.combo || D.lp[D.me] > 1200 || !faceUpMine([CC.fsLacrima]).length || D.bruciaTurn === D.turn) return null;
  const luce = q(aiCpu(), L.GRAVE).some(c => c && [CC.requiem, CC.lurrie, CC.lacrima, CC.incisore, CC.agnumday, CC.sequence, CC.desirae].includes(c.code));
  const altro = monsters(aiCpu()).filter(m => !(m.position & 0xA) && m.code !== CC.fsLacrima && !(cardType(m.code) & 0x4000000)).sort((a, b) => (a.attack || 0) - (b.attack || 0))[0];
  const link = [CC.ip, CC.sequence, CC.sp].find(x => (req.special_summons || []).some(c => c.code === x));
  if (!luce || !altro || !link) return null;
  D.bruciaTurn = D.turn;
  return mini('Fiendsmith\'s Lacrima al Cimitero: 1200 danni per vincere', [{ fa: 'evoca', carta: link, da: 'X', scelte: [[CC.fsLacrima, altro.code]] }, { fa: 'catena', carta: CC.fsLacrima }]);
}
/* fuori dalle combo i mostri migliori non diventano materiali Link: devono bastare gli altri */
const TESORI = [CC.chaotic, CC.gustavRocket, CC.raviel, CC.hamon, CC.uria, CC.desirae, CC.wp, CC.ip, CC.sp, H.dpe, H.chaos, H.darkLaw, H.dogma, H.dreadnought];   // W:P e I:P servono nel turno dell'avversario
function sprecoLink(c) {
  if (!c || D.combo || D.sim || (c.location & 0x3ff) !== L.EXTRA || !(cardType(c.code) & 0x4000000)) return false;
  const l = monsters(aiCpu()), altri = l.filter(m => !TESORI.includes(m.code));
  // il Link Rating sta al posto del Livello; un mostro Link vale come 1 o come il suo Link Rating
  const link = code => (cardType(code) & 0x4000000 ? Math.max(1, (info(code).data.level || 1) & 0xff) : 1);
  const n = link(c.code);
  return altri.length < l.length && (altri.length < Math.min(n, 2) || altri.reduce((t, m) => t + link(m.code), 0) < n);
}
/* Evocazione Normale (o Posizionamento) con tributi: vietata se per pagare servirebbe uno dei mostri migliori */
function sprecoTributo(c) {
  if (!c || D.combo || D.sim) return false;
  const ci = info(c.code), lv = ci ? (ci.data.level || 0) & 0xff : 0, serve = lv >= 7 ? 2 : lv >= 5 ? 1 : 0;
  const l = monsters(aiCpu()), altri = l.filter(m => !TESORI.includes(m.code)).length;
  return serve > 0 && altri < l.length && altri < serve;
}
/* mossa di ripiego nella Main Phase quando una regola vieta quella scelta: si sceglie solo tra le mosse permesse */
function ripiegoIdle(req) {
  const letale = burnLethal(), keep = (l, bad) => l.map((x, i) => i).filter(i => !bad(l[i]));
  const okS = keep(req.summons, c => (letale && forcedOnSummon(c.code)) || sprecoTributo(c) || evocaInutile(c)), okM = keep(req.monster_sets, sprecoTributo);
  const okP = keep(req.special_summons, c => (letale && forcedOnSummon(c.code)) || sprecoLink(c) || evocaInutile(c));
  const okA = keep(req.activates, c => ruleBlocks(c, 'idle'));
  const sub = Object.assign({}, req, { summons: okS.map(i => req.summons[i]), monster_sets: okM.map(i => req.monster_sets[i]), special_summons: okP.map(i => req.special_summons[i]), activates: okA.map(i => req.activates[i]) });
  let r = null;
  try { r = aiAnswer(sub, 'normal'); } catch {}
  const map = { 0: okS, 1: okP, 3: okM, 5: okA };
  if (r && r.type === 1 && map[r.action]) r = { type: 1, action: r.action, index: map[r.action][r.index] };
  return r || { type: 1, action: req.to_ep ? 7 : 6, index: null };
}
function hardVeto(req, resp) {
  if (req.type === 11 && resp && resp.type === 1 && resp.action === 7 && D.tp === aiCpu()) { const t = trappolaDaPosare(req) || (mazzoDH() ? null : deboleInDifesa(req)); if (t) return t; }
  if (req.type === 11 && resp && resp.type === 1 && resp.action === 7) {
    const i = edBluff(req);
    if (i >= 0) { ruleLog(`${nameOf(req.spell_sets[i].code)} posizionata per bluff`); return { type: 1, action: 4, index: i }; }
  }
  if (!resp) return resp;
  let list, kind;
  if (req.type === 11 && resp.type === 1 && (resp.action === 0 || resp.action === 3)) {
    const c = (resp.action ? req.monster_sets : req.summons)[resp.index];
    if (!resp.action && evocaInutile(c)) { ruleLog(`${nameOf(c.code)} non si evoca: da solo non porta a niente`); D.cpuPlan = null; return ripiegoIdle(req); }
    if (sprecoTributo(c)) { ruleLog(`${nameOf(c.code)} non si evoca: servirebbe offrire uno dei mostri migliori`); D.cpuPlan = null; return ripiegoIdle(req); }
  }
  // evocazioni: con i danni letali per ogni attivazione non si evoca un mostro che attiverebbe per forza il suo effetto
  if (req.type === 11 && resp.type === 1 && (resp.action === 0 || resp.action === 1) && (burnLethal() || (resp.action === 1 && (sprecoLink(req.special_summons[resp.index]) || evocaInutile(req.special_summons[resp.index]))))) {
    const letale = burnLethal(), no = c => (letale && forcedOnSummon(c.code)) || sprecoLink(c) || evocaInutile(c);
    const lists = { 0: req.summons, 1: req.special_summons }, c = lists[resp.action][resp.index];
    if (c && no(c)) {
      ruleLog(`${nameOf(c.code)} non si evoca: ${evocaInutile(c) ? 'qui non porta vantaggio' : sprecoLink(c) ? 'userebbe come materiale uno dei mostri migliori' : 'il suo effetto obbligatorio la porterebbe a 0 LP'}`);
      D.cpuPlan = null;
      if (D.combo) comboStop('fermata da una regola');
      return ripiegoIdle(req);
    }
    return resp;
  }
  if (req.type === 11 && resp.type === 1 && resp.action === 5) { list = req.activates; kind = 'idle'; }
  else if (req.type === 16 && !req.forced && resp.index != null) { list = req.selects; kind = 'chain'; }
  if (!list) return resp;
  const c = list[resp.index], why = ruleBlocks(c, kind);
  if (!why) {
    if (isUriaDestroy(c)) { D.ruleTarget = { code: RC.uria, turn: D.turn }; D.uriaTurn = D.turn; }   // il bersaglio lo sceglie la regola
    if (c && c.code === CC.raviel && (c.location & 0x3ff) === L.MZONE) D.ravielTurn = D.turn;
    return resp;
  }
  ruleLog(`${nameOf(c.code)} no: ${why}`);
  D.cpuPlan = null;
  if (D.combo) comboStop('fermata da una regola');
  if (kind === 'idle') return ripiegoIdle(req);
  const ok = list.map((x, i) => i).filter(i => !ruleBlocks(list[i], kind));
  const sub = Object.assign({}, req, { selects: ok.map(i => list[i]) });
  let r = null;
  try { r = aiAnswer(sub, 'normal'); } catch {}
  return r && r.index != null ? { type: 8, index: ok[r.index] } : { type: 8, index: null };
}
/* ---------- INTERRUZIONI nel turno dell'avversario (deck Sacred Beast + Fiendsmith, docs/cpu-istruzioni.md) ----------
   Una sola interruzione per ogni anello dell'avversario, in quest'ordine:
   1. W:P Fancy Ball → Perfectron Hydradrive Dragon (W:P + S:P) quando l'avversario ha almeno 2 mostri: li distrugge tutti
   2. Desirae: quando l'avversario attiva l'effetto di una carta sul campo, ne nega gli effetti, e nega anche un'altra
      sua carta scoperta (mai le carte della CPU)
   3. I:P Masquerena → S:P Little Knight quando l'avversario ha 2 o più carte scoperte; se c'è Desirae, solo dopo averla usata
      (materiali I:P + Desirae, altrimenti I:P + un Sacred Beast). S:P bandisce una carta, Desirae (al Cimitero) ne manda un'altra al Cimitero
   4. Combined Assault: quando l'avversario attiva l'effetto di una carta sul campo e Desirae non c'è (o è già usata):
      evoca Raviel o Hamon e, se può, nega e distrugge quella carta
   5. S:P (secondo effetto): quando l'avversario attiva qualcosa, bandisce un suo mostro e un Sacred Beast della CPU
      (mai S:P stesso se c'è W:P: serve per Perfectron)
   Aggiunte del 22/12/2026:
   - The Chaotic Phantasmal: nega il mostro che ha attivato l'effetto sul campo (fino a 3 volte per turno)
   - Raviel: con 2 o più mostri avversari (o uno grosso) offre 2 Sacred Beast e li distrugge (prima Martyr ed Evocatore;
     quelli di Livello 10 solo se non servono per The Chaotic Phantasmal)
   - Combined Assault dal Cimitero → The Chaotic Phantasmal, solo dopo gli effetti di Raviel e Uria
   Le scelte dentro questi effetti le fa interPick (D.rq attivo finché la catena non si chiude). */
const IC = { desirae: 82135803, ip: 65741786, sp: 29301450, wp: 4993187, perfectron: 13203964, assalto: 50147815, abao: 4731783, ash: 14558127,
  raviel: 96345184, hamon: 50251045, uria: 23856331 };
const SB = [IC.raviel, IC.hamon, IC.uria];
const SBMIN = [CC.martire, CC.evocatore];   // Sacred Beast piccoli: i primi da offrire
const faceUpMine = codes => monsters(aiCpu()).filter(m => codes.includes(m.code) && !(m.position & 0xA)).map(m => m.code);
const inLoc = (loc, code) => q(aiCpu(), loc).filter(c => c && c.code === code).length;
/* i 2 Sacred Beast che Raviel può offrire (null: non ci sono); grandi = anche quelli di Livello 10 */
function ravielCost(grandi) {
  const l = faceUpMine(SBMIN);
  if (grandi && l.length < 2) { const g = faceUpMine(SB), i = g.indexOf(IC.raviel); if (i >= 0) g.splice(i, 1); l.push(...g); }
  return l.length >= 2 ? l.slice(0, 2) : null;
}
/* Perfectron si può fare: W:P sul campo con S:P o I:P */
const perfPronto = () => onMyField(IC.wp) && (onMyField(IC.sp) || onMyField(IC.ip)) && inLoc(L.EXTRA, IC.perfectron) > 0;
/* i tre Sacred Beast possono diventare The Chaotic Phantasmal con Combined Assault: sono già tutti sul campo, oppure
   ce ne sono due e Combined Assault può evocare quello che manca (dalla mano o dal Cimitero) */
function trioPiano() {
  if (!inLoc(L.EXTRA, CC.chaotic)) return false;
  const manca = SB.filter(c => !faceUpMine([c]).length);
  if (!manca.length) return inLoc(L.GRAVE, IC.assalto) + inLoc(L.SZONE, IC.assalto) > 0;
  return manca.length === 1 && inLoc(L.SZONE, IC.assalto) > 0 && inLoc(L.HAND, manca[0]) + inLoc(L.GRAVE, manca[0]) > 0;
}
const effettiSBUsati = () => (D.ravielTurn === D.turn || !ravielCost() || perfPronto() || D.perfTurn === D.turn) && (D.uriaTurn === D.turn || !oppLasting().length);
const treBestie = () => SB.every(c => faceUpMine([c]).length);
const effIdx = c => Number(c.description || 0) - c.code * 1048576;
const onMyField = code => monsters(aiCpu()).some(m => m.code === code && !(m.position & 0xA));
/* carte scoperte dell'avversario della CPU: mostri scoperti e Magie/Trappole che restano */
function oppFaceUp() {
  const out = monsters(D.me).filter(m => !(m.position & 0xA)).map(m => ({ p: D.me, loc: L.MZONE, seq: m.seq, code: m.code, v: cardValue(Object.assign({ location: L.MZONE }, m)) }));
  for (const { c, seq } of oppLasting()) out.push({ p: D.me, loc: L.SZONE, seq, code: c.code, v: 900 + (seq === 5 ? 300 : 0) });
  return out.sort((a, b) => b.v - a.v);
}
const sameCard = (c, x) => c.controller === x.p && (c.location & 0x3ff) === x.loc && c.sequence === x.seq;
function interStart(name, extra) { D.rq = Object.assign({ name, turn: D.turn, used: [] }, extra || {}); ruleLog(name); }
function interRules(req) {
  const cpu = aiCpu();
  if (D.tp === cpu && req.type === 16 && !req.forced) return spNelMioTurno(req);
  if (D.tp !== D.me || req.type !== 16 || req.forced) return null;
  const mp = D.phase === 4 || D.phase === 256;
  const linkKey = D.chainMax ? `${D.chainMax}|${D.chainLinks[D.chainMax] && D.chainLinks[D.chainMax].key}` : null;
  const li = D.chainBy === D.me && D.chainMax ? linkInfo(D.chainLinks[D.chainMax]) : null;
  if (li && li.p !== D.me) return null;
  if (linkKey && D.rqDone === linkKey + '|' + D.turn) return null;   // a questo anello la CPU ha già risposto
  const find = (code, pred) => req.selects.findIndex(c => c.code === code && (c.location & 0x3ff) === L.MZONE && aiCanUse(c, 1) && (!pred || pred(c)));
  const take = (i, name, extra) => { if (linkKey) D.rqDone = linkKey + '|' + D.turn; aiMark(req.selects[i]); interStart(name, extra); return { type: 8, index: i }; };
  const oppMons = monsters(D.me).length;
  const fu = oppFaceUp();
  // effetto di una carta che era già sul terreno (non una Magia/Trappola appena attivata dalla mano)
  const onField = li && (li.loc === L.MZONE || li.loc === L.SZONE) && !li.fromHand;
  // 1. W:P → Perfectron
  // (con W:P + I:P direttamente, se i Sacred Beast servono tutti per The Chaotic Phantasmal o I:P non ha altro da fare)
  const trio = trioPiano(), risparmia = trio && (perfPronto() || D.perfTurn === D.turn);   // Perfectron pulisce il campo, Raviel non serve
  if (mp && oppMons >= 2 && (onMyField(IC.sp) || (onMyField(IC.ip) && (trio || !inLoc(L.EXTRA, IC.sp))))) {
    const i = find(IC.wp);
    if (i >= 0 && q(cpu, L.EXTRA).some(c => c && c.code === IC.perfectron)) { D.perfTurn = D.turn; return take(i, `W:P → Perfectron (l'avversario ha ${oppMons} mostri)`, { kind: 'perfectron' }); }
  }
  // Ash sulla Magia Continua o Terreno che cerca una carta dal Deck (es. Toon World the Perfect World): è lo starter
  if (onField && li.loc === L.SZONE && (li.t & T.SPELL) && (li.t & LASTING) && /add 1 [^.]*from your Deck to your hand/i.test((info(li.code) || {}).desc || '')) {
    const i = req.selects.findIndex(c => c.code === IC.ash && (c.location & 0x3ff) === L.HAND && aiCanUse(c, 1));
    if (i >= 0) { D.rqDone = linkKey + '|' + D.turn; ruleLog(`Ash Blossom su ${nameOf(li.code)} (cerca dal Deck)`); aiMark(req.selects[i]); return { type: 8, index: i }; }
  }
  // Gustav Rocket nega il mostro che cerca o evoca dal Deck (confermato dall'utente il 29/12/2026: giusto negare Hamon dalla mano)
  if (li && (li.t & T.MONSTER) && (effTags(li.code).search || effTags(li.code).fromDeckSS) && (li.loc === L.HAND || li.loc === L.MZONE)) {
    const i = find(CC.gustavRocket);
    if (i >= 0) return take(i, `Gustav Rocket nega ${nameOf(li.code)}`, { kind: 'nega', link: li });
  }
  // Infinite Impermanence su Evocatore, che sta per evocare un Sacred Beast (partita del 29/12/2026)
  if (onField && li.loc === L.MZONE && li.code === CC.evocatore && !(D.immuni && D.immuni.has(D.chainLinks[D.chainMax].key))) {
    const i = req.selects.findIndex(c => c.code === H.impermanence);
    if (i >= 0) return take(i, `Infinite Impermanence su ${nameOf(li.code)}`, { kind: 'nega', link: li });
  }
  // A Bao A Qu spacca la Magia/Trappola Continua o Terreno che ha appena attivato il suo effetto: se sparisce, l'effetto non si risolve
  if (onField && li.loc === L.SZONE && ((li.t & LASTING) || (li.t & T.MONSTER)) && handCodes(cpu).some(c => c !== IC.ash)) {
    const i = find(IC.abao);
    if (i >= 0) return take(i, `A Bao A Qu distrugge ${nameOf(li.code)} mentre attiva l'effetto`, { kind: 'abao', link: li });
  }
  // 2. Desirae nega la carta che ha attivato l'effetto (e un'altra dell'avversario)
  if (onField) {
    const i = find(IC.desirae, c => effIdx(c) === 0);
    if (i >= 0) { D.desiraeTurn = D.turn; return take(i, `Desirae nega ${nameOf(li.code)}`, { kind: 'desirae', link: li }); }
  }
  // The Chaotic Phantasmal nega il mostro che ha attivato l'effetto
  if (onField && li.loc === L.MZONE && fu.some(x => sameCard({ controller: x.p, location: x.loc, sequence: x.seq }, li))) {
    const i = req.selects.findIndex(c => c.code === CC.chaotic && (c.location & 0x3ff) === L.MZONE);
    const n = D.chaoticTurn === D.turn ? D.chaoticN || 0 : 0;
    if (i >= 0 && n < 3) { D.chaoticTurn = D.turn; D.chaoticN = n + 1; return take(i, `The Chaotic Phantasmal nega ${nameOf(li.code)}`, { kind: 'chaoticNeg', link: li }); }
  }
  // 3. I:P → S:P
  const desiraeHere = onMyField(IC.desirae);
  if (mp && fu.length >= 2 && (!desiraeHere || D.desiraeTurn === D.turn) && q(cpu, L.EXTRA).some(c => c && c.code === IC.sp)) {
    const partner = desiraeHere ? IC.desirae : trio && onMyField(IC.wp) ? null : SB.find(onMyField);   // (se c'è W:P e i tre servono per Chaotic, I:P va in Perfectron)
    const i = partner ? find(IC.ip) : -1;
    if (i >= 0) return take(i, `I:P → S:P Little Knight (materiale preferito: ${nameOf(partner)}; l'avversario ha ${fu.length} carte scoperte)`, { kind: 'sp', partner });
  }
  // 4. Combined Assault (Magia/Trappola coperta o scoperta della CPU)
  // (anche sulla Magia che cerca nel Deck, es. Released: fermare quella vale più di tutto il resto)
  if (((onField && !(desiraeHere && D.desiraeTurn !== D.turn)) || (li && li.fromHand && magiaCheCerca(li))) && assaltoNega()) {
    const i = req.selects.findIndex(c => c.code === IC.assalto && (c.location & 0x3ff) === L.SZONE && aiCanUse(c, 1));
    if (i >= 0) return take(i, `Combined Assault contro ${nameOf(li.code)}`, { kind: 'assalto', link: li });
  }
  // Raviel distrugge i mostri dell'avversario (anche in risposta a un attacco)
  const chaoticOk = inLoc(L.EXTRA, CC.chaotic) > 0;
  // (non mentre Combined Assault sta usando i tre Sacred Beast come materiali)
  const fusione = Array.from({ length: D.chainMax || 0 }, (_, n) => D.chainLinks[n + 1]).some(l => l && !l.mine && l.code === IC.assalto);
  if ((mp || D.atkBy === D.me) && !fusione && !risparmia && !protettiDH()) {   // con Perfectron pronto i Sacred Beast si tengono per The Chaotic Phantasmal
    const i = find(IC.raviel);
    // un Sacred Beast da 4000 si offre solo contro un mostro grosso o almeno 3 mostri (26/12/2026: sprecato contro Lacrima ed Engraver)
    const grosso = monsters(D.me).some(m => !(m.position & 0xA) && ((m.attack || 0) >= 2500 || isExtraType(cardType(m.code))));
    const cost = i >= 0 ? ravielCost((grosso || oppMons >= 3) && !(chaoticOk && treBestie() && (inLoc(L.GRAVE, IC.assalto) || inLoc(L.SZONE, IC.assalto)))) : null;
    if (cost && (oppMons >= 2 || (oppMons && grosso))) return take(i, `Raviel distrugge ${oppMons === 1 ? 'il mostro' : `i ${oppMons} mostri`} dell'avversario`, { kind: 'raviel', cost });
  }
  // Combined Assault dal Cimitero → The Chaotic Phantasmal: solo dopo gli effetti di Raviel e Uria (o se non servono)
  if (mp && chaoticOk && treBestie() && fu.some(x => x.loc === L.MZONE) && effettiSBUsati()) {
    const i = req.selects.findIndex(c => c.code === IC.assalto && (c.location & 0x3ff) === L.GRAVE && aiCanUse(c, 1));
    if (i >= 0) return take(i, 'Combined Assault dal Cimitero → The Chaotic Phantasmal', { kind: 'chaotic' });
  }
  // 5. S:P bandisce un mostro dell'avversario e un Sacred Beast della CPU
  // (senza W:P si bandisce S:P stessa: torna nella End Phase e i Sacred Beast restano; si aspetta un mostro che conta, o almeno due)
  if (li && fu.some(x => x.loc === L.MZONE) && (!onMyField(IC.wp) || SB.some(onMyField)) && (oppGrossi().length || oppMons >= 2)) {
    const i = find(IC.sp, c => effIdx(c) === 1);
    if (i >= 0) return take(i, 'S:P bandisce un mostro dell\'avversario', { kind: 'spban', link: li, mio: onMyField(IC.wp) ? 0 : IC.sp });
  }
  return null;
}
/* nel turno della CPU: se un mostro grosso dell'avversario risponde con il suo effetto, S:P bandisce lui e sé stessa fino alla End Phase */
function spNelMioTurno(req) {
  const li = D.chainBy === D.me && D.chainMax ? linkInfo(D.chainLinks[D.chainMax]) : null;
  if (!li || li.p !== D.me || li.loc !== L.MZONE || li.fromHand || !oppGrossi().some(m => m.seq === li.seq)) return null;
  const i = req.selects.findIndex(c => c.code === IC.sp && (c.location & 0x3ff) === L.MZONE && effIdx(c) === 1 && aiCanUse(c, 1));
  if (i < 0) return null;
  aiMark(req.selects[i]);
  interStart(`S:P bandisce ${nameOf(li.code)} fino alla End Phase`, { kind: 'spban', link: li, mio: IC.sp });
  return { type: 8, index: i };
}
/* scelte dentro gli effetti delle interruzioni */
function interPick(req) {
  const z = D.rq;
  if (!z || z.turn !== D.turn) { D.rq = null; return null; }
  const cpu = aiCpu();
  // effetti innescati della CPU in questa catena (S:P quando arriva, Desirae al Cimitero, Perfectron): si attivano
  if (req.type === 16) {
    const i = req.selects.findIndex(c => c.controller === cpu && [IC.sp, IC.desirae, IC.perfectron].includes(c.code) && aiCanUse(c, 1) && (c.location & 0x3ff) !== L.HAND
      && !(c.code === IC.sp && effIdx(c) === 1) && !(c.code === IC.desirae && effIdx(c) === 0));
    if (i >= 0) { aiMark(req.selects[i]); return { type: 8, index: i }; }
    return null;
  }
  if (req.type === 12) return { type: 2, yes: true };
  if (req.type === 13) return { type: 3, yes: true };
  const cards = req.type === 26 ? req.select_cards : req.selects;
  if (!cards || !cards.length || ![15, 20, 26].includes(req.type)) return null;
  const pickCodes = codes => { for (const code of codes) { const i = cards.findIndex(c => c.code === code); if (i >= 0) return i; } return -1; };
  // DPE: prima la propria carta da distruggere, poi quella dell'avversario
  if (z.kind === 'dpe' && !z.fatto) { const i = cards.findIndex(c => c.controller === cpu && c.code === z.mio); if (i >= 0) { z.fatto = true; if (req.type === 26) return { type: 7, index: i }; } }
  const isOpp = c => c.controller === D.me && !(c.code === H.angel && cards.some(x => x.controller === D.me && x.code !== H.angel)) && ((c.location & 0x3ff) === L.MZONE || (c.location & 0x3ff) === L.SZONE);
  const n = req.type === 26 ? 1 : Math.max(req.min || 1, 1);
  const out = [];
  // Link da evocare (S:P o Perfectron) dall'Extra Deck
  const want = z.kind === 'perfectron' ? IC.perfectron : z.kind === 'sp' ? IC.sp : 0;
  if (want && cards.some(c => c.code === want && (c.location & 0x3ff) === L.EXTRA)) out.push(pickCodes([want]));
  // materiali (solo mostri sul campo: dopo l'evocazione I:P o W:P al Cimitero possono comparire tra i bersagli)
  else if (z.kind === 'perfectron' && cards.some(c => c.code === IC.wp && (c.location & 0x3ff) === L.MZONE)) out.push(...[IC.wp, cards.some(c => c.code === IC.sp) ? IC.sp : IC.ip].map(code => cards.findIndex(c => c.code === code)).filter(i => i >= 0));
  else if (z.kind === 'sp' && cards.some(c => c.code === IC.ip && (c.location & 0x3ff) === L.MZONE)) out.push(...[IC.ip, z.partner].map(code => cards.findIndex(c => c.code === code)).filter(i => i >= 0));
  // Raviel: i 2 Sacred Beast da offrire; The Chaotic Phantasmal e i suoi 3 materiali
  else if (z.kind === 'raviel' && cards.every(c => c.controller === cpu && (c.location & 0x3ff) === L.MZONE)) {
    for (const code of z.cost) { const i = cards.findIndex((c, j) => c.code === code && !out.includes(j)); if (i >= 0) out.push(i); }
  } else if (z.kind === 'chaotic' && cards.some(c => c.code === CC.chaotic && (c.location & 0x3ff) === L.EXTRA)) out.push(pickCodes([CC.chaotic]));
  else if (z.kind === 'chaotic' && cards.some(c => SB.includes(c.code) && (c.location & 0x3ff) === L.MZONE)) out.push(...SB.map(code => cards.findIndex(c => c.code === code && (c.location & 0x3ff) === L.MZONE)).filter(i => i >= 0));
  // Combined Assault: Raviel o Hamon
  else if (z.kind === 'assalto' && cards.some(c => SB.includes(c.code) && c.controller === cpu && !isOpp(c) && (c.location & 0x3ff) !== L.MZONE)) out.push(pickCodes([IC.raviel, IC.hamon, IC.uria].sort((a, b) => faceUpMine([a]).length - faceUpMine([b]).length)));   // prima quello che manca sul campo
  // A Bao A Qu: scarta la carta che serve meno (Uria e gli altri Sacred Beast dal Cimitero tornano; Ash e simili si tengono)
  else if (z.kind === 'abao' && cards.every(c => c.controller === cpu && (c.location & 0x3ff) === L.HAND)) {
    const v = c => (effTags(c.code).handtrap || effTags(c.code).interrupt ? 5000 : 0) + (SB.includes(c.code) || c.code === CC.rilascio ? -3000 : 0) + cardValue(c);
    out.push(cards.map((c, i) => i).sort((a, b) => v(cards[a]) - v(cards[b]))[0]);
  }
  // S:P (secondo effetto): un mostro dell'avversario + un Sacred Beast della CPU (mai S:P o W:P)
  else if (z.kind === 'spban' && cards.some(isOpp)) {
    const opp = cards.map((c, i) => ({ c, i })).filter(({ c }) => isOpp(c) && (c.location & 0x3ff) === L.MZONE);
    const first = (z.link && opp.find(({ c }) => sameCard(c, z.link))) || opp.sort((a, b) => cardValue(b.c) - cardValue(a.c))[0];
    if (first) out.push(first.i);
    const mine = z.mio ? cards.findIndex(c => c.controller === cpu && c.code === z.mio) : cards.findIndex(c => c.controller === cpu && SB.includes(c.code));
    if (mine >= 0) out.push(mine);
  }
  // bersagli e carte da negare: solo carte dell'avversario; prima quella che ha attivato l'effetto, poi le più importanti
  else if (cards.some(isOpp)) {
    const opp = cards.map((c, i) => ({ c, i })).filter(({ c }) => isOpp(c) && !z.used.some(u => sameCard(c, u)));
    const val = c => (c.location & 0x3ff) === L.MZONE ? cardValue(c) : 900 + (c.sequence === 5 ? 300 : 0);
    opp.sort((a, b) => (z.link && sameCard(b.c, z.link)) - (z.link && sameCard(a.c, z.link)) || val(b.c) - val(a.c));
    const max = req.type === 26 ? 1 : Math.max(n, req.max || 1);
    for (const o of opp.slice(0, max)) out.push(o.i);
    if (!out.length && req.type === 26 && req.can_finish) return { type: 7, index: null };
  } else return null;   // altre scelte (es. il mostro LIGHT Fiend da rimettere nel Deck): decide l'IA
  const ids = [...new Set(out.filter(i => i >= 0))];
  if (!ids.length) return null;
  ids.forEach(i => { const c = cards[i]; if (isOpp(c)) z.used.push({ p: c.controller, loc: c.location & 0x3ff, seq: c.sequence }); });
  if (req.type === 26) return { type: 7, index: ids[0] };
  if (ids.length < (req.min || 1)) return null;
  return req.type === 15 ? { type: 5, indicies: ids.slice(0, req.max || ids.length).sort((a, b) => a - b) } : { type: 12, indicies: ids.slice(0, req.max || ids.length).sort((a, b) => a - b) };
}

/* ---------- REGOLE DEL 22/12/2026 (docs/cpu-istruzioni.md) ----------
   - Draw Phase dell'avversario: prima Purulia, poi sempre anche Fuwalos
   - End Phase dell'avversario: Martyr e Thunderclap dal Cimitero tornano in mano
   - Phara scartata da Released (andando per secondi): si evoca dal Cimitero e ruba un mostro; S:P evocata col mostro rubato bandisce una carta
   - Evenly Matched alla fine della Battle Phase, dopo averla mostrata con Phara */
/* fine del turno della CPU Difficile (correzione del 23/12/2026): prima si posizionano le Trappole e le Magie Rapide rimaste in mano
   (Infinite Impermanence…). A campo vuoto restano in mano quelle che si attivano da lì solo se non si controllano carte */
function trappolaDaPosare(req) {
  const vuoto = !fieldCount(aiCpu()).all;
  const maschera = maskChangePronta();   // Mask Change resta in mano: si usa nella End Phase
  const i = (req.spell_sets || []).findIndex(c => cardType(c.code) & (T.TRAP | 0x10000) && !(maschera && c.code === H.maskChange)
    && !(vuoto && /control no cards, you can activate this card from your hand|activate this card from your hand by/i.test((info(c.code) || {}).desc || '')));
  if (i < 0) return null;
  ruleLog(`${nameOf(req.spell_sets[i].code)} posizionata prima di chiudere il turno`);
  return { type: 1, action: 4, index: i };
}
const secondi = () => D.turn >= 2 && D.tp === aiCpu();
const pharaRuba = () => secondi() && monsters(D.me).length > 0;
function nuoveRegole(req) {
  const cpu = aiCpu();
  // subito fuori dalla Battle Phase senza attaccare (campo vuoto): Evenly si attiva alla fine, la combo in Main Phase 2
  if (req.type === 10 && D.tp === cpu && D.evenlyTurn === D.turn && !monsters(cpu).length) return { type: 0, action: req.to_m2 ? 2 : 3, index: null };
  if ((req.type !== 16 && req.type !== 12) || req.forced) return null;
  const list = req.type === 16 ? req.selects : [{ code: req.code, location: req.location, description: req.description }];
  const si = i => req.type === 16 ? { type: 8, index: i } : { type: 2, yes: true };
  const cerca = (code, loc, eff) => list.findIndex(c => c.code === code && (c.location & 0x3ff) === loc && (eff == null || effIdx(c) === eff));
  if (D.tp === D.me) {
    if (D.phase <= 2 && !D.chainMax) for (const code of [CC.purulia, CC.fuwalos]) {
      if (D.mulTurn !== D.turn) { D.mulTurn = D.turn; D.mul = []; }
      const i = cerca(code, L.HAND);
      if (i >= 0 && !D.mul.includes(code)) { D.mul.push(code); ruleLog(`${nameOf(code)} all'inizio del turno dell'avversario`); return si(i); }
    }
    if (D.phase === 512) for (const code of [CC.martire, CC.rombo]) {
      const i = cerca(code, L.GRAVE);
      if (i >= 0) { ruleLog(`${nameOf(code)} torna in mano dal Cimitero`); return si(i); }
    }
    return null;
  }
  if (D.evenlyTurn === D.turn) { const i = list.findIndex(c => c.code === CC.evenly); if (i >= 0) { ruleLog('Evenly Matched alla fine della Battle Phase'); return si(i); } }
  if (pharaRuba()) {
    let i = cerca(CC.phara, L.GRAVE);
    if (i >= 0 && monsters(cpu).length < 5) { ruleLog('Phara si evoca dal Cimitero'); return si(i); }
    i = cerca(CC.phara, L.MZONE);
    if (i >= 0) { D.furtoTurn = D.turn; ruleLog('Phara prende il controllo di un mostro dell\'avversario'); return si(i); }
  }
  if (fieldCount(D.me).all) {   // S:P evocata nel proprio turno: bandisce la carta migliore dell'avversario
    const i = cerca(IC.sp, L.MZONE, req.type === 12 ? null : 0);   // (nel «vuoi usare l'effetto?» il numero dell'effetto non c'è)
    if (i >= 0) { interStart('S:P bandisce una carta dell\'avversario', { kind: 'furto' }); return si(i); }
  }
  return null;
}

/* ---------- DESTINY HERO (docs/cpu-istruzioni.md, «Deck Destiny HERO») ----------
   regoleDH: la CPU gioca il deck. controDH: la CPU ce l'ha contro. */
const mazzoDH = () => (D.dh == null ? (D.dh = [H.overlord, H.dpe].some(c => (D.cfg.opp.cards || []).includes(c))) : D.dh);
const DH_MASCHERA = [H.crusader, H.decimator, H.servant, H.crow, H.overlord, H.malicious, H.denier];   // chi si offre a Mask Change, in ordine
/* Mask Change → Masked HERO Dark Law si può fare nella End Phase */
const maskChangePronta = () => inLoc(L.HAND, H.maskChange) > 0 && inLoc(L.EXTRA, H.darkLaw) > 0 && faceUpMine(DH_MASCHERA).length > 0;
const interruzioneDH = () => faceUpMine([H.dpe, H.chaos, H.darkLaw]).length > 0 || maskChangePronta();
const effDi = li => { const d = D.chainLinks[D.chainMax] && String(D.chainLinks[D.chainMax].desc || '').split('@')[0]; return d ? Number(d) - li.code * 1048576 : -1; };
function regoleDH(req) {
  if (!mazzoDH()) return null;
  const cpu = aiCpu(), mio = D.tp === cpu;
  const list = req.type === 16 ? req.selects : req.type === 12 ? [{ code: req.code, location: req.location, description: req.description, controller: req.controller }] : [];
  const cerca = (code, loc, eff) => list.findIndex(c => c.code === code && (c.location & 0x3ff) === loc && (eff == null || effIdx(c) === eff));
  const si = i => { aiMark(list[i]); return req.type === 16 ? { type: 8, index: i } : { type: 2, yes: true }; };
  const nemici = monsters(D.me).filter(m => m.code !== H.angel);
  // posizioni: nel primo turno e nel turno dell'avversario tutti in Difesa (dall'utente); quando si può attaccare, in Difesa solo i piccoli
  if (req.type === 19 && Object.values(H).includes(req.code)) {
    const attacca = mio && D.turn > 1 && ((info(req.code) || { data: {} }).data.attack >= 1500 || [H.dreadnought, H.dreadmaster].includes(req.code));
    const p = (attacca ? [1, 4] : [4, 1]).find(x => req.positions & x);
    if (p) return { type: 11, position: p };
  }
  // Main Phase 2: Dark Angel sul campo avversario, poi i mostri tornano in Difesa
  if (req.type === 11 && mio && D.phase === 256 && !D.combo) {
    const a = (req.activates || []).findIndex(c => c.code === H.angel && aiCanUse(c, 1));
    if (a >= 0 && monsters(D.me).filter(m => m.seq < 5).length < 5) { ruleLog('Dark Angel sul campo dell\'avversario: nega le sue Magie'); aiMark(req.activates[a]); D.angTurn = D.turn; return { type: 1, action: 5, index: a }; }
    const i = (req.pos_changes || []).findIndex(c => { const m = fieldMon(cpu, c.sequence); return m && (m.position & 1) && Object.values(H).includes(m.code); });
    if (i >= 0) return { type: 1, action: 2, index: i };
  }
  if (req.type === 15 && D.angTurn === D.turn && D.phase === 256 && req.selects.every(c => c.controller === cpu && (c.location & 0x3ff) === L.GRAVE)) {
    const i = req.selects.findIndex(c => c.code === H.angel);
    if (i >= 0) return { type: 5, indicies: [i] };
  }
  // DPE nella Standby Phase: riporta Dreadmaster (protegge i Destiny HERO per tutto il turno), altrimenti DPE stesso
  if (req.type === 15 && D.phase === 2 && req.selects.every(c => c.controller === cpu && (c.location & 0x3ff) === L.GRAVE)) {
    const altri = monsters(cpu).some(m => [H.dogma, H.dreadnought, H.dpe, H.denier, H.overlord].includes(m.code));
    const code = (altri ? [H.dreadmaster, H.dpe] : [H.dpe, H.dogma, H.dreadmaster]).find(x => req.selects.some(c => c.code === x));
    if (code) return { type: 5, indicies: [req.selects.findIndex(c => c.code === code)] };
  }
  // Mask Change nella propria End Phase (o in risposta a chi distrugge Overlord mentre cerca Dark City) → Dark Law
  if (D.maskTurn === D.turn && req.type === 15) {
    if (req.selects.some(c => c.code === H.darkLaw && (c.location & 0x3ff) === L.EXTRA)) return { type: 5, indicies: [req.selects.findIndex(c => c.code === H.darkLaw)] };
    if (D.maskSu && req.selects.every(c => c.controller === cpu && (c.location & 0x3ff) === L.MZONE)) {
      const l = D.maskSu; D.maskSu = null;
      for (const code of l) { const i = req.selects.findIndex(c => c.code === code); if (i >= 0) return { type: 5, indicies: [i] }; }
    }
  }
  if (!list.length || req.forced) return null;
  const li = D.chainBy === D.me && D.chainMax ? linkInfo(D.chainLinks[D.chainMax]) : null;
  if (mio) {
    const m = list.findIndex(c => c.code === H.maskChange);
    if (m >= 0 && inLoc(L.EXTRA, H.darkLaw)) {
      const salva = li && li.p === D.me && effTags(li.code).destroy && faceUpMine([H.overlord]).length
        && Array.from({ length: D.chainMax }, (_, n) => D.chainLinks[n + 1]).some(l => l && !l.mine && l.code === H.overlord);
      if (salva || (D.phase === 512 && faceUpMine(DH_MASCHERA).length)) {
        D.maskTurn = D.turn; D.maskSu = salva ? [H.overlord] : DH_MASCHERA;
        ruleLog(salva ? 'Mask Change su Overlord: la distruzione va a vuoto' : 'Mask Change nella End Phase → Dark Law');
        return si(m);
      }
    }
  }
  // effetti che si innescano da soli
  let i = cerca(H.overlord, L.MZONE, 0);
  if (i >= 0 && nemici.length) { interStart('Overlord bandisce un mostro dell\'avversario', { kind: 'dh' }); return si(i); }
  i = cerca(H.servant, L.GRAVE);
  if (i >= 0 && fieldCount(D.me).all) { interStart('Dreadnought Servant rimette nel Deck una carta dell\'avversario', { kind: 'dh' }); return si(i); }
  i = cerca(H.darkLaw, L.MZONE);
  if (i >= 0) { ruleLog('Dark Law bandisce una carta dalla mano dell\'avversario'); return si(i); }
  if (!D.combo) { i = cerca(H.dpe, L.GRAVE); if (i >= 0) return si(i); }
  if (mio || req.type !== 16) return null;
  // ---- turno dell'avversario: una interruzione per anello ----
  const key = D.chainMax ? `dh|${D.chainMax}|${D.chainLinks[D.chainMax] && D.chainLinks[D.chainMax].key}|${D.turn}|${li ? li.code : ''}` : null;
  if (key && D.dhDone === key) return null;
  const fatto = () => { if (key) D.dhDone = key; };
  const inCampo = li && li.p === D.me && !li.fromHand && (li.loc === L.MZONE || li.loc === L.SZONE) && li.code !== H.angel && (li.loc === L.MZONE || li.t & LASTING);
  // Ash sui pezzi che danno il via al deck Sacred Beast (non sulla prima ricerca di Hamon o Raviel, fatta apposta per farla uscire)
  if (li && [CC.rilascio, CC.martire, CC.tract].includes(li.code)) { i = cerca(H.ash, L.HAND); if (i >= 0) { fatto(); ruleLog(`Ash Blossom su ${nameOf(li.code)}`); return si(i); } }
  // Impermanence si tiene per S:P Little Knight (bandirebbe Dark Law o un altro mostro importante); se il campo è povero va sul mostro che fa partire la combo
  if (li && li.loc === L.MZONE && inCampo && (li.code === IC.sp || (!faceUpMine([H.darkLaw, H.chaos]).length && (li.code === CC.martire || (fieldMon(D.me, li.seq) || {}).attack >= 2500)))) {
    i = list.findIndex(c => c.code === H.impermanence);
    if (i >= 0) { fatto(); interStart(`Infinite Impermanence su ${nameOf(li.code)}`, { kind: 'dh', link: li }); return si(i); }
  }
  // Ghost Ogre: una Continua o un Terreno distrutto mentre attiva il suo effetto non lo risolve
  if (inCampo && li.loc === L.SZONE) { i = list.findIndex(c => c.code === H.ogre); if (i >= 0) { fatto(); ruleLog(`Ghost Ogre su ${nameOf(li.code)}`); return si(i); } }
  // Chaos: sull'effetto che fa partire la combo
  if (inCampo) { i = cerca(H.chaos, L.MZONE); if (i >= 0) { fatto(); interStart(`Contrast HERO Chaos nega ${nameOf(li.code)}`, { kind: 'dh', link: li }); return si(i); } }
  // DPE: distrugge un mostro avversario quando è arrivato quello importante, o a fine turno; nella Standby Phase dopo riporta Dreadmaster o sé stesso
  i = cerca(H.dpe, L.MZONE);
  if (i >= 0) {
    const grosso = nemici.some(m => !(m.position & 0xA) && ((m.attack || 0) >= 2500 || (isExtraType(cardType(m.code)) && (m.attack || 0) >= 1600)) && !indistruttibile(m.code));
    const spezza = inCampo && li.loc === L.SZONE;   // una Continua o un Terreno distrutto non risolve il suo effetto
    if ((grosso && (D.phase === 4 || D.phase === 8 || D.phase === 256)) || spezza || (D.phase === 512 && (nemici.length || fieldCount(D.me).s))) {
      const city = q(cpu, L.SZONE).some(c => c && c.code === H.city && !(c.position & 0xA)) && inLoc(L.DECK, H.dreadmaster) > 0;
      const estranei = monsters(cpu).some(m => [H.darkLaw, H.chaos, H.crusader, H.decimator].includes(m.code));   // Dreadmaster di Dark City distrugge chi non è un Destiny HERO
      fatto();
      interStart('DPE distrugge una carta dell\'avversario', { kind: 'dpe', mio: city && !estranei ? H.city : H.dpe, link: spezza ? li : null });
      return si(i);
    }
  }
  return null;
}
/* la CPU ha contro il deck Destiny HERO: dove usare le interruzioni */
function controDH(req) {
  if (req.type !== 16 || req.forced || D.chainBy !== D.me || !D.chainMax) return null;
  const link = D.chainLinks[D.chainMax], li = linkInfo(link);
  if (!li || li.p !== D.me) return null;
  // Ash Blossom: sul primo effetto che dà il via alla combo (Overlord che cerca Dark City, Fusion Destiny), poi sulla ricerca di Dreadnought
  const colpo = (li.code === H.overlord && effDi(li) === 1) || li.code === H.fusionDestiny || (li.code === H.dreadnought && li.loc === L.MZONE);
  if (!colpo) return null;
  const i = req.selects.findIndex(c => c.code === IC.ash && (c.location & 0x3ff) === L.HAND && aiCanUse(c, 1));
  if (i < 0) return null;
  ruleLog(`Ash Blossom su ${nameOf(li.code)}: ferma la combo Destiny HERO`);
  aiMark(req.selects[i]);
  return { type: 8, index: i };
}
/* mosse da non fare contro il deck Destiny HERO */
function vietatoDH(c, kind) {
  const li = kind === 'chain' && D.chainBy === D.me && D.chainMax ? linkInfo(D.chainLinks[D.chainMax]) : null;
  if (li && c.code === RC.ogre && [H.overlord, H.crusader, H.city, H.servant, H.dreadmaster, H.dreadnought, H.dpe].includes(li.code)) return `Ghost Ogre non ferma l'effetto di ${nameOf(li.code)}`;
  if (li && c.code === IC.ash && [H.rota, H.terra, H.crow].includes(li.code)) return 'Ash si tiene per Overlord, Dark City o Fusion Destiny';
  if (li && c.code === IC.assalto && [H.rota, H.terra, H.sabatiel].includes(li.code)) return 'Combined Assault si tiene per un mostro sul campo';
  if (c.code === H.maskChange && kind === 'idle' && D.turn === 1 && mazzoDH()) return 'nel primo turno Mask Change si usa nella End Phase';
  if (c.code === IC.raviel && (c.location & 0x3ff) === L.MZONE && protettiDH()) return 'dopo Dreadmaster i Destiny HERO non si possono distruggere in questo turno';
  if (kind === 'idle' && cardType(c.code) & T.SPELL && onMyField(H.angel) && c.controller !== D.me) return 'Dark Angel sul proprio campo nega ogni Magia';
  return null;
}
/* Dreadmaster è arrivato in questo turno e l'avversario ha solo Destiny HERO: niente si può distruggere */
const protettiDH = () => D.dreadTurn === D.turn && monsters(D.me).length > 0 && monsters(D.me).every(m => /^Destiny HERO/.test(nameOf(m.code)));

/* ---------- TATTICHE: mini-combo costruite sul momento ----------
   Dal secondo turno della CPU in poi, in quest'ordine; ognuna al massimo una volta per turno. Usano gli stessi passi del libro (D.combo, mini: true). */
const mini = (nome, passi, extra) => Object.assign({ nome, passi, mini: true,
  tieni: [CC.hamon, CC.raviel, CC.uria, CC.martire, CC.rombo, CC.assalto, CC.rilascio], scartaPrima: [CC.rilascio, CC.hamon] }, extra || {});
/* il testo dice che, distrutto o mandato al Cimitero, dà qualcosa al suo proprietario */
function vantaggioSeDistrutto(code) {
  const ci = info(code), d = ci ? String(ci.desc || '') : '';
  // «distrutta in battaglia» da sola non conta: Raviel distrugge con un effetto
  return (d.match(/(?:if|when) this (?:\w+[- ])*card[^.:;]{0,90}(?:is|are) (?:destroyed|sent)[^.:;]*:/gi) || []).some(x => !/destroyed by battle(?! or)/i.test(x));
}
const indistruttibile = code => { const ci = info(code); return !!ci && /cannot be destroyed by (?:[\w' ]*)(?:card )?effects?/i.test(ci.desc || ''); };
/* partite del 29/12/2026, imparate dalle mosse dell'utente (dal secondo turno in poi):
   - Combined Assault nel Cimitero fonde Raviel, Hamon e Uria, dalla mano o dal terreno, in The Chaotic Phantasmal
   - Relinquished Anima prende un mostro avversario che conta; poi Anima e un mostro qualsiasi diventano S:P, che bandisce un'altra carta
   - Engraver torna dal Cimitero, si equipaggia Requiem (con Sequence in campo passa da Agnumday) e manda al Cimitero il mostro avversario più forte */
function tatticheNuove(req, una, { att, zoneM, dopo, speciale, hand }) {
  if (D.turn < 2 || D.phase !== 4 || D.fuwTurn === D.turn) return null;
  const cpu = aiCpu(), F = 'attiva', cim = q(cpu, L.GRAVE).filter(c => c && c.code).map(c => c.code), grossi = oppGrossi().sort((a, b) => (b.attack || 0) - (a.attack || 0));
  let r = una('Combined Assault dal Cimitero → The Chaotic Phantasmal', () => {
    if (!att(CC.assalto, L.GRAVE) || !inLoc(L.EXTRA, CC.chaotic) || !SB.every(c => hand.includes(c) || faceUpMine([c]).length)) return null;
    // tre Sacred Beast già in Attacco che bastano a vincere non si fondono
    if (!monsters(D.me).length && monsters(cpu).filter(m => m.position & 1).reduce((s, m) => s + (m.attack || 0), 0) >= D.lp[D.me]) return null;
    return [{ fa: F, carta: CC.assalto, da: 'C', scelte: [CC.chaotic, SB] }];
  });
  if (r) return r;
  // S:P con Anima e un altro mostro, se resta una carta avversaria da togliere (S:P impedisce gli attacchi diretti: non se si può già vincere)
  r = una('S:P con Relinquished Anima', () => {
    if (!onMyField(CC.anima) || !speciale(CC.sp) || !grossi.length) return null;
    const altro = [CC.evocatore, CC.martire, CC.requiem, CC.lurrie, CC.phara].find(c => faceUpMine([c]).length);
    return altro ? [{ fa: 'evoca', carta: CC.sp, da: 'X', scelte: [[CC.anima, altro]] }] : null;
  });
  if (r) return r;
  // Anima nella Zona Mostri Extra punta la zona avversaria di fronte: dalla 5 la zona 3, dalla 6 la zona 1
  r = una('Relinquished Anima prende un mostro dell\'avversario', () => {
    const occ = monsters(cpu).map(m => m.seq);
    if (!speciale(CC.anima) || occ.includes(5) || occ.includes(6)) return null;
    const bers = [[5, 3], [6, 1]].map(([z, s]) => ({ z, m: grossi.find(m => m.seq === s) })).filter(x => x.m && !monsters(D.me).some(m => m.seq === (x.z === 5 ? 6 : 5))).sort((a, b) => (b.m.attack || 0) - (a.m.attack || 0))[0];
    const uno = [CC.martire, CC.lurrie].find(c => faceUpMine([c]).length);
    return bers && uno ? [{ fa: 'evoca', carta: CC.anima, da: 'X', zona: bers.z, scelte: [[uno]] }, { fa: F, carta: CC.anima, da: 'T', scelte: [bers.m.code] }] : null;
  });
  if (r || !dopo) return r;
  r = una('Engraver manda al Cimitero il mostro più forte dell\'avversario', () => {
    const b = grossi[0], qui = faceUpMine([CC.incisore]).length > 0, seq = onMyField(CC.sequence), agn = seq && inLoc(L.EXTRA, CC.agnumday) > 0;
    const tolto = cim.includes(CC.requiem);
    if (!b || !tolto || (!qui && !zoneM) || (qui && !att(CC.requiem, L.GRAVE))) return null;
    const passi = [];
    if (!qui) {
      const torna = [CC.lurrie, CC.fsLacrima, CC.lacrima, CC.agnumday].find(c => cim.includes(c));
      if (!torna) return null;
      if (!att(CC.incisore, L.GRAVE)) {
        // Engraver è in mano: ci va con Fallen Paradise insieme ad altri due mostri che ora non servono, che in più evoca un Sacred Beast
        const inutili = hand.filter(c => cardType(c) & T.MONSTER && c !== CC.incisore && !SB.includes(c) && !SBMIN.includes(c)).slice(0, 2);
        const chi = [CC.raviel, CC.hamon].find(x => inLoc(L.DECK, x) + inLoc(L.GRAVE, x) + inLoc(L.HAND, x) > 0);
        if (!hand.includes(CC.incisore)) return null;
        if (att(CC.paradiso, L.SZONE, 0) && D.parN < 3 && inutili.length === 2 && chi && zoneM >= 2) { D.parN++; passi.push({ fa: F, carta: CC.paradiso, da: 'T', eff: 0, scelte: [[CC.incisore, ...inutili], chi] }); }
        else if (att(CC.incisore, L.HAND) && inLoc(L.DECK, CC.tract)) passi.push({ fa: F, carta: CC.incisore, da: 'M', scelte: [CC.tract] });
        else return null;
      }
      passi.push({ fa: F, carta: CC.incisore, da: 'C', scelte: [torna] });
      if (agn) passi.push({ fa: 'evoca', carta: CC.agnumday, da: 'X', scelte: [[CC.incisore, CC.sequence]] }, { fa: F, carta: CC.agnumday, da: 'T', scelte: [CC.incisore] },
        { fa: F, carta: CC.sequence, da: 'C', scelte: [CC.incisore], opzionale: true });
    }
    passi.push({ fa: F, carta: CC.requiem, da: 'C', scelte: [CC.incisore] }, { fa: F, carta: CC.incisore, da: 'T', scelte: [[CC.requiem, b.code]] });
    return passi;
  });
  if (r) r.attacca = true;   // tolto il mostro, si va ad attaccare: niente altre mosse dell'IA generica
  return r;
}
function tattiche(req, soloUria) {
  const cpu = aiCpu(), hand = handCodes(cpu), dopo = D.phase === 4 && (D.turn > 2 || !comboTrova(handCodes(cpu)));   // nei primi turni solo se non c'è (più) una combo da fare
  if (D.tatTurn !== D.turn) { D.tatTurn = D.turn; D.tat = new Set(); }
  if (D.parTurn !== D.turn) { D.parTurn = D.turn; D.parN = 0; }
  const att = (code, loc, eff) => (req.activates || []).some(c => c.code === code && (c.location & loc) && (eff == null || effIdx(c) === eff));
  const nel = code => inLoc(L.DECK, code) + inLoc(L.HAND, code);
  const st = q(cpu, L.SZONE), scoperte = st.filter(c => c && c.code && !(c.position & 0xA));
  const paradiso = scoperte.some(c => c.code === CC.paradiso);
  const romboCampo = scoperte.filter(c => c.code === CC.rombo).length;
  const zoneST = st.slice(0, 5).filter(c => !exists(c)).length;
  const zoneM = 5 - monsters(cpu).filter(m => m.seq < 5).length;
  const una = (nome, f) => { if (D.tat.has(nome)) return null; const passi = f(); if (!passi) return null; D.tat.add(nome); return mini(nome, passi); };
  const F = 'attiva';
  // l'avversario non ha mostri e gli attaccanti non bastano: Paradise manda al Cimitero 3 carte dello stesso tipo che non attaccano
  // (dalla mano o mostri in Difesa) ed evoca Raviel o Hamon da 4000, se così i danni arrivano a chiudere il duello
  const colpoFinale = () => {
    if (D.turn < 2 || D.phase !== 4 || !req.to_bp || monsters(D.me).length || D.parN >= 3 || !att(CC.paradiso, L.SZONE, 0)) return null;
    const miei = monsters(cpu), attacca = miei.filter(m => (m.position & 0x1) && (m.attack || 0) > 0), forza = attacca.reduce((s, m) => s + m.attack, 0);
    if (forza >= D.lp[D.me]) return null;
    const fermi = miei.filter(m => !attacca.includes(m) && !(m.position & 0xA)).map(m => m.code);
    const tipo = b => hand.filter(c => cardType(c) & b);
    const mostri = tipo(T.MONSTER).sort((a, b) => SB.includes(a) - SB.includes(b));   // senza zone libere si comincia dai mostri in campo
    const gruppi = [[...Array(romboCampo).fill(CC.rombo), ...tipo(T.SPELL)], zoneM ? [...mostri, ...fermi] : [...fermi, ...mostri], tipo(T.TRAP)].filter(g => g.length >= 3);
    const volte = Math.min(3 - D.parN, gruppi.reduce((s, g) => s + Math.floor(g.length / 3), 0)), chi = bestie([CC.raviel, CC.hamon]);
    if (!volte || !chi.length || forza + 4000 * volte < D.lp[D.me]) return null;
    const costo = gruppi[0].slice(0, 3);
    if (!zoneM && !fermi.length) return null;
    return paga('Fallen Paradise evoca un altro attaccante per chiudere il duello', [{ fa: F, carta: CC.paradiso, da: 'T', eff: 0, scelte: [costo, chi[0]], fermi: true }]);
  };
  const uriaAssalto = () => {
    const u = una('Uria prende Combined Assault', () => att(CC.uria, L.HAND) && inLoc(L.DECK, CC.assalto)
    ? [{ fa: F, carta: CC.uria, da: 'M', scelte: [CC.assalto, CC.uria] }] : null);
    if (u) return u;
    return una('Combined Assault posizionata', () => hand.includes(CC.assalto) && zoneST > (romboCampo ? 0 : 1) ? [{ fa: 'posiziona', carta: CC.assalto, da: 'M' }] : null);
  };
  // Paradise si paga fino a 3 volte per turno (correzione del 23/12/2026: se la prima viene annullata si riprova con le stesse Magie)
  const paga = (nome, passi) => { D.parN++; return mini(nome, passi); };
  const bestie = l => l.filter(x => nel(x) + inLoc(L.GRAVE, x) + inLoc(L.REMOVED, x));
  { const r = colpoFinale(); if (r) return r; }
  if (soloUria) return uriaAssalto();
  { const r = tatticheNuove(req, una, { att, zoneM, dopo, speciale: code => (req.special_summons || []).some(c => c.code === code), hand }); if (r) return r; }
  if (!D.fuwTurn || D.fuwTurn !== D.turn) {
    const r = dopo && una('Engraver dal Cimitero, per far uscire le interruzioni', () => {
      if (!att(CC.incisore, L.GRAVE) || !zoneM) return null;
      const gy = q(cpu, L.GRAVE).filter(c => c && c.code).map(c => c.code);
      const senzaReq = !inLoc(L.EXTRA, CC.requiem), senzaLac = !nel(CC.lacrima);
      if (senzaReq && senzaLac) return null;
      const torna = senzaReq ? CC.requiem : senzaLac ? CC.lacrima : [CC.lurrie, CC.fsLacrima, CC.lacrima, CC.sequence, CC.desirae, CC.requiem, CC.agnumday].find(c => gy.includes(c));
      if (!torna || !gy.includes(torna)) return null;
      return [{ fa: F, carta: CC.incisore, da: 'C', scelte: [torna] }, { fa: 'evoca', carta: CC.requiem, da: 'X', scelte: [[CC.incisore]] },
        { fa: F, carta: CC.requiem, da: 'T', scelte: [CC.lacrima] }, { fa: 'catena', carta: CC.lacrima, scelte: [CC.incisore] }];
    });
    if (r) return r;
  }
  // Sequence evoca The Chaotic Phantasmal se i tre Sacred Beast sono nel Cimitero, altrimenti Desirae
  const sequenza = (extra, scegli, dopoSeq) => () => {
    if (!inLoc(L.EXTRA, extra)) return null;
    const cim = q(cpu, L.GRAVE).filter(c => c && c.code).map(c => c.code), qui = att(CC.sequence, L.MZONE, 0);
    const luce = faceUpMine([CC.lacrima, CC.incisore, CC.lurrie]), altri = [...luce.slice(1), ...faceUpMine(SBMIN), ...faceUpMine([CC.phara])];
    if (!qui && !(luce.length && altri.length && (req.special_summons || []).some(c => c.code === CC.sequence))) return null;
    const mat = scegli(qui ? cim : [...cim, luce[0], altri[0]]);
    if (!mat) return null;
    const passi = [{ fa: F, carta: CC.sequence, da: 'T', eff: 0, scelte: [extra, mat] }, ...dopoSeq];
    return qui ? passi : [{ fa: 'evoca', carta: CC.sequence, da: 'X', scelte: [[luce[0], altri[0]]] }, ...passi];
  };
  // Requiem prima di Sequence (correzione del 22/12/2026): un Link in più al Cimitero vuol dire i materiali per Desirae
  const speciale = code => (req.special_summons || []).some(c => c.code === code);
  const compagni = faceUpMine([...SBMIN, CC.phara]);
  let r = dopo && D.fuwTurn !== D.turn && una('Requiem, poi Sequence → Desirae', () => {
    const luce = faceUpMine([CC.lurrie, CC.incisore, CC.lacrima])[0];
    if (!luce || !compagni.length || !speciale(CC.requiem) || !inLoc(L.EXTRA, CC.sequence) || !inLoc(L.EXTRA, CC.desirae)) return null;
    const cim = q(cpu, L.GRAVE).filter(c => c && c.code).map(c => c.code), fine = [{ fa: F, carta: CC.sequence, da: 'T', scelte: [CC.desirae] }];
    // con Lacrima ancora nel Deck o in mano: Requiem la evoca, e lei manda un Engraver al Cimitero
    if (luce !== CC.lacrima && nel(CC.lacrima) && (luce === CC.incisore || cim.includes(CC.incisore) || inLoc(L.DECK, CC.incisore)))
      return [{ fa: 'evoca', carta: CC.requiem, da: 'X', scelte: [[luce]] }, { fa: F, carta: CC.requiem, da: 'T', scelte: [CC.lacrima] },
        { fa: 'catena', carta: CC.lacrima, scelte: [CC.incisore] }, { fa: 'evoca', carta: CC.sequence, da: 'X', scelte: [[CC.lacrima, compagni[0]]] },
        { fa: F, carta: CC.sequence, da: 'T', scelte: [CC.desirae, [CC.incisore, CC.requiem, CC.lacrima]] }, ...fine];
    const tutti = [...cim, luce], altri = [CC.lacrima, CC.lurrie, CC.agnumday, CC.fsLacrima].find(c => tutti.includes(c));
    if (!tutti.includes(CC.incisore) || !altri) return null;
    return [{ fa: 'evoca', carta: CC.requiem, da: 'X', scelte: [[luce]] }, { fa: 'evoca', carta: CC.sequence, da: 'X', scelte: [[CC.requiem, compagni[0]]] },
      { fa: F, carta: CC.sequence, da: 'T', scelte: [CC.desirae, [CC.incisore, CC.requiem, altri]] }, ...fine];
  });
  if (r) return r;
  r = dopo && una('Sequence → The Chaotic Phantasmal', sequenza(CC.chaotic, cim => {
    const l = cim.filter(c => SB.includes(c));
    if (l.length < 3) return null;
    const mat = SB.filter(c => l.includes(c));   // prima uno per tipo, poi le copie
    for (const c of l) if (mat.length < 3 && l.filter(x => x === c).length > mat.filter(x => x === c).length) mat.push(c);
    return mat.slice(0, 3);
  }, []));
  if (r) return r;
  r = dopo && una('Sequence → Desirae', sequenza(CC.desirae, cim => {
    const l = [CC.requiem, CC.lacrima, CC.lurrie, CC.agnumday, CC.fsLacrima].filter(c => cim.includes(c));
    return cim.includes(CC.incisore) && l.length >= 2 ? [CC.incisore, l[0], l[1]] : null;
  }, [{ fa: F, carta: CC.sequence, da: 'T', scelte: [CC.desirae] }]));
  if (r) return r;
  // Fiendsmith's Lacrima solo se poi evoca un Fiendsmith dal Cimitero (che con Sequence diventa W:P)
  r = dopo && una('Sequence → Fiendsmith\'s Lacrima → W:P', () => {
    if (!att(CC.sequence, L.MZONE, 0) || !inLoc(L.EXTRA, CC.fsLacrima) || zoneM < 2) return null;
    const cim = q(cpu, L.GRAVE).filter(c => c && c.code).map(c => c.code), torna = [CC.incisore, CC.lacrima].find(c => cim.includes(c));
    if (!torna) return null;
    cim.splice(cim.indexOf(torna), 1);
    const mat = cim.filter(c => [CC.requiem, CC.lurrie, CC.lacrima, CC.incisore, CC.agnumday, CC.desirae].includes(c)).slice(0, 2);
    if (mat.length < 2) return null;
    return [{ fa: F, carta: CC.sequence, da: 'T', eff: 0, scelte: [CC.fsLacrima, mat] }, { fa: 'catena', carta: CC.fsLacrima, scelte: [torna, { opzione: 1 }] },
      { fa: 'evoca', carta: CC.wp, da: 'X', scelte: [[torna, CC.sequence]] }];
  });
  if (r) return r;
  r = dopo && !paradiso && una('Released dal Cimitero', () => {
    if (!att(CC.rilascio, L.GRAVE)) return null;
    const c = nel(CC.rombo) && inLoc(L.HAND, CC.rombo) + romboCampo > 0 ? [CC.raviel, CC.hamon, CC.uria] : [CC.hamon, CC.raviel, CC.uria];
    const pick = c.find(x => inLoc(L.DECK, x) && !hand.includes(x)) || c.find(x => inLoc(L.DECK, x));
    return pick ? [{ fa: F, carta: CC.rilascio, da: 'C', scelte: [pick] }] : null;
  });
  if (r) return r;
  r = una('Fallen Paradise pesca 2 carte', () => faceUpMine(SB).length && att(CC.paradiso, L.SZONE, 1) ? [{ fa: F, carta: CC.paradiso, da: 'T', eff: 1 }] : null);
  if (r || !dopo) return r || null;
  r = una('Raviel distrugge i mostri dell\'avversario', () => {
    const foes = monsters(D.me).filter(m => (m.position & 0xA) || !indistruttibile(m.code));
    const buoni = foes.filter(m => (m.position & 0xA) || !vantaggioSeDistrutto(m.code)).length;
    if (!buoni || buoni <= foes.length - buoni) return null;
    const passi = [], gia = faceUpMine([CC.raviel]).length > 0;
    if (gia && !att(CC.raviel, L.MZONE)) return null;
    if (!gia) {
      const magie = [...Array(romboCampo).fill(CC.rombo), ...hand.filter(c => c === CC.rombo), ...hand.filter(c => c === CC.paradiso || c === CC.rilascio)].slice(0, 3);
      if (!att(CC.paradiso, L.SZONE, 0) || magie.length < 3 || !zoneM) return null;
      if (!(nel(CC.raviel) + inLoc(L.GRAVE, CC.raviel) + inLoc(L.REMOVED, CC.raviel))) return null;
      passi.push({ fa: F, carta: CC.paradiso, da: 'T', eff: 0, scelte: [magie, CC.raviel] });
    }
    let costo = ravielCost();
    if (!costo) {
      const sul = faceUpMine([CC.martire]).length, mano = hand.includes(CC.martire) && (req.summons || []).some(c => c.code === CC.martire);
      const altri = nel(CC.martire) + inLoc(L.GRAVE, CC.martire) - (sul ? 0 : 1);
      if (!(sul || mano) || altri < 2 || zoneM < (gia ? 0 : 1) + (sul ? 0 : 1) + 2) return null;
      if (!sul) {
        passi.push({ fa: 'normale', carta: CC.martire, da: 'M' });
        if (inLoc(L.DECK, CC.rombo)) passi.push({ fa: 'catena', carta: CC.martire, scelte: [CC.rombo] });
      }
      passi.push({ fa: F, carta: CC.martire, da: 'T', scelte: [[CC.martire, CC.martire]] });
      costo = [CC.martire, CC.martire];
    }
    passi.push({ fa: F, carta: CC.raviel, da: 'T', eff: 1, scelte: [costo] });
    return passi;
  });
  if (r) return r;
  // la combo intera ha la precedenza sui pezzi singoli (se c'è posto)
  if (comboTrova(hand)) return null;
  r = una('Hamon prende Thunderclap', () => !hand.includes(CC.rombo) && !romboCampo && hand.length >= 2 && inLoc(L.DECK, CC.rombo) && att(CC.hamon, L.HAND)
    ? [{ fa: F, carta: CC.hamon, da: 'M', scelte: [CC.rombo, 'scarto'] }] : null);
  if (r) return r;
  r = una('Martyr piazza Thunderclap', () => hand.includes(CC.martire) && !evocaInutile({ code: CC.martire, location: L.HAND }) && !romboCampo && !hand.includes(CC.rombo) && inLoc(L.DECK, CC.rombo) && zoneM && zoneST >= 3
    && (req.summons || []).some(c => c.code === CC.martire) ? [{ fa: 'normale', carta: CC.martire, da: 'M' }, { fa: 'catena', carta: CC.martire, scelte: [CC.rombo] }] : null);
  if (r) return r;
  r = una('Thunderclap piazza le altre copie', () => {
    const altre = nel(CC.rombo) + inLoc(L.GRAVE, CC.rombo) - (romboCampo ? 0 : 1);
    if (altre < 2 || zoneST < (romboCampo ? 2 : 3)) return null;
    const dieci = hand.find(c => SB.includes(c)), passi = [];
    if (!romboCampo) { if (!att(CC.rombo, L.HAND)) return null; passi.push({ fa: F, carta: CC.rombo, da: 'M' }); } else if (!att(CC.rombo, L.SZONE)) return null;
    passi.push({ fa: F, carta: CC.rombo, da: 'T', scelte: [[CC.rombo, CC.rombo], dieci, CC.paradiso], no: paradiso || !dieci });
    return passi;
  });
  if (r) return r;
  // Uria prende sempre Combined Assault e si scarta da sola: poi Combined Assault la evoca dal Cimitero nel turno dell'avversario
  r = uriaAssalto();
  if (r) return r;
  r = (() => {
    const magie = [...Array(romboCampo).fill(CC.rombo), ...hand.filter(c => c === CC.rombo), ...hand.filter(c => c === CC.paradiso || c === CC.rilascio)].slice(0, 3);
    if (D.parN >= 3 || magie.length < 3 || !zoneM || !att(CC.paradiso, L.SZONE, 0)) return null;
    // se non si attacca e Raviel non avrebbe Sacred Beast da offrire, meglio Uria: nel turno dell'avversario spacca una Magia/Trappola da sola
    const conCosto = faceUpMine(SBMIN).length >= 2 || (faceUpMine([CC.martire]).length && att(CC.martire, L.MZONE));
    const c = bestie(req.to_bp || conCosto ? [CC.raviel, CC.hamon, CC.uria] : [CC.uria, CC.raviel, CC.hamon]), nuovo = c.find(x => !faceUpMine([x]).length) || c[0];
    return nuovo ? paga('Fallen Paradise evoca un Sacred Beast con le Magie di troppo', [{ fa: F, carta: CC.paradiso, da: 'T', eff: 0, scelte: [magie, nuovo] }]) : null;
  })();
  if (r || D.fuwTurn === D.turn) return r || null;
  // chiusura: W:P con Sequence e un altro Fiendsmith, I:P con due Martyr (insieme fanno Perfectron nel turno dell'avversario)
  r = una('Martyr evoca le altre copie', () => faceUpMine([CC.martire]).length && att(CC.martire, L.MZONE) && zoneM >= 2 && nel(CC.martire) + inLoc(L.GRAVE, CC.martire) >= 2
    ? [{ fa: F, carta: CC.martire, da: 'T', scelte: [[CC.martire, CC.martire]] }] : null);
  if (r) return r;
  r = una('W:P con Sequence', () => {
    const altro = faceUpMine([CC.fsLacrima, CC.incisore, CC.lacrima, CC.lurrie])[0];
    return altro && faceUpMine([CC.sequence]).length && speciale(CC.wp) ? [{ fa: 'evoca', carta: CC.wp, da: 'X', scelte: [[CC.sequence, altro]] }] : null;
  });
  if (r) return r;
  return una('I:P con due Martyr', () => !martiriPerRaviel() && faceUpMine([CC.martire]).length >= 2 && speciale(CC.ip) ? [{ fa: 'evoca', carta: CC.ip, da: 'X', scelte: [[CC.martire, CC.martire]] }] : null);
}
/* Phara + Evenly Matched, nel primo turno di chi va per secondo: null, 'phara' (mostrarla) o 'battaglia' */
function evenlyPiano(req) {
  if (D.turn !== 2 || D.phase !== 4 || !req.to_bp) return null;
  if (D.evenlyTurn === D.turn) return 'battaglia';
  const cpu = aiCpu(), hand = handCodes(cpu), n = fieldCount(D.me).all;
  if (!hand.includes(CC.evenly) || fieldCount(cpu).all || n < (hand.includes(CC.rilascio) ? 3 : 2)) return null;
  return (req.activates || []).some(c => c.code === CC.phara && (c.location & 0x3ff) === L.HAND) ? 'phara' : null;
}

function hardRules(req) {
  const cpu = aiCpu();
  // interruzioni nel turno dell'avversario e le scelte dentro i loro effetti
  if (D.rq && (req.type === 11 || req.type === 10 || D.rq.turn !== D.turn)) D.rq = null;
  if (D.rq) { const r = interPick(req); if (r) return r; }
  { const r = edScelta(req); if (r) return r; }
  { const r = regoleDH(req) || controDH(req); if (r) return r; }
  { const r = interRules(req); if (r) return r; }
  { const r = nuoveRegole(req); if (r) return r; }
  // Uria ha 1000 ATK per ogni Trappola nei Cimiteri: se è piccola sta in Difesa (nel database il suo ATK è 0)
  if (req.type === 19 && req.code === CC.uria) {
    const trappole = [0, 1].reduce((n, p) => n + q(p, L.GRAVE).filter(c => c && c.code && cardType(c.code) & T.TRAP).length, 0);
    const pos = trappole < 3 && [4, 8].find(p => req.positions & p);
    if (pos) return { type: 11, position: pos };
  }
  // Engraver che toglie il mostro più forte arriva in Attacco
  if (req.type === 19 && D.combo && D.combo.c.attacca && (req.positions & 1)) return { type: 11, position: 1 };
  // Martyr e gli altri mostri con poco ATK sempre in Difesa (partita del 29/12/2026)
  if (req.type === 19 && !mazzoDH()) {
    const a = ((info(req.code) || { data: {} }).data.attack || 0), pos = req.code !== CC.uria && a >= 0 && a <= 1000 && (req.positions & 4) ? 4 : 0;
    if (pos) return { type: 11, position: pos };
  }
  // Ghost Ogre sul mostro Angelechy nella zona Magie/Trappole, dopo Opening to e4
  if (req.type === 16 && !req.forced && D.chainBy === D.me && D.e4Turn === D.turn) {
    const li = linkInfo(D.chainLinks[D.chainMax]);
    if (li && li.p === D.me && li.loc === L.SZONE && (li.t & T.MONSTER) && /^Angelechy/.test(nameOf(li.code))) {
      const i = req.selects.findIndex(c => c.code === RC.ogre && aiCanUse(c, 1));
      if (i >= 0) { ruleLog(`Ghost Ogre su ${nameOf(li.code)} (zona Magie/Trappole, dopo Opening to e4)`); aiMark(req.selects[i]); return { type: 8, index: i }; }
    }
  }
  // Uria: appena l'avversario ha una Continua/Equipaggiamento/Terreno scoperta, la spacca (non durante una combo del libro)
  if (!D.combo && !burnLethal() && oppLasting().length) {
    const name = () => nameOf(oppLasting()[0].c.code);
    const linkKey = D.chainMax ? `${D.chainMax}|${D.chainLinks[D.chainMax] && D.chainLinks[D.chainMax].key}|${D.turn}` : null;
    if (req.type === 16 && !req.forced && !(linkKey && D.rqDone === linkKey)) {
      const i = req.selects.findIndex(c => isUriaDestroy(c) && aiCanUse(c, 1));
      if (i >= 0) { if (linkKey) D.rqDone = linkKey; ruleLog('Uria spacca ' + name()); aiMark(req.selects[i]); D.ruleTarget = { code: RC.uria, turn: D.turn }; return { type: 8, index: i }; }
    }
    if (req.type === 11) {
      const i = req.activates.findIndex(c => isUriaDestroy(c) && aiCanUse(c, 1));
      if (i >= 0) { ruleLog('Uria spacca ' + name()); aiMark(req.activates[i]); D.ruleTarget = { code: RC.uria, turn: D.turn }; return { type: 1, action: 5, index: i }; }
    }
  }
  // bersaglio di Uria: la carta che resta (prima la Magia Terreno)
  if (D.ruleTarget && D.ruleTarget.turn === D.turn && req.type === 15) {
    for (const { seq } of oppLasting()) {
      const i = req.selects.findIndex(c => c.controller === D.me && (c.location & 0x3ff) === L.SZONE && c.sequence === seq);
      if (i >= 0) { D.ruleTarget = null; return { type: 5, indicies: [i] }; }
    }
    D.ruleTarget = null;
  }
  // danni che farebbero perdere: a fine turno in Difesa i mostri in Attacco che i mostri avversari batterebbero
  if (req.type === 11 && D.tp === cpu && burnLethal() && (D.phase === 256 || !req.to_bp || D.turn === 1)) {
    const strongest = Math.max(0, ...monsters(D.me).filter(m => !(m.position & 0x8)).map(m => m.attack || 0));
    const i = (req.pos_changes || []).findIndex(c => {
      const m = fieldMon(cpu, c.sequence);
      return m && (m.position & 0x1) && (m.attack || 0) < strongest;
    });
    if (i >= 0) { ruleLog(`${nameOf(req.pos_changes[i].code)} in Difesa (rischia in battaglia)`); return { type: 1, action: 2, index: i }; }
  }
  return null;
}

/* ============================================================
   CPU Difficile: prima di ogni scelta importante prova le alternative su un duello "ombra"
   (stesso seme e stesse scelte fatte finora, quindi identico a quello vero), gioca il resto
   del turno con la strategia Normale e valuta il campo a fine turno. Sceglie la mossa migliore.
   Ha un tempo massimo per decisione, così non resta ferma a pensare troppo.
   ============================================================ */
function hardCandidates(req) {
  const cpu = aiCpu();
  const out = [], seen = new Set();
  const add = (resp, c, key) => { if (seen.has(key)) return; seen.add(key); out.push({ resp, c }); };
  if (req.type === 11) {
    if (D.aiStepTurn === D.turn && (D.aiSteps || 0) > 70) return null;
    // per prima la mossa che sceglierebbe la Normale: se il tempo finisce, è comunque una buona mossa
    const saved = { s: D.aiSteps, t: D.aiStepTurn, u: D.aiUsed && new Map(D.aiUsed) };
    const normal = aiIdle(req, 'normal');
    D.aiSteps = saved.s; D.aiStepTurn = saved.t; D.aiUsed = saved.u || new Map();
    if (normal) add(normal, null, 'normal');
    req.activates.forEach((c, i) => { if (aiCanUse(c) && !(!D.sim && ruleBlocks(c, 'idle')) && !(effTags(c.code).handtrap && (c.location & 0x3ff) === L.HAND)) add({ type: 1, action: 5, index: i }, c, `a${i}`); });
    req.special_summons.forEach((c, i) => { if (aiCanUse(c, 1) && !sprecoLink(c)) add({ type: 1, action: 1, index: i }, c, `s${i}`); });
    req.summons.forEach((c, i) => { if (aiSummonOk(c, 'summon', req, 'hard') && !sprecoTributo(c)) add({ type: 1, action: 0, index: i }, null, `n${i}`); });
    req.monster_sets.forEach((c, i) => { if (aiSummonOk(c, 'set', req, 'hard') && !sprecoTributo(c)) add({ type: 1, action: 3, index: i }, null, `m${i}`); });
    const endTurn = D.phase === 256 || D.turn === 1 || !req.to_bp;
    req.spell_sets.forEach((c, i) => { if (endTurn && cardType(c.code) & (T.TRAP | 0x10000)) add({ type: 1, action: 4, index: i }, null, `t${i}`); });
    if (req.to_bp && D.turn > 1) add({ type: 1, action: 6, index: null }, null, 'bp');
    if (req.to_ep) add({ type: 1, action: 7, index: null }, null, 'ep');
    // le chiavi "a/s/n…" e "normal" possono coincidere: tolgo i doppioni della stessa risposta
    const uniq = new Map();
    for (const o of out) { const k = JSON.stringify(o.resp); if (!uniq.has(k)) uniq.set(k, o); }
    return [...uniq.values()].slice(0, 22);
  }
  // scelta di una carta (cercare, evocare, mandare al Cimitero, materiali…): prova ciascuna, se sono poche
  if (req.type === 15 && req.max === 1 && req.min <= 1 && req.selects.length > 1 && req.selects.length <= 10
      && !H_HARMFUL.includes(D.aiHint) && req.selects.every(c => c.controller === cpu)) {
    const first = aiRank(req.selects, D.aiHint || 0, 'normal')[0];
    add({ type: 5, indicies: [first] }, null, `c${first}`);
    req.selects.forEach((c, i) => add({ type: 5, indicies: [i] }, null, `c${i}`));
    return out;
  }
  // scelta tra più effetti della stessa carta
  if (req.type === 14 && req.options.length > 1 && req.options.length <= 5) {
    req.options.forEach((o, i) => add({ type: 4, index: i }, null, `o${i}`));
    return out;
  }
  // risposta a una giocata dell'avversario: "lascio risolvere" contro ogni interruzione possibile,
  // simulate fino a quando la catena (e quello che innesca) è finita
  if (req.type === 16 && !req.forced && D.chainBy === D.me && req.selects.length) {
    const opts = req.selects.map((c, i) => ({ c, i })).filter(({ c }) => aiCanUse(c, 1) && !edNo(c, 'chain'));
    if (opts.some(({ c }) => effTags(c.code).staple === 'punish')) return null;   // Nibiru, Droll: decide la tabella
    const ints = opts.filter(({ c }) => (effTags(c.code).interrupt || effTags(c.code).handtrap) && effTags(c.code).staple !== 'draw').slice(0, 5);
    if (!ints.length) return null;
    add({ type: 8, index: null }, null, 'pass');
    ints.forEach(({ c, i }) => add({ type: 8, index: i }, c, `r${i}`));
    out.mode = 'chain';
    return out;
  }
  // nel proprio turno: attivare o no un effetto innescato facoltativo
  if (req.type === 16 && !req.forced && D.tp === cpu && req.selects.length && req.selects.length <= 4) {
    add({ type: 8, index: null }, null, 'no');
    // gli hand trap in mano (Ash, Maxx "C"…) nel proprio turno non si usano: si tengono per il turno avversario
    req.selects.forEach((c, i) => { if (aiCanUse(c, 1) && !edNo(c, 'chain') && !(effTags(c.code).handtrap && (c.location & 0x3ff) === L.HAND)) add({ type: 8, index: i }, c, `k${i}`); });
    return out.length > 1 ? out : null;
  }
  return null;
}

/* valutazione del campo dal punto di vista della CPU */
function evaluateBoard(cpu) {
  const opp = 1 - cpu;
  if (D.over) return D.over.winner === cpu ? 1e7 : D.over.winner === opp ? -1e7 : 0;
  const side = p => {
    let v = 0;
    const mz = E.core.duelQueryLocation(D.h, { flags: 1 | 2 | 8 | 256 | 512, controller: p, location: L.MZONE }) || [];
    // campo finale "da giocatore": contano soprattutto le interruzioni che restano in piedi per il turno avversario
    for (const c of mz) {
      if (!exists(c)) continue;
      const ci = info(c.code), t = ci ? ci.data.type : 0, g = effTags(c.code);
      v += 650 + Math.max(c.attack || 0, (c.defense || 0) * 0.8) + (isExtraType(t) ? 700 : 0) + (t & T.EFFECT ? 350 : 0)
        + (g.interrupt ? (g.quick ? 1500 : 900) : 0) + (g.quick && !g.interrupt ? 250 : 0);
    }
    const sz = E.core.duelQueryLocation(D.h, { flags: 1 | 2, controller: p, location: L.SZONE }) || [];
    for (const c of sz) if (exists(c)) v += (c.position & 0xA) ? 750 : 320 + (c.code && effTags(c.code).interrupt ? 600 : 0);
    const hand = E.core.duelQueryLocation(D.h, { flags: 1, controller: p, location: L.HAND }) || [];
    for (const c of hand) if (exists(c)) v += 400 + (p === cpu && c.code && effTags(c.code).handtrap ? 900 : 0);
    // Cimitero: le carte con effetti da lì sono risorse per il turno dopo
    for (const c of E.core.duelQueryLocation(D.h, { flags: 1, controller: p, location: L.GRAVE }) || [])
      if (exists(c)) v += 35 + (c.code && effTags(c.code).gyEffect ? 140 : 0);
    return v;
  };
  return side(cpu) - side(opp) * 1.1 + (D.lp[cpu] - D.lp[opp]) * 0.6;
}

/* forza di una parte (per le risposte): campo, mano (le carte cercate contano per quello che sono), Cimitero */
function sidePower(p, cpu) {
  let v = 0;
  for (const c of E.core.duelQueryLocation(D.h, { flags: 1 | 2 | 8 | 256 | 512, controller: p, location: L.MZONE }) || [])
    if (exists(c)) v += 500 + cardValue(Object.assign({ location: L.MZONE }, c));
  for (const c of E.core.duelQueryLocation(D.h, { flags: 1 | 2, controller: p, location: L.SZONE }) || [])
    if (exists(c)) v += (c.position & 0xA) ? 700 : 350 + (c.code && effTags(c.code).interrupt ? 450 : 0);
  for (const c of E.core.duelQueryLocation(D.h, { flags: 1, controller: p, location: L.HAND }) || [])
    if (exists(c)) v += 450 + (c.code ? cardValue(Object.assign({ location: L.HAND }, c)) * 0.35 : 300)
      + (p === cpu && c.code && effTags(c.code).handtrap ? 450 : 0);
  for (const c of E.core.duelQueryLocation(D.h, { flags: 1, controller: p, location: L.GRAVE }) || [])
    if (exists(c)) v += 40 + (c.code && effTags(c.code).gyEffect ? 160 : 0);
  return v;
}
function responseScore(cpu) {
  const opp = 1 - cpu;
  if (D.over) return D.over.winner === cpu ? 1e7 : D.over.winner === opp ? -1e7 : 0;
  return sidePower(cpu, cpu) - sidePower(opp, cpu) * 1.15 + (D.lp[cpu] - D.lp[opp]) * 0.3;
}

function proxyAnswer(req) {
  const me = D.me;
  D.me = 1 - me;                    // aiAnswer ragiona per "la CPU": per un attimo la CPU è l'umano
  try { return aiAnswer(req, 'normal') || bot(req); } catch { return bot(req); } finally { D.me = me; }
}
/* gioca un duello "ombra" con le scelte fatte finora + la mossa da provare, fino alla fine del turno della CPU
   (mode 'chain': per decidere una risposta, fino alla fine del turno in corso, con entrambi i giocatori che giocano) */
function simulate(base, prefix, candidate, mode, seq) {
  const real = D;
  let score = -Infinity;
  let kids = null, seqOk = true, si = 0;
  const ck = mode === 'plan' && base.cfg.ai === 'hard' ? { score: -Infinity, seq: null, taken: [], ok: true } : null;
  try {
    createDuel(base.cfg, null, base.setup);
    D.sim = true;
    D.aiUsed = base.aiUsed ? new Map(base.aiUsed) : new Map();
    D.aiSteps = base.aiSteps; D.aiStepTurn = base.aiStepTurn;
    const cpu = 1 - base.me;
    const queue = candidate === undefined ? prefix.slice() : prefix.concat([candidate]);
    let steps = 0, done = false;
    while (!done && steps < 4000) {
      const st = E.core.duelProcess(D.h);
      for (const m of E.core.duelGetMessage(D.h)) {
        onMsg(m);
        if (!queue.length && m.type === 40 && (mode === 'chain' || m.player !== cpu)) done = true;
      }
      D.fx = [];
      if (done || D.over || st === OcgProcessResult.END) break;
      if (st !== OcgProcessResult.WAITING) continue;
      const req = D.req;
      if (!req) break;
      let resp;
      if (queue.length) resp = queue.shift();
      else if (req.player === cpu && seq && (req.type === 11 || (ck && branchSel(req)))) {
        // piano del turno: le prossime mosse della Main Phase sono quelle della sequenza; finita la sequenza
        // si annotano le mosse possibili (per allungarla) e si continua con la strategia Normale.
        // CPU Difficile: nella sequenza ci sono anche le scelte dentro gli effetti (quale carta cercare, evocare…: "c:codice")
        // e il campo "se finissi qui" si misura a ogni mossa (turno 1 o Main Phase 2): si tiene il punto migliore,
        // con le mosse che ci portano (anche quelle della strategia Normale), così un seguito giocato male non rovina il piano
        const idle = req.type === 11;
        if (idle && ck && si >= seq.length && (D.turn === 1 || D.phase === 256) && ck.ok) {
          const v = evaluateBoard(cpu);
          if (v > ck.score) { ck.score = v; ck.seq = ck.taken.concat(['ep']); }
        }
        if (si < seq.length) {
          const id = seq[si++], f = idle ? idleFind(req, id) : selFind(req, id);
          if (f) { resp = f.resp; if (f.c) aiMark(f.c); if (ck) ck.taken.push(id); }
          else { seqOk = false; resp = aiAnswer(req, 'normal') || bot(req); }
        } else {
          if (!kids) kids = idle ? idleCands(req) : selCands(req);
          resp = aiAnswer(req, 'normal') || bot(req);
          if (ck && ck.ok) { const id = idle ? respToId(req, resp) : selTok(req, resp); if (id) ck.taken.push(id); else ck.ok = false; }
        }
      }
      else if (req.player === cpu) resp = aiAnswer(req, 'normal') || bot(req);
      // il giocatore umano: per le risposte gioca anche lui (strategia Normale, dal suo punto di vista),
      // così si vede la combo che parte se lo starter risolve; per i piani della CPU invece non risponde
      else resp = mode === 'chain' ? proxyAnswer(req) : bot(req);
      send(resp);
      steps++;
    }
    score = mode === 'chain' ? responseScore(cpu) : evaluateBoard(cpu);
  } catch (e) { console.warn('simulazione:', e); }
  finally {
    try { if (D && D !== real) E.core.destroyDuel(D.h); } catch {}
    D = real;
  }
  if (mode === 'plan') {
    if (!seqOk) return { score: -Infinity, kids: kids || [] };
    if (ck && ck.seq && ck.score > score) return { score: ck.score, kids: kids || [], full: ck.seq };
    return { score, kids: kids || [], full: ck && ck.ok ? ck.taken : null };
  }
  return score;
}

/* ============================================================
   CPU Difficile, fase C: piano del turno.
   Le mosse della Main Phase hanno un "nome" stabile (tipo, carta, zona, effetto), così una sequenza
   trovata nella simulazione si ritrova uguale nel duello vero. Ricerca a fascio nel Worker:
   dal punto attuale si provano tutte le mosse, si tengono le migliori, si allungano di una mossa, e così via
   fino a 5 mosse o al tempo massimo. La sequenza migliore diventa il piano, seguito senza ripensarci
   finché tu non rispondi con qualcosa o il piano finisce.
   ============================================================ */
const PLAN_BEAM = 6, PLAN_KIDS = 8, PLAN_DEPTH = 14, PLAN_MAX_PER_TURN = 6;
const PLAN_BUDGET = 6000, PLAN_BUDGET_AGAIN = 3000;   // ms: primo piano del turno, ripianificazioni (dopo una tua risposta)
const idleId = (kind, c) => c ? `${kind}:${c.code}:${c.controller}:${c.location}:${c.sequence}:${c.description || 0}` : kind;
function idleLists(req) {
  return [['a', req.activates, 5], ['s', req.special_summons, 1], ['n', req.summons, 0], ['m', req.monster_sets, 3], ['t', req.spell_sets, 4]];
}
function idleFind(req, id) {
  if (id === 'bp') return req.to_bp ? { resp: { type: 1, action: 6, index: null } } : null;
  if (id === 'ep') return req.to_ep ? { resp: { type: 1, action: 7, index: null } } : null;
  for (const [k, list, action] of idleLists(req)) {
    if (!id.startsWith(k + ':')) continue;
    const i = (list || []).findIndex(c => idleId(k, c) === id);
    if (i >= 0) return { resp: { type: 1, action, index: i }, c: (k === 'a' || k === 's') ? list[i] : null };
  }
  return null;
}

/* ---------- LIBRO DELLE COMBO (solo CPU Difficile) ----------
   Nel suo turno, in Main Phase 1, se la CPU ha in mano le carte di una combo del libro la esegue passo passo.
   D.combo = { c: combo, i: passo attuale, k: risposta dentro il passo, sel: carte già scelte nella domanda «una alla volta» }.
   Se un passo non si può fare, la combo si abbandona e la CPU torna a decidere da sola (piano o mossa per mossa). */
const COMBO_DA = { M: L.HAND, C: L.GRAVE, T: L.MZONE | L.SZONE | 0x100, X: L.EXTRA };
const comboLog = t => { log('🎓 ' + t); console.debug('[combo] ' + t); };
/* l'avversario ha almeno un mostro che l'effetto di Raviel può distruggere */
const ravielPulisce = () => D.turn >= 2 && monsters(D.me).some(m => (m.position & 0xA) || !indistruttibile(m.code));
/* la combo del libro da fare con queste carte in mano (null: nessuna) */
function comboTrova(hand) {
  const fuw = D.fuwTurn === D.turn, done = D.comboDoneTurn === D.turn ? D.comboDone || [] : [], cpu = aiCpu();
  // dal secondo turno della CPU: la combo Sacred Beast parte solo se c'è spazio e se i pezzi non sono già stati usati
  const posto = D.turn <= 2 || (monsters(cpu).filter(m => m.seq < 5).length <= 1 && hand.length >= 4 && fieldCount(cpu).s <= 1
    && !q(cpu, L.SZONE).some(c => c && c.code === CC.rombo) && !(D.tatTurn === D.turn && D.tat.has('Thunderclap piazza le altre copie')));
  // e se nel Deck ci sono ancora i pezzi
  const deck = c => inLoc(L.DECK, c) > 0;
  const pezzi = x => D.turn <= 2 || ((!x.sb || ([CC.uria, CC.martire, CC.evocatore].every(deck) && (deck(CC.rilascio) || hand.includes(CC.rilascio))
    && (x.serve.includes(CC.hamon) ? deck(CC.raviel) : deck(CC.hamon)))) && (!x.serve.includes(CC.incisore) || deck(CC.tract)));
  const requiem = D.tatTurn === D.turn && [...D.tat].some(x => x.startsWith('Engraver dal Cimitero'));
  // se in questo turno una carta di partenza è già stata usata (o negata), la combo non può ripartire da lì
  const idle = D.req && D.req.type === 11 && D.tp === cpu ? D.req.activates || [] : null;
  const pronto = x => !idle || ![CC.hamon, CC.raviel, CC.rilascio, CC.tract, CC.incisore].some(c => x.serve.includes(c) && !idle.some(a => a.code === c && (a.location & 0x3ff) === L.HAND));
  const angelo = onMyField(H.angel);   // nega ogni Magia: le combo che ne attivano una non partono
  const st = q(cpu, L.SZONE).filter(c => c && c.code).map(c => c.code), rombi = st.filter(c => c === CC.rombo).length >= 3 && !st.includes(CC.paradiso);
  return COMBOS.find(x => !x.seguito && (!x.rombi || rombi) && pronto(x) && !(angelo && x.passi.some(p => p.fa === 'attiva' && cardType(p.carta) & T.SPELL)) && !done.includes(x.nome) && !!x.fuwalos === fuw && (!x.dh || comboParte(x, hand)) && (!x.sb || posto) && pezzi(x) && !(x.fs && requiem)
    && (!x.secondi || pharaRuba()) && (!x.primi || D.turn <= 2) && (!x.ribalta || ravielPulisce())
    && (x.campo || []).every(c => faceUpMine([c]).length) && (x.cimitero || []).every(c => inLoc(L.GRAVE, c)) && (x.deck || []).every(deck)
    && !(x.serve.includes(CC.lacrima) && x.deck && idle && !(D.req.summons || []).some(a => a.code === CC.lacrima)) && x.serve.every(code => hand.includes(code))) || null;
}
/* combo Destiny HERO: si fa solo se il primo passo è possibile adesso (carta non ancora usata, Evocazione Normale disponibile…) */
function comboParte(x, hand) {
  if (x.dopo && D.turn < 2) return false;
  if (D.drollTurn === D.turn && !x.droll) return false;                      // Droll & Lock Bird: non si aggiungono più carte dal Deck
  if (x.purulia && D.purTurn !== D.turn) return false;
  if (x.fuwalos && interruzioneDH()) return false;   // contro Fuwalos basta una interruzione
  if (x.carte && hand.length < x.carte) return false;
  if (x.due && (!inLoc(L.DECK, x.due) || inLoc(L.DECK, x.due) + inLoc(L.HAND, x.due) < 2)) return false;
  if (!D.req || D.req.type !== 11) return true;
  if (x.normale && D.normTurn === D.turn) return false;
  const p = x.passi.find(p => p.fa !== 'catena' && !p.opzionale);
  return !p || !!comboIdle(D.req, p) || (p.fa === 'normale' && x.passi[0] !== p && D.normTurn !== D.turn);
}
function comboStart(req) {
  if (req.type !== 11 || D.tp !== aiCpu() || (D.phase !== 4 && !(D.phase === 256 && D.evenlyTurn === D.turn))) return null;
  if (evenlyPiano(req) === 'phara') { D.evenlyTurn = D.turn; D.pharaTurn = D.turn; return miniStart(mini('Phara mostra Evenly Matched', [{ fa: 'attiva', carta: CC.phara, da: 'M', scelte: [CC.evenly] }])); }
  { const t = tattiche(req); if (t) return miniStart(t); }
  D.comboDone = D.comboDoneTurn === D.turn ? D.comboDone || [] : [];
  D.comboDoneTurn = D.turn;
  const hand = q(aiCpu(), L.HAND).map(c => c && c.code);
  const c = comboTrova(hand);
  if (!c && D.fuwTurn === D.turn && mazzoDH()) { ruleLog('contro Fuwalos non ci sono altre mosse che valgano le carte fatte pescare'); D.comboKept = D.turn; return null; }
  if (!c) return null;
  D.comboDone.push(c.nome);
  comboLog(`la CPU parte con la combo «${c.nome}»`);
  return D.combo = { c, i: 0, k: 0, sel: [] };
}
/* mini-combo: alla fine si torna alla combo che era in corso (padre) o a decidere da capo */
function miniStart(c) {
  ruleLog(c.nome);
  return D.combo = { c, i: 0, k: 0, sel: [], padre: D.combo || null };
}
const magiePerParadiso = () => q(aiCpu(), L.SZONE).filter(c => c && c.code === CC.rombo && !(c.position & 0xA)).length + handCodes(aiCpu()).filter(c => cardType(c) & T.SPELL).length;
/* Raviel è l'unico Sacred Beast grande e Combined Assault non è coperta: due Martyr valgono di più come offerta per lui */
const martiriPerRaviel = () => faceUpMine(SB).join() === String(CC.raviel) && !onMyField(CC.gustavRocket) && !inLoc(L.SZONE, CC.assalto);
/* passi facoltativi da saltare anche se si potrebbero fare: Fallen Paradise pagata con i mostri della combo perché mancano 3 Magie
   (Ghost Ogre su Thunderclap), e I:P quando i Martyr servono a Raviel */
const saltaSB = (p, c) => !!c.sb && !c.ribalta && ((p.carta === CC.paradiso && p.eff === 0 && magiePerParadiso() < 3) || (p.carta === CC.ip && p.fa === 'evoca' && martiriPerRaviel()));
/* evocazione dall'Extra Deck facoltativa: solo se i materiali scritti nel libro sono tutti sul campo */
function materialiOk(p) {
  if (p.fa !== 'evoca' || p.da !== 'X' || !Array.isArray((p.scelte || [])[0])) return true;
  const campo = monsters(aiCpu()).map(m => m.code);
  return p.scelte[0].every(c => { const i = campo.indexOf(c); if (i < 0) return false; campo.splice(i, 1); return true; });
}
function comboStop(why) {
  if (D.combo) comboLog(`combo «${D.combo.c.nome}» ${why}`);
  D.combo = null;
}
const comboStep = () => D.combo && D.combo.c.passi[D.combo.i];
/* carte che serviranno ancora nei passi successivi (da non scartare) */
function comboNeeds() {
  const out = new Set(D.combo.c.tieni || []), ps = D.combo.c.passi;
  // Phara si tiene per scartarla con Released (andando per secondi)
  if (pharaRuba() && ps.slice(D.combo.i).some(p => p.carta === CC.rilascio && p.da === 'M')) out.add(CC.phara);
  for (let j = D.combo.i; j < ps.length; j++) {
    if (j > D.combo.i || !D.combo.started) out.add(ps[j].carta);   // la carta del passo in corso è già in gioco: una sua copia in mano si può scartare
    for (const s of (j === D.combo.i ? (ps[j].scelte || []).slice(D.combo.k) : ps[j].scelte || [])) [].concat(s).forEach(x => typeof x === 'number' && out.add(x));
  }
  return out;
}
const locOk = (c, da) => !da || ((c.location & COMBO_DA[da]) !== 0);
/* la mossa del passo tra quelle possibili nella Main Phase */
function comboIdle(req, p) {
  const lists = { attiva: [req.activates, 5], evoca: [req.special_summons, 1], normale: [req.summons, 0], posiziona: [req.spell_sets.concat ? req.spell_sets : [], 4] };
  if (p.fa === 'posiziona' && !(req.spell_sets || []).some(c => c.code === p.carta) && (req.monster_sets || []).some(c => c.code === p.carta)) lists.posiziona = [req.monster_sets, 3];
  const [list, action] = lists[p.fa] || [];
  if (!list) return null;
  const ok = list.map((c, i) => [c, i]).filter(([c]) => c.code === p.carta && locOk(c, p.da));
  if (!ok.length) return null;
  const pick = p.eff != null ? ok.find(([c]) => Number(c.description || 0) - p.carta * 1048576 === p.eff) || null : ok[0];
  return pick ? { type: 1, action, index: pick[1] } : null;
}
/* quante copie di questa carta devono restare in mano per i passi che mancano (0 o 1) */
const RIPRESE = [CC.rombo, CC.martire, CC.raviel, CC.hamon, CC.uria];   // dal Cimitero tornano da sole nella combo
function comboTiene(code, need) {
  const z = D.combo, ps = z.c.passi, deck = inLoc(L.DECK, code);
  if ((z.c.tieni || []).includes(code)) return 1;
  let cercata = false;
  for (let j = z.i + (z.started ? 1 : 0); j < ps.length; j++) {
    const p = ps[j];
    if (p.da !== 'M' || (p.senzaCampo && deck)) continue;
    // giocata dalla mano, o evocata dalla mano con Evocatore
    if (p.carta === code || (p.carta === CC.evocatore && (p.scelte || [])[1] === code)) return cercata ? 0 : 1;
    if (deck && [].concat((p.scelte || [])[0]).includes(code)) cercata = true;   // un passo prima la va a prendere nel Deck
  }
  if (!need.has(code)) return 0;
  if (code === CC.rombo) return deck || q(aiCpu(), L.SZONE).some(c => c && c.code === code) ? 0 : 1;
  return deck || RIPRESE.includes(code) ? 0 : 1;
}
/* la carta da scartare (correzione dell'utente, 22/12/2026: mai l'unica copia di un pezzo che serve ancora, es. Raviel con Released).
   In ordine: carte che alla combo non servono (prima quelle inutili a campo pieno), copie di troppo, Lurrie, e solo alla fine i pezzi */
const MORTE = [CC.fuwalos, CC.purulia, CC.evenly];
function comboScarto(cards, need, used) {
  const l = cards.map((c, j) => ({ c, j })).filter(({ j }) => !used.has(j)), mano = l.filter(({ c }) => (c.location & 0x3ff) === L.HAND);
  const prima = D.combo.c.scartaPrima || [];
  const copie = code => mano.filter(({ c }) => c.code === code).length;
  const voto = ({ c }) => {
    // dal secondo turno Combined Assault rende di più nel Cimitero: da lì fonde i tre Sacred Beast in The Chaotic Phantasmal (29/12/2026)
    if (c.code === CC.assalto && D.combo.c.ribalta && inLoc(L.EXTRA, CC.chaotic)) return 2;
    if (NON_SCARTARE.includes(c.code)) return 50;
    if (!need.has(c.code)) return MORTE.includes(c.code) ? 0 : effTags(c.code).interrupt ? 20 : 1;   // le interruzioni (Impermanence, Ash…) dopo le copie di troppo
    // un secondo Paradise in mano salva la combo se il primo viene distrutto (23/12/2026): si scarta dopo le altre copie di troppo
    // (dal 29/12/2026 anche dopo le interruzioni: è l'ultima carta da scartare, perché poi fa pescare 2 carte)
    if (c.code === CC.paradiso && copie(c.code) === 1 && !inLoc(L.SZONE, c.code)) return 40;
    if (copie(c.code) > comboTiene(c.code, need)) return 10 + (prima.includes(c.code) ? prima.indexOf(c.code) : 5);
    // pezzo unico: prima quelli che si trovano già anche nel Cimitero
    if (D.combo.c.ribalta && c.code !== CC.lacrima) { if (c.code === CC.uria) return 98; if (c.code === CC.martire) return 105; }   // per pulire il campo Martyr serve più di Uria
    if ([CC.lacrima, CC.tract, CC.incisore].includes(c.code)) return 99;   // i Sacred Beast danno più interruzioni: prima si rinuncia a Fiendsmith
    return 100 + (c.code === CC.assalto ? 0 : inLoc(L.GRAVE, c.code) ? 1 : 2);
  };
  const scelta = (mano.length ? mano : l).sort((a, b) => voto(a) - voto(b) || a.j - b.j)[0];
  return scelta ? scelta.j : -1;
}
const nonAttacca = c => (c.location & 0x3ff) !== L.MZONE || !((fieldMon(aiCpu(), c.sequence) || {}).position & 0x1);
/* scelta di carte: la prossima risposta del passo */
function comboPick(cards, want, n) {
  const need = comboNeeds(), used = new Set(), out = [];
  for (let w of [].concat(want)) {
    let i = -1;
    // senza un Sacred Beast in mano da rivelare Thunderclap non porta Paradise: Martyr piazza direttamente quella
    if (w && w.tra && w.tra[0] === CC.rombo && !handCodes(aiCpu()).some(c => SB.includes(c)) && cards.some(c => c.code === CC.paradiso)) w = CC.paradiso;
    if (w && w.tra) w = w.tra.find(x => cards.some((c, j) => !used.has(j) && c.code === x)) || 'scarto';
    // carta voluta che qui non c'è (es. Uria già in mano dall'inizio, quindi non si può cercare): si sceglie come uno «scarto»,
    // così le risposte dopo restano allineate (prima la carta voluta passava alla domanda dopo e finiva scartata)
    if (typeof w === 'number' && !cards.some((c, j) => !used.has(j) && c.code === w)) w = 'scarto';
    if (w === 'scarto') {
      i = comboScarto(cards, need, used);
    } else if (typeof w === 'number') {
      if ((comboStep() || {}).fermi) i = cards.findIndex((c, j) => !used.has(j) && c.code === w && nonAttacca(c));
      if ((comboStep() || {}).prefBandite) i = cards.findIndex((c, j) => !used.has(j) && c.code === w && (c.location & 0x3ff) === L.REMOVED);
      if (i < 0 && (comboStep() || {}).prefMano) i = cards.findIndex((c, j) => !used.has(j) && c.code === w && (c.location & 0x3ff) === L.HAND);
      // tra due Martyr si usa quello in Attacco: quello in Difesa resta in campo
      if (i < 0 && w === CC.martire && (comboStep() || {}).fa === 'evoca') i = cards.findIndex((c, j) => !used.has(j) && c.code === w && !nonAttacca(c));
      // sottoIP: come materiali prima le copie nelle zone sotto la Zona Mostri Extra di I:P
      if (i < 0 && D.combo.c.sottoIP) i = cards.findIndex((c, j) => !used.has(j) && c.code === w && (c.location & 0x3ff) === L.MZONE && (c.sequence === 0 || c.sequence === 2));
      if (i < 0) i = cards.findIndex((c, j) => !used.has(j) && c.code === w);
    }
    if (i >= 0) { used.add(i); out.push(i); }
  }
  return out.length >= Math.min(n, [].concat(want).length) ? out : null;
}
// log di debug delle combo: solo nei test da riga di comando (DBG=1), mai nel browser
const COMBO_DBG = typeof process !== 'undefined' && !!(process.env && process.env.DBG);
function comboAnswer(req) {
  // combo finita: il campo finale si tiene così com'è; nel resto del turno la CPU non fa altre mosse nella Main Phase
  // (va in Battle Phase se può attaccare, altrimenti chiude il turno)
  // Destiny HERO: contro Fuwalos, o nel primo turno senza altre combo, un campo con una interruzione non si smonta
  if (!D.combo && D.comboKept !== D.turn && req.type === 11 && D.tp === aiCpu() && mazzoDH() && interruzioneDH()
    && (D.fuwTurn === D.turn || (D.turn === 1 && !comboTrova(handCodes(aiCpu()))))) D.comboKept = D.turn;
  if (!D.combo && req.type === 11 && D.tp === aiCpu()) { const b = colpoLacrima(req); if (b) { miniStart(b); return comboAnswer(req); } }
  if (!D.combo && D.comboKept === D.turn && req.type === 11 && D.tp === aiCpu()) {
    if (mazzoDH() && D.phase === 256 && req.to_ep) { const t = trappolaDaPosare(req); if (t) return t; }
    // …tranne ciò che aggiunge soltanto: Uria → Combined Assault, e dopo una combo solo Fiendsmith anche i pezzi Sacred Beast rimasti
    const t = tattiche(req, D.comboOltre !== D.turn);
    if (t) { miniStart(t); return comboAnswer(req); }
    if (D.phase === 4 && req.to_bp && D.turn > 1) return { type: 1, action: 6, index: null };
    if (req.to_ep) return { type: 1, action: 7, index: null };
  }
  if (!D.combo) {
    if (req.type === 11 && D.tp === aiCpu() && evenlyPiano(req) === 'battaglia') return { type: 1, action: 6, index: null };
    if (req.type !== 11 || !comboStart(req)) return D.comboKept === D.turn && req.type === 11 && D.tp === aiCpu() ? comboAnswer(req) : null;
  }
  // S:P con Phara e il mostro rubato (non se l'avversario ha attivato Fuwalos: viene dall'Extra Deck)
  if (req.type === 11 && !D.combo.c.mini && D.furtoTurn === D.turn && D.furtoSP !== D.turn && D.fuwTurn !== D.turn && (req.special_summons || []).some(c => c.code === IC.sp)) {
    const mazzo = D.cfg.opp.cards || [], rubato = monsters(aiCpu()).find(m => !mazzo.includes(m.code) && cardType(m.code) & 0x20);
    if (rubato && faceUpMine([CC.phara]).length) { D.furtoSP = D.turn; miniStart(mini('S:P con Phara e il mostro rubato', [{ fa: 'evoca', carta: IC.sp, da: 'X', scelte: [[CC.phara, rubato.code]] }])); }
  }
  const z = D.combo;
  // nuova mossa sul campo: il passo successivo
  if (req.type === 11) {
    if (z.k > 0 || z.started) { z.i++; z.k = 0; z.sel = []; z.started = false; z.alt = null; }
    // effetti innescati che non sono stati chiesti (già risolti da soli) e passi inutili (la carta da cercare è già in mano)
    while (comboStep() && (comboStep().fa === 'catena' || saltaSB(comboStep(), z.c) || (comboStep().seOppo && !monsters(D.me).length) || (comboStep().fs && z.c.ribalta && D.fuwTurn === D.turn) || (comboStep().senzaCampo && q(aiCpu(), L.SZONE).some(c => c && c.code === comboStep().senzaCampo && !(c.position & 0xA))) || (comboStep().saltaSe && q(aiCpu(), L.HAND).some(c => c && c.code === comboStep().saltaSe)) || (comboStep().opzionale && (!materialiOk(comboStep()) || !comboIdle(req, comboStep()))))) z.i++;
    // Gustav Max userebbe gli ultimi due Sacred Beast grandi (o non diventerebbe Gustav Rocket): si salta e si continua (29/12/2026)
    if (comboStep() && comboStep().carta === CC.gustavMax && comboStep().fa === 'evoca' && z.c.sb && (faceUpMine(SB).length < 3 || !handCodes(aiCpu()).length)) {
      ruleLog('niente Gustav Max: i Sacred Beast di Livello 10 servono a Combined Assault e Raviel');
      const resto = z.c.finale || z.c.passi.slice(z.i).filter(x => ![CC.gustavMax, CC.gustavRocket].includes(x.carta));
      z.c = Object.assign({}, z.c, { passi: [...z.c.passi.slice(0, z.i), ...resto], finale: null, contro: null });
      return comboAnswer(req);
    }
    // Destiny HERO: con Fuwalos o Purulia arrivate a combo iniziata si riparte dalla versione giusta, se da qui è ancora possibile;
    // altrimenti si va avanti, ma con Fuwalos solo finché in campo non c'è una interruzione
    if (z.c.dh && ((D.fuwTurn === D.turn && !z.c.fuwalos) || (D.purTurn === D.turn && !z.c.purulia))) {
      if (D.fuwTurn === D.turn && interruzioneDH()) { comboStop('fermata: contro Fuwalos basta una interruzione'); D.comboKept = D.turn; return comboAnswer(req); }
      const nuova = comboTrova(handCodes(aiCpu()));
      if (nuova && (D.fuwTurn === D.turn ? nuova.fuwalos : nuova.purulia)) {
        comboLog(`l'avversario ha attivato Mulcharmy: la CPU passa a «${nuova.nome}»`);
        D.comboDone.push(nuova.nome); D.combo = { c: nuova, i: 0, k: 0, sel: [] };
        return comboAnswer(req);
      }
    }
    // Fuwalos arrivata a combo iniziata: si passa alla versione senza Deck ed Extra Deck, dallo stesso punto
    if (D.fuwTurn === D.turn && z.c.contro && z.i - z.c.prima <= z.c.comuni) {
      const nuova = COMBOS.find(x => x.nome === z.c.contro);
      comboLog(`l'avversario ha attivato Fuwalos: la CPU passa a «${nuova.nome}»`);
      z.i = Math.max(0, z.i - z.c.prima); z.c = nuova; D.comboDone.push(nuova.nome);
    }
    const p = comboStep();
    if (!p && z.c.attacca && !z.padre) { D.comboKept = D.comboOltre = D.turn; }
    if (!p && z.c.mini) { D.combo = z.padre; return comboAnswer(req); }
    // combo finita con Tract o Engraver in mano: si aggiunge la parte Fiendsmith, fino a Desirae
    if (!p && z.c.coda && D.fuwTurn !== D.turn && D.drollTurn !== D.turn && inLoc(L.EXTRA, CC.requiem) && inLoc(L.EXTRA, CC.desirae)) {
      const ha = c => (req.activates || []).some(a => a.code === c && (a.location & 0x3ff) === L.HAND), k = ha(CC.tract) ? 'tract' : ha(CC.incisore) && inLoc(L.DECK, CC.tract) ? 'incisore' : null;
      if (k) {
        comboLog('in mano c\'è ' + nameOf(CC[k]) + ': la CPU continua con la parte Fiendsmith');
        z.c = Object.assign({}, z.c, { coda: false, contro: null, passi: [...z.c.passi, ...CODA_FS[k]] });
        return comboAnswer(req);
      }
    }
    // prima di Released: Phara la mostra, così nessuno può rispondere
    if (p && p.carta === CC.rilascio && p.da === 'M' && !z.c.mini && D.pharaTurn !== D.turn && inLoc(L.HAND, CC.rilascio)
      && (req.activates || []).some(c => c.code === CC.phara && (c.location & 0x3ff) === L.HAND)) {
      D.pharaTurn = D.turn;
      miniStart(mini('Phara mostra Released', [{ fa: 'attiva', carta: CC.phara, da: 'M', scelte: [CC.rilascio] }]));
      return comboAnswer(req);
    }
    // «ribalta» andata male (nessun Sacred Beast grande in campo): niente campo da tenere, si continua con quello che resta
    if (!p && z.c.ribalta && !faceUpMine(SB).length) { comboStop('finita senza Sacred Beast in campo'); return comboAnswer(req); }
    if (!p) { if (!z.c.sb || z.c.ribalta) D.comboOltre = D.turn; comboStop('finita: la CPU tiene questo campo'); D.comboKept = D.turn; return comboAnswer(req); }
    const r = comboIdle(req, p);
    if (!r && COMBO_DBG) console.debug('[combo] campo:', JSON.stringify(q(aiCpu(), L.MZONE).map(c => c && nameOf(c.code))), 'mano:', JSON.stringify(q(aiCpu(), L.HAND).map(c => c && nameOf(c.code))), 'GY:', JSON.stringify(q(aiCpu(), L.GRAVE).map(c => c && nameOf(c.code))));
    if (!r && COMBO_DBG) console.debug('[combo] possibili:', JSON.stringify((req.activates || []).map(c => [nameOf(c.code), c.location, Number(c.description || 0) - c.code * 1048576])));
    if (!r && z.c.mini) { ruleLog(`«${z.c.nome}» si ferma: non si può fare ${nameOf(p.carta)}`); D.combo = z.padre; return comboAnswer(req); }
    if (!r) {
      comboStop(`interrotta: non posso più fare «${nameOf(p.carta)}» (passo ${z.i + 1})`);
      // interrotta quasi alla fine: il campo è già quasi completo, meglio tenerlo che lasciarlo smontare all'IA libera
      if (z.i >= z.c.passi.length * 0.6) { D.comboKept = D.turn; return comboAnswer(req); }
      return comboAnswer(req);   // con quello che resta: un'altra combo o le tattiche (Uria, Requiem, Sequence, W:P, I:P…)
    }
    z.started = true;
    if (p.negaOppo) interStart(`${nameOf(p.carta)} nega le carte dell'avversario`, { kind: 'desirae' });
    return r;
  }
  let p = comboStep();
  if (!p) return null;
  // effetto innescato da scegliere nella catena (o «vuoi attivare…?»)
  if (req.type === 16 || req.type === 12) {
    let nx = z.c.passi[z.i + (z.started ? 1 : 0)];
    if (nx && nx.fa === 'catena') {
      if (req.type === 12 && req.code === nx.carta) { if (z.started) z.i++; z.k = 0; z.sel = []; z.started = true; z.alt = null; return { type: 2, yes: true }; }
      if (req.type === 16) {
        const j = req.selects.findIndex(c => c.code === nx.carta);
        if (j >= 0) { if (z.started) z.i++; z.k = 0; z.sel = []; z.started = true; z.alt = null; return { type: 8, index: j }; }
      }
    }
    // Martyr arrivato per un'altra strada: piazza comunque Thunderclap (prima questo, poi l'effetto che evoca le altre copie)
    if (inLoc(L.DECK, CC.rombo) || inLoc(L.DECK, CC.paradiso)) {
      const j = req.type === 16 ? req.selects.findIndex(c => c.code === CC.martire && (c.location & 0x3ff) === L.MZONE) : -1;
      if (j >= 0) return { type: 8, index: j };
      if (req.type === 12 && req.code === CC.martire) return { type: 2, yes: true };
    }
    // effetti non previsti dalla combo (es. Desirae quando diventa materiale): si lasciano stare, se si può
    if (req.type === 16 && !req.forced && req.selects.every(c => c.controller === aiCpu())) return { type: 8, index: null };
    if (req.type === 12 && D.chainBy !== D.me && req.player === aiCpu()) return { type: 2, yes: false };
    return null;
  }
  if (req.type === 18 && p.zona) { const zz = zoneList(req).find(x => x.player === req.player && x.location === L.MZONE && x.sequence === p.zona); if (zz) return { type: 10, places: [zz] }; }
  // emz: il mostro del passo va nella Zona Mostri Extra, se è libera
  if (req.type === 18 && p.emz) {
    // (se dopo serve la zona sotto di lui, si sceglie la Zona Mostri Extra che ne ha una libera)
    const occupate = monsters(aiCpu()).map(m => m.seq), dopo = z.c.passi.slice(z.i + 1).some(x => x.sotto === p.carta);
    const zz = zoneList(req).filter(x => x.player === req.player && x.location === L.MZONE && x.sequence >= 5)
      .sort((x, y) => (dopo ? occupate.includes(x.sequence === 5 ? 1 : 3) - occupate.includes(y.sequence === 5 ? 1 : 3) : 0))[0];
    if (zz) return { type: 10, places: [zz] };
  }
  // sottoIP: le zone 1 e 3 (sotto le frecce di I:P nella Zona Mostri Extra) si riempiono per ultime
  if (req.type === 18 && z.c.sottoIP) {
    const l = zoneList(req).filter(x => x.player === req.player && x.location === L.MZONE);
    // (Martyr evocato Normalmente sta in Attacco e sarà il primo materiale di I:P: va sotto)
    const zz = (p.fa === 'normale' && p.carta === CC.martire ? [0, 2, 4, 1, 3] : [1, 3, 4, 0, 2, 5, 6]).map(n => l.find(x => x.sequence === n)).find(Boolean);
    if (zz && req.count === 1) return { type: 10, places: [zz] };
  }
  // sotto: il mostro va nella zona indicata da quel Link (Overlord sotto Wonder Driver)
  if (req.type === 18 && p.sotto) {
    const lk = monsters(aiCpu()).find(m => m.code === p.sotto), fr = lk ? info(p.sotto).data.link_marker : 0;
    const zone = !lk ? [] : lk.seq >= 5 ? [[1, -1], [2, 0], [4, 1]].filter(([b]) => fr & b).map(([, d]) => (lk.seq === 5 ? 1 : 3) + d) : [[8, -1], [32, 1]].filter(([b]) => fr & b).map(([, d]) => lk.seq + d);
    const zz = zoneList(req).find(x => x.player === req.player && x.location === L.MZONE && zone.includes(x.sequence));
    if (zz) return { type: 10, places: [zz] };
  }
  if (req.type !== 26) z.fin = false;
  // seInMano: se quella carta è già in mano, le scelte sono altre (es. Hamon con Released in mano cerca Thunderclap)
  if (p.seInMano && z.k === 0 && !z.alt) z.alt = q(aiCpu(), L.HAND).some(c => c && c.code === p.seInMano.carta) ? 'si' : 'no';
  let want = ((p.seInMano && z.alt === 'si' ? p.seInMano.scelte : p.scelte) || [])[z.k];
  // Released andando per secondi: tra le carte da scartare c'è Phara, che poi si evoca e ruba un mostro
  if (p.carta === CC.rilascio && Array.isArray(want) && want.includes('scarto') && !want.includes(CC.phara) && pharaRuba() && inLoc(L.HAND, CC.phara)) want = want.map(x => x === 'scarto' ? CC.phara : x);
  if (req.type === 13) return { type: 3, yes: !p.no };
  if (want == null || want === '*') return null;
  // «quale effetto?»: la risposta scritta nella combo ({ opzione: n })
  if (req.type === 14 && typeof want === 'object' && !Array.isArray(want) && want.opzione != null) {
    if (want.opzione >= req.options.length) return null;
    z.k++;
    return { type: 4, index: want.opzione };
  }
  // { ordine, n }: le prime n carte della lista che ci sono
  if (want && want.ordine && [15, 20, 26].includes(req.type)) {
    const l = req.type === 26 ? req.select_cards : req.selects, mano = want.nuove ? handCodes(aiCpu()) : [];
    const voto = c => (want.ordine.indexOf(c.code) + 99) % 99 + (mano.includes(c.code) ? 50 : 0);
    const ids = l.map((c, i) => i).sort((a, b) => voto(l[a]) - voto(l[b]));
    // carte diverse prima delle doppie (es. Dreadnought cerca Malicious e Overlord, non due Malicious)
    if (want.nuove) { const visti = new Set(z.sel); const doppia = ids.map(i => { const d = visti.has(l[i].code); visti.add(l[i].code); return d; }); const ord = ids.map((i, k) => [i, k]).sort((x, y) => doppia[x[1]] - doppia[y[1]] || x[1] - y[1]).map(x => x[0]); ids.splice(0, ids.length, ...ord); }
    if (req.type === 26) {
      if (z.sel.length >= want.n || !ids.length) { z.k++; z.sel = []; return req.can_finish || !ids.length ? { type: 7, index: null } : { type: 7, index: ids[0] }; }
      z.sel.push(l[ids[0]].code);
      if (z.sel.length >= want.n) { z.k++; z.sel = []; z.fin = true; }
      return { type: 7, index: ids[0] };
    }
    z.k++;
    const pr = ids.slice(0, Math.min(want.n, req.max)).filter((i, j) => j < Math.max(req.min, 1) || want.ordine.includes(l[i].code));
    return { type: req.type === 15 ? 5 : 12, indicies: pr };
  }
  if (req.type === 15 || req.type === 20) {
    const n = Math.max(req.min, 1), idx = comboPick(req.selects, want, n);
    if (COMBO_DBG) console.debug('[combo] scelta', z.i + 1, JSON.stringify(want), '→', idx && idx.map(j => nameOf(req.selects[j].code)), 'tra', JSON.stringify(req.selects.map(c => [nameOf(c.code), c.location])));
    if (!idx || idx.length < req.min) return null;
    z.k++;
    return req.type === 15 ? { type: 5, indicies: idx.slice(0, req.max) } : { type: 12, indicies: idx.slice(0, req.max) };
  }
  if (req.type === 26 && z.fin) {   // lista già completa: si chiude la scelta (se il motore lo chiede ancora)
    if (req.can_finish) { z.fin = false; return { type: 7, index: null }; }
    z.fin = false;
  }
  if (req.type === 26) {
    // una carta alla volta: si prende la prossima della lista non ancora scelta, poi si chiude
    const list = [].concat(want).map(w => (w && w.tra ? w.tra.find(x => z.sel.includes(x) || req.select_cards.some(c => c.code === x)) || 'scarto' : w));
    const left = list.slice();
    for (const code of z.sel) { const j = left.indexOf(code); if (j >= 0) left.splice(j, 1); }
    let j = p.fa === 'evoca' ? req.select_cards.findIndex(c => c.code === CC.martire && left.includes(c.code) && !nonAttacca(c)) : -1;
    if (j < 0) j = z.c.sottoIP ? req.select_cards.findIndex(c => left.includes(c.code) && (c.location & 0x3ff) === L.MZONE && (c.sequence === 0 || c.sequence === 2)) : -1;
    if (j < 0 && p.prefMano) j = req.select_cards.findIndex(c => left.includes(c.code) && (c.location & 0x3ff) === L.HAND);
    if (j < 0 && p.fermi) j = req.select_cards.findIndex(c => left.includes(c.code) && nonAttacca(c));
    if (j < 0) j = req.select_cards.findIndex(c => left.includes(c.code) || (left.includes('scarto') && !comboNeeds().has(c.code) && !NON_SCARTARE.includes(c.code)));
    if (j < 0 && left.includes('scarto')) j = comboScarto(req.select_cards, comboNeeds(), new Set());
    // le carte volute che restano qui non ci sono (es. Summoner già in mano: non si può cercare) e la scelta non si può chiudere:
    // si prende un'altra carta (prima una che alla combo non serve), contandola al posto di quella voluta, così le risposte dopo restano allineate
    if (j < 0 && !req.can_finish && req.select_cards.length && !left.some(x => typeof x === 'number' && req.select_cards.some(c => c.code === x))) {
      j = req.select_cards.findIndex(c => !comboNeeds().has(c.code) && !NON_SCARTARE.includes(c.code));
      if (j < 0) j = 0;
    }
    if (j >= 0) {
      z.sel.push(req.select_cards[j].code);
      if (z.sel.length >= list.length) { z.k++; z.sel = []; z.fin = true; }
      return { type: 7, index: j };
    }
    if (req.can_finish) { z.k++; z.sel = []; return { type: 7, index: null }; }
    return null;
  }
  return null;
}
/* CPU Difficile: scelte dentro gli effetti che entrano nel piano (una carta tua tra alcune diverse: cercare, evocare, mandare al Cimitero…) */
function branchSel(req) {
  if (req.type !== 15 || req.max !== 1 || req.min > 1 || req.selects.length < 2 || req.selects.length > 12) return false;
  if (H_HARMFUL.includes(D.aiHint) || !req.selects.every(c => c.controller === aiCpu())) return false;
  return new Set(req.selects.map(c => c.code)).size > 1;
}
const selTok = (req, resp) => resp && resp.indicies && req.selects[resp.indicies[0]] ? 'c:' + req.selects[resp.indicies[0]].code : null;
function selFind(req, tok) {
  if (!tok || !tok.startsWith('c:')) return null;
  const i = req.selects.findIndex(c => c.code === +tok.slice(2));
  return i < 0 ? null : { resp: { type: 5, indicies: [i] } };
}
function selCands(req) {
  const out = [];
  const first = aiRank(req.selects, D.aiHint || 0, 'normal')[0];
  for (const i of [first, ...req.selects.keys()]) { const t = 'c:' + req.selects[i].code; if (!out.includes(t)) out.push(t); }
  return out;
}
/* nome stabile della mossa della Main Phase data come risposta (null se non è tra quelle con un nome) */
function respToId(req, resp) {
  if (!resp || resp.type !== 1) return null;
  if (resp.action === 6) return 'bp';
  if (resp.action === 7) return 'ep';
  for (const [k, list, action] of idleLists(req)) if (action === resp.action && list && list[resp.index]) return idleId(k, list[resp.index]);
  return null;
}
/* mosse sensate della Main Phase, prima quella che sceglierebbe la Normale */
function idleCands(req) {
  const out = [], seen = new Set();
  const push = id => { if (id && !seen.has(id)) { seen.add(id); out.push(id); } };
  const saved = { s: D.aiSteps, t: D.aiStepTurn, u: D.aiUsed && new Map(D.aiUsed) };
  let normal = null;
  try { normal = aiIdle(req, 'normal'); } catch {}
  D.aiSteps = saved.s; D.aiStepTurn = saved.t; D.aiUsed = saved.u || new Map();
  if (normal) {
    if (normal.action === 6) push('bp'); else if (normal.action === 7) push('ep');
    else for (const [k, list, action] of idleLists(req)) if (action === normal.action && list && list[normal.index]) push(idleId(k, list[normal.index]));
  }
  (req.activates || []).forEach(c => { if (aiCanUse(c) && !edNo(c, 'idle') && !(effTags(c.code).handtrap && (c.location & 0x3ff) === L.HAND)) push(idleId('a', c)); });
  (req.special_summons || []).forEach(c => { if (aiCanUse(c, 1)) push(idleId('s', c)); });
  (req.summons || []).forEach(c => { if (aiSummonOk(c, 'summon', req, 'hard')) push(idleId('n', c)); });
  const endTurn = D.phase === 256 || D.turn === 1 || !req.to_bp;
  (req.monster_sets || []).forEach(c => { if (aiSummonOk(c, 'set', req, 'hard')) push(idleId('m', c)); });
  (req.spell_sets || []).forEach(c => { if (endTurn && cardType(c.code) & (T.TRAP | 0x10000)) push(idleId('t', c)); });
  if (req.to_bp && D.turn > 1) push('bp');
  if (req.to_ep) push('ep');
  return out.slice(0, 12);
}
/* ricerca a fascio. evalMany(sequenze) → risultati di simulate 'plan' (null = non provata: tempo finito).
   A ogni livello si provano insieme tutte le sequenze nuove (in parallelo su più Worker, se ci sono) */
async function beamSearch(evalMany, budget) {
  const t0 = vnow();
  let n = 0;
  const [root] = await evalMany([[]]);           // strategia Normale da qui: punteggio di riferimento e prime mosse
  if (!root) return null;
  n++;
  let best = { seq: root.full && root.full.length ? root.full : [], score: root.score };
  let frontier = [{ seq: [], kids: root.kids }];
  const tried = new Set();
  for (let depth = 0; depth < PLAN_DEPTH && frontier.length && vnow() - t0 < budget; depth++) {
    const todo = [];
    for (const node of frontier)
      for (const id of node.kids.slice(0, depth ? PLAN_KIDS : 12)) {
        const seq = node.seq.concat([id]);
        // le stesse mosse in un altro ordine portano quasi sempre allo stesso campo: si prova una volta sola
        // (senza la zona: due copie della stessa carta in mano sono la stessa mossa)
        const k = seq.map(x => x.split(':').filter((_, j) => j !== 4).join(':')).sort().join('|');
        if (tried.has(k)) continue;
        tried.add(k);
        todo.push(seq);
      }
    if (!todo.length) break;
    const res = await evalMany(todo);
    const next = [];
    res.forEach((r, i) => {
      if (!r || r.score === -Infinity) return;
      n++;
      const seq = todo[i], last = seq[seq.length - 1];
      next.push({ seq, score: r.score, kids: last === 'ep' ? [] : r.kids });
      if (r.score > best.score) best = { seq: r.full && r.full.length > seq.length ? r.full : seq, score: r.score };
    });
    next.sort((a, b) => b.score - a.score);
    frontier = next.filter(x => x.kids.length).slice(0, PLAN_BEAM);   // un piano già finito (passa il turno) non si allunga
  }
  return { plan: best.seq, score: best.score, base: root.score, n, ms: Math.round(vnow() - t0) };
}
/* stessa ricerca senza Worker (prove automatiche) */
function planSearch(base, prefix, budget) {
  const t0 = vnow();
  return beamSearch(async seqs => {
    const out = [];
    for (const seq of seqs) out.push(out.length && vnow() - t0 > budget ? null : simulate(base, prefix, undefined, 'plan', seq));
    return out;
  }, budget);
}
async function planTurn(budget = PLAN_BUDGET) {
  const pool = await simPool();
  if (!pool.length) return null;
  const base = D, t0 = vnow();
  const job = { cfg: base.cfg, setup: base.setup, me: base.me, aiUsed: base.aiUsed ? [...base.aiUsed] : null, aiSteps: base.aiSteps, aiStepTurn: base.aiStepTurn,
    prefix: base.history.slice(), mode: 'plans' };
  // le sequenze di un livello si dividono tra i Worker; ognuno si ferma quando finisce il tempo
  const evalMany = async seqs => {
    const left = Math.max(150, budget - (vnow() - t0));
    const res = new Array(seqs.length).fill(null);
    await Promise.all(pool.map((sw, k) => {
      const idx = seqs.map((_, i) => i).filter(i => i % pool.length === k);
      if (!idx.length) return null;
      return workerCall(sw, Object.assign({}, job, { seqs: idx.map(i => seqs[i]), budget: left })).then(r => {
        if (r.error) console.warn('[IA] piano nel Worker:', r.error);
        (r.scores || []).forEach((x, j) => { res[idx[j]] = x; });
      });
    }));
    return res;
  };
  const p = await beamSearch(evalMany, budget);
  if (p) console.debug(`[IA] piano del turno: ${p.plan.length} mosse, ${p.n} simulazioni in ${p.ms} ms su ${pool.length} Worker, punteggio ${Math.round(p.score)} (Normale ${Math.round(p.base)})`);
  return p;
}
/* il piano vale ancora? stesso turno e tu non hai attivato niente nel frattempo */
const planValid = () => D.cpuPlan && D.cpuPlan.turn === D.turn && D.cpuPlan.humanActs === (D.humanActs || 0) && D.cpuPlan.seq.length;

/* risposte: si interrompe solo se conviene davvero rispetto a lasciar risolvere (margine), altrimenti si tiene la carta */
const RESP_MARGIN = 350;
function keepUnlessWorth(cands, scores, best) {
  if (!best || cands.mode !== 'chain' || !best.c.resp || best.c.resp.index === null) return best;
  const pass = scores[0];
  if (pass === null || pass === undefined) return best;
  const l = D && D.lastLink;
  console.debug(`[IA] risposta a ${l ? nameOf(l.code) : '?'}: ` + cands.map((c, i) => `${c.c ? nameOf(c.c.code) : 'lascio'}=${scores[i] === undefined ? '-' : Math.round(scores[i])}`).join(', '));
  if (best.sc - pass < RESP_MARGIN) return { c: cands[0], sc: pass };
  console.debug(`[IA] risposta: interrompo (+${Math.round(best.sc - pass)} rispetto a lasciar risolvere)`);
  return best;
}
/* prova le alternative una alla volta, lasciando respirare l'interfaccia tra una prova e l'altra */
const HARD_BUDGET = 2500;   // ms massimi per una decisione
async function planHard(cands) {
  const base = D, prefix = base.history.slice();
  const mode = cands.mode;
  const viaWorker = await planInWorker(base, prefix, cands);
  if (D !== base || base.over) return null;
  if (viaWorker) return viaWorker;
  let best = null;
  const t0 = vnow(), scores = [];
  let n = 0;
  for (const c of cands) {
    await new Promise(r => later(r, 0));
    if (D !== base || base.over) return null;
    const sc = simulate(base, prefix, c.resp, mode);
    n++;
    if (!best || sc > best.sc) best = { c, sc };
    scores.push(sc);
    if (vnow() - t0 > HARD_BUDGET) break;
  }
  best = keepUnlessWorth(cands, scores, best);
  console.debug(`[IA] ${n}/${cands.length} alternative valutate in ${Math.round(vnow() - t0)} ms (storia: ${prefix.length} scelte)`);
  return best && best.c;
}


/* ---------- corsia separata (Web Worker) per i "duelli ombra" della CPU Difficile ----------
   Il Worker ha il suo motore, gli stessi database (copiati dalla pagina) e gli stessi effetti delle carte:
   rigioca il duello fino a quel punto e prova le alternative senza bloccare animazioni e tocchi. */
let simW = null, simWs = [];
function makeWorker() {
  try {
    const w = new Worker(new URL('./motore-worker.js', import.meta.url));
    const sw = { w, nDbs: E.bufs.length, sent: new Set(), jobs: new Map(), seq: 0, dead: false };
    sw.ready = new Promise((res, rej) => { sw.onReady = res; sw.onFail = rej; });
    sw.ready.catch(() => {});
    w.onmessage = e => {
      const m = e.data;
      if (m.type === 'ready') return sw.onReady();
      if (m.type === 'error') { sw.dead = true; console.warn('[IA] Worker non disponibile:', m.msg); sw.onFail(new Error(m.msg)); return; }
      const j = sw.jobs.get(m.id);
      if (j) { sw.jobs.delete(m.id); j(m); }
    };
    w.onerror = e => { sw.dead = true; console.warn('[IA] Worker:', e.message); sw.onFail(new Error(e.message)); sw.jobs.forEach(j => j({ error: e.message })); sw.jobs.clear(); };
    const sc = [...scripts];
    sc.forEach(([n]) => sw.sent.add(n));
    const dbs = E.bufs.map(b => b.slice(0));
    w.postMessage({ type: 'boot', dbs, sys: [...E.sys], scripts: sc }, dbs);
    return sw;
  } catch (e) { console.warn('[IA] Worker non avviato:', e); return null; }
}
function simWorker() {
  if (typeof Worker === 'undefined' || !E || !E.bufs) return null;
  if (simW && simW.dead) return null;                 // non è partito: si resta sul thread principale
  if (simW && simW.nDbs === E.bufs.length) return simW;
  if (simW) { try { simW.w.terminate(); } catch {} simW = null; }
  for (const x of simWs) if (x !== simW) try { x.w.terminate(); } catch {}
  simWs = [];
  simW = makeWorker();
  if (simW) simWs = [simW];
  return simW;
}
/* più corsie per il piano del turno: un Worker per core libero (al massimo 3, per la memoria del telefono) */
const POOL_MAX = Math.max(1, Math.min(3, ((typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 2) - 1));
async function simPool() {
  const first = simWorker();
  if (!first) return [];
  while (simWs.length < POOL_MAX) { const x = makeWorker(); if (!x) break; simWs.push(x); }
  const ok = [];
  await Promise.all(simWs.map(sw => Promise.race([sw.ready, new Promise((_, rej) => later(() => rej(new Error('avvio lento')), 15000))]).then(() => ok.push(sw), () => {})));
  return ok.filter(sw => !sw.dead);
}
/* manda il lavoro al Worker e aspetta al massimo 20 secondi: sul telefono il sistema può chiuderlo per liberare memoria,
   e senza scadenza la CPU aspettava per sempre. Alla scadenza si butta e la prossima volta se ne crea uno nuovo; al terzo si smette */
const SCADENZA = 20000;
let scaduti = 0;
function conScadenza(sw, id, job) {
  return new Promise(res => {
    const fine = r => { clearTimeout(t); sw.jobs.delete(id); res(r); };
    const t = setTimeout(() => {
      console.error('[IA] il calcolo in parallelo non risponde: si va avanti senza');
      sw.dead = true;
      try { sw.w.terminate(); } catch {}
      simWs = simWs.filter(x => x !== sw);
      if (simW === sw && ++scaduti < 3) simW = null;
      const altri = [...sw.jobs.values()]; fine({ error: 'tempo scaduto', scaduto: true });
      altri.forEach(j => j({ error: 'tempo scaduto', scaduto: true }));
    }, SCADENZA);
    sw.jobs.set(id, fine);
    sw.w.postMessage({ type: 'sim', id, job });
  });
}
/* un lavoro per un Worker (con gli effetti delle carte che non ha ancora) */
function workerCall(sw, job) {
  const add = [...scripts].filter(([n]) => !sw.sent.has(n));
  add.forEach(([n]) => sw.sent.add(n));
  const id = ++sw.seq;
  return conScadenza(sw, id, Object.assign({}, job, { scripts: add }));
}
async function planInWorker(base, prefix, cands) {
  const sw = simWorker();
  if (!sw) return null;
  try { await Promise.race([sw.ready, new Promise((_, rej) => later(() => rej(new Error('avvio lento')), 15000))]); } catch { return null; }
  const add = [...scripts].filter(([n]) => !sw.sent.has(n));
  add.forEach(([n]) => sw.sent.add(n));
  const id = ++sw.seq, t0 = vnow();
  const job = { cfg: base.cfg, setup: base.setup, me: base.me, aiUsed: base.aiUsed ? [...base.aiUsed] : null, aiSteps: base.aiSteps, aiStepTurn: base.aiStepTurn,
    prefix, cands: cands.map(c => c.resp), mode: cands.mode, budget: HARD_BUDGET, scripts: add };
  const r = await conScadenza(sw, id, job);
  if (r.scaduto) return { resp: null };                // la CPU sceglie con le regole di tutti i giorni (non si riprova qui: bloccherebbe la pagina)
  if (r.error || !r.scores || !r.scores.length) { if (r.error) console.warn('[IA] simulazione nel Worker:', r.error); return null; }
  let best = null;
  r.scores.forEach((sc, i) => { if (sc !== null && (!best || sc > best.sc)) best = { c: cands[i], sc }; });
  best = keepUnlessWorth(cands, r.scores, best);
  console.debug(`[IA] (worker) ${r.scores.length}/${cands.length} alternative valutate in ${Math.round(vnow() - t0)} ms (storia: ${prefix.length} scelte)`);
  return best && best.c;
}
/* dentro il Worker: avvio con i dati ricevuti dalla pagina */
export async function workerBoot(m) {
  const [core] = await Promise.all([createCore({ sync: true }), loadSqlJs()]);
  const SQL = await initSqlJs({ locateFile: f => SQLJS + f });
  const strCols = Array.from({ length: 16 }, (_, i) => `t.str${i + 1}`).join(', ');
  const prep = d => ({
    db: d,
    stCard: d.prepare(`SELECT d.id, d.alias, d.type, d.atk, d.def, d.level, d.race, d.attribute,
      d.setcode & 65535 AS s0, (d.setcode >> 16) & 65535 AS s1, (d.setcode >> 32) & 65535 AS s2, (d.setcode >> 48) & 65535 AS s3,
      t.name, t.desc, ${strCols} FROM datas d JOIN texts t ON t.id = d.id WHERE d.id = ?`),
    stName: d.prepare(`SELECT d.id FROM datas d JOIN texts t ON t.id = d.id WHERE lower(t.name) = lower(?) ORDER BY d.alias = 0 DESC LIMIT 1`)
  });
  const dbs = m.dbs.map(b => prep(new SQL.Database(new Uint8Array(b))));
  E = { core: edisonCore(core), db: dbs[0].db, stCard: dbs[0].stCard, sys: new Map(m.sys), dbs, SQL, prep, bufs: null };
  for (const [n, t] of m.scripts) scripts.set(n, t);
}
export function workerSim(job) {
  for (const [n, t] of job.scripts || []) scripts.set(n, t);
  const base = { cfg: job.cfg, setup: job.setup, me: job.me, aiUsed: job.aiUsed ? new Map(job.aiUsed) : null, aiSteps: job.aiSteps, aiStepTurn: job.aiStepTurn };
  if (job.mode === 'plans') {     // sequenze del piano: si provano finché c'è tempo (almeno una)
    const t0 = vnow(), out = [];
    for (const seq of job.seqs) { if (out.length && vnow() - t0 > job.budget) break; out.push(simulate(base, job.prefix, undefined, 'plan', seq)); }
    return out;
  }
  const t0 = vnow(), out = [];
  for (const resp of job.cands) {
    if (out.length && vnow() - t0 > job.budget) break;
    out.push(simulate(base, job.prefix, resp, job.mode));
  }
  return out;
}

/* avversario fermo: pesca e passa, risponde solo quando è obbligato */
function bot(req) {
  const random = D.botRetry > 0;
  const firstN = (n, len) => random ? shuffle([...Array(len).keys()]).slice(0, n) : [...Array(Math.min(n, len)).keys()];
  switch (req.type) {
    case 11: return { type: 1, action: req.to_ep ? 7 : 6, index: null };
    case 10: return { type: 0, action: req.to_ep ? 3 : 2, index: null };
    case 12: return { type: 2, yes: false };
    case 13: return { type: 3, yes: false };
    case 14: return { type: 4, index: random ? rnd(req.options.length) : 0 };
    case 15: return { type: 5, indicies: firstN(Math.max(req.min, 1), req.selects.length) };
    case 20: return { type: 12, indicies: firstN(req.min, req.selects.length) };
    case 16: return { type: 8, index: req.forced ? 0 : null };
    case 18: return { type: 10, places: freePlaces(req) };
    case 24: return { type: 9, places: freePlaces(req) };
    case 19: for (const p of [4, 1, 8, 2]) if (req.positions & p) return { type: 11, position: p }; return { type: 11, position: 1 };
    case 21: case 25: return { type: 15, order: null };
    case 22: return counterAuto(req);
    case 23: {
      const val = c => c.amount & 0xffff;
      let sum = req.selects_must.reduce((a, c) => a + val(c), 0);
      const pick = [];
      for (const i of firstN(req.selects.length, req.selects.length)) { if (sum >= req.amount) break; pick.push(i); sum += val(req.selects[i]); }
      return { type: 14, indicies: pick };
    }
    case 26:
      if (req.can_finish && req.unselect_cards.length >= req.min) return { type: 7, index: null };
      return { type: 7, index: req.select_cards.length ? (random ? rnd(req.select_cards.length) : 0) : null };
    case 140: return { type: 16, races: bitsOf(BigInt(req.available), req.count, 64).map(b => 1n << BigInt(b)) };
    case 141: return { type: 17, attributes: bitsOf(req.available, req.count, 8).map(b => 1 << b) };
    case 142: return { type: 18, card: 46986414 };
    case 143: return { type: 19, value: 0 };
    case 132: return { type: 20, value: 1 + rnd(3) };
  }
  return null;
}
function bitsOf(mask, count, n) {
  const out = [];
  for (let b = 0; b < n && out.length < count; b++) if ((typeof mask === 'bigint' ? (mask >> BigInt(b)) & 1n : (mask >> b) & 1)) out.push(b);
  return out;
}
/* zone libere di una richiesta SELECT_PLACE: un bit acceso = zona NON disponibile */
function zoneList(req) {
  const out = [];
  for (let i = 0; i < 32; i++) {
    if (req.field_mask & (1 << i)) continue;
    const k = i % 16;
    if (k > 12) continue;
    out.push({ player: i < 16 ? req.player : 1 - req.player, location: k < 8 ? L.MZONE : L.SZONE, sequence: k < 8 ? k : k - 8 });
  }
  return out;
}
const freePlaces = req => zoneList(req).slice(0, req.count);
const keyOf = (p, loc, seq) => `${p}|${loc}|${seq}`;

function q(p, loc) { return E.core.duelQueryLocation(D.h, { flags: QF, controller: p, location: loc }) || []; }

/* azioni disponibili per ogni carta, dalla richiesta in corso */
function actionMap() {
  const map = new Map();
  const r = D.req;
  if (!r || r.player !== D.me || D.watch) return map;
  const add = (list, label, resp, cat) => (list || []).forEach((c, i) => {
    const k = keyOf(c.controller, c.location, c.sequence);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push({ label: typeof label === 'function' ? label(c) : label, resp: resp(i), cat });
  });
  const actLabel = c => { const d = descText(c.description, c.code); return d && !/^Activate$/i.test(d) ? `Attiva: ${d}` : 'Attiva'; };
  if (r.type === 11) {
    add(r.summons, 'Evocazione Normale', i => ({ type: 1, action: 0, index: i }), 'sum');
    add(r.special_summons, 'Evocazione Speciale', i => ({ type: 1, action: 1, index: i }), 'sum');
    add(r.pos_changes, 'Cambia posizione', i => ({ type: 1, action: 2, index: i }), 'pos');
    add(r.monster_sets, 'Posiziona coperto', i => ({ type: 1, action: 3, index: i }), 'sum');
    add(r.spell_sets, 'Posiziona', i => ({ type: 1, action: 4, index: i }), 'sset');
    add(r.activates, actLabel, i => ({ type: 1, action: 5, index: i }), 'eff');
  } else if (r.type === 10) {
    add(r.attacks, c => c.can_direct ? 'Attacca (anche diretto)' : 'Attacca', i => ({ type: 0, action: 1, index: i }), 'atk');
    add(r.chains, actLabel, i => ({ type: 0, action: 0, index: i }), 'eff');
  }
  return map;
}
/* colore del bagliore: giallo = effetto attivabile, azzurro = evocazione o mostro da posizionare,
   rosso = può attaccare; nessun bagliore se si può solo posizionare una Magia/Trappola o cambiare posizione */
function glowOf(list) {
  if (!list || !list.length) return '';
  const cats = new Set(list.map(a => a.cat));
  return cats.has('eff') ? 'g-eff' : cats.has('sum') ? 'g-sum' : cats.has('atk') ? 'g-atk' : '';
}

/* zone selezionabili durante SELECT_PLACE */
/* scelta di carte che stanno tutte sul campo (es. bersaglio di Tifone Spaziale Mistico):
   si toccano direttamente sul tavolo; "Lista" apre comunque l'elenco */
function fieldPickable(req) {
  if (!req || req.player !== D.me || (req.type !== 15 && req.type !== 26)) return null;
  const list = req.type === 15 ? req.selects : [...req.select_cards, ...req.unselect_cards];
  if (!list.length) return null;
  const m = new Map();
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    const loc = c.location & 0xff;
    if ((loc !== L.MZONE && loc !== L.SZONE) || (c.location & L.OVERLAY)) return null;
    const k = keyOf(c.controller, loc, c.sequence);
    if (m.has(k)) return null;
    m.set(k, i);
  }
  return m;
}
function targetSet() {
  return D.req && D.mode === 'target' ? fieldPickable(D.req) || new Map() : new Map();
}
/* carte già scelte tra quelle che si toccano sul tavolo: nelle evocazioni dall'Extra Deck (SELECT_UNSELECT) le tiene il motore, in coda all'elenco */
function targetPicked() {
  if (!D.req || D.mode !== 'target') return new Set();
  if (D.req.type !== 26) return new Set(D.tsel || []);
  const n = D.req.select_cards.length; return new Set(D.req.unselect_cards.map((_, i) => n + i));
}
function targetDone() {
  const req = D.req, sel = [...D.tsel].sort((a, b) => a - b);
  answer({ type: 5, indicies: sel });
}
function placeSet() {
  const s = new Map();
  if (D.req && D.mode === 'place') for (const z of zoneList(D.req)) s.set(keyOf(z.player, z.location, z.sequence), z);
  return s;
}

const exists = c => !!c && !!(c.code || c.position);
/* zona vuota ma non utilizzabile: lo dice il motore (MSG_FIELD_DISABLED), qui si spiega solo il perché */
const isTrapMon = c => exists(c) && !!(c.type & 0x100);
function zoneLock(p, loc, seq) {
  if (!D.locked || seq > 4 || (loc !== L.MZONE && loc !== L.SZONE)) return '';
  if (!((D.locked >>> (p * 16 + (loc === L.SZONE ? 8 : 0) + seq)) & 1)) return '';
  const tm = loc === L.SZONE && D.cfg.rules === 'edison' ? (D.state[p].m || []).filter(isTrapMon) : [];
  return tm.length === 1 ? `Zona occupata da ${nameOf(tm[0].code)}: in Edison un Mostro Trappola blocca anche la sua zona Magie/Trappole`
    : tm.length ? 'Zona occupata da un Mostro Trappola: in Edison blocca anche la sua zona Magie/Trappole' : 'Zona bloccata: ora non si può usare';
}

/* stato del campo letto dal motore */
function readState() {
  const st = {};
  for (const p of [0, 1]) {
    st[p] = {
      m: q(p, L.MZONE), s: q(p, L.SZONE), hand: q(p, L.HAND), grave: q(p, L.GRAVE), rem: q(p, L.REMOVED), extra: q(p, L.EXTRA),
      deck: E.core.duelQueryCount(D.h, p, L.DECK)
    };
  }
  return st;
}
/* la carta è visibile per me? (le carte nascoste dell'avversario non si possono leggere) */
function visibleCard(k) {
  const { p, loc, c } = cardAt(k);
  if (!exists(c) || !c.code) return null;
  if (p !== D.me && !c.isPublic && ((c.position & 0xA) || loc === L.HAND)) return null;
  return c;
}

/* ATK e DEF di una carta: adesso (atk, def) e originali (atk0, def0). Originale = quello stampato sulla carta;
   per «?», segna-mostro e Mostri Trappola la carta non lo dice: si usa il valore di base del motore */
function statVals(c, ci) {
  const d = ci.data, printed = (d.type & T.MONSTER) && !(d.type & 0x4000);
  const one = (v, base, pr) => { const now = v ?? Math.max(0, pr); return [now, printed && pr >= 0 ? pr : base ?? now]; };
  const [atk, atk0] = one(c?.attack, c?.baseAttack, d.attack), [def, def0] = one(c?.defense, c?.baseDefense, d.defense);
  return { atk, def, atk0, def0 };
}
/* 'up' (verde) se il valore è aumentato, 'down' (rosso) se è diminuito, '' se è quello originale */
const statDir = (v, v0) => v > v0 ? 'up' : v < v0 ? 'down' : '';
/* "ATK 2500 (orig. 2000)" con colore: verde se aumentato, rosso se diminuito */
function statLine(c, ci, t) {
  const s = statVals(c, ci);
  const one = (label, v, v0) => v === v0 ? `${label} ${v}` : `${label} <span class="${statDir(v, v0)}">${v}</span> <small class="orig">(orig. ${v0})</small>`;
  return one('ATK', s.atk, s.atk0) + (t & T.LINK ? '' : ' / ' + one('DEF', s.def, s.def0));
}
/* barra delle fasi: DP → SP → M1 → BP → M2 → EP; si toccano quelle a cui si può passare */
const PHASES = [['DP', 'Draw Phase', 1], ['SP', 'Standby Phase', 2], ['M1', 'Main Phase 1', 4],
  ['BP', 'Battle Phase', 8 | 16 | 32 | 64 | 128], ['M2', 'Main Phase 2', 256], ['EP', 'End Phase', 512]];

/* ---------- effetti grafici ---------- */
let fxBusyUntil = 0;

/* fascia in sovraimpressione con il nome della fase o del turno */
const PHASE_BANNER = { 1: 'Draw Phase', 2: 'Standby Phase', 4: 'Main Phase 1', 8: 'Battle Phase', 256: 'Main Phase 2', 512: 'End Phase' };
/* una carta è nascosta per me se è dell'avversario e non è visibile (mano, Deck, coperta) */
function hiddenFor(lp) {
  if (lp.controller === D.me) return false;
  const loc = lp.location & 0x3ff;
  return loc === L.HAND || loc === L.DECK || ((loc === L.MZONE || loc === L.SZONE || loc === L.EXTRA) && (lp.position & 0xA));
}

/* l'attacco appena dichiarato porterà i Life Points a 0? (ATK attuali sul tavolo; se poi
   un effetto cambia le cose, la conferma arriva comunque dal danno a 0 nella stessa sequenza) */
function predictLethal(m) {
  try {
    const S = D.state, ap = m.card.controller, dp = 1 - ap;
    const a = S && S[ap] && S[ap].m[m.card.sequence];
    if (!a || a.attack == null || !(D.lp[dp] > 0)) return false;
    if (!m.target) return a.attack >= D.lp[dp];
    const t = S[m.target.controller] && S[m.target.controller].m[m.target.sequence];
    if (!t || !(t.position & 0x1) || t.attack == null) return false;   // solo mostri in Attacco scoperti
    return a.attack > t.attack && a.attack - t.attack >= D.lp[dp];
  } catch { return false; }
}
function summonKind(code) {
  const ci = info(code), t = ci ? ci.data.type : 0;
  return t & T.SYNCHRO ? 'synchro' : t & T.XYZ ? 'xyz' : t & T.LINK ? 'link' : t & T.FUSION ? 'fusion' : t & T.RITUAL ? 'ritual' : t & T.PENDULUM ? 'pendulum' : 'light';
}
const isBoss = code => {
  const ci = info(code);
  if (!ci) return false;
  const t = ci.data.type;
  return !!(t & T.MONSTER) && (isExtraType(t) || (t & T.RITUAL) !== 0 || ci.data.attack >= 2800);
};

/* ---------- carta distrutta da un effetto: brucia e diventa cenere ---------- */
const isBurn = fx => {
  const fl = fx.from.location & 0x3ff, tl = fx.to.location & 0x3ff;
  return (fl === L.MZONE || fl === L.SZONE) && (tl === L.GRAVE || tl === L.REMOVED) && fx.reason
    && (fx.reason & 0x1) && (fx.reason & 0x40) && !(fx.reason & 0x20) && fx.rect && fx.rect.width;
};

/* ---------- carta coperta che si gira in 3D ---------- */
function pushFlip(key, code) {
  if (D.sim || D.fx.some(f => f.kind === 'flip' && f.key === key)) return;
  D.fx.push({ kind: 'flip', key, code });
}

/* ---------- tributo / materiale: la carta si scioglie in luce ---------- */
const isTribute = fx => (fx.from.location & 0x3ff) === L.MZONE && (fx.reason & (0x2 | 0x8)) && fx.code
  && ((fx.to.location & 0x3ff) === L.GRAVE || (fx.to.location & 0x3ff) === L.REMOVED || (fx.to.location & 0x80));


/* trova la carta di una chiave "giocatore|luogo|sequenza" nello stato corrente */
/* nome del bersaglio per la riga della catena: "Ryko, Lightsworn Hunter (tuo)"; le carte coperte o in mano
   dell'avversario restano nascoste ("carta coperta dell'avversario") */
function targetLabel(c) {
  const loc = c.location & 0x3ff;
  const cell = cardAt(keyOf(c.controller, loc, c.sequence));
  const card = cell && cell.c;
  const mine = c.controller === D.me;
  const whose = mine ? 'tua' : "dell'avversario";
  const facedown = (loc === L.MZONE || loc === L.SZONE || loc === L.REMOVED) && card && (card.position & 0xA) && !card.isPublic;   // anche le bandite coperte
  const where = { [L.MZONE]: '', [L.SZONE]: '', [L.HAND]: ' in mano', [L.GRAVE]: ' nel Cimitero', [L.REMOVED]: ' bandita', [L.EXTRA]: " nell'Extra Deck", [L.DECK]: ' nel Deck' }[loc] ?? '';
  const code = card && card.code;
  if (!code || (!mine && (facedown || loc === L.HAND || loc === L.DECK))) return `carta ${facedown ? 'coperta ' : ''}${whose}${where}`;
  return `${nameOf(code)} (${whose}${facedown ? ', coperta' : ''}${where})`;
}

function cardAt(k) {
  const [p, loc, seq] = k.split('|').map(Number);
  const S = D.state[p];
  const list = { [L.MZONE]: S.m, [L.SZONE]: S.s, [L.HAND]: S.hand, [L.GRAVE]: S.grave, [L.REMOVED]: S.rem, [L.EXTRA]: S.extra }[loc] || [];
  return { p, loc, seq, c: list[seq] };
}
/* ---------- quale parte del testo si sta attivando ----------
   Il motore dice quale effetto della carta è stato attivato (descrizione dell'anello della catena: numero della carta
   + indice della sua stringa). Il testo si divide nei suoi effetti numerati — (1), (2)… oppure ①② — e si sceglie la
   parte che corrisponde: indice dell'effetto e parole chiave della stringa (es. "Banish", "Special Summon"). */
const HL_STOP = new Set(['your', 'this', 'that', 'from', 'with', 'card', 'cards', 'effect', 'effects', 'activate', 'opponent', 'monster', 'monsters', 'target', 'then', 'their', 'have', 'when', 'once', 'turn']);
function effectParts(text) {
  const re = /\((\d{1,2})\)\s*:|[①-⑳]\s*[:：]?/g;
  const starts = [];
  let m;
  while ((m = re.exec(text))) starts.push(m.index);
  if (!starts.length) return null;
  return starts.map((st, i) => ({ s: st, e: i + 1 < starts.length ? starts[i + 1] : text.length }));
}
/* testo senza numeri: lo si divide in effetti. Ogni frase con ":" (condizione: azione) apre un effetto; le frasi
   senza ":" (es. "You can only use each effect … once per turn.") restano attaccate all'effetto prima.
   Nei mostri Fusione/Synchro/Xyz/Link la prima riga sono i materiali e non è un effetto. */
function effectGroups(text, isExtra) {
  const sents = [];
  const re = /[^.\n]+(?:\.(?!\d)|\n|$)/g;
  let m, firstLineEnd = text.indexOf('\n');
  while ((m = re.exec(text))) {
    if (!m[0]) { re.lastIndex++; continue; }
    const raw = m[0], lead = raw.length - raw.replace(/^\s+/, '').length, body = raw.trim();
    if (!body) continue;
    const st = m.index + lead;
    if (isExtra && firstLineEnd > 0 && st < firstLineEnd && !/:/.test(body)) continue;    // riga dei materiali
    // frase senza «:» ma con «you can» (es. «Before resolving…, you can banish…»): chiude l'effetto precedente (non è il suo seguito)
    // ma non diventa un effetto da evidenziare; le limitazioni («You can only use this effect…») restano attaccate all'effetto prima
    const brk = !/[:;]/.test(body) && /\byou can\b/i.test(body) && !/^\W*you can (only|also|use)\b/i.test(body) && !/^\W*\(/.test(body)
      && !/\binstead\b|following effect|\bthen,? you can\b/i.test(body);   // «…instead», «You can also…», «then you can…»: seguito dell'effetto
    sents.push({ s: st, e: st + body.length, colon: /[:;]/.test(body), brk });
  }
  const groups = [];
  for (const x of sents) {
    const g = groups[groups.length - 1];
    if (!g || x.colon || x.brk) groups.push({ s: x.s, e: x.e, colon: x.colon, brk: x.brk });
    else g.e = x.e;
  }
  return groups.length ? groups : null;
}
function effectHighlight(code, desc) {
  const ci = info(code);
  const text = ci ? ci.desc || '' : '';
  const t = ci ? ci.data.type : 0;
  // "descrizione@luogo": il luogo da cui si attiva (Cimitero, bandite, mano, Extra Deck) aiuta a scegliere tra effetti simili
  let loc = 0;
  // «@yn»: effetto usato rispondendo sì a «vuoi usare l'effetto?» (non in catena): può essere anche una frase senza «:»
  let yn = false;
  if (typeof desc === 'string' && desc.includes('@')) { const [a, b, c] = desc.split('@'); desc = a; loc = Number(b) || 0; yn = c === 'yn'; }
  const whereRe = loc === L.REMOVED ? /banish/i : loc === L.GRAVE ? /\bGY\b|Graveyard/ : loc === L.HAND ? /\bhand\b|discard this card/i : loc === L.EXTRA ? /Extra Deck/i : null;
  const d = BigInt(desc || 0);
  let n = -1, hint = '';
  if (d >= 10000n) {
    const cc = info(Number(d >> 20n));
    n = Number(d & 0xfffffn);
    hint = (cc && cc.strs[n]) || '';
  } else if (d > 0n) hint = (E.sys && E.sys.get(Number(d))) || '';
  const words = ((hint || '').toLowerCase().match(/[a-z]{4,}/g) || []).filter(w => !HL_STOP.has(w));
  // le parole chiave contano solo nella parte "azione" (dopo i due punti / il punto e virgola)
  const kw = seg => { const a = seg.split(/[:;]/).slice(1).join(' ').toLowerCase() || seg.toLowerCase(); let sc = 0; for (const w of words) if (a.includes(w.slice(0, Math.max(4, w.length - 2)))) sc += 1; return sc; };
  const pick = cands => {
    if (!cands || !cands.length) return null;
    let best = -1, bs = 0;
    const at = seg => whereRe && whereRe.test(seg.split(/[:;]/)[0]) ? 4 : 0;   // la condizione nomina il luogo da cui si attiva (conta più del numero del testo)
    // pezzi senza «:» (brk): niente bonus del numero, e solo se le parole della descrizione ci sono davvero
    cands.forEach((pt, i) => { const seg = text.slice(pt.s, pt.e), k = kw(seg); if (pt.brk && !k) return; const sc = k + at(seg) + (!pt.brk && i === n ? 3 : 0); if (sc > bs) { bs = sc; best = i; } });
    if (best < 0 && cands.length === 1) best = 0;
    // attivazione della Magia/Trappola stessa: la prima parte (non per Terreno/Continue/Equipaggiamento, dove è testo sempre attivo)
    if (best < 0 && n < 0 && (t & (T.SPELL | T.TRAP)) && !(t & (0x80000 | 0x20000 | 0x40000))) best = 0;
    return best >= 0 ? cands[best] : null;
  };
  let range = null;
  // attivazione di una Terreno/Continua/Equipaggiamento senza effetto (descrizione 0): non c'è niente da evidenziare
  if (d === 0n && (t & (T.SPELL | T.TRAP)) && (t & (0x80000 | 0x20000 | 0x40000))) return { text, range: null, hint };
  const parts = effectParts(text);
  if (parts) range = pick(parts);
  else if (text) {
    const gs = effectGroups(text, !!(t & (T.FUSION | T.SYNCHRO | T.XYZ | T.LINK)));
    const st = !!(t & (T.SPELL | T.TRAP));
    // solo i pezzi attivabili (con «:» o «;»): le frasi sempre attive («this card's name becomes…») non si evidenziano.
    // Magie/Trappole Normali e Rapide: la prima parte è l'attivazione della carta; Terreno/Continue/Equipaggiamento no (0x80000|0x20000|0x40000)
    const cardAct = st && !(t & (0x80000 | 0x20000 | 0x40000));
    // in coda gli effetti senza «:» con «you can» (brk): in coda, così non spostano la numerazione dei pezzi con «:»
    const act = gs && [...gs.filter((g, i) => g.colon || (cardAct && i === 0)), ...(yn ? gs.filter(g => g.brk && !g.colon) : [])];
    range = pick(act && act.length ? act : gs.map(g => ({ ...g, brk: false })));   // carte senza «:»: tutte le frasi alla pari
  }
  return { text, range, hint };
}

const RACES = ['Warrior', 'Spellcaster', 'Fairy', 'Fiend', 'Zombie', 'Machine', 'Aqua', 'Pyro', 'Rock', 'Winged Beast', 'Plant', 'Insect',
  'Thunder', 'Dragon', 'Beast', 'Beast-Warrior', 'Dinosaur', 'Fish', 'Sea Serpent', 'Reptile', 'Psychic', 'Divine-Beast', 'Creator God',
  'Wyrm', 'Cyberse', 'Illusion'];
const ATTRS = ['EARTH', 'WATER', 'FIRE', 'WIND', 'LIGHT', 'DARK', 'DIVINE'];

function finish() {
  if (!D.over) D.over = { winner: -1 };
  saveReplay();
  const won = D.over.winner === D.me;
  render();
  const myD = D;
  const wait = Math.max(0, fxBusyUntil - vnow()) + (fxBusyUntil > vnow() ? 900 : 0);
  later(() => { if (D === myD) UI.showEnd(won); }, wait);
}

/* quando chiedere "vuoi attivare qualcosa in catena?" */
const CHAIN_MODES = { auto: ['Auto', 'Ti chiedo di attivare carte quando l\'avversario evoca, attiva un effetto o attacca, e dopo una tua evocazione, quando hai tu la priorità'],
  always: ['Manuale', 'Come la modalità manuale di Master Duel: mi fermo a ogni occasione in cui puoi rispondere (attivazioni, anche le tue, evocazioni, attacchi, cambi di fase)'],
  never: ['Mai', 'Non ti chiedo mai di rispondere in catena (gli effetti obbligatori restano)'] };
const chainMode = () => (CHAIN_MODES[settings.chainMode] ? settings.chainMode : 'auto');
const sfx = name => { try { UI.sfx(name); } catch {} };

/* ============================================================
   Pescata manuale: nella tua Draw Phase tocchi per pescare; la carta esce dal Deck,
   si gira al centro dello schermo e vola nella mano
   ============================================================ */
const manualDraw = () => settings.manualDraw !== false;

/* ============================================================
   REPLAY: le ultime 20 partite. Il motore è deterministico: basta salvare impostazione iniziale
   (deck mescolati e seme) e l'elenco delle scelte; per rivederla si rigiocano le stesse scelte.
   Un replay pesa pochi KB.
   ============================================================ */
const REPLAY_KEY = KEY.replays, REPLAY_MAX = 20;
export function loadReplays() { try { return JSON.parse(localStorage.getItem(REPLAY_KEY)) || []; } catch { return []; } }
function storeReplays(list) {
  for (let n = list.length; n > 0; n--) {
    try { localStorage.setItem(REPLAY_KEY, JSON.stringify(list.slice(0, n))); savedEv(REPLAY_KEY); return true; } catch {}   // spazio pieno: si tolgono i più vecchi
  }
  return false;
}
function saveReplay(asked = false) {
  // salvataggio chiesto da te (uscita a metà): basta che sia successo qualcosa
  if (!D || D.sim || D.watch || D.savedReplay || D.history.length < (asked ? 1 : 4)) return;
  D.savedReplay = true;
  const c = D.cfg;
  const side = x => ({ name: x.name, cards: x.cards, hand: x.hand || [], fill: !!x.fill, board: x.board || null, versions: x.versions || null, sleeve: x.sleeve || '', holo: !!x.holo });
  const r = {
    v: 1, id: Date.now().toString(36) + (c.rete ? '-' + D.me : ''), at: Date.now(), mine: c.mine.name || 'Tu', opp: c.opp.name || 'Avversario',
    result: !D.over ? 'stop' : D.over.winner === D.me ? 'won' : D.over.winner < 0 ? 'draw' : 'lost',
    turn: D.turn, lp: [D.lp[D.me], D.lp[1 - D.me]],
    cfg: { rules: c.rules, rv: c.rv, steps: c.steps, rete: c.rete, sandbox: c.sandbox, test: c.test, ai: c.ai, speed: c.speed, arena: c.arena, gfx: c.gfx, fieldArena: c.fieldArena, first: c.first, mine: side(c.mine), opp: side(c.opp) },
    setup: { me: D.setup.me, seed: D.setup.seed.map(String), orders: D.setup.orders },
    history: JSON.parse(JSON.stringify(D.history, (k, v) => typeof v === 'bigint' ? v.toString() : v))
  };
  storeReplays([r, ...loadReplays()].slice(0, REPLAY_MAX));
}
const RP_SPEEDS = [0.5, 1, 1.5, 2];
const watchSpeedSaved = () => { const v = +(settings.replaySpeed || 1); return RP_SPEEDS.includes(v) ? v : 1; };
const resultText = r => r.result === 'won' ? 'hai vinto' : r.result === 'lost' ? 'hai perso' : r.result === 'draw' ? 'pareggio' : 'interrotta';

/* prepara il simulatore per giocare senza rete: motore, database, effetti di tutte le carte dei deck
   (e di quelle che i loro effetti richiamano) e immagini; tutto resta nella memoria dell'app */
export async function prepareOffline(decks, progress) {
  await loadData(progress);
  if (decks.some(d => needsOriginals(d, d.rules, RULES_V))) await loadUnofficial(progress);
  const codes = [];
  for (const d of decks) {
    const r = resolveDeck(d, d.rules, RULES_V);
    codes.push(...r.cards);
  }
  const uniq = [...new Set(codes.map(Number))].filter(Boolean);
  progress(`Scarico gli effetti di ${uniq.length} carte…`);
  await prepareScripts(uniq);
  const missing = [...scripts].filter(([n, t]) => t == null && /^c\d+\.lua$/.test(n)).length;
  // immagini: piccola, grande e illustrazione (per vignette e sfondi)
  const urls = [];
  for (const c of uniq) urls.push(imgS(c), imgL(c), imgArt(c));
  let done = 0, failed = 0;
  const worker = async () => {
    while (urls.length) {
      const u = urls.pop();
      try { await fetch(u, { mode: 'no-cors' }); } catch { failed++; }
      if (++done % 30 === 0) progress(`Scarico le immagini… ${done}/${uniq.length * 3}`);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return { cards: uniq.length, failedImages: failed, missingScripts: missing };
}

/* ============================================================
   API per le viste
   ============================================================ */
export const getDuel = () => D;
export const getEngine = () => E;

/* Modalità Sperimentale: motore e database pronti prima del duello (per sapere tipi e nomi delle carte) */
export const loadEngine = (progress = noop) => loadData(progress);
/* carte per nome (in inglese, come nel database del motore): anche fuori dal deck */
// si cerca in tutti i database: quello principale e quelli delle carte appena uscite (release-*.cdb)
// le parole possono essere staccate («destiny doom» trova «Destiny HERO - Doom Overlord»); vale anche il nome ufficiale delle carte che nel database hanno quello provvisorio
export function searchCards(q, max = 80) {
  const parole = String(q || '').toLowerCase().split(/[\s\-_'’.,:;&!?"()/]+/).filter(Boolean);
  if (!E || parole.join('').length < 2) return [];
  const out = new Set(), come = '%' + parole.join('%') + '%', trova = new RegExp(parole.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*'), 'i');
  for (const x of E.dbs || []) {
    if (!x.stFind) {
      try { x.stFind = x.db.prepare(`SELECT d.id FROM datas d JOIN texts t ON t.id = d.id
        WHERE t.name LIKE ? AND d.alias = 0 AND (d.type & ${T.TOKEN}) = 0 AND t.name NOT LIKE '%(Pre-Errata)%' ORDER BY length(t.name) LIMIT 300`); } catch { continue; }
    }
    x.stFind.bind([come]);
    while (x.stFind.step()) out.add(x.stFind.getAsObject().id);
    x.stFind.reset();
  }
  for (const [id, n] of UFFICIALI) if (trova.test(n) && info(id)) out.add(id);
  return [...out].sort((a, b) => nameOf(a).length - nameOf(b).length).slice(0, max);
}
/* codice del motore per una carta di YGOPRODeck (numero ufficiale + nome inglese): le carte nuove possono avere un numero provvisorio,
   le illustrazioni alternative diventano la carta base. 0 = il motore non la conosce */
export function codiceDi(id, nome) {
  let c = info(id) ? +id : idByName(nome) || (NOMI_UFFICIALI.find(x => x[2] === +id || x[1] === nome) || [0])[0];
  const ci = c && info(c); if (!ci) return 0;
  if (ci.data.alias && info(ci.data.alias)) c = ci.data.alias; else if (c !== +id) setImg(c, id);
  return c;
}
/* tutti i nomi delle carte del database: [[codice, nome]…], prima le carte vere e poi le illustrazioni alternative (scheda Combo) */
export function allNames() {
  const out = [];
  for (const x of E ? E.dbs || [] : []) for (const r of x.db.exec("SELECT d.id, t.name FROM datas d JOIN texts t ON t.id = d.id WHERE t.name NOT LIKE '%(Pre-Errata)%' ORDER BY d.alias <> 0, d.id")) for (const v of r.values) if (v[1]) out.push(v);
  return out;
}
/* CPU Difficile: le regole e le combo riconoscono le carte dal codice, e un'illustrazione alternativa ne ha uno diverso.
   Nel deck della CPU si usa quindi il codice base; l'immagine resta quella scelta, se la carta base non è già in uno dei due deck */
const arteCpu = new Set();
function codiciBase(lato, mie) {
  for (const c of arteCpu) imgId.delete(c);
  arteCpu.clear();
  const base = c => { const ci = info(c), a = ci && ci.data.alias; return a && Math.abs(a - c) < 10 && info(a) ? a : c; };
  const usate = new Set([...lato.cards, ...mie, ...mie.map(base)]);
  const conv = c => { const b = base(c); if (b !== c && !usate.has(b) && !imgId.has(b)) { imgId.set(b, imgId.get(c) || c); arteCpu.add(b); } return b; };
  const z = x => (x ? Object.assign({}, x, { id: conv(x.id) }) : x), b = lato.board;
  return { cards: lato.cards.map(conv), hand: (lato.hand || []).map(conv),
    board: b && Object.assign({}, b, { mz: b.mz.map(z), sz: b.sz.map(z), fz: z(b.fz), gy: b.gy.map(conv), gyNp: (b.gyNp || []).map(conv), rem: b.rem.map(z) }) };
}
/* carica motore, database e script e converte i deck: la parte di start() di Duelist Lab senza grafica */
export async function prepareDuel(cfg, progress = noop) {
  await loadData(progress);
  if ([cfg.mine, cfg.opp].some(x => needsOriginals(x, cfg.rules, cfg.rv))) await loadUnofficial(progress);
  const rm = resolveDeck(cfg.mine, cfg.rules, cfg.rv), ro = resolveDeck(cfg.opp, cfg.rules, cfg.rv);
  cfg = Object.assign({}, cfg, { mine: Object.assign({}, cfg.mine, { cards: rm.cards, hand: rm.hand, board: rm.board }), opp: Object.assign({}, cfg.opp, { cards: ro.cards, hand: ro.hand, board: ro.board }) });
  if (cfg.ai === 'hard') cfg.opp = Object.assign({}, cfg.opp, codiciBase(cfg.opp, cfg.mine.cards));
  const missing = [...new Set([...rm.missing, ...ro.missing])];
  progress('Preparo gli effetti delle carte…');
  await prepareScripts([...cfg.mine.cards, ...cfg.opp.cards]);
  return { cfg, missing };
}

/* avvia un duello già preparato. first: 'me' | 'opp' | 'random'. replay: un replay salvato da rivedere */
export function startDuel(cfg, { first = 'me', replay = null, rete = null } = {}) {
  setTimeScale(1);
  if (D) { try { E.core.destroyDuel(D.h); } catch {} D = null; }
  if (replay) {
    createDuel(cfg, null, { me: replay.setup.me, seed: replay.setup.seed.map(x => BigInt(x)), orders: replay.setup.orders });
    D.watch = { rep: replay, q: replay.history.slice(), n: 0, total: replay.history.length };
    setTimeScale(watchSpeedSaved());
  } else if (rete) {
    createDuel(cfg, null, { me: rete.setup.me, seed: rete.setup.seed.map(x => BigInt(x)), orders: rete.setup.orders });
    D.rete = { manda: rete.manda, coda: new Map(), sveglia: null };
    D.impronta = 2166136261;
    // rientro a duello iniziato: si rigiocano in silenzio le scelte già fatte da tutti e due
    if (rete.storia && rete.storia.length) { D.replay = rete.storia.slice(); D.state = readState(); }
  } else {
    createDuel(cfg, first === 'random' ? (Math.random() < 0.5 ? 'me' : 'opp') : first);
    if (cfg.ai === 'hard') simWorker();
  }
  step();
  return D;
}

/* ---------- DUELLO A DUE ----------
   Il motore è deterministico: i due dispositivi fanno girare lo stesso duello (stesso seme, stessi deck mescolati) e si
   scambiano solo le scelte. cfg.rete = true; ognuno ha cfg.mine = il suo deck e setup.me = il suo numero di giocatore.
   Ogni scelta viaggia come { r: risposta, i: impronta }: l'impronta riassume tutti i messaggi del motore fino a quel momento,
   quindi se i due duelli diventano diversi ce ne si accorge alla prima scelta e ci si ferma.
   Chi trasporta le scelte (js/sfida.js) usa startDuel(cfg, { rete: { setup, storia, manda } }), ricevi() e resa(). */
const grandi = (k, v) => typeof v === 'bigint' ? { $n: v.toString() } : v;
export const scriviScelta = x => JSON.stringify(x, grandi);
export const leggiScelta = t => JSON.parse(t, (k, v) => v && typeof v === 'object' && typeof v.$n === 'string' ? BigInt(v.$n) : v);
function fnv(t, h = 2166136261) { for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; }
/* script che servono a queste carte: gli stessi passi di prepareScripts, ma solo a partire da loro */
function scriptDi(codes) {
  const out = new Set(ROOT_SCRIPTS), add = code => { const c = info(code); if (c && needsScript(c)) out.add(`c${c.data.code}.lua`); return c; };
  for (const code of codes) { const c = add(code); if (c && c.data.alias) add(c.data.alias); }
  for (const n of [...out]) {
    const txt = /^c\d+\.lua$/.test(n) && scripts.get(n);
    if (!txt) continue;
    for (const m of txt.matchAll(/LoadScript\("([^"]+)"\)/g)) out.add(m[1].replace(/^.*[\\/]/, ''));
    for (const m of txt.matchAll(/\b(\d{5,9})\b/g)) add(+m[1]);
  }
  return out;
}
/* impronta di regole, carte ed effetti usati dai due deck (cfg già passata da prepareDuel): deve essere uguale sui due dispositivi */
export function improntaDati(cfg) {
  const codes = [...new Set([...cfg.mine.cards, ...cfg.opp.cards])].sort((a, b) => a - b), nomi = [...scriptDi(codes)].sort();
  let h = fnv(`${cfg.rules}|${cfg.rv}`);
  for (const c of new Set([...codes, ...nomi.map(n => +(n.match(/^c(\d+)/) || [])[1] || 0)])) h = fnv(JSON.stringify([c, (info(c) || {}).data], grandi), h);
  for (const n of nomi) h = fnv(n + (scripts.get(n) ?? '—'), h);
  return h;
}
/* seme e deck mescolati per tutti e due: li prepara chi crea la sfida e l'altro li riceve. me = numero di giocatore di chi crea (0 inizia) */
export function setupRete(cfg, me) {
  const mazzo = codes => {
    const main = [], extra = [];
    for (const code of codes) { const c = info(code); if (c) (isExtraType(c.data.type) ? extra : main).push(c.data.code); }
    return { main: shuffle(main), extra };
  };
  return { seed: [r64(), r64(), r64(), r64()].map(String), orders: { [me]: mazzo(cfg.mine.cards), [1 - me]: mazzo(cfg.opp.cards) } };
}
/* scelta numero n dell'altro giocatore: si tiene da parte finché il duello non arriva lì */
export function ricevi(n, x) {
  if (!D || !D.rete || D.over || n < D.history.length) return;
  D.rete.coda.set(n, x);
  const f = D.rete.sveglia;
  if (f && n === D.history.length) { D.rete.sveglia = null; f(); }
}
/* il giocatore p si arrende (o ha lasciato il duello) */
export function resa(p) {
  if (!D || !D.rete || D.over || D.guasto) return;
  D.over = { winner: 1 - p, reason: 'resa' };
  D.req = null; D.mode = null; D.picks = []; D.pendingDraw = null;
  log(p === D.me ? 'Ti sei arreso' : "L'avversario si è arreso", 'big');
  UI.attesa(false);
  UI.dismissSheet();
  finish();
}
function guasto(testo) {
  console.error('[rete]', testo, 'scelta', D.history.length);
  D.guasto = true;
  UI.attesa(false);
  render();
  UI.reteGuasto(testo);
}

/* replay: a che turno siamo a ogni scelta registrata (per la barra). Si rigioca tutto in un duello "ombra", senza grafica */
export function replayTurns(rep) {
  const real = D, out = [];
  let me = 0;
  try {
    createDuel(real.cfg, null, { me: rep.setup.me, seed: rep.setup.seed.map(x => BigInt(x)), orders: rep.setup.orders });
    D.sim = true; me = D.me;
    const q = rep.history.slice();
    let steps = 0;
    while (steps++ < 20000) {
      const st = E.core.duelProcess(D.h);
      for (const m of E.core.duelGetMessage(D.h)) onMsg(m);
      D.fx = [];
      if (D.over || st === OcgProcessResult.END || !q.length) break;
      if (st !== OcgProcessResult.WAITING) continue;
      if (!D.req) break;
      out.push({ turn: D.turn, mine: D.tp === me });
      send(q.shift());
    }
  } catch (e) { console.warn('replay: turni', e); }
  finally { try { if (D && D !== real) E.core.destroyDuel(D.h); } catch {} D = real; }
  return out;
}
/* replay: salta alla scelta n. Si riparte da capo e si rigiocano in silenzio (senza animazioni) le scelte prima di n */
export function seekReplay(n) {
  if (!D || !D.watch) return;
  const W = D.watch, rep = W.rep, cfg = D.cfg, paused = !!D.paused, turns = W.turns;
  n = Math.max(0, Math.min(W.total, Math.round(n)));
  try { E.core.destroyDuel(D.h); } catch {}
  D = null;
  createDuel(cfg, null, { me: rep.setup.me, seed: rep.setup.seed.map(x => BigInt(x)), orders: rep.setup.orders });
  D.watch = { rep, q: rep.history.slice(n), n, total: rep.history.length, turns };
  D.replay = rep.history.slice(0, n);
  D.paused = paused;
  D.state = readState();
  if (!D.replay.length) D.replay = null;
  step();
  return D;
}

/* LOG COMPLETO di un replay (scheda Replay › 📝): si rigioca tutto in un duello "ombra", senza grafica né animazioni,
   e la cronologia scrive ogni messaggio vedendo tutte le carte (logAll), anche quelle segrete dell'avversario.
   Alla prima scelta di ogni Main Phase si aggiunge una fotografia completa: LP, mani, campo, Cimiteri, bandite.
   Ritorna il duello ombra (D.story pronta da scrivere come testo). */
export function replayLog(cfg, rep) {
  const real = D;
  let out = null;
  try {
    createDuel(cfg, null, { me: rep.setup.me, seed: rep.setup.seed.map(x => BigInt(x)), orders: rep.setup.orders });
    D.sim = true; D.logAll = true;
    D.state = readState();
    const q = rep.history.slice();
    const snapped = new Set();
    let steps = 0;
    while (steps++ < 50000) {
      const st = E.core.duelProcess(D.h);
      for (const m of E.core.duelGetMessage(D.h)) onMsg(m);
      D.fx = [];
      if (D.over || st === OcgProcessResult.END) break;
      if (st !== OcgProcessResult.WAITING) continue;
      if (!D.req || !q.length) break;   // finite le scelte ci si ferma solo quando il motore chiede altro: prima c'è ancora da scrivere (il danno dell'ultimo attacco)
      D.state = readState();
      const k = `${D.turn}|${D.phase}`;
      if (D.req.type === 11 && !snapped.has(k)) { snapped.add(k); (D.story || (D.story = [])).push({ cls: 'state', parts: [], objs: [], st: D.state, lp: [...D.lp] }); }
      send(q.shift());
    }
    D.state = readState();
    (D.story || (D.story = [])).push({ cls: 'state', parts: [], objs: [], st: D.state, lp: [...D.lp], end: true });
    out = D;
  } finally { try { if (D && D !== real) E.core.destroyDuel(D.h); } catch {} D = real; }
  return out;
}

/* ANNULLA (Modalità Sperimentale): si torna all'ultima volta che toccava a te scegliere una mossa sul tavolo,
   prima di quella che hai fatto (Evocazione, effetto, attacco… con tutte le sue scelte e le risposte della CPU).
   Il motore è deterministico: si ricrea il duello con lo stesso seme e si rigiocano in silenzio le risposte registrate
   fino a quel punto, quindi lo stato è esattamente quello di allora (niente da sistemare a mano).
   Si può premere più volte: ogni volta si torna indietro di una mossa. Ritorna false se non c'è niente da annullare. */
export const canUndo = () => !!(D && D.cfg.sandbox && !D.watch && !D.sim && D.checkpoints.some(n => n < D.history.length));
export function undo() {
  if (!canUndo()) return false;
  const old = D, target = old.checkpoints.filter(n => n < old.history.length).pop();
  const prefix = old.history.slice(0, target), cps = old.checkpoints.filter(n => n < target);
  try { E.core.destroyDuel(old.h); } catch {}
  D = null;
  createDuel(old.cfg, null, old.setup);
  D.checkpoints = cps;
  D.replay = prefix.length ? prefix : null;
  D.paused = false;
  D.undone = (old.undone || 0) + 1;
  D.state = readState();
  step();
  return true;
}

/* chiude il duello. Un duello finito si è già salvato da solo nei replay (finish);
   uno interrotto a metà si salva solo se lo chiedi (save: true, dalla domanda all'uscita) */
export function endDuel({ save = false } = {}) {
  if (D && !D.over && save) saveReplay(true);
  setTimeScale(1);
  if (D) { try { E.core.destroyDuel(D.h); } catch {} D = null; }
}

/* ---------- EFFETTI ANCORA ATTIVI (tasto ⏳) ----------
   Uno script Lua affianca Duel.RegisterEffect e Card.RegisterEffect: annota gli effetti messi in gioco durante il duello
   (senza cambiarli) e, quando li si chiede, elenca solo quelli che il motore non ha ancora tolto, con i turni che restano. */
const LNG_LUA = `
local T,n={},0
local dreg,creg=Duel.RegisterEffect,Card.RegisterEffect
local function note(e,p,tc)
  local rs,ct=e:GetReset()
  rs=rs or 0
  local ch=Duel.GetCurrentChain()
  local hint=(e:GetProperty()&EFFECT_FLAG_CLIENT_HINT)~=0
  if tc then
    if rs&RESET_PHASE==0 and not (hint and ch>0 and rs&RESET_EVENT~=0) then return end
  elseif rs&RESET_PHASE==0 and (rs~=0 or ch==0) then return end
  -- preparazione del duello, o contatori interni di carte ancora nascoste: non sono effetti in gioco (e rivelerebbero la carta)
  if Duel.GetTurnCount()==0 then return end
  local c=e:GetOwner() or e:GetHandler()
  if ch==0 and c and (c:IsLocation(LOCATION_DECK+LOCATION_HAND) or (c:IsFacedown() and c:IsLocation(LOCATION_ONFIELD+LOCATION_EXTRA))) then return end
  local r={e=e,p=p,tc=tc,hint=hint,rs=rs,ct=ct or 1,ph=Duel.GetCurrentPhase(),turn=Duel.GetTurnCount(),code=c and c:GetOriginalCode() or 0,d=0,l=0,ch=ch}
  if ch>0 then
    local te,tp=Duel.GetChainInfo(0,CHAININFO_TRIGGERING_EFFECT,CHAININFO_TRIGGERING_PLAYER)
    if te and te:GetHandler() then
      local tcode=te:GetHandler():GetOriginalCode()
      if tcode==r.code then r.d=te:GetDescription() r.l=te:GetActivateLocation() end
      if tc then r.p=tp end
    end
  end
  n=n+1 T[n]=r
end
Duel.RegisterEffect=function(e,p,...) pcall(note,e,p,nil) return dreg(e,p,...) end
Card.RegisterEffect=function(c,e,...)
  local v={creg(c,e,...)}
  pcall(function() if e:GetReset()~=0 then note(e,e:GetOwnerPlayer(),c) end end)
  return table.unpack(v)
end
function DL3D_LNG_DUMP()
  local k=0
  for i=1,n do
    local r=T[i]
    local ok,del=pcall(function() return r.e:IsDeleted() end)
    if ok and not del and r.tc and (not r.e:GetHandler() or not r.tc:IsLocation(LOCATION_ONFIELD+LOCATION_HAND+LOCATION_GRAVE+LOCATION_REMOVED)) then del=true end
    if ok and not del then
      k=k+1 T[k]=r
      pcall(function()
        local lb=r.e:GetLabel()
        local t=r.tc
        Debug.Message(table.concat({'DL3D_LNG',r.code,r.p,r.rs,r.ct,r.e:GetCode() or 0,r.hint and r.e:GetDescription() or 0,type(lb)=='number' and lb or 0,
          tostring(r.d),r.l,r.turn,r.e:GetHandlerPlayer(),t and t:GetOriginalCode() or 0,t and t:GetControler() or 0,t and t:GetLocation() or 0,t and t:GetSequence() or 0,t and t:GetPosition() or 0,r.ch,r.ph},'|'))
      end)
    end
  end
  for i=k+1,n do T[i]=nil end
  n=k
end`;
let lngOut = [];
/* [{ code, mine, turn, quando, fine, testo, note, bersagli, riguarda }] — un elemento per effetto risolto, dal più recente */
function lingering() {
  if (!D || !D.h) return [];
  lngOut = [];
  try { E.core.loadScript(D.h, 'dl3d_lng_dump.lua', 'DL3D_LNG_DUMP()'); } catch { return []; }
  const map = new Map();
  for (const r of lngOut) {
    const [code, p, reset, count, eff, hint, label] = r.map(Number);
    const desc = r[7], [loc, turn, owner, tcode, tctrl, tloc, tseq, tpos, chain, fase] = r.slice(8).map(Number);
    if (!info(code)) continue;
    const key = [code, p, turn, desc, chain, tcode ? 1 : 0].join('|');
    let g = map.get(key);
    if (!g) map.set(key, g = { code, mine: p === D.me, turn, fine: null, testo: lngText(code, desc, loc), note: [], bersagli: [], riguarda: null });
    const f = lngEnd(reset, count, eff, owner, turn, fase);
    // più pezzi dello stesso effetto: vale quello che dura di più tra quelli con una scadenza
    if (!g.fine || (g.fine.n === Infinity && f.n !== Infinity) || (f.n !== Infinity && f.n > g.fine.n)) g.fine = f;
    if (hint) { const s = lngStr(r[5]); if (s && !g.note.includes(s)) g.note.push(s); }
    if (label > 9999 && info(label) && label !== code) g.riguarda = label;   // es. Called by the Grave: il nome negato
    if (tcode && tcode !== code) {   // sulla carta stessa (es. Swords of Revealing Light): non serve ripeterla
      const nascosta = tctrl !== D.me && ((tloc & L.HAND) || ((tloc & (L.MZONE | L.SZONE)) && (tpos & 0xA)));
      const id = `${tctrl}|${tloc}|${tseq}`;
      if (!g.bersagli.some(b => b.id === id)) g.bersagli.push({ id, code: nascosta ? 0 : tcode, mine: tctrl === D.me });
    }
  }
  return [...map.values()].reverse();
}
/* stringa di una descrizione del motore (codice carta << 20 | numero, oppure stringa di sistema) */
function lngStr(d) {
  try { d = BigInt(d); } catch { return ''; }
  if (d >= 10000n) { const c = info(Number(d >> 20n)); return (c && c.strs[Number(d & 0xfffffn)]) || ''; }
  return (E.sys && E.sys.get(Number(d))) || '';
}
/* la parte del testo della carta che è rimasta attiva: l'effetto usato, o le frasi che parlano di durata */
function lngText(code, desc, loc) {
  const text = String((info(code) || {}).desc || '');
  if (desc && desc !== '0') { try { const h = effectHighlight(code, `${desc}@${loc}`); if (h && h.range) return text.slice(h.range.s, h.range.e).trim(); } catch {} }
  const fr = text.match(/[^.\n]+(?:\.|$)/g) || [];
  return (fr.filter(x => /this turn|next turn|until|for the rest|each turn|once per turn/i.test(x)).join(' ') || text).trim();
}
/* quando finisce: { n (turno), testo }, contando dal turno e dalla fase in cui è partito (da, fase). count = quante volte deve ancora passare quella fase (contando solo i turni giusti) */
function lngEnd(reset, count, eff, owner, da, fase) {
  let ph = reset & 0xfff;
  const chi = t => ((t - D.turn) % 2 ? 1 - D.tp : D.tp);
  if (!(reset & 0x40000000)) {
    if (reset) return { n: Infinity, testo: 'Finché la carta resta sul terreno' };
    if (!(eff & 0x1000) || (eff & ~0x1fff)) return { n: Infinity, testo: 'Fino alla fine del duello' };
    ph = eff & 0xfff; count = 1;                                    // si risolve da solo in quella fase
  }
  const mio = reset & 0x10000000, suo = reset & 0x20000000;       // solo nei turni di chi l'ha usato / dell'altro
  let t = da, left = Math.max(1, count || 1);
  for (let k = 0; k < 60; k++, t++) {
    if (t === da && fase > ph) continue;
    if ((mio || suo) && !((mio && chi(t) === owner) || (suo && chi(t) !== owner))) continue;
    if (--left <= 0) break;
  }
  if (t < D.turn) return { n: Infinity, testo: 'Fino alla fine del duello' };   // doveva già finire ma c'è ancora: si ripete
  if (ph === 32 || ph === 64) return { n: t, testo: 'Fino alla fine di questa battaglia' };
  const dove = `turno ${t} (${chi(t) === D.me ? 'tuo' : 'avversario'})${t === D.turn ? ', cioè questo' : ''}`;
  return { n: t, testo: ph === 0x200 ? `Fino alla fine del ${dove}` : ph === 128 || ph === 8 ? `Fino alla fine della Battle Phase del ${dove}` : `Fino alla ${PHASE_NAME[ph] || 'fine della fase'} del ${dove}` };
}

export {
  lingering, nomiNegati, nomeNegato,
  L, T, LOC_NAME, LOC_IT, PHASE_NAME, PHASE_BANNER, PHASES, RACES, ATTRS, CHAIN_MODES, RULES_V, SELECTS,
  imgS, imgL, imgArt, info, nameOf, descText, keyOf, cardAt, exists, readState, targetLabel,
  effectParts, effectGroups, effectHighlight, actionMap, glowOf, fieldPickable, targetSet, targetPicked, targetDone, placeSet, zoneLock,
  isTrapMon, zoneList, freePlaces, isExtraType, cardMatchesOpcode as cardMatches, hiddenFor, visibleCard, statLine, statVals, statDir, predictLethal, summonKind, isBoss, isBurn, isTribute,
  render, answer, step, send, togglePause, vnow, later, setTimeScale, chainMode, manualDraw, resultText, saveReplay,
  bot, proxyAnswer, aiAnswer, cpuAnswer, autoMine, bpOn, bpTitle, bpWhat, bpCan, bpCardText, BP_TXT, bpOrder, bpNum, bpEd, bpSplit
};

/* solo per le prove automatiche (tests/) */
export const _test = {
  createDuel, onMsg, send, bot, proxyAnswer, aiAnswer, hardVeto, edNo, edColpo, resolveDeck, prepareScripts, loadData,
  vantaggioSeDistrutto, planSearch, hardCandidates, simulate, evaluateBoard, cpuAnswer, idleFind, aiMark, branchSel, selFind,
  get D() { return D; }, set D(v) { D = v; }, get E() { return E; },
  hardRules, comboAnswer,
  setOpp(f) { oppHook = f || null; }, setEd(v) { edCpu = !!v; }
};

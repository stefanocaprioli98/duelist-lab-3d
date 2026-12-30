/* ============================================================
   Duelist Lab 3D · SEZIONE DECK E CARTE (come in Duelist Lab)
   - «Deck»: i tuoi deck (creati qui, copiati o importati da .ydk) si creano e si modificano;
     quelli di Duelist Lab e il deck di prova si guardano e basta, con «Copia e modifica».
   - «Carte»: ricerca in tutto il database (nome in italiano o inglese, filtri per tipo, attributo,
     livello, ATK…), con la scheda della carta e il suo stato nelle banlist Modern ed Edison.
   Carte, testi in italiano e banlist arrivano da YGOPRODeck; le carte già viste restano nel browser
   (dl3d-cards) e la banlist si aggiorna ogni 3 giorni (dl3d-banlist).
   I tuoi deck stanno in dl3d-deck-ydk: con l'accesso fatto si salvano anche nell'account (cloud.js).
   ============================================================ */
import { KEY } from '../config.js';
import * as K from './mazzi.js';
import * as M from '../core/motore.js';
import { openSheet, closeSheet, toast, LOADING } from './scelte.js';
import { home3dTempio, home3dScrigno, home3dDeck, home3dVelo } from './home3d.js';
import { apriAnalisi } from './analisi.js';
import * as Combo from './combo.js';
import { sleeveDi, salvaSleeve, sleeveUrl, nomeSleeve, scegliSleeve } from './sleeve.js';
import { gestoIndietro, clicFuori } from './indietro.js';
import { eaAvail, eaUrlOf, eaCover, cardUrlOf, ready as imagesReady } from './carte.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const API = 'https://db.ygoprodeck.com/api/v7/cardinfo.php';
const IMG = id => `https://images.ygoprodeck.com/images/cards_small/${id}.jpg`;
const IMG_L = id => `https://images.ygoprodeck.com/images/cards/${id}.jpg`;
const IMG_C = id => `https://images.ygoprodeck.com/images/cards_cropped/${id}.jpg`;
const RULES = { modern: 'Modern', edison: 'Edison' };
const SECS = [['main', 'Main Deck', 40, 60], ['extra', 'Extra Deck', 0, 15], ['side', 'Side Deck', 0, 15]];
const readJSON = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; } };
const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

/* ---------- nomi in italiano (come in Duelist Lab) ---------- */
const MON_TYPES = {
  normal: 'Normal Monster,Normal Tuner Monster',
  effect: 'Effect Monster,Flip Effect Monster,Tuner Monster,Spirit Monster,Union Effect Monster,Gemini Monster,Toon Monster',
  ritual: 'Ritual Monster,Ritual Effect Monster,Pendulum Effect Ritual Monster',
  fusion: 'Fusion Monster,Pendulum Effect Fusion Monster',
  synchro: 'Synchro Monster,Synchro Tuner Monster,Synchro Pendulum Effect Monster',
  xyz: 'XYZ Monster,XYZ Pendulum Effect Monster',
  link: 'Link Monster',
  pendulum: 'Pendulum Effect Monster,Pendulum Normal Monster,Pendulum Tuner Effect Monster,Pendulum Effect Fusion Monster,Synchro Pendulum Effect Monster,XYZ Pendulum Effect Monster,Pendulum Effect Ritual Monster,Pendulum Flip Effect Monster'
};
const ALL_MON = [...new Set(Object.values(MON_TYPES).join(',').split(','))].join(',');
const MON_TYPE_IT = [['normal', 'Normale'], ['effect', 'Effetto'], ['ritual', 'Rituale'], ['fusion', 'Fusione'], ['synchro', 'Synchro'], ['xyz', 'Xyz'], ['link', 'Link'], ['pendulum', 'Pendulum']];
const ATTR_IT = [['DARK', 'OSCURITÀ'], ['LIGHT', 'LUCE'], ['EARTH', 'TERRA'], ['WATER', 'ACQUA'], ['FIRE', 'FUOCO'], ['WIND', 'VENTO'], ['DIVINE', 'DIVINO']];
const RACE_IT = [['Aqua', 'Acqua'], ['Beast', 'Bestia'], ['Beast-Warrior', 'Bestia-Guerriero'], ['Cyberse', 'Cyberso'], ['Dinosaur', 'Dinosauro'],
  ['Divine-Beast', 'Divinità-Bestia'], ['Dragon', 'Drago'], ['Fairy', 'Fata'], ['Fiend', 'Demone'], ['Fish', 'Pesce'], ['Illusion', 'Illusione'],
  ['Insect', 'Insetto'], ['Machine', 'Macchina'], ['Plant', 'Pianta'], ['Psychic', 'Psichico'], ['Pyro', 'Pyro'], ['Reptile', 'Rettile'],
  ['Rock', 'Roccia'], ['Sea Serpent', 'Serpente Marino'], ['Spellcaster', 'Incantatore'], ['Thunder', 'Tuono'], ['Warrior', 'Guerriero'],
  ['Winged Beast', 'Bestia Alata'], ['Wyrm', 'Wyrm'], ['Zombie', 'Zombie']];
const SPELL_IT = [['Normal', 'Normale'], ['Quick-Play', 'Rapida'], ['Continuous', 'Continua'], ['Equip', 'Equipaggiamento'], ['Field', 'Terreno'], ['Ritual', 'Rituale']];
const TRAP_IT = [['Normal', 'Normale'], ['Continuous', 'Continua'], ['Counter', 'Contro-Trappola']];
const it = (list, v) => (list.find(x => x[0] === v) || [, v])[1];

/* ---------- carte: cache nel browser ---------- */
const CARD_MAX = 4000;
const cards = new Map(Object.entries(readJSON(KEY.cards, {})).map(([k, v]) => [+k, v]));
let saveT = 0;
function saveCards() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const list = [...cards].slice(-CARD_MAX);
    if (!writeJSON(KEY.cards, Object.fromEntries(list)))      // spazio pieno: si tengono meno carte
      writeJSON(KEY.cards, Object.fromEntries(list.slice(-1000)));
  }, 800);
}
/* forma breve di una carta di YGOPRODeck (n/d inglese, ni/di italiano) */
function keep(raw, lang) {
  const id = +raw.id, o = cards.get(id) || {};
  const im = (raw.card_images || [])[0];
  Object.assign(o, { f: raw.frameType || o.f || '', t: raw.type || o.t || '', r: raw.race ?? o.r, a: raw.attribute ?? o.a,
    atk: raw.atk ?? o.atk, def: raw.def ?? o.def, lv: raw.level ?? o.lv, lk: raw.linkval ?? o.lk, sc: raw.scale ?? o.sc,
    img: im && +im.id !== id ? +im.id : o.img });
  if (lang === 'it') { o.ni = raw.name; o.di = raw.desc; } else { o.n = raw.name; o.d = raw.desc; }
  cards.delete(id); cards.set(id, o);              // in fondo: le più usate restano
  return id;
}
export const card = id => cards.get(+id) || null;
const nameOf = id => { const c = card(id); return c ? c.ni || c.n || '#' + id : '#' + id; };
const kindOf = c => !c ? 'monster' : /spell/.test(c.f) ? 'spell' : /trap/.test(c.f) ? 'trap' : 'monster';
const isExtra = c => !!c && /fusion|synchro|xyz|link/.test(c.f);
/* immagine da mostrare: l'artwork scelto dal giocatore (settings.arts), altrimenti quello base */
const artOf = id => { const a = M.getSettings().arts, v = a && a[+id]; return v === 'ea' ? 'ea' : +v || null; };
const isEA = id => artOf(id) === 'ea' && eaAvail(id);
const imgId = id => (!isEA(id) && +artOf(id)) || (card(id) && card(id).img) || id;
/* immagine piccola e grande della carta: con l'extended art scelta è la scansione messa online dall'automazione */
const thumb = id => isEA(id) ? eaUrlOf(id) : IMG(imgId(id));
/* copertina del deck nei riquadri piccoli: segue anche lei l'artwork scelto (classe ea = scansione intera, inquadrata sul disegno) */
const coverImg = id => { const e = eaCover(id); return `<img${e ? ' class="ea"' : ''} src="${e || IMG_C(imgId(id))}" alt="" loading="lazy" onerror="this.remove()">`; };
const bigImg = id => isEA(id) ? eaUrlOf(id) : IMG_L(imgId(id));
/* sceglie l'artwork di una carta (imgId = uno degli id in card(id).ims; quello base = nessuna scelta).
   Si salva nelle impostazioni, quindi anche nell'account; le immagini già a schermo si aggiornano subito */
/* tutti gli artwork di una carta (card.ims, il primo è quello base). YGOPRODeck li dà tutti solo cercando per nome:
   cercando per numero restituisce solo quell'immagine */
const artsLoading = new Map();
function loadArts(id) {
  const c = card(id);
  if (!c || c.ims) return Promise.resolve(c && c.ims);
  if (!c.n) return Promise.resolve(null);
  if (!artsLoading.has(+id)) artsLoading.set(+id, api('name=' + encodeURIComponent(c.n)).then(r => {
    const x = r.find(z => +z.id === +id) || r[0];
    if (x && x.card_images) { c.ims = x.card_images.map(i => +i.id); saveCards(); }
    return c.ims || null;
  }).catch(() => null).finally(() => artsLoading.delete(+id)));
  return artsLoading.get(+id);
}
function setArt(id, img) {
  const arts = Object.assign({}, M.getSettings().arts || {});
  const c = card(id), def = (c && c.img) || +id;       // l'immagine normale di questa carta (o della versione nel deck)
  if (!img || (img !== 'ea' && +img === +def)) delete arts[+id]; else arts[+id] = img === 'ea' ? 'ea' : +img;
  M.setSettings({ arts });
  document.querySelectorAll(`.dcard[data-c="${+id}"] img`).forEach(im => { im.src = thumb(id); });
  const d = cur && deckById(cur), cop = d && +d.cover === +id && document.querySelector('.db-cov img'); if (cop) cop.outerHTML = coverImg(id);   // copertina del deck aperto
  dispatchEvent(new Event('dl3d-artwork'));   // la schermata Gioca ridisegna i due deck
}

async function api(params) {
  const r = await fetch(API + '?' + params);
  const j = await r.json().catch(() => ({}));
  return Array.isArray(j.data) ? j.data : [];
}
/* carte che mancano nella cache: si scaricano a gruppi (inglese + italiano) */
const loading = new Set();
export async function ensureCards(ids) {
  const miss = [...new Set(ids.map(Number))].filter(id => id && !cards.has(id) && !loading.has(id));
  if (!miss.length) return false;
  miss.forEach(id => loading.add(id));
  try {
    for (let i = 0; i < miss.length; i += 50) {
      const part = miss.slice(i, i + 50).join(',');
      const [en, itl] = await Promise.allSettled([api('id=' + part), api('id=' + part + '&language=it')]);
      if (en.status === 'fulfilled') en.value.forEach(c => keep(c, 'en'));
      if (itl.status === 'fulfilled') itl.value.forEach(c => keep(c, 'it'));
    }
    await altArts(miss.filter(id => !cards.has(id)));
    saveCards();
    return true;
  } finally { miss.forEach(id => loading.delete(id)); }
}
/* illustrazioni alternative: alcuni siti esportano nel .ydk il codice della versione con un'altra illustrazione
   (di solito il codice della carta +1, +2…), che YGOPRODeck non conosce. Si cerca la carta base subito sotto
   e la versione alternativa diventa quella base (nome, immagine, e poi anche nel deck: vedi fixAlt) */
async function altArts(ids) {
  if (!ids.length) return;
  const cand = [...new Set(ids.flatMap(id => [1, 2, 3, 4, 5].map(k => id - k)))].filter(c => c > 0 && !cards.has(c));
  for (let i = 0; i < cand.length; i += 50) {
    const part = cand.slice(i, i + 50).join(',');
    const [en, itl] = await Promise.allSettled([api('id=' + part), api('id=' + part + '&language=it')]);
    if (en.status === 'fulfilled') en.value.forEach(c => keep(c, 'en'));
    if (itl.status === 'fulfilled') itl.value.forEach(c => keep(c, 'it'));
  }
  for (const id of ids) {
    const base = [1, 2, 3, 4, 5].map(k => id - k).find(c => cards.has(c) && !cards.get(c).alt);
    if (base) cards.set(id, Object.assign({}, cards.get(base), { alt: base, img: cards.get(base).img || base }));
  }
}
/* nei tuoi deck le versioni alternative si sostituiscono con la carta base (così il motore la trova sempre) */
function fixAlt(d) {
  if (!K.isMine(d)) return false;
  const sec = K.sections(d), base = id => (card(id) && card(id).alt) || id;
  let n = 0;
  for (const k of ['main', 'extra', 'side']) sec[k] = sec[k].map(id => { const b = base(id); if (b !== id) n++; return b; });
  if (!n) return false;
  K.saveMyDeck(Object.assign({}, d, sec, { cover: base(+d.cover) }));
  toast(`${n} ${n === 1 ? 'carta con illustrazione alternativa sistemata' : 'carte con illustrazione alternativa sistemate'}`);
  return true;
}

/* ---------- ricerca (nome in italiano o inglese + filtri), 60 carte per pagina ---------- */
const PAGE = 60;
const active = f => !!(f.cat || f.attr || f.race || f.level || f.atk || f.mtype || f.stype);
function filterParams(f) {
  if (!active(f)) return '';
  const P = [], add = (k, v) => P.push(`${k}=${encodeURIComponent(v)}`);
  if (f.cat === 'spell' || f.cat === 'trap') { add('type', f.cat === 'spell' ? 'Spell Card' : 'Trap Card'); if (f.stype) add('race', f.stype); }
  else {
    add('type', f.mtype ? MON_TYPES[f.mtype] : ALL_MON);
    if (f.attr) add('attribute', f.attr);
    if (f.race) add('race', f.race);
    if (f.level) add(f.mtype === 'link' ? 'link' : 'level', f.level);
    if (f.atk) add('atk', 'gte' + f.atk);
  }
  return '&' + P.join('&');
}
export async function search(q, f, rules, offset = 0) {
  // spazi e simboli diventano un jolly: "occhi blu" trova "Drago Bianco Occhi Blu", "ash blossom" trova "Ash Blossom & Joyous Spring"
  const pattern = q.trim().split(/[\s\-_'’.,:;&!?"()/]+/).filter(Boolean).join('%');
  if (!pattern && !active(f)) return [];
  const base = `${pattern ? `fname=${encodeURIComponent(pattern)}&` : 'sort=name&'}num=${PAGE}&offset=${offset}${filterParams(f)}${rules === 'edison' ? '&format=edison' : ''}`;
  const langs = pattern ? ['it', 'en'] : ['en'];
  const res = await Promise.allSettled(langs.map(l => api(base + (l === 'it' ? '&language=it' : ''))));
  if (res.every(r => r.status === 'rejected')) throw new Error('Serve la connessione a internet');
  const ids = [];
  res.forEach((r, i) => { if (r.status === 'fulfilled') for (const c of r.value) { const id = keep(c, langs[i]); if (!ids.includes(id)) ids.push(id); } });
  // nome e testo nell'altra lingua (con i soli filtri la ricerca è in inglese: l'italiano si chiede dopo)
  for (const [lang, miss] of [['it', ids.filter(id => !card(id).ni)], ['en', ids.filter(id => !card(id).n)]]) {
    if (!miss.length) continue;
    try { (await api('id=' + miss.slice(0, 120).join(',') + (lang === 'it' ? '&language=it' : ''))).forEach(c => keep(c, lang)); } catch {}
  }
  saveCards();
  return ids;
}

/* ---------- banlist: Modern da YGOPRODeck (ogni 3 giorni), Edison fissa (marzo 2010) ---------- */
const EDISON_BAN = {3078576:0,4031928:0,8131171:0,12580477:0,17375316:0,17484499:0,18144506:0,18144507:0,21593977:0,23557835:0,28566710:0,31560081:0,32646477:0,33184167:0,34124316:0,34206604:0,34853266:0,35316708:0,40737112:0,41482598:0,42829885:0,44763025:0,44910027:0,45986603:0,46411259:0,53129443:0,55144522:0,56570271:0,57728570:0,57728571:0,57953380:0,61740673:0,63519819:0,69015963:0,69243953:0,70828912:0,72989439:0,74191942:0,78010363:0,78706415:0,79571449:0,82301904:0,83555666:0,83555667:0,83764718:0,83764719:0,85602018:0,423585:1,1475311:1,2009101:1,2295440:1,3136426:1,3659803:1,4906301:1,5318639:1,7391448:1,7902349:1,8124921:1,9596126:1,14878871:1,14878872:1,15800838:1,16226786:1,17078030:1,19613556:1,22046459:1,23171610:1,23205979:1,26202165:1,27174286:1,28297833:1,29843091:1,31305911:1,32723153:1,32807846:1,33396948:1,33420078:1,33508719:1,36468556:1,37520316:1,40044918:1,40044919:1,41420027:1,41470137:1,42703248:1,43040603:1,44095762:1,44330098:1,44519536:1,45809008:1,46052429:1,46652477:1,48976825:1,50321796:1,53582587:1,58577036:1,60682203:1,62279055:1,64697231:1,65192027:1,67723438:1,70903634:1,72302403:1,72892473:1,73580471:1,73580472:1,73915051:1,77565204:1,80344569:1,81439173:1,81439174:1,84290642:1,85087012:1,85742772:1,87910978:1,92826944:1,94886282:1,95503687:1,96782886:1,97077563:1,98777036:1,9411399:2,12538374:2,15341821:2,29401950:2,37742478:2,48686504:2,51452091:2,56747793:2,57774843:2,63665875:2,70095154:2,70095155:2,72426662:2,75500286:2,80604091:2,80604092:2,82732705:2,91351370:2,91623717:2,93016201:2,98494543:2};
let ban = readJSON(KEY.banlist, null);
async function refreshBan() {
  if (ban && Date.now() - ban.t < 3 * 864e5) return false;
  try {
    const m = {};
    for (const c of await api('banlist=tcg')) {
      const st = c.banlist_info && c.banlist_info.ban_tcg, n = st === 'Forbidden' ? 0 : st === 'Limited' ? 1 : st === 'Semi-Limited' ? 2 : null;
      if (n == null) continue;
      m[c.id] = n; for (const im of c.card_images || []) m[im.id] = n;
    }
    if (!Object.keys(m).length) return false;
    ban = { t: Date.now(), m }; writeJSON(KEY.banlist, ban);
    return true;
  } catch { return false; }
}
const limit = (id, rules) => rules === 'edison' ? (EDISON_BAN[id] ?? 3) : (ban && ban.m[id] != null ? ban.m[id] : 3);
const BAN_TXT = ['Proibita', 'Limitata', 'Semi-Limitata', 'Libera'];
const banBadge = (id, rules) => { const l = limit(id, rules); return l < 3 ? `<i class="ban b${l}" title="${BAN_TXT[l]}">${l === 0 ? '✕' : l}</i>` : ''; };

/* ---------- controlli del deck ---------- */
function issues(d) {
  const S = K.sections(d), out = [], tot = new Map();
  for (const [s] of SECS) for (const id of S[s]) tot.set(id, (tot.get(id) || 0) + 1);
  for (const [id, n] of tot) { const l = limit(id, d.rules); if (n > l) out.push(`${nameOf(id)}: ${n} ${n === 1 ? 'copia' : 'copie'} — ${l === 0 ? 'Proibita' : 'max ' + l}`); }
  const m = S.main.length;
  if (m < 40) out.push(`Main Deck: ${m} carte (servono almeno 40)`);
  if (m > 60) out.push(`Main Deck: ${m} carte (massimo 60)`);
  if (S.extra.length > 15) out.push(`Extra Deck: ${S.extra.length} carte (massimo 15)`);
  if (S.side.length > 15) out.push(`Side Deck: ${S.side.length} carte (massimo 15)`);
  return out;
}
const sortIds = ids => ids.slice().sort((a, b) => {
  const ca = card(a), cb = card(b), o = { monster: 0, spell: 1, trap: 2 };
  return (o[kindOf(ca)] - o[kindOf(cb)]) || nameOf(a).localeCompare(nameOf(b), 'it') || a - b;
});

/* ============================================================
   SCHERMATA
   ============================================================ */
let tab = 'decks', cur = null, onPlay = () => {}, searchState = { q: '', f: {}, rules: 'modern', ids: [], more: false, busy: false };
/* la sezione sta nella scheda «🃏 Deck» della schermata principale: si disegna una volta e resta com'era */
export function openBuilder(play) {
  if (play) onPlay = play;
  const el = $('dbx');
  if (el.firstChild) return render();
  el.innerHTML = `<div class="db-box">
    <header class="db-head"><div class="seg db-tabs"><button data-tab="decks">🃏 I deck</button><button data-tab="cards">🔎 Carte</button><button data-tab="combo">🧩 Combo</button></div></header>
    <div id="dbbody"></div></div>`;
  el.querySelector('.db-tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b || inVolo) return; if (b.dataset.tab === 'decks' && tab === 'decks' && !cur && !ordering && home3dTempio()) return aperto ? chiudiScrigno() : apriScrigno(); tab = b.dataset.tab; cur = null; render(); };   // «I deck» già aperto: apre e chiude lo scrigno
  edgeBack(el);
  // clic fuori dal riquadro: da un deck, dalle Carte e da «Ordina» si torna all'elenco dei deck
  clicFuori({ attivo: () => !pagina().hidden && !jig && !inVolo && (tab === 'decks' && cur || home3dTempio() && !chiuso()), riquadro: () => el,
    torna() { if (tab === 'combo' && Combo.aperta()) return Combo.chiudi(); if (tab === 'decks' && cur) return chiudiDeck(); if (tab === 'decks' && !ordering) return chiudiScrigno(); tab = 'decks'; cur = null; ordering = false; render(); } });
  render();
  refreshBan().then(ch => { if (ch) render(); });
}
/* gesto «indietro» sul telefono (indietro.js) con un deck aperto: di solito la pagina scivola a destra;
   nel tema Tempio si rimpicciolisce sotto il dito; dall'elenco dei deck si torna allo scrigno chiuso */
function edgeBack(el) {
  const body = () => $('dbbody'), muro = () => home3dTempio();
  const reset = b => { b.style.transition = 'transform .25s ease-out, opacity .25s'; b.style.transform = ''; b.style.opacity = ''; };
  gestoIndietro(el.closest('.hpage') || el, {   // tutta la pagina: il dito parte dal bordo dello schermo
    attivo: () => (tab === 'decks' && (cur || muro() && !ordering && !chiuso()) || tab === 'combo' && Combo.aperta()) && !jig, ferma: () => !!(jig || inMano),
    inizia() { const b = muro() ? el : body(); b.style.transition = 'none'; if (muro()) centra(); },
    segui(dx) { const q = dx / innerWidth, b = muro() ? el : body(); b.style.transform = muro() ? `scale(${1 - q * (cur ? 0.45 : 0.18)})` : `translateX(${dx}px)`; b.style.opacity = String(1 - Math.min(0.5, q)); },
    annulla() { reset(muro() ? el : body()); },
    torna() {
      if (tab === 'combo') { Combo.chiudi(); return reset(muro() ? el : body()); }
      if (muro()) return cur ? chiudiDeck() : chiudiScrigno();
      const b = body();
      b.style.transition = 'transform .18s ease-in, opacity .18s'; b.style.transform = `translateX(${innerWidth}px)`; b.style.opacity = '0';
      setTimeout(() => {
        cur = null; jig = null; renderDeckList();
        b.style.transition = 'none'; b.style.transform = 'translateX(-24px)'; b.style.opacity = '0';
        requestAnimationFrame(() => requestAnimationFrame(() => reset(b)));   // l'elenco entra da sinistra
      }, 180);
    },
  });
}
/* ---------- tema Tempio: i deck stanno nello scrigno; da lì si apre un deck e si torna indietro ---------- */
const FERMO = matchMedia('(prefers-reduced-motion: reduce)');
let elencoY = 0, meta = null, inVolo = false, bacheca = 'modern', aperto = false;   // aperto = scrigno aperto (si vede l'elenco) · bacheca = formato che si vede (all'avvio Modern) · elencoY = scorrimento dell'elenco da ritrovare; meta = punto dello schermo dov'è la carta
const velo = () => home3dVelo(tab !== 'decks' || !!cur || ordering);   // la stanza dietro si vede solo quando si guarda lo scrigno
const pagina = () => $('dbx').closest('.hpage');
/* il pannello del deck nasce e sparisce nel punto della carta toccata */
function centra() { const el = $('dbx'), r = el.getBoundingClientRect(), m = meta || { x: innerWidth / 2, y: innerHeight / 2 }; el.style.transformOrigin = `${m.x - r.left}px ${m.y - r.top}px`; }
function apriDa(btn, done) {
  if (inVolo) return;
  const r = btn.getBoundingClientRect(), pg = pagina(), body = $('dbbody'), b0 = body.getBoundingClientRect();
  meta = { x: r.left + r.width / 2, y: r.top + r.height * 0.45 }; elencoY = pg.scrollTop;
  if (FERMO.matches) return done();
  home3dVelo(true);
  inVolo = true; body.style.transformOrigin = `${meta.x - b0.left}px ${meta.y - b0.top}px`;
  body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 360, easing: 'ease-in' });
  setTimeout(() => {
    inVolo = false; done(); centra();
    $('dbx').animate([{ opacity: 0, transform: 'scale(.35)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.9,.3,1)' });
  }, 350);
}
/* scrigno chiuso: si vede solo lui; toccandolo si apre e lo si guarda dall'alto, coi deck dentro */
const chiuso = () => home3dTempio() && !aperto && tab === 'decks' && !cur && !ordering;
function apriScrigno() {
  if (inVolo) return;
  home3dScrigno(true); aperto = true; render(); pagina().scrollTop = 0;   // la pagina c'è subito ma trasparente: la telecamera deve sapere dove arrivare
  if (FERMO.matches) return;
  // coperchio che si alza coi deck già dentro, telecamera che sale sopra la cassa; i tasti compaiono quando è arrivata
  inVolo = true; pagina().style.pointerEvents = 'none';
  const via = () => { inVolo = false; pagina().style.pointerEvents = ''; };
  $('dbx').animate([{ opacity: 0 }, { opacity: 0, offset: 0.8 }, { opacity: 1 }], { duration: 1650 }).finished.then(via, via);
}
function chiudiScrigno() {
  if (inVolo) return;
  const el = $('dbx'), via = () => { inVolo = false; aperto = false; el.style.transition = el.style.transform = el.style.opacity = el.style.transformOrigin = ''; render(); pagina().scrollTop = 0; };
  home3dScrigno(false);
  if (FERMO.matches) return via();
  inVolo = true;
  el.animate([{ opacity: el.style.opacity || 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).finished.then(a => { via(); a.cancel(); $('dbx').animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], { duration: 1000 }); });
}
/* cambiando scheda lo scrigno si ritrova chiuso */
export function scrignoChiuso() { aperto = false; home3dScrigno(false); home3dVelo(false); }
/* da un formato all'altro */
function cambiaBacheca(r) {
  if (r === bacheca || inVolo) return;
  bacheca = r; renderDeckList(); pagina().scrollTop = 0;
  const b = document.querySelector(`#dbbody [data-fmt=${r}]`); if (b) b.focus({ preventScroll: true });
  if (!FERMO.matches) document.querySelectorAll('#dbbody .db-bach ~ *').forEach(x => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 }));
}
function chiudiDeck() {
  const el = $('dbx'), via = () => { cur = null; jig = null; renderDeckList(); el.style.transition = el.style.transform = el.style.opacity = ''; pagina().scrollTop = elencoY; };
  home3dVelo(false); if (!home3dTempio() || FERMO.matches) return via();
  if (inVolo) return; inVolo = true; centra();
  el.animate([{ opacity: el.style.opacity || 1, transform: el.style.transform || 'none' }, { opacity: 0, transform: 'scale(.3)' }], { duration: 280, easing: 'ease-in', fill: 'forwards' }).finished.then(a => {
    inVolo = false; via(); a.cancel(); $('dbbody').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
  });
}
/* apre la scheda Combo con lo schema di un testo (dal log di un replay) */
export async function apriCombo(testo, nome) { tab = 'combo'; cur = null; openBuilder(); return Combo.aggiungi(testo, nome); }
export function closeBuilder() { closePeek(); closeSheet(); }

/* ---------- PC: passando il mouse su una carta compare la carta grande accanto (solo mouse, non sul telefono) ---------- */
const HOVER_OK = matchMedia('(hover:hover) and (pointer:fine)');
let hov = null, hovCard = null;
function hoverHide() { if (hov) hov.classList.remove('on'); hovCard = null; }
function hoverShow(c) {
  if (!hov) { hov = document.createElement('div'); hov.id = 'dbhover'; hov.innerHTML = '<img alt="">'; document.body.append(hov); }
  hovCard = c;
  const cid = +c.dataset.c, id = isEA(cid) ? 'ea' + cid : imgId(cid), img = hov.firstChild, small = c.querySelector('img')?.src || '';
  if (img.dataset.id !== String(id)) { img.dataset.id = id; img.src = small; const big = new Image(); big.onload = () => { if (img.dataset.id === String(id)) img.src = big.src; }; big.src = bigImg(cid); }
  // grandezza: il più grande possibile entro l'88% dell'altezza, massimo 420px di larghezza
  const w = Math.min(420, innerHeight * 0.88 * 59 / 86), h = w * 86 / 59, r = c.getBoundingClientRect(), gap = 14;
  let x = r.right + gap;
  if (x + w > innerWidth - 8) x = r.left - gap - w;          // niente spazio a destra: va a sinistra
  if (x < 8) x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  const y = Math.max(8, Math.min(innerHeight - h - 8, r.top + r.height / 2 - h / 2));
  hov.style.cssText = `left:${x}px;top:${y}px;width:${w}px`;
  hov.classList.add('on');
}
document.addEventListener('pointermove', e => {   // move (non over): dopo uno scroll ricompare appena muovi il mouse
  if (!HOVER_OK.matches || e.pointerType !== 'mouse' || e.buttons) return;
  const c = e.target.closest?.('.dcard');
  if (c && c.dataset.c && (c.closest('#dbx') || c.closest('#sheet'))) { if (c !== hovCard) hoverShow(c); }
  else if (hovCard) hoverHide();
});
for (const ev of ['pointerdown', 'wheel', 'keydown']) document.addEventListener(ev, hoverHide, { passive: true, capture: true });
document.addEventListener('scroll', hoverHide, { passive: true, capture: true });
document.addEventListener('mouseleave', hoverHide);
function render() {
  const el = $('dbx'); if (!el.firstChild) return;
  el.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  if (home3dTempio() && !chiuso()) { aperto = true; home3dScrigno(true); }   // un deck, le Carte o le Combo: lo scrigno è aperto
  velo(); const bd = $('dbbody'), ch = chiuso();
  bd.classList.toggle('db-wall', tab === 'decks' && !cur && !ordering && (ch || !home3dTempio())); bd.classList.toggle('db-chiuso', ch); if (ch || tab !== 'decks' || cur) bd.classList.remove('db-casse');
  if (tab !== 'combo') Combo.lascia();
  if (tab === 'combo') { $('dbbody').onclick = null; return Combo.mostraCombo($('dbbody')); }
  if (tab === 'cards') return renderCardsTab();
  if (cur) return renderDeck();
  renderDeckList();
}

/* ---------- elenco dei deck ---------- */
/* ordine scelto da te (⇅ Ordina, trascinando): elenco di id salvato nelle impostazioni (si sincronizza con l'account).
   I deck che non sono ancora nell'elenco (nuovi) vanno in cima, nell'ordine di sempre */
let ordering = false, deckIntere = false;   // deckIntere: le immagini delle carte intere sono pronte, l'elenco è già stato ridisegnato
const deckOrder = () => { const o = M.getSettings().deckOrder; return Array.isArray(o) ? o : []; };
function sortByOrder(list) {
  const pos = new Map(deckOrder().map((id, i) => [id, i]));
  return list.map((d, i) => [d, pos.has(d.id) ? pos.get(d.id) : -1e6 + i]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
}
function saveOrderFromDom(body) {
  const ids = [...body.querySelectorAll('.db-deck[data-id]')].map(b => b.dataset.id);
  M.setSettings({ deckOrder: [...ids, ...deckOrder().filter(id => !ids.includes(id))].slice(0, 500) });
}
/* apertura del porta-deck: la scatola vola al centro e si ingrandisce, il coperchio si apre all'indietro,
   le prime carte del mazzo escono a ventaglio, poi tutto sfuma sul deck. Un tocco salta l'animazione */
function openBox(btn, d, done) {
  const src = btn.querySelector('.bx3');
  if (!src || !d || matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
  let fin = false;
  const r = src.getBoundingClientRect(), dpx = parseFloat(getComputedStyle(src).getPropertyValue('--d')) || 34;
  const ids = [...new Set(K.sections(d).main)].slice(0, 5);
  const ov = document.createElement('div'); ov.id = 'dbopen';
  ov.innerHTML = '<div class="dbo-bg"></div>' + src.outerHTML + ids.map(id => `<img class="dbo-c" src="${thumb(id)}" alt="" draggable="false">`).join('');
  document.body.append(ov);
  const b3 = ov.querySelector('.bx3'), bx = b3.querySelector('.bx'), lid = bx.querySelector('.tp');
  Object.assign(b3.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', margin: 0 });
  const k = Math.min(2.3, innerHeight * 0.34 / r.height, innerWidth * 0.5 / r.width);
  const fx = innerWidth / 2, fy = innerHeight * 0.66;            // dove arriva il centro della scatola
  const ease = 'cubic-bezier(.2,.8,.2,1)', o = { fill: 'forwards' };
  b3.animate([{ transform: 'none' }, { transform: `translate(${fx - r.left - r.width / 2}px,${fy - r.top - r.height / 2}px) scale(${k})` }], { ...o, duration: 520, easing: ease });
  bx.animate([{ transform: getComputedStyle(bx).transform }, { transform: 'rotateX(-26deg) rotateY(-6deg)' }], { ...o, duration: 520, easing: ease });
  lid.animate([{ transform: `translateZ(${-dpx / 2}px) rotateX(90deg)` }, { transform: `translateZ(${-dpx / 2}px) rotateX(215deg)` }], { ...o, duration: 420, delay: 420, easing: 'cubic-bezier(.3,.7,.3,1.2)' });
  // le carte partono dalla bocca della scatola e si aprono a ventaglio sopra
  const cw = Math.min(140, innerWidth / 4.4), top = fy - r.height * k / 2, n = ids.length;
  ov.querySelectorAll('.dbo-c').forEach((c, i) => {
    const off = i - (n - 1) / 2;
    c.style.width = cw + 'px'; c.style.left = (fx - cw / 2) + 'px'; c.style.top = (top - cw * 0.73) + 'px';
    c.animate([{ transform: `translateY(${cw * 0.7}px) scale(.35)`, opacity: 0 }, { opacity: 1, offset: 0.25 },
      { transform: `translate(${off * cw * 0.62}px,${-innerHeight * 0.2 - Math.abs(off) * -10}px) rotate(${off * 9}deg)`, opacity: 1 }],
      { ...o, duration: 520, delay: 760 + i * 70, easing: 'cubic-bezier(.2,1.2,.3,1)' });
  });
  const end = () => {
    if (fin) return; fin = true;
    done();
    ov.style.pointerEvents = 'none';
    ov.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.15)' }], { ...o, duration: 380, easing: 'ease-in' }).finished.then(() => ov.remove(), () => ov.remove());
  };
  const t = setTimeout(end, 760 + n * 70 + 620);
  ov.addEventListener('pointerdown', () => { clearTimeout(t); end(); });
}
/* i deck del formato scelto, nell'ordine dell'elenco */
const ordinati = () => [sortByOrder(K.myDecks().slice().sort((a, b) => (b.updated || 0) - (a.updated || 0))), sortByOrder(K.labDecks())];
const deProva = () => K.sampleHidden() ? [] : [K.SAMPLE];
/* tema Tempio: gli stessi deck come mazzetti 3D dentro lo scrigno, con la carta di copertina in cima */
function nelloScrigno(body) {
  if (!home3dTempio()) return;
  const l = [...ordinati().flat(), ...deProva()].filter(d => d.rules === bacheca);
  imagesReady.then(() => home3dDeck(l.map(d => ({ id: d.id, name: (issues(d).length ? '⚠ ' : '') + d.name, card: d.cover ? eaCover(d.cover) || cardUrlOf(d.cover) || '' : '' })), body));
}
function renderDeckList() {
  velo();
  const body = $('dbbody');
  if (chiuso()) {
    const n = K.myDecks().length + K.labDecks().length;
    body.className = 'db-wall db-chiuso';
    body.innerHTML = `<button class="scrigno" aria-label="Apri lo scrigno dei deck"><b>Deck</b><small>${n} deck · tocca lo scrigno</small></button>`;
    body.onclick = null; body.firstChild.onclick = apriScrigno;
    nelloScrigno(null);   // già pronti dentro: si vedono appena il coperchio si alza
    return;
  }
  const [mine, lab] = ordinati();
  // porta-deck 3D (fuori da ⇅ Ordina): scatola con la copertina sul fronte, bordi del colore del tema; nome e conteggi sotto
  const box = d => `<button class="db-deck dbox" data-id="${esc(d.id)}"><span class="bx3" aria-hidden="true"><span class="bx">
      <i class="bf fr">${d.cover ? coverImg(d.cover) : ''}</i>
      <i class="bf bk"></i><i class="bf lf"></i><i class="bf rt"></i><i class="bf st"></i><i class="bf tp"></i><i class="bf bt"></i></span><span class="bx-sh"></span></span>
      <span class="db-dtext"><b>${esc(d.name)}</b><small>Main ${d.counts[0]} · Extra ${d.counts[1]} · Side ${d.counts[2] || 0}</small>
      <small><span class="fmt f-${d.rules}">${RULES[d.rules]}</span>${issues(d).length ? ' <span class="warn" title="Non valido per il formato">⚠</span>' : ''}</small></span></button>`;
  const boxes = !ordering && !home3dTempio() && M.getSettings().deckBox === true;   // Impostazioni: porta-deck 3D (predefinito: elenco)
  const intera = d => { const u = d.cover && (eaCover(d.cover) || cardUrlOf(d.cover)); return u ? `<img src="${u}" alt="" loading="lazy">` : d.cover ? coverImg(d.cover) : ''; };   // tema Tempio: la carta intera, non solo il disegno
  const row = d => boxes ? box(d) : `<button class="db-deck" data-id="${esc(d.id)}">${ordering ? '<span class="db-grip" aria-hidden="true">≡</span>' : ''}
      <span class="db-thumb">${bach ? intera(d) : d.cover ? coverImg(d.cover) : ''}</span>
      <span class="db-dtext"><b>${esc(d.name)}</b><small>Main ${d.counts[0]} · Extra ${d.counts[1]} · Side ${d.counts[2] || 0} · <span class="fmt f-${d.rules}">${RULES[d.rules]}</span></small>
      ${issues(d).length ? '<small class="warn">⚠ Non valido per il formato</small>' : ''}</span></button>`;
  // tema Tempio: un formato alla volta, si cambia coi due tasti (Ordina resta un elenco unico)
  const bach = !ordering && document.documentElement.dataset.theme === 'tempio', diFmt = list => bach ? list.filter(d => d.rules === bacheca) : list;
  const mieiB = diFmt(mine), labB = diFmt(lab), provaB = diFmt(deProva()), quanti = r => [...mine, ...lab].filter(d => d.rules === r).length;
  const griglia = l => `<div class="db-list">${l.map(row).join('')}</div>`;
  // divisi per formato: prima Modern, poi Edison (un gruppo vuoto non si mostra)
  const byFmt = list => ['modern', 'edison'].map(r => [r, list.filter(d => d.rules === r)]).filter(([, l]) => l.length)
    .map(([r, l]) => `<div class="db-fmt-h"><span class="fmt f-${r}">${RULES[r]}</span><small class="muted">${l.length} deck</small></div><div class="db-list">${l.map(row).join('')}</div>`).join('');
  body.innerHTML = `
    <div class="db-sec-h"><h2>I miei deck</h2><span class="muted small">${mine.length}</span></div>
    <div class="row db-new">${ordering ? '<button class="btn primary" data-a="orddone">✓ Fine</button><button class="btn" data-a="ordreset">↺ Ordine iniziale</button>'
      : '<button class="btn primary" data-a="new">＋ Nuovo deck</button><button class="btn" data-a="ydk">📄 Importa .ydk</button><button class="btn" data-a="order">⇅ Ordina</button>'}</div>
    ${ordering ? '<p class="muted small db-ordhint">Trascina i deck dove vuoi (anche con il dito). Si spostano dentro lo stesso gruppo.</p>' : ''}
    ${bach ? `<div class="db-bach" role="tablist" aria-label="Formato">${['modern', 'edison'].map(r => `<button role="tab" data-fmt="${r}" aria-selected="${r === bacheca}">${RULES[r]} <small>${quanti(r)}</small></button>`).join('')}</div>` : ''}
    ${bach ? '<div class="db-cassa">' : ''}${bach && mine.length ? (mieiB.length ? griglia(mieiB) : `<p class="muted small">Nessun deck tuo in ${RULES[bacheca]}.</p>`) : mine.length ? byFmt(mine) : '<p class="muted small">Nessun deck tuo: creane uno, importa un .ydk o copia un deck di Duelist Lab.</p>'}
    ${labB.length ? `<div class="db-sec-h"><h2>Duelist Lab</h2><span class="muted small">${labB.length}</span></div>${bach ? griglia(labB) : byFmt(lab)}` : ''}
    ${!provaB.length ? '' : `<div class="db-sec-h"><h2>Prova</h2></div><div class="db-list">${row(K.SAMPLE)}</div>`}${bach ? '</div>' : ''}`;
  body.classList.toggle('db-ordering', ordering);
  body.classList.toggle('db-boxes', boxes);
  body.classList.toggle('db-wall', !ordering && !home3dTempio()); body.classList.toggle('db-casse', bach && !boxes);   // db-casse: carte in griglia, dentro lo scrigno
  if (bach) imagesReady.then(() => { if (!deckIntere && body.classList.contains('db-casse')) { deckIntere = true; renderDeckList(); } });
  if (bach) nelloScrigno(body);
  body.onclick = e => {
    const r = e.target.closest('[data-id]'), a = e.target.closest('[data-a]');
    if (a && a.dataset.a === 'order') { ordering = true; return renderDeckList(); }
    if (a && a.dataset.a === 'orddone') { ordering = false; return renderDeckList(); }
    if (a && a.dataset.a === 'ordreset') { M.setSettings({ deckOrder: [] }); toast('Ordine iniziale'); return renderDeckList(); }
    const f = e.target.closest('[data-fmt]');
    if (f) return cambiaBacheca(f.dataset.fmt);
    if (ordering) return;   // mentre ordini, toccare un deck non lo apre
    if (r) { const id = r.dataset.id; (home3dTempio() ? (b, d, f) => apriDa(b, f) : boxes ? openBox : (b, d, f) => f())(r, deckById(id), () => { cur = id; renderDeck(); const pg = $('dbx').closest('.hpage'); if (pg) pg.scrollTop = 0; }); }
    else if (a && a.dataset.a === 'new') newDeck();
    else if (a && a.dataset.a === 'ydk') importYdk();
  };
  ensureCards([...mine, ...lab].map(d => d.cover)).catch(() => {});
  if (ordering) dragToOrder(body);
}
/* trascinamento (mouse e dito): il deck preso segue il puntatore, gli altri del gruppo si spostano per fargli posto.
   Vicino al bordo dello schermo la pagina scorre da sola. Al rilascio l'ordine si salva */
function dragToOrder(body) {
  if (body.dataset.drag) return; body.dataset.drag = '1';
  let it = null, grabY = 0, lastY = 0, raf = 0;
  const scroller = () => body.closest('.hpage');
  const place = () => {
    if (!it) return;
    it.style.transform = '';
    const top = it.getBoundingClientRect().top;
    it.style.transform = `translateY(${lastY - grabY - top}px) scale(1.03)`;
  };
  const move = y => {
    lastY = y;
    const list = it.parentElement, sibs = [...list.children].filter(x => x !== it && x.classList.contains('db-deck'));
    for (const s of sibs) {
      const r = s.getBoundingClientRect(), mid = r.top + r.height / 2;
      const before = it.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_PRECEDING;
      if (before && y < mid) { list.insertBefore(it, s); break; }
      if (!before && y > mid) { list.insertBefore(it, s.nextSibling); }
    }
    place();
  };
  const auto = () => {   // scorrimento automatico vicino ai bordi
    if (!it) return;
    const sc = scroller(), edge = 70, h = innerHeight;
    const v = lastY < edge ? -(edge - lastY) / 5 : lastY > h - edge - 80 ? (lastY - (h - edge - 80)) / 5 : 0;
    if (v && sc) { sc.scrollTop += v; move(lastY); }
    raf = requestAnimationFrame(auto);
  };
  body.addEventListener('pointerdown', e => {
    if (!ordering || it) return;
    const b = e.target.closest('.db-deck'); if (!b) return;
    e.preventDefault();
    it = b; grabY = e.clientY - b.getBoundingClientRect().top; lastY = e.clientY;
    it.classList.add('dragging'); body.classList.add('db-dragging');
    try { it.setPointerCapture(e.pointerId); } catch {}
    place(); raf = requestAnimationFrame(auto);
  });
  body.addEventListener('pointermove', e => { if (it) { e.preventDefault(); move(e.clientY); } });
  const end = () => {
    if (!it) return;
    cancelAnimationFrame(raf);
    it.classList.remove('dragging'); it.style.transform = ''; body.classList.remove('db-dragging');
    it = null; saveOrderFromDom(body);
  };
  body.addEventListener('pointerup', end); body.addEventListener('pointercancel', end);
}
function newDeck() {
  const s = openSheet(`<h2 class="q">Nuovo deck</h2>
    <input class="field" id="dbname" placeholder="Nome del deck" value="Deck ${K.myDecks().length + 1}" maxlength="60">
    <p class="small muted">Formato</p><div class="seg" id="dbfmt"><button data-r="modern" class="on">Modern</button><button data-r="edison">Edison (2010)</button></div>
    <div class="row"><button class="btn primary" data-ok>Crea</button></div>`);
  let rules = 'modern';
  s.querySelector('#dbfmt').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; rules = b.dataset.r; s.querySelectorAll('#dbfmt button').forEach(x => x.classList.toggle('on', x === b)); };
  s.querySelector('[data-ok]').onclick = () => {
    const name = s.querySelector('#dbname').value.trim() || 'Nuovo deck';
    const d = K.saveMyDeck({ id: K.newDeckId(), name, rules, main: [], extra: [], side: [] });
    closeSheet(); cur = d.id; renderDeck();
  };
}
function importYdk() {
  const inp = document.createElement('input');
  inp.type = 'file';   // niente filtro: su iPhone i .ydk altrimenti non si possono scegliere
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    const text = await f.text().catch(() => '');
    if (!K.parseYdk(text).main.length) return toast('Il file non sembra un .ydk valido');
    const s = openSheet(`<h2 class="q">${esc(f.name)}</h2><p class="small muted">Con quali regole si gioca questo deck?</p>
      <div class="row"><button class="btn" data-r="edison">Edison (2010)</button><button class="btn" data-r="modern">Modern</button></div>`);
    s.querySelector('.row').onclick = e => {
      const b = e.target.closest('[data-r]'); if (!b) return;
      try { const d = K.addYdk(text, f.name, b.dataset.r); closeSheet(); toast('Deck importato'); cur = d.id; renderDeck(); }
      catch (err) { toast(err.message); }
    };
  };
  inp.click();
}

/* ---------- un deck ---------- */
const deckById = id => K.findDeck(id);
function renderDeck() {
  velo();
  if (inMano) return;   // una carta è in mano: si ridisegna quando la posi
  const d = deckById(cur), body = $('dbbody');
  if (!d) { cur = null; return renderDeckList(); }
  body.classList.remove('db-wall', 'db-casse', 'db-chiuso'); bacheca = d.rules === 'edison' ? 'edison' : 'modern';   // tornando indietro si ritrova la sua bacheca
  const mine = canEdit(d), S = K.sections(d);
  const all = [...S.main, ...S.extra, ...S.side];
  const nK = k => S.main.filter(id => kindOf(card(id)) === k).length;
  const iss = issues(d);
  let starred = 0;   // la stella della copertina va su una copia sola
  const cov = d.cover ? coverImg(d.cover) : '';
  body.innerHTML = `<div class="db-dhead">
      <button class="btn ghost" data-a="list">← Deck</button>
      ${mine ? `<button class="db-cov" data-a="cover" title="Cambia la copertina" aria-label="Cambia la copertina">${cov}<i>🖼</i></button>` : `<span class="db-cov">${cov}</span>`}
      ${mine ? `<input class="field db-name" value="${esc(d.name)}" maxlength="60" aria-label="Nome del deck">` : `<h2>${esc(d.name)}</h2>`}
    </div>
    <div class="db-tools">
      ${mine ? `<button class="fmtbtn" data-a="fmt" title="Cambia formato"><span class="fmt f-${d.rules}">${RULES[d.rules]}</span></button>` : `<span class="fmt f-${d.rules}">${RULES[d.rules]}</span>`}
      <button class="btn primary" data-a="play">▶ Gioca con questo deck</button>
      ${S.main.length ? '<button class="btn" data-a="analisi">📊 Analisi</button>' : ''}
      ${tastoSleeve(d)}
      <button class="btn" data-a="more" aria-label="Altre azioni">⋯</button>
    </div>
    ${mine && all.length ? `<div class="db-editbar"><span>${HOVER_OK.matches ? 'Trascina una carta per spostarla, anche tra Main, Extra e Side.' : 'Tieni premuta una carta e trascinala per spostarla, anche tra Main, Extra e Side.'}</span>${d.ordered ? '<button class="btn" data-a="autosort">↺ Ordine automatico</button>' : ''}</div>` : ''}
    ${mine ? '' : `<div class="db-ro">Deck di prova: qui si guarda e basta. <button class="btn" data-a="copy">✎ Copia e modifica</button></div>`}
    ${K.isLab(d) ? '<div class="db-ro db-labinfo">✎ Puoi modificarlo qui. Le modifiche valgono in Duelist Lab 3D: il deck nell\'altro sito resta com\'è.</div>' : ''}
    ${d.of ? `<div class="db-ro db-labinfo">✎ Versione modificata da te di un deck di Duelist Lab (l'originale non cambia).${K.labOriginal(d.of) ? ' <button class="btn" data-a="orig">↺ Torna all\'originale</button>' : ''}</div>` : ''}
    ${iss.length ? `<div class="db-warn"><b>⚠ Non valido per il formato ${RULES[d.rules]}</b>${iss.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
    ${SECS.map(([s, label, min, max]) => {
      const n = S[s].length, st = n > max || (s === 'main' && n < min) ? ' bad' : '';
      return `<div class="db-sec" data-sec="${s}">
        <div class="db-sec-h"><b>${label}</b><span class="dcount${st}">${n}<small> / ${s === 'main' ? '40–60' : max}</small></span><span class="sp"></span>
          ${mine ? `<button class="zadd" data-add="${s}" aria-label="Aggiungi carte al ${label}">＋</button>` : ''}</div>
        ${s === 'main' && n ? `<p class="small muted">${nK('monster')} mostri · ${nK('spell')} magie · ${nK('trap')} trappole</p>` : ''}
        <div class="db-grid" data-sec="${s}">${n ? (d.ordered ? S[s] : sortIds(S[s])).map(id => `<button class="dcard" data-s="${s}" data-c="${id}"><img src="${thumb(id)}" alt="${esc(nameOf(id))}" loading="lazy">${banBadge(id, d.rules)}${id === +d.cover && !starred++ ? '<i class="db-star" title="Copertina">★</i>' : ''}</button>`).join('')
          : `<p class="muted small">${mine ? 'Tocca ＋ per aggiungere carte.' : 'Vuoto.'}</p>`}</div></div>`;
    }).join('')}
    ${mine || d.src === 'sample' ? '<div class="db-del"><button class="btn" data-a="del">🗑 Elimina il deck</button></div>' : ''}`;
  const nm = body.querySelector('.db-name');
  if (nm) nm.onchange = () => { const x = own(); x.name = nm.value.trim() || x.name; K.saveMyDeck(x); toast('Nome salvato'); };
  body.onclick = e => {
    const a = e.target.closest('[data-a]'), add = e.target.closest('[data-add]'), c = e.target.closest('[data-c]');
    if (jigTap(e)) return;   // tocco dopo la pressione lunga, sul "−" o per annullare
    if (dragSkip) { dragSkip = false; return; }   // fine di un trascinamento: non apre la carta
    if (c) return deckCard(c.dataset.s, +c.dataset.c);
    if (add) return addSheet(add.dataset.add);
    if (!a) return;
    const x = deckById(cur);
    if (a.dataset.a === 'list') chiudiDeck();
    else if (a.dataset.a === 'autosort') { const y = own(); if (y) { y.ordered = false; K.saveMyDeck(y); toast('Ordine automatico (mostri, magie, trappole)'); renderDeck(); } }
    else if (a.dataset.a === 'play') { onPlay(x); closeBuilder(); toast(`Il tuo deck: ${x.name}`); }
    else if (a.dataset.a === 'copy') copyDeck(x);
    else if (a.dataset.a === 'orig') restoreOriginal(x);
    else if (a.dataset.a === 'del') deleteDeck(x);
    else if (a.dataset.a === 'fmt') { const x = own(); x.rules = x.rules === 'edison' ? 'modern' : 'edison'; K.saveMyDeck(x); toast(`Formato: ${RULES[x.rules]}`); renderDeck(); }
    else if (a.dataset.a === 'analisi') analisi(x);
    else if (a.dataset.a === 'sleeve') sleeve(x);
    else if (a.dataset.a === 'more') moreMenu(x);
    else if (a.dataset.a === 'cover') coverPicker();
  };
  body.classList.toggle('db-editing', !!mine);
  if (mine) { holdToRemove(body); dragCards(body); } else jig = null;
  jigShow();
  if (all.some(id => !card(id))) ensureCards(all).then(ch => { if (ch && cur === d.id && tab === 'decks') { fixAlt(d); renderDeck(); if (pannello) pannello.ridisegna(); } }).catch(() => {});
  else if (all.some(id => card(id).alt) && fixAlt(d)) renderDeck();
}
/* ---------- tieni premuto una carta: vibra e compare il "−" rosso per toglierla ----------
   il "−" toglie una copia (se ne restano, la carta continua a vibrare); un tocco fuori dalla carta annulla */
let jig = null, jigSkip = false;   // jig = { s, id, k } della carta che vibra (k = quale copia, se ce ne sono più uguali); jigSkip = il prossimo tocco nel deck non apre niente
const HOLD_MS = 380;
let holdStop = () => {};
function jigShow() {
  const body = $('dbbody'); if (!body) return;
  body.querySelectorAll('.dcard.jig').forEach(x => { x.classList.remove('jig'); x.querySelector('.db-minus')?.remove(); });
  if (!jig) return;
  const same = body.querySelectorAll(`.db-sec .dcard[data-s="${jig.s}"][data-c="${jig.id}"]`);
  if (!same.length) { jig = null; return; }
  const el = same[Math.min(jig.k || 0, same.length - 1)];   // la copia premuta (se era l'ultima e ne è sparita una, la precedente)
  el.classList.add('jig');
  el.insertAdjacentHTML('beforeend', `<i class="db-minus" role="button" aria-label="Togli una copia di ${esc(nameOf(jig.id))}">−</i>`);
}
function jigTap(e) {
  if (jigSkip) { jigSkip = false; e.preventDefault(); return true; }
  if (!jig) return false;
  if (e.target.closest('.db-minus')) {
    const { s, id } = jig;
    change(S2 => { const i = S2[s].indexOf(id); if (i >= 0) S2[s].splice(i, 1); return `−1 ${nameOf(id)}`; });
    return true;
  }
  return !!e.target.closest('.dcard.jig');   // tocco sulla carta che vibra: non apre la scheda
}
function holdToRemove(body) {
  if (body.dataset.hold) return;   // i gestori restano su #dbbody anche quando il deck si ridisegna
  body.dataset.hold = '1';
  let t = 0, start = null;
  const stop = holdStop = () => { clearTimeout(t); t = 0; start = null; };
  body.addEventListener('pointerdown', e => {
    const c = e.target.closest('.db-sec .dcard');
    if (!c || !cur || e.button || !canEdit(deckById(cur)) || e.target.closest('.db-minus')) return;
    start = { x: e.clientX, y: e.clientY };
    t = setTimeout(() => {
      t = 0;
      const same = [...body.querySelectorAll(`.db-sec .dcard[data-s="${c.dataset.s}"][data-c="${c.dataset.c}"]`)];
      jig = { s: c.dataset.s, id: +c.dataset.c, k: Math.max(0, same.indexOf(c)) }; jigSkip = true; jigShow();
      try { navigator.vibrate && navigator.vibrate(12); } catch {}
    }, HOLD_MS);
  });
  body.addEventListener('pointermove', e => { if (t && start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) stop(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) body.addEventListener(ev, () => { if (t) stop(); });
  // un tocco ovunque fuori dalla carta che vibra la ferma (come "annulla")
  document.addEventListener('pointerdown', e => {
    jigSkip = false;   // se dopo la pressione lunga il telefono non ha mandato il "click", non deve restare in sospeso
    if (!jig || e.target.closest('.dcard.jig')) return;
    jig = null; jigShow();
    if (body.contains(e.target)) jigSkip = true;   // nel deck quel tocco serve solo ad annullare
  }, true);
}

/* ---------- le carte del deck si spostano trascinandole (sempre, senza modalità) ----------
   telefono: tieni premuta la carta (vibra), poi trascinala; se la lasci ferma resta il "−" per toglierla.
   PC: clicca e trascina (Esc annulla). Si passa tra Main e Side, e tra Extra e Side per i mostri dell'Extra Deck:
   le sezioni dove la carta non può andare si spengono. L'ordine scelto si salva (d.ordered) */
let inMano = false, dragSkip = false;
const secOf = () => Object.fromEntries(SECS.map(([k]) => [k, [...document.querySelectorAll(`#dbbody .db-grid[data-sec="${k}"] > .dcard`)].map(z => +z.dataset.c)]));
function dragCards(body) {
  if (body.dataset.dragc) return; body.dataset.dragc = '1';
  let it = null, ghost = null, mete = null, daBarra = false, from = null, prima = null, mazzo = null, pend = null, px = 0, py = 0, raf = 0;
  const scroller = () => body.closest('.hpage') || document.scrollingElement;
  const okSec = (id, sec) => sec === 'side' || (sec === 'extra') === isExtra(card(id));
  const secs = f => body.querySelectorAll('.db-sec').forEach(f);
  const begin = (c, x, y) => {
    holdStop(); jig = null; jigSkip = false; jigShow(); hoverHide();
    if (document.activeElement?.matches?.('.db-name')) document.activeElement.blur();   // salva il nome che stavi scrivendo
    it = c; inMano = true; from = c.dataset.s; mazzo = cur; prima = secOf(); px = x; py = y;
    const r = c.getBoundingClientRect();
    ghost = c.cloneNode(true); ghost.classList.add('db-ghost');
    Object.assign(ghost.style, { width: r.width + 'px', height: r.height + 'px', left: (x - r.width / 2) + 'px', top: (y - r.height / 2) + 'px' });
    document.body.append(ghost);
    c.classList.add('db-drag'); body.classList.add('db-dragging');
    secs(z => z.classList.toggle('db-no', !okSec(+c.dataset.c, z.dataset.sec)));
    // barra in basso con le sezioni: si lascia la carta lì senza scorrere tutto il deck
    mete = document.createElement('div'); mete.id = 'dbmete'; daBarra = false;
    mete.innerHTML = SECS.filter(([k]) => okSec(+c.dataset.c, k)).map(([k, t]) => `<div data-m="${k}"><b>${t}</b><small>${prima[k].length} carte${k === from ? ' · è qui' : ''}</small></div>`).join('');
    document.body.append(mete);
    raf = requestAnimationFrame(auto);
  };
  const move = (x, y) => {
    px = x; py = y;
    ghost.style.left = (x - ghost.offsetWidth / 2) + 'px'; ghost.style.top = (y - ghost.offsetHeight / 2) + 'px';
    const under = document.elementFromPoint(x, y), meta = under && under.closest('#dbmete [data-m]'), sec = under && under.closest('.db-sec');
    mete.querySelectorAll('[data-m]').forEach(z => z.classList.toggle('on', z === meta));
    ghost.classList.toggle('su', !!meta);   // sopra la barra la carta si alza: il nome della sezione resta leggibile
    if (meta) {
      const g = body.querySelector(`.db-grid[data-sec="${meta.dataset.m}"]`); g.querySelector(':scope > p')?.remove();
      if (it.dataset.s !== meta.dataset.m) { g.append(it); it.dataset.s = meta.dataset.m; daBarra = true; }
      secs(z => z.classList.toggle('db-in', z.dataset.sec === meta.dataset.m)); return;
    }
    if (!sec || !body.contains(sec)) return;
    const grid = sec.querySelector('.db-grid'), gs = grid.dataset.sec;
    if (!okSec(+it.dataset.c, gs)) return;
    daBarra = false; secs(z => z.classList.toggle('db-in', z === sec));
    grid.querySelector(':scope > p')?.remove();   // "Vuoto": sparisce appena ci entra una carta
    // posto: prima della prima carta che viene «dopo» il dito, in ordine di lettura (riga per riga)
    const cards = [...grid.querySelectorAll(':scope > .dcard')].filter(z => z !== it);
    let before = null;
    for (const z of cards) { const r = z.getBoundingClientRect(); if (y < r.top || (y <= r.bottom && x < r.left + r.width / 2)) { before = z; break; } }
    if (before) { if (it.nextSibling !== before) grid.insertBefore(it, before); } else if (grid.lastElementChild !== it) grid.append(it);
    it.dataset.s = gs;
  };
  const auto = () => {   // scorrimento automatico vicino ai bordi dello schermo
    if (!it) return;
    const sc = scroller(), top = 140, bot = innerHeight - 130;   // in basso c'è la barra delle schede
    const v = document.elementFromPoint(px, py)?.closest('#dbmete') ? 0 : py < top ? -(top - py) / 4 : py > bot ? (py - bot) / 4 : 0;
    if (v && sc) { sc.scrollTop += v; move(px, py); }
    raf = requestAnimationFrame(auto);
  };
  const finish = salva => {
    pend = null;
    if (!it) return;
    cancelAnimationFrame(raf);
    ghost.remove(); ghost = null; mete.remove(); mete = null; it.classList.remove('db-drag'); body.classList.remove('db-dragging'); secs(z => z.classList.remove('db-no', 'db-in'));
    const id = +it.dataset.c, a = it.dataset.s, vivo = it.isConnected && cur === mazzo, S = vivo && secOf();
    it = null; inMano = false; dragSkip = true; setTimeout(() => { dragSkip = false; }, 400);
    if (!vivo) return;   // nel frattempo il deck è stato chiuso
    const uguali = SECS.every(([k]) => S[k].join() === prima[k].join()), tot = x => SECS.reduce((n, [k]) => n + x[k].length, 0);
    if (salva && !uguali && tot(S) === tot(prima)) {
      const d = own();
      if (d) { Object.assign(d, S, { ordered: d.ordered || !daBarra });   // dalla barra non si sceglie il posto: l'ordine resta com'era
        K.saveMyDeck(d); toast(a !== from ? `${nameOf(id)} → ${SECS.find(z => z[0] === a)[1]}` : 'Ordine salvato'); }
    }
    renderDeck();
  };
  const presa = e => { const c = e.target.closest('.db-sec .dcard'); return c && cur && !it && !e.target.closest('.db-minus') && canEdit(deckById(cur)) ? c : null; };
  // telefono: la pressione lunga (holdToRemove) fa vibrare la carta; da lì in poi il dito la porta via. Se si muove prima, è uno scorrimento
  body.addEventListener('touchstart', e => {
    if (e.touches.length > 1) { if (it) finish(false); pend = null; return; }
    const c = presa(e), t0 = e.touches[0]; pend = c ? { x: t0.clientX, y: t0.clientY, c } : null;
  }, { passive: true });
  body.addEventListener('touchmove', e => {
    const t0 = e.touches[0];
    if (it) { e.preventDefault(); move(t0.clientX, t0.clientY); return; }
    if (!pend) return;
    const lontano = Math.hypot(t0.clientX - pend.x, t0.clientY - pend.y);
    if (pend.c.classList.contains('jig') && jigSkip) { e.preventDefault(); if (lontano > 8) { const c = pend.c; pend = null; begin(c, t0.clientX, t0.clientY); move(t0.clientX, t0.clientY); } }
    else if (lontano > 10) pend = null;
  }, { passive: false });
  body.addEventListener('touchend', () => finish(true)); body.addEventListener('touchcancel', () => finish(false));
  body.addEventListener('contextmenu', e => { if (e.target.closest('.dcard')) e.preventDefault(); });
  body.addEventListener('dragstart', e => e.preventDefault());   // niente trascinamento del browser sulle immagini
  // PC: mouse premuto e spostato di qualche pixel
  body.addEventListener('mousedown', e => { const c = e.button === 0 && presa(e); pend = c ? { x: e.clientX, y: e.clientY, c, mouse: true } : null; });
  addEventListener('mousemove', e => {
    if (it) { if (e.buttons & 1) move(e.clientX, e.clientY); else finish(true); return; }
    if (pend && pend.mouse && Math.hypot(e.clientX - pend.x, e.clientY - pend.y) > 5) { const c = pend.c; pend = null; if (e.buttons & 1 && c.isConnected) { begin(c, e.clientX, e.clientY); move(e.clientX, e.clientY); } }
  });
  addEventListener('mouseup', () => finish(true));
  addEventListener('keydown', e => { if (it && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); finish(false); } }, true);
}

/* si può modificare: i tuoi deck e quelli di Duelist Lab (al primo cambio diventano una tua versione modificata) */
const canEdit = d => K.isMine(d) || K.isLab(d);
function own() {
  const d = deckById(cur); if (!d) return null;
  if (K.isMine(d)) return d;
  if (!K.isLab(d)) return null;
  const x = K.editLab(d); cur = x.id;   // il riquadro nel deck spiega che è una versione modificata
  return x;
}
function deleteDeck(d) {
  const lab = K.isLab(d) || !!d.of;
  if (!confirm(`Eliminare "${d.name}"?` + (d.src === 'sample' ? '\nSparisce dagli elenchi: se era scelto, al suo posto va il primo dei tuoi deck.' : lab ? '\nSparisce da Duelist Lab 3D (anche dagli altri dispositivi collegati all\'account). Nel sito di Duelist Lab il deck resta.' : '\nSparisce anche dagli altri dispositivi collegati all\'account.'))) return;
  if (!lab) { salvaRuoli(d, {}); salvaSleeve(d, {}); }
  K.deleteDeck(d); cur = null; jig = null; renderDeckList(); toast('Deck eliminato');
}
function restoreOriginal(d) {
  const o = K.labOriginal(d.of); if (!o) return;
  if (!confirm(`Buttare le modifiche e tornare al "${o.name}" di Duelist Lab?`)) return;
  const pk = K.lastPick(), np = {};   // se era il deck scelto nel menu, resta scelto l'originale
  for (const k of Object.keys(pk)) np[k] = pk[k] === d.id ? o.id : pk[k];
  K.savePick(np);
  K.removeYdk(d.id); cur = o.id; renderDeck(); toast('Tornato all\'originale di Duelist Lab');
}
function copyDeck(d) {
  const S = K.sections(d);
  const x = K.saveMyDeck({ id: K.newDeckId(), name: d.name + ' (copia)', rules: d.rules, main: S.main, extra: S.extra, side: S.side, cover: d.cover, names: d.names, versions: d.versions });
  const r = ruoliDi(d); if (Object.keys(r).length) salvaRuoli(x, r);   // i ruoli corretti in Analisi restano
  salvaSleeve(x, sleeveDi(d));
  cur = x.id; renderDeck(); toast('Copia creata: ora puoi modificarla');
}
/* ---------- 📊 Analisi (analisi.js): i ruoli corretti a mano stanno nelle impostazioni, uno per deck ----------
   la versione modificata di un deck di Duelist Lab usa gli stessi ruoli dell'originale */
let pannello = null;
const chiaveRuoli = d => d.of || d.id;
const ruoliDi = d => (M.getSettings().ruoli || {})[chiaveRuoli(d)] || {};
function salvaRuoli(d, miei) {
  const r = Object.assign({}, M.getSettings().ruoli);
  if (Object.keys(miei).length) r[chiaveRuoli(d)] = miei; else delete r[chiaveRuoli(d)];
  M.setSettings({ ruoli: r });
}
function analisi(d) {
  pannello = apriAnalisi({ deck: d, sez: K.sections(d), card, nome: nameOf, thumb, kind: kindOf, esc, miei: ruoliDi(d),
    nomi: { attr: a => it(ATTR_IT, a) || a, race: r => it(RACE_IT, r) || r },
    salva: m => salvaRuoli(d, m), apri: html => openSheet(html, { tall: true }), guarda: id => peek(id, d.rules, []) });
}
/* ---------- sleeve (sleeve.js): il retro delle carte di questo deck, anche per il deck di prova ---------- */
const tastoSleeve = d => { const v = sleeveDi(d); return `<button class="btn db-sl" data-a="sleeve" title="Sleeve: ${esc(nomeSleeve(d))}"><i class="sl-c${v.sleeve && v.holo ? ' holo' : ''}"${v.sleeve ? ` style="--sl:url('${sleeveUrl(v.sleeve)}')"` : ''}></i>Sleeve</button>`; };
function sleeve(d) {
  scegliSleeve(d, { apri: openSheet, chiudi: closeSheet, esc, fatto: () => { const b = document.querySelector('#dbbody [data-a=sleeve]'); if (b) b.outerHTML = tastoSleeve(d); } });
}
/* ---------- copertina: la carta che fa da immagine del deck (menu, elenco dei deck) ---------- */
function setCover(id) {
  const d = own(); if (!d) return;
  d.cover = id; K.saveMyDeck(d);
  toast(`Copertina: ${nameOf(id)}`);
  renderDeck();
}
function coverPicker() {
  const d = deckById(cur); if (!d) return;
  const S = K.sections(d), ids = sortIds([...new Set([...S.main, ...S.extra, ...S.side])]);
  if (!ids.length) return toast('Aggiungi prima qualche carta al deck');
  const s = openSheet(`<h2 class="q">Scegli la copertina</h2><p class="small muted">Tocca la carta che vuoi come immagine del deck.</p>
    <div class="db-grid big">${ids.map(id => `<button class="dcard${id === +d.cover ? ' on' : ''}" data-c="${id}"><img src="${thumb(id)}" alt="" loading="lazy"><span>${esc(nameOf(id))}</span></button>`).join('')}</div>`, { tall: true });
  s.querySelector('.db-grid').onclick = e => { const c = e.target.closest('[data-c]'); if (c) { closeSheet(); setCover(+c.dataset.c); } };
}
function moreMenu(d) {
  const mine = canEdit(d);
  const s = openSheet(`<h2 class="q">${esc(d.name)}</h2><div class="list">
    <button class="opt" data-m="copy">✎ <span><b>Fai una copia</b><small>Un nuovo deck tuo, uguale a questo</small></span></button>
    <button class="opt" data-m="ydk">📄 <span><b>Esporta .ydk</b><small>Per EDOPro, YGOPRODeck e altri simulatori</small></span></button>
    ${mine ? '<button class="opt" data-m="cover">🖼 <span><b>Cambia copertina</b><small>Scegli la carta che fa da immagine del deck</small></span></button>' : ''}
    ${d.of && K.labOriginal(d.of) ? '<button class="opt" data-m="orig">↺ <span><b>Torna all\'originale</b><small>Butta le tue modifiche e rimetti il deck di Duelist Lab</small></span></button>' : ''}
    ${mine || d.src === 'sample' ? '<button class="opt" data-m="del">🗑 <span><b>Elimina il deck</b><small>Anche dagli altri dispositivi collegati all\'account</small></span></button>' : ''}</div>`);
  s.querySelector('.list').onclick = e => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    if (b.dataset.m === 'copy') { closeSheet(); copyDeck(d); }
    else if (b.dataset.m === 'cover') coverPicker();
    else if (b.dataset.m === 'orig') { closeSheet(); restoreOriginal(d); }
    else if (b.dataset.m === 'ydk') exportYdk(d);
    else if (b.dataset.m === 'del') { closeSheet(); deleteDeck(d); }
  };
}
function exportYdk(d) {
  const S = K.sections(d);
  const text = ['#created by Duelist Lab 3D', '#main', ...S.main, '#extra', ...S.extra, '!side', ...S.side, ''].join('\n');
  const file = new File([text], (d.name.replace(/[^\w\- ]+/g, '').trim() || 'deck') + '.ydk', { type: 'text/plain' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: d.name }).catch(() => {}); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

/* modifiche ai tuoi deck */
function change(fn) {
  const d = own(); if (!d) return;
  const S = K.sections(d);
  const msg = fn(S, d);
  K.saveMyDeck(Object.assign(d, S));
  if (msg) toast(msg);
  renderDeck();
}
const copies = (S, id) => S.main.concat(S.extra, S.side).filter(x => x === id).length;
function addCard(id, s) {
  const d = deckById(cur), c = card(id);
  if (!d) return;
  const S = K.sections(d), lim = limit(id, d.rules), n = copies(S, id);
  if (n >= lim) { toast(lim === 0 ? `${nameOf(id)} è Proibita in ${RULES[d.rules]}` : `${nameOf(id)}: massimo ${lim} ${lim === 1 ? 'copia' : 'copie'}`); return false; }
  let where = s;
  if (s !== 'side') where = isExtra(c) ? 'extra' : 'main';   // i mostri Fusione/Synchro/Xyz/Link vanno nell'Extra
  change(S2 => { S2[where].push(id); return `+1 ${nameOf(id)}${where !== s ? ' → Extra Deck' : ''}`; });
  return true;
}

/* ---------- scheda di una carta (sopra tutto, anche sopra la ricerca) ---------- */
function closePeek() { const el = $('dbpeek'); if (el) el.remove(); }
function cardHTML(id, rules) {
  const c = card(id) || {};
  const kind = kindOf(c), sub = [];
  if (kind === 'monster') {
    const mt = MON_TYPE_IT.filter(([k]) => MON_TYPES[k].split(',').includes(c.t)).map(x => x[1]).join(' ');
    sub.push(`Mostro${mt ? ' ' + mt : ''}`); if (c.a) sub.push(it(ATTR_IT, c.a)); if (c.r) sub.push(it(RACE_IT, c.r));
    if (c.lk) sub.push('Link ' + c.lk); else if (c.lv) sub.push((/xyz/.test(c.f) ? 'Rango ' : 'Livello ') + c.lv);
  } else sub.push(`${kind === 'spell' ? 'Magia' : 'Trappola'} ${it(kind === 'spell' ? SPELL_IT : TRAP_IT, c.r) || ''}`.trim());
  const stats = kind === 'monster' ? `ATK ${c.atk ?? '?'}${c.lk ? '' : ` / DEF ${c.def ?? '?'}`}${c.sc != null ? ` · Scala ${c.sc}` : ''}` : '';
  const b = r => { const l = limit(id, r); return `<span class="banst b${l}">${RULES[r]}: ${BAN_TXT[l]}</span>`; };
  return `<div class="db-card"><img src="${bigImg(id)}" alt="" onerror="this.src='${IMG(imgId(id))}'">
    <div><h3>${esc(c.ni || c.n || '#' + id)}</h3>${c.ni && c.n && c.ni !== c.n ? `<p class="small muted">${esc(c.n)}</p>` : ''}
    <p class="small"><b>${esc(sub.join(' · '))}</b>${stats ? '<br>' + stats : ''}</p>
    <p class="db-bans">${b(rules || 'modern')} ${b(rules === 'edison' ? 'modern' : 'edison')}</p></div></div>
    <p class="db-desc">${esc(c.di || c.d || 'Testo non disponibile (serve internet).').replace(/\n/g, '<br>')}</p>`;
}
/* frecce per sfogliare gli artwork della carta (solo se ne ha più d'uno) */
/* scelte possibili: gli artwork di YGOPRODeck e, se esiste, la versione extended art ('ea') */
const artOpts = id => { const ims = (card(id) && card(id).ims) || [imgId(id)]; return eaAvail(id) ? [...ims, 'ea'] : ims; };
const artNow = id => isEA(id) ? 'ea' : imgId(id);
function artPicker(id) {
  const ims = artOpts(id);
  if (ims.length < 2) return '';
  const k = Math.max(0, ims.indexOf(artNow(id)));
  return `<div class="art-pick"><button class="btn" data-ap="-1" aria-label="Artwork precedente">‹</button>
    <span><b>${ims[k] === 'ea' ? '✨ Extended art' : 'Artwork'} ${k + 1}/${ims.length}</b><small>${artOf(id) ? 'scelto da te: lo vedi ovunque' : 'quello normale'}</small></span>
    <button class="btn" data-ap="1" aria-label="Artwork successivo">›</button></div>`;
}
function peek(id, rules, acts) {
  closePeek();
  const el = document.createElement('div');
  el.id = 'dbpeek';
  const draw = () => {
    el.innerHTML = `<div class="sheet tall open peekbox" role="dialog" aria-label="Carta">
      <div class="sheet-head"><span class="grab"></span><button class="sheet-x" aria-label="Chiudi">✕</button></div>
      <div class="sheet-body">${cardHTML(id, rules)}${artPicker(id)}</div>
      <div class="row peek-acts">${(acts || []).map((a, i) => `<button class="btn${a.primary ? ' primary' : ''}" data-i="${i}"${a.off ? ' disabled' : ''}>${esc(a.label)}</button>`).join('')}<button class="btn" data-x>Chiudi</button></div></div>`;
    el.querySelector('.sheet-x').onclick = closePeek;
    el.querySelector('[data-x]').onclick = closePeek;
    el.querySelectorAll('[data-ap]').forEach(b => { b.onclick = () => {
      const ims = artOpts(id), k = Math.max(0, ims.indexOf(artNow(id)));
      setArt(id, ims[(k + +b.dataset.ap + ims.length) % ims.length]); draw();
    }; });
    el.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => { const a = acts[+b.dataset.i]; if (a.run() !== 'stay') closePeek(); else if (acts.redraw) { acts = acts.redraw(); draw(); } }; });
  };
  el.onclick = e => { if (e.target === el) closePeek(); };
  draw();
  document.body.appendChild(el);
  if (!card(id) || !card(id).d && !card(id).di) ensureCards([id]).then(() => { if (el.isConnected) draw(); }).catch(() => {});
  // elenco degli artwork: si chiede una volta a YGOPRODeck (poi resta salvato con la carta)
  if (!card(id) || !card(id).ims) (card(id) ? Promise.resolve() : ensureCards([id])).then(() => loadArts(id)).then(ims => { if (artOpts(id).length > 1 && el.isConnected) draw(); }).catch(() => {});
}
function deckCard(s, id) {
  const d = deckById(cur), mine = canEdit(d);
  if (!mine) return peek(id, d.rules, []);
  const acts = () => {
    const S = K.sections(deckById(cur)), n = S[s].filter(x => x === id).length, tot = copies(S, id), lim = limit(id, d.rules);
    const to = s === 'side' ? (isExtra(card(id)) ? 'extra' : 'main') : 'side';
    const list = [
      { label: '−1', run: () => { change(S2 => { S2[s].splice(S2[s].indexOf(id), 1); return `−1 ${nameOf(id)}`; }); return n > 1 ? 'stay' : ''; } },
      { label: '+1', primary: true, off: tot >= lim, run: () => { change(S2 => { S2[s].push(id); return `+1 ${nameOf(id)}`; }); return 'stay'; } },
      { label: +deckById(cur).cover === id ? '★ Copertina' : '🖼 Copertina', off: +deckById(cur).cover === id, run: () => { setCover(id); return 'stay'; } },
      { label: to === 'side' ? '→ Side' : to === 'extra' ? '→ Extra' : '→ Main', run: () => { change(S2 => { S2[s].splice(S2[s].indexOf(id), 1); S2[to].push(id); return `${nameOf(id)} → ${to === 'side' ? 'Side' : to === 'extra' ? 'Extra' : 'Main'} Deck`; }); return n > 1 ? 'stay' : ''; } }
    ];
    list.redraw = acts;
    return list;
  };
  peek(id, d.rules, acts());
}

/* ---------- ricerca: nella scheda «Carte» e quando aggiungi carte a un deck ---------- */
function searchUI(st, mount, onCard, badge) {
  const f = st.f;
  const sel = (name, label, opts, v) => `<select class="field db-sel" data-f="${name}" aria-label="${label}"><option value="">${label}</option>${opts.map(([k, t]) => `<option value="${esc(k)}"${String(v) === String(k) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const lv = Array.from({ length: f.mtype === 'link' ? 6 : 13 }, (_, i) => [f.mtype === 'link' ? i + 1 : i, f.mtype === 'link' ? 'Link ' + (i + 1) : (f.mtype === 'xyz' ? 'Rango ' : 'Livello ') + i]);
  mount.innerHTML = `<div class="db-search">
    <input class="field" type="search" data-q placeholder="Cerca per nome (italiano o inglese)…" value="${esc(st.q)}" enterkeyhint="search" autocapitalize="off" spellcheck="false">
    <div class="db-filters">
      ${sel('cat', 'Tutte le carte', [['monster', 'Mostri'], ['spell', 'Magie'], ['trap', 'Trappole']], f.cat)}
      ${f.cat === 'spell' ? sel('stype', 'Ogni Magia', SPELL_IT, f.stype) : f.cat === 'trap' ? sel('stype', 'Ogni Trappola', TRAP_IT, f.stype) : f.cat === 'monster' ? `
        ${sel('mtype', 'Ogni mostro', MON_TYPE_IT, f.mtype)}${sel('attr', 'Attributo', ATTR_IT, f.attr)}${sel('race', 'Tipo', RACE_IT, f.race)}
        ${sel('level', f.mtype === 'link' ? 'Link' : 'Livello', lv, f.level)}${sel('atk', 'ATK', [500, 1000, 1500, 2000, 2500, 3000].map(v => [v, 'ATK ≥ ' + v]), f.atk)}` : ''}
      ${st.fixedRules ? '' : sel('rules', 'Formato', [['modern', 'Modern'], ['edison', 'Edison (2010)']], st.rules).replace('<option value="">Formato</option>', '')}
    </div>
    <p class="small muted db-hint">${st.hint || ''}</p>
    <div class="db-results"></div></div>`;
  const res = mount.querySelector('.db-results');
  const show = () => {
    if (st.err) { res.innerHTML = `<p class="small err">${esc(st.err)}</p>`; return; }
    if (!st.ids.length) { res.innerHTML = st.busy ? `<p class="small muted ldline">${LOADING}Cerco…</p>` : st.q || active(st.f) ? '<p class="small muted">Nessuna carta trovata.</p>' : '<p class="small muted">Scrivi un nome o scegli un filtro.</p>'; return; }
    res.innerHTML = `<div class="db-grid big">${st.ids.map(id => `<button class="dcard" data-c="${id}"><img src="${thumb(id)}" alt="${esc(nameOf(id))}" loading="lazy">${banBadge(id, st.rules)}${badge ? badge(id) : ''}<span>${esc(nameOf(id))}</span></button>`).join('')}</div>
      ${st.more ? `<div class="row"><button class="btn" data-more>${st.busy ? LOADING + 'Carico…' : 'Altre carte'}</button></div>` : ''}`;
  };
  const run = async (more = false) => {
    const token = (st.token = (st.token || 0) + 1);
    st.busy = true; st.err = ''; if (!more) st.ids = []; show();
    try {
      const ids = await search(st.q, st.f, st.rules, more ? st.ids.length : 0);
      if (token !== st.token) return;
      st.ids = more ? [...new Set([...st.ids, ...ids])] : ids; st.more = ids.length >= PAGE;
    } catch (e) { if (token === st.token) st.err = e.message; }
    if (token === st.token) { st.busy = false; show(); }
  };
  let t = 0;
  mount.querySelector('[data-q]').oninput = e => { st.q = e.target.value; clearTimeout(t); t = setTimeout(run, 450); };
  mount.querySelector('[data-q]').onkeydown = e => { if (e.key === 'Enter') { clearTimeout(t); e.target.blur(); run(); } };
  mount.querySelector('.db-filters').onchange = e => {
    const k = e.target.dataset.f; if (!k) return;
    if (k === 'rules') st.rules = e.target.value || 'modern';
    else { st.f[k] = e.target.value; if (k === 'cat') st.f = { cat: e.target.value }; if (k === 'mtype') st.f.level = ''; }
    st.ids = []; st.token = (st.token || 0) + 1;   // ricerca nuova: quella vecchia non scrive più
    searchUI(st, mount, onCard, badge);            // ridisegna i filtri e cerca
  };
  res.onclick = e => { const c = e.target.closest('[data-c]'); if (c) return onCard(+c.dataset.c, show); if (e.target.closest('[data-more]') && !st.busy) run(true); };
  show();
  if (!st.ids.length && (st.q || active(st.f))) run();
}
function renderCardsTab() {
  const body = $('dbbody');
  body.innerHTML = '<div id="dbsearch"></div>';
  searchState.hint = 'Tocca una carta per leggere l\'effetto e lo stato nelle banlist.';
  searchUI(searchState, $('dbsearch'), id => peek(id, searchState.rules, []));
}
const addState = {};
function addSheet(s) {
  const d = deckById(cur);
  const label = SECS.find(x => x[0] === s)[1];
  const st = addState[d.rules + s] || (addState[d.rules + s] = { q: '', f: {}, ids: [] });
  st.rules = d.rules; st.fixedRules = true;
  st.hint = d.rules === 'edison' ? 'Formato Edison: solo carte uscite fino al 2010. Tocca una carta per leggerla e aggiungerla.' : 'Tocca una carta per leggerla e aggiungerla.';
  const sh = openSheet(`<h2 class="q">Aggiungi al ${label}</h2><div id="dbadd"></div>`, { tall: true });
  const count = id => { const n = copies(K.sections(deckById(cur)), id); return n ? `<i class="db-n">×${n}</i>` : ''; };
  searchUI(st, sh.querySelector('#dbadd'), (id, show) => {
    const acts = () => {
      const n = copies(K.sections(deckById(cur)), id), lim = limit(id, d.rules);
      const list = [{ label: n ? `＋ Aggiungi (già ${n})` : '＋ Aggiungi', primary: true, off: n >= lim, run: () => { addCard(id, s); show(); return 'stay'; } }];
      list.redraw = acts;
      return list;
    };
    peek(id, d.rules, acts());
  }, count);
}

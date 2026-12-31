/* ============================================================
   CRONOLOGIA DETTAGLIATA ("cronaca")
   Dai messaggi del motore costruisce frasi chiare: chi fa cosa, con quale carta, su quali carte.
   Es.: "L'avversario attiva Dark Hole" → "Dark Hole distrugge: Sangan, Jinzo".
   Le frasi vanno in D.story (D.log resta com'era: lo usano i test e la didascalia della CPU).
   Le carte segrete dell'avversario (mano, Deck, coperte) restano "una carta" finché non diventano pubbliche.
   ============================================================ */
import * as M from '../core/motore.js';

const { L, T } = M;
/* motivi degli spostamenti (reason del motore) */
const R = { DESTROY: 0x1, RELEASE: 0x2, MATERIAL: 0x8, SUMMON: 0x10, BATTLE: 0x20, EFFECT: 0x40, COST: 0x80, RULE: 0x400,
  SPSUMMON: 0x800, DISCARD: 0x4000, FUSION: 0x40000, SYNCHRO: 0x80000, RITUAL: 0x100000, XYZ: 0x200000, LINK: 0x10000000 };
const FACEDOWN = 0xA;
const PHASES = { 2: 'Standby Phase', 4: 'Main Phase 1', 8: 'Battle Phase', 256: 'Main Phase 2', 512: 'End Phase' };

let D = null, lastSumReason = 0, lastSumFrom = 0;
/* carta che agisce DENTRO la risoluzione di un altro effetto senza fare Catena (Perfect Toon World bandisce un tuo Toon un attimo prima):
   il motore la annuncia (HINT_CARD) e poi sposta le carte. fuori = { ref, k: gruppo di spostamenti che le appartiene } */
let fuori = null;
/* materiale Xyz: il motore lo segna con overlay_sequence (la zona è quella del mostro Xyz) */
const isOvl = x => !!x && x.overlay_sequence !== undefined;

/* riferimento a una carta: {c: codice, p: proprietario}; h = nascosta per me */
// log completo (D.logAll): si vedono tutte le carte, anche quelle segrete dell'avversario
const ref = (code, p, hidden) => (hidden && !(D && D.logAll)) || !code ? { h: true, p } : { c: +code, p };
const isMe = p => p === D.me;
/* soggetto: "Tu attivi" / "L'avversario attiva" */
const subj = (p, tu, lui) => isMe(p) ? `Tu ${tu}` : `L'avversario ${lui}`;
const whoseLoc = (p, me, opp) => isMe(p) ? me : opp;

/* la carta che sta agendo: l'anello che si risolve, o quello appena attivato (per i costi) */
function source(reason, m) {
  if (!D.chainLinks) return null;
  const link = reason & R.COST ? D.chainLinks[D.chainMax] : D.solving ? D.chainLinks[D.solving] : null;
  if (m && reason & R.EFFECT && !(reason & (R.COST | R.MATERIAL | R.SUMMON | R.RULE))) {
    const k = `${m.from.location}|${m.to.location}|${reason}`;
    if (fuori && (!fuori.k || fuori.k === k)) { fuori.k = k; return fuori.ref; }
  }
  return link ? ref(link.code, link.mine ? D.me : 1 - D.me) : null;
}

/* di chi è la carta annunciata (chi la controlla sul campo) */
const suoCampo = c => [D.me, 1 - D.me].find(p => D.state && D.state[p] && [...D.state[p].s, ...D.state[p].m].some(x => x && x.code === c)) ?? D.me;

/* aggiunge una riga. gk: righe consecutive con la stessa chiave si uniscono ("distrugge: A, B, C") */
function add(cls, parts, obj, gk) {
  const st = D.story || (D.story = []);
  const last = st[st.length - 1];
  if (gk && obj && last && last.gk === gk) { last.objs.push(obj); last.n = (last.n || 1) + 1; return last; }
  const e = { cls, parts, objs: obj ? [obj] : [], gk };
  st.push(e);
  return e;
}

/* tipo di carta in breve: "Magia Rapida", "Trappola Contro", "mostro" */
function kindOf(code) {
  const ci = M.info(code);
  if (!ci) return '';
  const t = ci.data.type;
  if (t & T.SPELL) return t & 0x10000 ? 'Magia Rapida' : t & 0x20000 ? 'Magia Continua' : t & 0x40000 ? 'Magia Equipaggiamento'
    : t & 0x80000 ? 'Magia Terreno' : t & T.RITUAL ? 'Magia Rituale' : 'Magia';
  if (t & T.TRAP) return t & 0x20000 ? 'Trappola Continua' : t & 0x100000 ? 'Trappola Contro' : 'Trappola';
  return 'mostro';
}
/* "Liv. 4 · ATK 1800 / DEF 1200" */
function statsOf(code) {
  const ci = M.info(code);
  if (!ci || !(ci.data.type & T.MONSTER)) return '';
  const d = ci.data, t = d.type;
  const lv = t & T.LINK ? `LINK-${d.level}` : t & T.XYZ ? `Rango ${d.level}` : `Liv. ${d.level}`;
  return `${lv} · ATK ${d.attack}${t & T.LINK ? '' : ` / DEF ${d.defense}`}`;
}
/* la carta in campo (dalla fotografia del campo), con ATK/DEF attuali */
function onField(c) {
  const S = D.state && D.state[c.controller];
  if (!S) return null;
  return (c.location === L.MZONE ? S.m : c.location === L.SZONE ? S.s : [])[c.sequence] || null;
}
const fieldRef = c => {
  const x = onField(c);
  const hid = !isMe(c.controller) && (!x || !x.code || ((x.position & FACEDOWN) && !x.isPublic));
  return ref(x && x.code, c.controller, hid);
};

/* codice della carta in un luogo pubblico (Cimitero, bandite…), dalla fotografia del campo */
function codeAt(p, loc, seq) {
  const S = D.state && D.state[p];
  const list = S && { [L.GRAVE]: S.grave, [L.REMOVED]: S.rem, [L.EXTRA]: S.extra, [L.HAND]: S.hand }[loc];
  const x = list && list[seq];
  return x && x.code || 0;
}
/* la carta che si sposta è segreta per me? */
function hiddenMove(m) {
  if (!m.card) return true;
  const { to } = m;
  if (isMe(to.controller) && isMe(m.from.controller)) return false;
  const loc = to.location;
  if (loc === L.GRAVE || loc === L.OVERLAY) return false;
  if (loc === L.REMOVED) return !!(to.position & FACEDOWN);
  if (loc === L.MZONE || loc === L.SZONE) return !!(to.position & FACEDOWN) && !isMe(to.controller);
  // mano, Deck, Extra Deck dell'avversario: segreta (si scopre se poi viene rivelata)
  return !isMe(to.controller);
}

const LOC_FROM = { [L.DECK]: 'dal Deck', [L.HAND]: 'dalla mano', [L.GRAVE]: 'dal Cimitero', [L.REMOVED]: 'dalle carte bandite',
  [L.EXTRA]: "dall'Extra Deck", [L.MZONE]: 'dal campo', [L.SZONE]: 'dal campo', [L.OVERLAY]: 'dai materiali' };

function move(m) {
  const { from, to } = m;
  const f = isOvl(from) ? L.OVERLAY : from.location, t = isOvl(to) ? L.OVERLAY : to.location, r = m.reason || 0;
  if (f === t && t !== L.MZONE && t !== L.SZONE) return;
  if (t === L.MZONE || t === L.SZONE) {
    if (f === L.MZONE || f === L.SZONE) {
      if (from.controller !== to.controller) {
        const src = D.solving && D.chainLinks[D.solving] ? source(0) : null;
        if (src) add('', [subj(to.controller, 'prendi', 'prende'), ' il controllo di ', { objs: 1 }, ' con ', src], ref(m.card, from.controller));
        else add('dim', [{ objs: 1 }, isMe(to.controller) ? ' torna sotto il tuo controllo' : " torna sotto il controllo dell'avversario"], ref(m.card, from.controller));
      }
      return;
    }
    if (t === L.MZONE) { lastSumReason = r; lastSumFrom = f; }    // serve all'evocazione che segue (Synchro, Fusione…, da dove)
    // torna sul campo da dove era stato bandito per un momento: non è un'evocazione (se lo è, la riga si toglie: vedi 62)
    if (f === L.REMOVED && !(to.position & FACEDOWN)) return add('dim', [{ objs: 1 }, ' ', { v: ['torna', 'tornano'] }, ' sul campo (', { a: 'era stat' }, ' ', { a: 'bandit' }, ' temporaneamente)'], ref(m.card, to.controller), 'rit').tmp = m.card;
    // messa a faccia in su nella zona Magie & Trappole/Terreno da un effetto (dal Deck, dal Cimitero…): non è un'attivazione
    if (t === L.SZONE && !(to.position & FACEDOWN) && (f === L.DECK || f === L.GRAVE || f === L.EXTRA || f === L.HAND && D.solving)) {
      const src = source(R.EFFECT, m), o = ref(m.card, to.controller), da = LOC_FROM[f];
      add('', src ? [src, ' mette sul campo ', { objs: 1 }, ` ${da}`] : [subj(to.controller, 'metti', 'mette'), ' sul campo ', { objs: 1 }, ` ${da}`], o, `pz|${src ? src.c : ''}|${da}|${D.solving || 0}`);
    }
    return;                                  // evocazioni, attivazioni, carte posizionate: hanno la loro riga
  }
  if (r & 0x2000000) return;                // pescata: ha la sua riga
  const obj = ref(m.card, from.controller, hiddenMove(m));
  obj.code = m.card;                         // per scoprirla se poi viene rivelata
  const src = source(r, m);
    const gk = s => `${s}|${src ? src.c : ''}|${D.solving || 0}`;

  // Token che lascia il campo: sparisce (il motore lo sposta "da nessuna parte"); stesse righe del Cimitero, senza dire "al Cimitero"
  const gone = !t && f === L.MZONE;
  if (t === L.GRAVE || gone) {
    if (gone && !(r & (R.DESTROY | R.RELEASE | R.MATERIAL))) return add('dim', [{ objs: 1 }, ' ', { v: ['lascia', 'lasciano'] }, ' il campo', src ? [' per ', src] : '', r & R.COST && !src ? ' come costo' : ''].flat(), obj, gk('tok'));
    if (f === L.OVERLAY) {
      const x = from.location === L.MZONE ? fieldRef({ controller: from.controller, location: L.MZONE, sequence: from.sequence }) : null;
      const per = src && !(x && src.c === x.c) ? [' per ', src] : r & R.COST ? [' come costo'] : [];
      return add('', [{ objs: 1 }, ' ', { v: ['viene', 'vengono'] }, ' ', { a: 'staccat' }, ...(x ? [' da ', x] : []), ' (materiale Xyz)', ...per], obj, gk('det'));
    }
    if (r & R.DESTROY) {
      if (r & R.BATTLE) return add('loss', [{ objs: 1 }, ' ', { v: ['viene', 'vengono'] }, ' ', { a: 'distrutt' }, ' in battaglia'], obj, gk('bat'));
      if (src) return add('loss', [src, ' distrugge ', { objs: 1 }], obj, gk('des'));
      return add('loss', [{ objs: 1 }, ' ', { v: ['viene', 'vengono'] }, ' ', { a: 'distrutt' }], obj, gk('des0'));
    }
    if (r & R.RELEASE) {
      if (r & R.SUMMON) return add('', [{ objs: 1 }, ' ', { v: ['viene', 'vengono'] }, ' ', { a: 'offert' }, ' come Tributo'], obj, gk('trib'));
      return add('', [{ objs: 1 }, ' ', { v: ['viene', 'vengono'] }, ' ', { a: 'offert' }, ' come Tributo', ...(src ? [r & R.COST ? ' per ' : ' da ', src] : [])], obj, gk('rel'));
    }
    if (r & R.MATERIAL) {
      const k = r & R.SYNCHRO ? ' Synchro' : r & R.FUSION ? ' Fusione' : r & R.XYZ ? ' Xyz' : r & R.LINK ? ' Link' : r & R.RITUAL ? ' Rituale' : '';
      return add('', [{ objs: 1 }, ' ', { v: ['viene', 'vengono'] }, ' ', { a: 'usat' }, ` come materiale${k}`], obj, gk('mat'));
    }
    if (r & R.DISCARD) {
      if (r & R.COST) return add('', [{ objs: 1 }, ' ', { v: ['viene', 'vengono'] }, ' ', { a: 'scartat' }, ...costOf(src, obj)], obj, gk('dc'));
      return add('', src ? [src, ' fa scartare ', { objs: 1 }] : [{ objs: 1 }, ' ', { v: ['viene', 'vengono'] }, ' ', { a: 'scartat' }, D.phase === 512 ? ' a fine turno (massimo 6 carte in mano)' : ''], obj, gk('dis'));
    }
    if (r & R.COST) return add('', [{ objs: 1 }, ' ', { v: ['viene', 'vengono'] }, ' ', { a: 'mandat' }, ` ${f === L.DECK ? 'dal Deck ' : ''}al Cimitero`, ...costOf(src, obj)], obj, gk('cost'));
    if (src && (r & R.EFFECT)) return add('', [src, ' manda ', { objs: 1 }, ` ${f === L.DECK ? 'dal Deck ' : f === L.HAND ? 'dalla mano ' : ''}al Cimitero`], obj, gk('gy'));
    // magie normali usate, equipaggiamenti senza mostro, regole
    return add('dim', [{ objs: 1 }, ' ', { v: ['va', 'vanno'] }, ' al Cimitero'], obj, gk('gy0'));
  }
  // materiali rimessi nel Deck, banditi o ripresi in mano (Fusioni per contatto come Blue-Eyes Toon Ultimate Dragon)
  if (r & R.MATERIAL && t !== L.OVERLAY) {
    const k = r & R.SYNCHRO ? ' Synchro' : r & R.FUSION ? ' Fusione' : r & R.LINK ? ' Link' : r & R.RITUAL ? ' Rituale' : '';
    return add('', [{ objs: 1 }, ' ', { v: ['viene', 'vengono'] }, ' ', { a: 'usat' }, ` come materiale${k} (`, { a: t === L.REMOVED ? 'bandit' : t === L.HAND ? 'ripres' : 'rimess' }, `${t === L.DECK ? ' nel Deck' : t === L.EXTRA ? " nell'Extra Deck" : t === L.HAND ? ' in mano' : ''})`], obj, gk('mat' + (t === L.EXTRA ? L.DECK : t)));
  }
  if (t === L.REMOVED) {
    const how = to.position & FACEDOWN ? ' (coperta)' : '';
    if (r & R.COST) return add('', [{ objs: 1 }, ' ', { v: ['viene', 'vengono'] }, ' ', { a: 'bandit' }, ` ${LOC_FROM[f] || ''}`, ...costOf(src, obj), how], obj, gk('bc'));
    if (src) return add('', [src, ' bandisce ', { objs: 1 }, ` ${f === L.MZONE || f === L.SZONE ? '' : LOC_FROM[f] || ''}${how}`], obj, gk('ban'));
    return add('', [{ objs: 1 }, ' ', { v: ['viene', 'vengono'] }, ' ', { a: 'bandit' }, how], obj, gk('ban0'));
  }
  if (t === L.HAND) {
    const owner = to.controller;
    if (f === L.DECK) return add('', src ? [src, ' aggiunge ', { objs: 1 }, ` dal Deck alla mano${isMe(owner) ? '' : " dell'avversario"}`]
      : [subj(owner, 'aggiungi', 'aggiunge'), ' ', { objs: 1 }, ' dal Deck alla mano'], obj, gk('search'));
    if (f === L.GRAVE || f === L.REMOVED) return add('', [src ? src : subj(owner, 'riprendi', 'riprende'), src ? ' fa riprendere ' : ' ', { objs: 1 }, ` ${LOC_FROM[f]}`], obj, gk('rec'));
    return add('', src ? [src, ' fa tornare in mano ', { objs: 1 }] : [{ objs: 1 }, ' ', { v: ['torna', 'tornano'] }, ' in mano'], obj, gk('bounce'));
  }
  if (t === L.DECK || t === L.EXTRA) {
    const dove = t === L.EXTRA ? "nell'Extra Deck" : 'nel Deck';
    return add('', src ? [src, ' rimanda ', { objs: 1 }, ` ${dove}`] : [{ objs: 1 }, ' ', { v: ['torna', 'tornano'] }, ` ${dove}`], obj, gk('deck' + t));
  }
  if (t === L.OVERLAY) {
    if (r & R.MATERIAL) return add('', [{ objs: 1 }, ' ', { v: ['viene', 'vengono'] }, ' ', { a: 'usat' }, ' come materiale Xyz', f !== L.MZONE ? ` ${LOC_FROM[f] || ''}` : ''], obj, gk('xmat'));
    const x = to.location === L.MZONE ? fieldRef({ controller: to.controller, location: L.MZONE, sequence: to.sequence }) : null;
    return add('', [{ objs: 1 }, ` ${f !== L.MZONE && f !== L.SZONE ? (LOC_FROM[f] || '') + ' ' : ''}`, { v: ['diventa', 'diventano'] }, ' materiale Xyz', ...(x ? [' di ', x] : []), ...(src ? [' con ', src] : [])], obj, gk('ov'));
  }
}

function story(m, duel) {
  D = duel;
  if (m.type === 2) { if (m.hint_type === 10 && D.solving) { const l = D.chainLinks[D.solving], c = Number(m.hint); fuori = c && l && c !== l.code && M.info(c) ? { ref: ref(c, suoCampo(c)), k: '' } : null; } return; }
  if ((m.type >= 70 && m.type <= 76) || [40, 41, 53, 101, 102, 130, 131].includes(m.type)) fuori = null;   // l'annuncio serviva ad altro
  switch (m.type) {
    case 40: add('turn', [`Turno ${D.turn} · ${isMe(m.player) ? 'Tu' : 'Avversario'}`]).mine = isMe(m.player); break;
    case 41: if (PHASES[m.phase]) add('phase', [PHASES[m.phase]]); break;
    case 90: {
      const n = m.drawn.length;
      if (D.logAll && !isMe(m.player) && m.drawn.every(c => c.code)) {
        const e = add('draw', [D.turn === 0 ? "Mano iniziale dell'avversario: " : "L'avversario pesca ", { objs: 1 }]);
        e.objs = m.drawn.map(c => ref(c.code, 1 - D.me));
      } else if (isMe(m.player)) {
        const p = D.turn === 0 ? 'Mano iniziale: ' : 'Peschi ';
        const e = add('draw', [p, { objs: 1 }]);
        e.objs = m.drawn.map(c => ref(c.code, D.me));
      } else add('draw', [D.turn === 0 ? `L'avversario pesca la mano iniziale (${n} carte)` : `L'avversario pesca ${n === 1 ? '1 carta' : n + ' carte'}`]);
      break;
    }
    case 60: case 62: case 64: {
      const ul = D.story && D.story[D.story.length - 1];
      if (ul && ul.gk === 'rit' && ul.tmp === m.code) { ul.objs.pop(); if (!ul.objs.length) D.story.pop(); }   // era un'Evocazione Speciale dalle bandite
      const c = ref(m.code, m.controller), st = statsOf(m.code);
      let how, gk = null;
      if (m.type === 60) how = [subj(m.controller, 'evochi', 'evoca'), ' Normalmente ', c];
      else if (m.type === 64) how = [subj(m.controller, 'scopri', 'scopre'), ' ', c, ' (Evocazione di Scoperta)'];
      else {
        const r = lastSumReason, ty = (M.info(m.code) || { data: { type: 0 } }).data.type;
        const src = D.solving && D.chainLinks[D.solving] ? source(0) : null;
        // dall'Extra Deck senza un effetto che lo evoca: è la sua procedura (Xyz, Synchro, Link, Fusione)
        const proc = lastSumFrom === L.EXTRA && !src;
        const k = r & R.SYNCHRO || (proc && ty & T.SYNCHRO) ? 'Synchro' : r & R.FUSION || (proc && ty & T.FUSION) ? 'Fusione' : r & R.XYZ || (proc && ty & T.XYZ) ? 'Xyz'
          : r & R.LINK || (proc && ty & T.LINK) ? 'Link' : r & R.RITUAL ? 'Rituale' : 'Speciale';
        const da = k === 'Speciale' && lastSumFrom && lastSumFrom !== L.HAND ? ` ${LOC_FROM[lastSumFrom] || ''}` : k === 'Speciale' && lastSumFrom === L.HAND ? ' dalla mano' : '';
        // { objs: 1 }: più evocazioni uguali di seguito (es. i 4 Sheep Token di Scapegoat) vanno su una riga sola
        how = [subj(m.controller, 'evochi', 'evoca'), ` tramite Evocazione ${k} `, { objs: 1 }, da, ...(src && src.c !== m.code ? [' con l\'effetto di ', src] : [])];
        gk = `sum|${m.controller}|${k}|${da}|${src ? src.c : ''}|${M.nameOf(m.code)}|${m.position & 0xC}|${D.solving || 0}`;
      }
      if (m.position & 0xC) how.push(m.position & 0x8 ? ' coperto in Difesa' : ' in Difesa');
      add('sum', [...how, st ? { small: st } : ''], gk ? c : null, gk);
      lastSumReason = 0; lastSumFrom = 0;
      break;
    }
    case 54: {
      const st = m.location === L.SZONE ? 'nella zona Magie & Trappole' : 'in Difesa';
      if (isMe(m.controller) && m.code) add('dim', ['Tu posizioni coperta ', ref(m.code, D.me), ` ${st}`]);
      else if (D.logAll && m.code) add('dim', ["L'avversario posiziona coperta ", ref(m.code, 1 - D.me), ` ${st}`]);
      else add('dim', [`L'avversario posiziona una carta coperta ${st}`]);
      break;
    }
    case 53: {
      if (m.location !== L.MZONE) break;
      const was = m.prev_position, now = m.position;
      if ((was & FACEDOWN) && !(now & FACEDOWN)) add('', [ref(m.code, m.controller), ' viene scoperto', now & 0x1 ? ' in Attacco' : ' in Difesa']);
      else if (!(was & FACEDOWN) && (now & FACEDOWN)) add('', [ref(m.code, m.controller), ' viene girato coperto']);
      else if ((was & 0x3) && (now & 0xC)) add('dim', [ref(m.code, m.controller), ' passa in posizione di Difesa']);
      else if ((was & 0xC) && (now & 0x3)) add('dim', [ref(m.code, m.controller), ' passa in posizione di Attacco']);
      break;
    }
    case 70: {
      const c = ref(m.code, m.controller), k = kindOf(m.code);
      const x = (m.location === L.SZONE || m.location === L.MZONE) && onField({ controller: m.controller, location: m.location, sequence: m.sequence });
      const already = m.location === L.SZONE && x && x.code && !(x.position & FACEDOWN);   // Magia/Trappola già scoperta: si attiva un suo effetto
      const fromWhere = m.location === L.HAND ? ' dalla mano' : m.location === L.GRAVE ? ' dal Cimitero' : m.location === L.REMOVED ? ' dalle carte bandite' : '';
      const act = k === 'mostro' || already ? [subj(m.controller, "attivi l'effetto di", "attiva l'effetto di"), ' ', c, fromWhere]
        : [subj(m.controller, 'attivi', 'attiva'), ' ', c, k ? { small: `(${k})` } : ''];
      const e = add('chain', [`Catena ${m.chain_size} · `, ...act]);
      e.link = m.chain_size;
      // quale effetto: la sua parte di testo (toccando il nome si apre la carta con l'effetto evidenziato)
      c.d = `${m.description ?? ''}@${m.location}`;
      e.eff = effText(m.code, c.d);
      M.effUse(D, m.controller, m.code, c.d);   // per giocatore: il Droll dell'avversario non è il tuo
      break;
    }
    case 83: { // bersagli dell'effetto appena attivato
      if (D.solving || !D.chainMax) break;
      const st = D.story || [];
      const e = [...st].reverse().find(x => x.link === D.chainMax);
      if (!e) break;
      for (const c of m.cards || []) {
        const loc = c.location & 0x3ff;
        const r = loc === L.MZONE || loc === L.SZONE ? fieldRef({ ...c, location: loc })
          : ref(c.code || codeAt(c.controller, loc, c.sequence), c.controller, !isMe(c.controller) && (loc === L.HAND || loc === L.DECK || (loc === L.REMOVED && (c.position & FACEDOWN))));
        (e.tg || (e.tg = [])).push(r && r.h && !r.ht ? { ...r, ht: loc === L.MZONE || loc === L.SZONE ? "una carta coperta dell'avversario" : loc === L.REMOVED ? "una carta bandita coperta dell'avversario" : "una carta dell'avversario" } : r);
      }
      break;
    }
    case 72: {
      const link = D.chainLinks[m.chain_size];
      if ((D.chainMax || 0) >= 2 && link) add('dim', [`Si risolve Catena ${m.chain_size}: `, ref(link.code, link.mine ? D.me : 1 - D.me)]);
      break;
    }
    case 75: case 76: {
      const link = D.chainLinks[m.chain_size];
      if (!link) break;
      const by = D.solving && D.solving !== m.chain_size && D.chainLinks[D.solving];
      const tgt = ref(link.code, link.mine ? D.me : 1 - D.me);
      const what = m.type === 75 ? "l'attivazione di " : "l'effetto di ";
      add('neg', by ? [ref(by.code, by.mine ? D.me : 1 - D.me), ' nega ', what, tgt] : [what[0].toUpperCase() + what.slice(1), tgt, ' viene negato']);
      break;
    }
    case 110: {
      const a = fieldRef(m.card), x = onField(m.card);
      const pa = x && !(x.position & FACEDOWN) && x.attack !== undefined ? { small: `ATK ${x.attack}` } : '';
      if (m.target && m.target.location) {
        const y = onField(m.target), t = fieldRef(m.target);
        if (t.h) t.ht = 'un mostro coperto';
        const pt = y && !(y.position & FACEDOWN) ? { small: y.position & 0x1 ? `ATK ${y.attack}` : `DEF ${y.defense}` } : '';
        add('atk', [a, pa, ' attacca ', t, pt]);
      } else add('atk', [a, pa, ' attacca direttamente']);
      break;
    }
    case 91: {
      const src = fuori && !fuori.k ? fuori.ref : D.solving && D.chainLinks[D.solving] ? source(0) : null; fuori = null;
      add('loss', [subj(m.player, 'subisci', 'subisce'), ` ${m.amount} danni `, ...(src ? ["dall'effetto di ", src] : ['in battaglia']),
        { small: `LP ${D.lp[m.player]}` }]);
      break;
    }
    case 92: {
      const src = fuori && !fuori.k ? fuori.ref : D.solving && D.chainLinks[D.solving] ? source(0) : null; fuori = null;
      add('heal', [subj(m.player, 'guadagni', 'guadagna'), ` ${m.amount} LP`, ...(src ? [' grazie a ', src] : []), { small: `LP ${D.lp[m.player]}` }]);
      break;
    }
    case 100: {
      const src = source(R.COST);
      add('', [subj(m.player, 'paghi', 'paga'), ` ${m.amount} LP`, ...(src ? [' per ', src] : []), { small: `LP ${D.lp[m.player]}` }]);
      break;
    }
    case 93: if (m.card && m.target) add('', [fieldRef(m.card), ' viene equipaggiata a ', fieldRef(m.target)]); break;
    case 31: { // carte rivelate: se una carta segreta appena spostata è tra queste, ora si può scrivere il nome
      if (!isMe(m.player)) break;
      const codes = (m.cards || []).filter(c => !isMe(c.controller)).map(c => +c.code);
      if (!codes.length) break;
      const st = D.story || [];
      const left = codes.slice();
      for (let i = st.length - 1; i >= Math.max(0, st.length - 6) && left.length; i--)
        for (const o of st[i].objs) if (o.h && o.code && left.includes(+o.code)) { o.c = +o.code; delete o.h; left.splice(left.indexOf(+o.code), 1); }
      if (left.length) { const e = add('', ['Carte rivelate: ', { objs: 1 }]); e.objs = left.map(c => ref(c, 1 - D.me)); }
      break;
    }
    case 111: { // calcolo dei danni: i valori veri in quel momento (dopo i potenziamenti)
      if (!m.target || !m.target.location) break;
      const a = fieldRef(m.card), b = fieldRef(m.target), y = onField(m.target);
      const def = y && (y.position & 0xC);
      add('dim', ['⚔ Calcolo dei danni: ', a, ` (ATK ${m.card.attack})`, ' contro ', b, def ? ` (DEF ${m.target.defense})` : ` (ATK ${m.target.attack})`,
        m.card.destroyed || m.target.destroyed ? { small: '→ ' + [m.card.destroyed && 'l\'attaccante viene distrutto', m.target.destroyed && 'il bersaglio viene distrutto'].filter(Boolean).join(', ') } : '']);
      break;
    }
    case 101: case 102: {
      const x = (m.location === L.MZONE || m.location === L.SZONE) && fieldRef({ controller: m.controller, location: m.location, sequence: m.sequence });
      if (!x || !m.count) break;
      add('dim', [m.type === 101 ? `+${m.count} ` : `−${m.count} `, (m.count === 1 ? 'segnalino ' : 'segnalini ') + ((m.counter_type & 0xffff) === 1 ? 'Magia ' : ''), m.type === 101 ? 'su ' : 'da ', x]);
      break;
    }
    case 160: {   // nome dichiarato e negato (Mind Scan)
      const n = m.card_hint === 2 && Number(m.description) && D.nomi && D.nomi.get(`${m.controller}|${m.location}|${m.sequence}`);
      if (n) add('neg', [ref(n.by, m.controller), ' nega gli effetti di ', ref(n.code, -1)]);
      break;
    }
    case 130: add('', [`Lancio di una moneta: ${(m.results || []).map(r => r ? 'Testa' : 'Croce').join(', ')}`]); break;
    case 131: add('', [`Lancio di un dado: ${(m.results || []).join(', ')}`]); break;
    case 5: add('big', [m.player === D.me ? 'Hai vinto il duello!' : m.player === 1 - D.me ? 'Hai perso il duello' : 'Pareggio']); break;
    case 50: if (m.from && m.to && m.from.location && (m.to.location || m.from.location === L.MZONE)) move(m); break;   // verso "nessun luogo": un Token che sparisce
  }
}

/* testo breve dell'effetto attivato */
function effText(code, desc) {
  try {
    const h = M.effectHighlight(code, desc);
    if (!h) return '';
    if (!h.range) return h.hint || '';
    const t = h.text.slice(h.range.s, h.range.e).replace(/\s+/g, ' ').trim();
    return t.length > 160 ? t.slice(0, 158) + '…' : t;
  } catch { return ''; }
}
/* "come costo di X" (niente se il costo è la carta stessa, come Kuriboh scartato per il suo effetto) */
function costOf(src, obj) {
  if (!src) return [' come costo'];
  return src.c && src.c === obj.c ? [' come costo del suo effetto'] : [' come costo di ', src];
}
/* desinenza del participio: mostro = maschile, Magia/Trappola/carta segreta = femminile; plurale se sono più carte */
function ending(objs) {
  const masc = objs.some(o => !o.h && M.info(o.c) && (M.info(o.c).data.type & T.MONSTER));
  return objs.length > 1 ? (masc ? 'i' : 'e') : masc ? 'o' : 'a';
}

/* ---------- testo HTML di una riga ---------- */
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function cardHTML(o) {
  if (!o) return '';
  const side = isMe(o.p) ? 'mine' : 'opp';
  if (o.h) return `<i class="c ${side}">${o.ht || (isMe(o.p) ? 'una tua carta' : 'una carta')}</i>`;
  return `<b class="c ${side}" data-code="${o.c}"${o.d ? ` data-desc="${esc(o.d)}"` : ''}>${esc(M.nameOf(o.c))}</b>`;
}
function listHTML(objs) {
  // carte con lo stesso nome una dopo l'altra: "Sheep Token ×4"
  const g = [];
  for (const o of objs) {
    const last = g[g.length - 1], nm = o.h ? null : M.nameOf(o.c);
    if (last && nm && last.nm === nm && isMe(last.o.p) === isMe(o.p)) last.n++; else g.push({ o, nm, n: 1 });
  }
  const a = g.map(x => cardHTML(x.o) + (x.n > 1 ? ` <small>×${x.n}</small>` : ''));
  return a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
}
function partHTML(p, e) {
  if (p === '' || p == null) return '';
  if (typeof p === 'string') return esc(p);
  if (p.objs) return listHTML(e.objs);
  if (p.small) return ` <small>${esc(p.small)}</small>`;
  if (p.v) return p.v[e.objs.length > 1 ? 1 : 0];
  if (p.a) return p.a + ending(e.objs);
  return cardHTML(p);
}
/* chi fa la mossa di questa riga: 'mine' (tu), 'opp' (avversario) o '' (nessuno dei due: monete, dadi, carte di tutti e due).
   Vale il primo nome della frase: "Tu…", "L'avversario…" o la carta che agisce */
function whoOf(e) {
  for (const p of e.parts) {
    if (typeof p === 'string') { if (/^(Tu |Peschi )/.test(p)) return 'mine'; if (/^L'avversario /.test(p)) return 'opp'; continue; }
    if (!p) continue;
    if (p.objs) { const l = new Set(e.objs.map(o => isMe(o.p))); return l.size === 1 ? (l.has(true) ? 'mine' : 'opp') : ''; }
    if (p.p !== undefined) return isMe(p.p) ? 'mine' : 'opp';
  }
  return '';
}
const ICON = { sum: '✦', atk: '⚔', loss: '💥', heal: '💚', neg: '⛔', draw: '🂠' };
/* cronologia: un elenco unico in ordine di tempo, blu = le tue mosse, rosso = quelle dell'avversario.
   Il nome (TU / AVVERSARIO) si scrive quando cambia chi agisce; gli effetti attivati hanno un riquadro pieno col numero di Catena */
export function storyHTML(duel) {
  D = duel;
  const st = D.story || [];
  if (!st.length) return '<p class="dim">Non è ancora successo niente.</p>';
  let prima = null;
  return st.map((e, i) => {
    // fase senza niente dentro: non si scrive
    if (e.cls === 'phase' && (!st[i + 1] || st[i + 1].cls === 'phase' || st[i + 1].cls === 'turn')) return '';
    if (e.cls === 'turn') { prima = null; return `<h4 class="${e.mine ? 'mine' : 'opp'}">${esc(e.parts[0])}</h4>`; }
    if (e.cls === 'phase') { prima = null; return `<h5>${esc(e.parts[0])}</h5>`; }
    const who = e.cls === 'big' ? '' : whoOf(e), nome = who && who !== prima ? `<div class="who ${who}">${who === 'mine' ? 'Tu' : 'Avversario'}</div>` : '';
    prima = who;
    let h = e.parts.slice(e.link ? 1 : 0).map(p => partHTML(p, e)).join('');   // "Catena N · " diventa l'etichetta qui sotto
    if (e.link) h = `<span class="cat">⚡ Effetto attivato · Catena ${e.link}</span>` + h;
    else if (ICON[e.cls]) h = `<span class="ic" aria-hidden="true">${ICON[e.cls]}</span> ` + h;
    if (e.eff) h += `<span class="eff">${esc(e.eff)}</span>`;
    if (e.tg && e.tg.length) h += `<span class="tg">🎯 bersaglio: ${listHTML(e.tg)}</span>`;
    return `${nome}<p class="${[e.cls, who || 'tutti'].filter(Boolean).join(' ')}">${h}</p>`;
  }).join('');
}

export const storyHook = story;
/* testo semplice di una riga (didascalie del video) */
export function storyText(duel, e) {
  D = duel;
  if (!e) return '';
  if (e.cls === 'turn' || e.cls === 'phase') return String(e.parts[0]);
  let h = e.parts.map(p => partHTML(p, e)).join('');
  if (e.tg && e.tg.length) h += ' → ' + listHTML(e.tg);
  return h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}

/* ============================================================
   LOG COMPLETO (testo semplice) di un replay: intestazione, tutte le righe della cronologia con le carte
   segrete scoperte, fotografia del campo a inizio di ogni Main Phase, situazione finale e deck usati.
   duel = il duello ombra di M.replayLog; rep = il replay salvato; ver = versione dell'app.
   ============================================================ */
const AI_NAME = { easy: 'Facile', normal: 'Normale', hard: 'Difficile', off: 'nessuna (giocata a mano)' };
const POS = p => p & 0x8 ? 'coperto in Difesa' : p & 0x4 ? 'Difesa' : 'Attacco';
function cardLine(c, where) {
  if (!c || !c.code) return null;
  const n = M.nameOf(c.code), ci = M.info(c.code), t = ci ? ci.data.type : 0;
  const neg = c.status & 1 && !(c.position & FACEDOWN) ? ', negata' : '';
  if (where === 'm') {
    const st = t & T.LINK ? `ATK ${c.attack}` : `ATK ${c.attack}/DEF ${c.defense}`;
    const ov = c.overlayCards && c.overlayCards.length ? `, materiali: ${c.overlayCards.map(x => M.nameOf(x.code || x)).join(', ')}` : '';
    return `${n} (${POS(c.position)}, ${st}${neg}${ov})`;
  }
  if (where === 's') return `${n}${c.position & FACEDOWN ? ' (coperta)' : ''}${neg ? ' (negata)' : ''}`;
  return n;
}
function snapText(e, me) {
  const out = [];
  const who = p => p === me ? 'Tu' : 'Avversario';
  const L1 = x => x.length ? x.join(', ') : '—';
  out.push(`  ┌ ${e.end ? 'SITUAZIONE FINALE' : 'Situazione'} · LP Tu ${e.lp[me]} · Avversario ${e.lp[1 - me]}`);
  for (const p of [me, 1 - me]) {
    const S = e.st[p]; if (!S) continue;
    const mz = (S.m || []).map((c, i) => { const l = cardLine(c, 'm'); return l && (i >= 5 ? `[Extra] ${l}` : l); }).filter(Boolean);
    const sz = (S.s || []).slice(0, 5).map(c => cardLine(c, 's')).filter(Boolean);
    const fz = cardLine((S.s || [])[5], 's');
    out.push(`  │ ${who(p)} · mano (${(S.hand || []).filter(c => c && c.code).length}): ${L1((S.hand || []).map(c => cardLine(c)).filter(Boolean))}`);
    out.push(`  │ ${who(p)} · mostri: ${L1(mz)}`);
    out.push(`  │ ${who(p)} · Magie/Trappole: ${L1(sz)}${fz ? ` · Terreno: ${fz}` : ''}`);
    out.push(`  │ ${who(p)} · Cimitero (${(S.grave || []).length}): ${L1((S.grave || []).map(c => cardLine(c)).filter(Boolean))}`);
    if ((S.rem || []).length) out.push(`  │ ${who(p)} · bandite (${S.rem.length}): ${L1(S.rem.map(c => cardLine(c) + (c && c.position & FACEDOWN ? ' (coperta)' : '')).filter(Boolean))}`);
    out.push(`  │ ${who(p)} · Deck: ${S.deck} carte · Extra Deck: ${(S.extra || []).length}`);
  }
  out.push('  └');
  return out.join('\n');
}
function deckText(ids) {
  const cnt = new Map();
  for (const id of ids || []) cnt.set(+id, (cnt.get(+id) || 0) + 1);
  return [...cnt].map(([id, n]) => `${n}x ${M.nameOf(id)}`).join(', ') || '—';
}
export function logText(duel, rep, ver) {
  D = duel;
  const me = D.me, st = D.story || [];
  const when = new Date(rep.at).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const firstTurn = st.find(e => e.cls === 'turn');
  const lines = [
    'DUELIST LAB 3D · LOG COMPLETO DEL DUELLO',
    `Tu: ${rep.mine}  contro  Avversario: ${rep.opp} (${rep.cfg && rep.cfg.rete ? 'duello a due' : 'CPU ' + (AI_NAME[rep.cfg && rep.cfg.ai] || (rep.cfg && rep.cfg.ai) || '?')})`,
    `Giocato il ${when} · ${rep.cfg && rep.cfg.rules === 'modern' ? 'regole moderne' : `regole: ${rep.cfg && rep.cfg.rules || '?'}`}${rep.cfg && rep.cfg.sandbox ? ' · Modalità Sperimentale' : ''}`,
    `Inizia: ${firstTurn ? (firstTurn.mine ? 'Tu' : 'Avversario') : '?'} · Risultato: ${M.resultText(rep)} al turno ${rep.turn} · LP finali ${rep.lp[0]} – ${rep.lp[1]}`,
    `App ${ver} · scelte registrate: ${rep.history.length}`,
    "Nota: nel log si vedono tutte le carte, anche quelle segrete dell'avversario (mano, coperte, pescate).",
    ''
  ];
  let lastSnap = '';
  for (let i = 0; i < st.length; i++) {
    const e = st[i];
    if (e.cls === 'turn') { lines.push('', `════════ ${e.parts[0]} ════════`); continue; }
    if (e.cls === 'phase') {
      // fase senza niente dentro: non si scrive
      if (!st[i + 1] || st[i + 1].cls === 'phase' || st[i + 1].cls === 'turn') continue;
      lines.push(`── ${e.parts[0]} ──`); continue;
    }
    if (e.cls === 'state') {
      // fotografia uguale alla precedente (fase in cui non è successo niente): non si ripete
      const t = snapText(e, me), body = t.split('\n').slice(1).join('\n');
      if (!e.end && body === lastSnap) continue;
      lastSnap = body; lines.push(t); continue;
    }
    let t = storyText(D, e);
    if (e.eff) t += `\n      ⚡ effetto: ${e.eff}`;
    lines.push(`  • ${t}`);
  }
  const deck = (x, who) => x ? [`${who} · Deck: ${deckText(x.cards)}`] : [];
  lines.push('', '════════ DECK USATI ════════', ...deck(rep.cfg && rep.cfg.mine, `Tu (${rep.mine})`), '', ...deck(rep.cfg && rep.cfg.opp, `Avversario (${rep.opp})`));
  return lines.join('\n');
}

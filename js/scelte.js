/* ============================================================
   Duelist Lab 3D · SCELTE DEL GIOCATORE
   Le finestre e i pulsanti con cui rispondi al motore, come in Duelist Lab:
   sì/no, effetti, catena, posizione, carte da scegliere, Tipi/Attributi, nomi di carte;
   scheda della carta toccata (con le azioni possibili), contenuto delle pile, barra delle fasi.
   Le scelte sul campo (bersagli e zone) si toccano direttamente sul tavolo 3D.
   ============================================================ */
import * as M from '../core/motore.js';
import { diversaHTML, diversaTag, testoDuello } from './formati.js';

const L = M.L, T = M.T;
const $ = id => document.getElementById(id);
/* piccola animazione di attesa: tre cartine che si girano una dopo l'altra (colori del tema) */
export const LOADING = '<span class="ldmini" aria-hidden="true"><i></i><i></i><i></i></span>';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const keyOf = (p, loc, seq) => `${p}|${loc}|${seq}`;
let refresh = () => {};
export function onRefresh(fn) { refresh = fn; }

/* ---------- foglio che sale dal basso ---------- */
let sheetOnClose = null, chiusura = 0;
let apertura = 0;   // una finestra chiusa nell'istante in cui si apre non deve riaprirsi da sola
export function openSheet(html, opts = {}) {
  const n = ++apertura;
  const s = $('sheet'), b = $('backdrop');
  clearTimeout(chiusura);   // la finestra di prima si stava chiudendo: il suo timer non deve cancellare questa (il duello restava senza scelta)
  s.className = 'sheet' + (opts.tall ? ' tall' : '');
  s.innerHTML = `<div class="sheet-head"><span class="grab"></span><button class="sheet-x" aria-label="${opts.onClose ? 'Riduci e guarda il campo' : 'Chiudi'}">${opts.onClose ? '▾' : '✕'}</button></div><div class="sheet-body">${html}</div>`;
  s.hidden = false; b.hidden = false;
  sheetOnClose = opts.onClose || null;
  s.querySelector('.sheet-x').onclick = closeSheet;
  requestAnimationFrame(() => requestAnimationFrame(() => { if (n !== apertura) return; s.classList.add('open'); b.classList.add('open'); }));
  return s;
}
export function closeSheet() {
  const s = $('sheet'), b = $('backdrop');
  if (s.hidden) return;
  apertura++;
  s.classList.remove('open'); b.classList.remove('open');
  const cb = sheetOnClose; sheetOnClose = null;
  clearTimeout(chiusura);
  chiusura = setTimeout(() => { if (!s.classList.contains('open')) { s.hidden = true; b.hidden = true; s.innerHTML = ''; } }, 220);
  if (cb) cb();
}
export function dismissSheet() { sheetOnClose = null; closeSheet(); closeQuick(); closePeek(); }

/* ---------- menu al tocco: azioni della carta vicino alla carta stessa ----------
   Se la carta ha azioni (evoca, attiva, attacca…) compare un piccolo menu accanto, con «Dettagli» per il testo.
   Senza azioni si apre direttamente la scheda con il testo. */
let quickSrc = null;
export function closeQuick() {
  const q = $('qmenu');
  if (q && !q.hidden) { q.hidden = true; q.innerHTML = ''; }
  if (quickSrc) { quickSrc.classList.remove('sel'); quickSrc = null; }
}
export function tapCard(k, anchor, srcEl) {
  const D = M.getDuel();
  if (!D || !D.state) return;
  const acts = M.actionMap().get(k) || [];
  // carta sul campo: si apre subito grande, con le azioni sotto; in mano resta il menu piccolo («Dettagli» la apre grande)
  if (!acts.length || [L.MZONE, L.SZONE].includes(+k.split('|')[1])) return openCard(k);
  const q = $('qmenu');
  if (quickSrc === srcEl && srcEl && !q.hidden) return closeQuick();     // secondo tocco sulla stessa carta: chiude
  closeQuick();
  const { c } = M.cardAt(k);
  q.innerHTML = `<div class="qname">${esc(M.nameOf(c.code))}</div>${acts.map((a, i) => `<button class="btn ${a.cat === 'eff' ? 'primary' : a.cat === 'atk' ? 'red' : a.cat === 'sum' ? 'blue' : ''}" data-a="${i}">${esc(a.label)}</button>`).join('')}<button class="btn ghost" data-info>ℹ Dettagli</button>`;
  q.hidden = false;
  if (srcEl) { quickSrc = srcEl; srcEl.classList.add('sel'); }
  // sopra la carta, dentro lo schermo
  const st = $('stage').getBoundingClientRect(), w = q.offsetWidth, h = q.offsetHeight;
  const x = Math.max(8, Math.min(st.width - w - 8, anchor.x - w / 2));
  let y = anchor.y - h - 12;
  if (y < 70) y = Math.min(st.height - h - 8, anchor.y + 16);
  q.style.left = x + 'px'; q.style.top = y + 'px';
  q.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => { closeQuick(); M.answer(acts[+b.dataset.a].resp); }; });
  q.querySelector('[data-info]').onclick = () => { closeQuick(); openCard(k); };
}
document.addEventListener('pointerdown', e => {
  const q = $('qmenu');
  if (!q || q.hidden || q.contains(e.target) || (quickSrc && quickSrc.contains(e.target))) return;
  closeQuick();
}, true);

export function toast(t) {
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = t;
  $('toasts').appendChild(el);
  setTimeout(() => el.classList.add('out'), 2600);
  setTimeout(() => el.remove(), 3000);
}

/* ---------- testo della carta ---------- */
/* l'effetto attivato da evidenziare: quello indicato (anello della catena, cronologia), altrimenti l'anello in catena
   di questa carta, altrimenti l'ultimo effetto che ha attivato in questo turno */
function activeEff(code, k, desc) {
  const D = M.getDuel();
  if (desc !== undefined && desc !== '') return { desc, label: 'Effetto attivato' };
  if (!D) return null;
  const links = Object.values(D.chainLinks || {}).filter(l => l && l.n <= (D.chainMax || 0) && l.code === code && (!k || l.key === k));
  if (links.length) { const l = links[links.length - 1]; return { desc: l.desc, label: `Effetto attivato · Catena ${l.n}` }; }
  // effetti usati che in questo turno non si possono più riattivare (limite «once per turn» & co.): quelli in giallo.
  // k = "giocatore|zona|posto"; senza k (cronologia) si guarda chi l'ha usato per primo
  const pl = k ? [+k.split('|')[0]] : [0, 1];
  for (const p of pl) { const ds = M.effSpent(p, code); if (ds.length) return { desc: ds[ds.length - 1], descs: ds, label: ds.length > 1 ? `${ds.length} effetti già usati: non si possono riattivare in questo turno` : 'Effetto già usato: non si può riattivare in questo turno' }; }
  return null;
}
/* testo della carta con la parte dell'effetto attivato colorata */
function descHTML(code, ci, eff) {
  const br = t => esc(t).replace(/\n/g, '<br>'), te = testoDuello(code, regoleDi(code), eff);
  if (te) return br(te);
  if (!eff) return br(ci.desc);
  // uno o più effetti usati: ogni parte in giallo (in ordine nel testo, senza sovrapposizioni)
  const rs = [];
  for (const d of eff.descs || [eff.desc]) { try { const h = M.effectHighlight(code, d); if (h && h.range) rs.push(h.range); } catch {} }
  if (!rs.length) return br(ci.desc);
  const t = ci.desc; rs.sort((a, b) => a.s - b.s);
  let out = '', at = 0;
  for (const { s, e } of rs) { if (s < at) continue; out += br(t.slice(at, s)) + `<mark class="effon">${br(t.slice(s, e))}</mark>`; at = e; }
  return out + br(t.slice(at));
}
/* formato in uso per questa carta: in Edison una carta con la versione originale che resta quella di oggi viene da un replay vecchio */
const regoleDi = code => { const D = M.getDuel(), r = D && D.cfg && D.cfg.rules; return !r ? '' : r === 'edison' && M.ED_VERSIONI[code] ? 'modern' : r === 'edison' ? 'edison' : 'modern'; };
/* materiali Xyz attaccati: miniature che si toccano per leggerle */
function matsHTML(c) {
  const ov = c && c.overlayCards;
  if (!ov || !ov.length) return '';
  return `<div class="xmats"><h3>Materiali Xyz · ${ov.length}</h3><div class="xm-list">${ov.map(code => `<button class="xm" data-code="${code}"><img src="${M.imgS(code)}" alt="" loading="lazy"><span>${esc(M.nameOf(code))}</span></button>`).join('')}</div></div>`;
}
function infoHTML(code, c, where, eff) {
  const ci = M.info(code);
  if (!ci) return '<p class="muted">Carta coperta.</p>';
  const t = ci.data.type;
  let stats = '';
  if (t & T.MONSTER) {
    const lvl = t & T.LINK ? `LINK-${ci.data.level}` : t & T.XYZ ? `Rango ${ci.data.level}` : `Livello ${ci.data.level}`;
    stats = `<div class="stats">${lvl} · ${M.statLine(c, ci, t)}</div>`;
  }
  return `<div class="cinfo"><img src="${M.imgL(code)}" alt="" onerror="this.src='${M.imgS(code)}'">
    <div><h2>${esc(M.nameOf(code))}</h2>${diversaTag(code)}${stats}${where ? `<div class="where">${esc(where)}</div>` : ''}${eff && eff.desc !== undefined ? `<div class="effon-tag">⚡ ${esc(eff.label)}</div>` : ''}<p class="desc">${descHTML(code, ci, eff)}</p>${diversaHTML(code, regoleDi(code))}${matsHTML(c)}</div></div>`;
}

/* carta intera in grande. ATK e DEF attuali sotto l'immagine (verde = aumentato, rosso = diminuito); se sono cambiati una
   striscia li scrive anche sulla carta, e «Mostra originale» toglie tutto e fa vedere la carta com'è stampata */
const nomeTag = code => { const by = M.nomeNegato(code); return by ? `<div class="negtag">❄ Effetti negati da ${esc(M.nameOf(by))}</div>` : ''; };
function zoomHTML(code, c, where, eff) {
  const ci = M.info(code);
  if (!ci) return '<p class="muted">Carta coperta.</p>';
  const t = ci.data.type;
  let strip = '', nums = '', lvl = '', btn = '';
  if ((t & T.MONSTER) || (c && c.attack > 0)) {
    const v = M.statVals(c, ci), link = t & T.LINK, mod = v.atk !== v.atk0 || (!link && v.def !== v.def0);
    const one = (l, n, n0) => `<span>${l} <b class="znow ${M.statDir(n, n0)}">${n}</b><b class="zold">${n0}</b></span>`;
    const both = one('ATK', v.atk, v.atk0) + (link ? '' : one('DEF', v.def, v.def0));
    if (t & T.MONSTER) lvl = `<div class="stats">${link ? 'LINK-' : t & T.XYZ ? 'Rango ' : 'Livello '}${ci.data.level}</div>`;
    nums = `<div class="znum">${both}</div>`;
    if (mod) { strip = `<div class="zstrip" aria-hidden="true">${both}</div>`; btn = '<button class="btn zorig" aria-pressed="false">Mostra originale</button>'; }
  }
  return `${diversaTag(code)}<div class="zcard"><div class="zimg"><img src="${M.imgL(code)}" alt="${esc(ci.name)}" onerror="this.onerror=null;this.src='${M.imgS(code)}'">${strip}</div>
    <div class="ztxt"><h2>${esc(M.nameOf(code))}</h2>${nomeTag(code)}${nums}${btn}${lvl}${where ? `<div class="where">${esc(where)}</div>` : ''}${eff && eff.desc !== undefined ? `<div class="effon-tag">⚡ ${esc(eff.label)}</div>` : ''}<p class="desc">${descHTML(code, ci, eff)}</p>${diversaHTML(code, regoleDi(code))}${matsHTML(c)}</div></div>`;
}

/* ---------- carta toccata: scheda con le azioni ---------- */
export function openCard(k) {
  const D = M.getDuel();
  if (!D || !D.state) return;
  const { p, loc, c } = M.cardAt(k);
  if (!M.exists(c)) { const lock = M.zoneLock(p, loc, +k.split('|')[2]); if (lock) toast(lock); return; }
  const acts = M.actionMap().get(k) || [];
  // modalità Sperimentale con "👁 Carte CPU" acceso: mano e carte coperte della CPU si possono leggere
  const peekOpp = c.code && (D.watch || (D.cfg && D.cfg.sandbox)) && document.querySelector('#oppeye input')?.checked;
  if (p !== D.me && !c.isPublic && !peekOpp && ((c.position & 0xA) || loc === L.HAND || !c.code) && !acts.length) return toast('Carta coperta: non puoi vederla');
  const where = (M.LOC_NAME[loc] || '') + (p !== D.me ? ' (avversario)' : '') + ((loc === L.MZONE || loc === L.SZONE) && (c.position & 0xA) ? ' · coperta' : '');
  showCard(c.code, c, where, acts, activeEff(c.code, k));
}
/* scheda di una carta dal solo codice (cronologia) */
export function showCode(code, desc) { if (M.info(code)) showCard(code, null, '', [], activeEff(code, null, desc)); }
function showCard(code, c, where, acts, eff) {
  const s = openSheet(`${zoomHTML(code, c, where, eff)}
    ${acts && acts.length ? `<div class="acts">${acts.map((a, i) => `<button class="btn ${a.cat === 'eff' ? 'primary' : a.cat === 'atk' ? 'red' : a.cat === 'sum' ? 'blue' : ''}" data-a="${i}">${esc(a.label)}</button>`).join('')}</div>` : ''}`, { tall: true });
  s.classList.add('zoom');
  const zb = s.querySelector('.zorig');
  if (zb) zb.onclick = () => { const on = s.querySelector('.zcard').classList.toggle('orig'); zb.textContent = on ? 'Mostra valori attuali' : 'Mostra originale'; zb.setAttribute('aria-pressed', on); };
  s.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => M.answer(acts[+b.dataset.a].resp); });
  s.querySelectorAll('.xm[data-code]').forEach(b => { b.onclick = () => showCode(+b.dataset.code); });
}

/* ---------- pile: Cimitero, Bandite, Extra Deck ---------- */
export function openPile(pk) {
  const D = M.getDuel();
  if (!D || !D.state) return;
  const [p, loc] = pk.split('|').map(Number);
  const S = D.state[p];
  if (loc === L.DECK) return toast(`${p === D.me ? 'Il tuo Deck' : "Deck dell'avversario"}: ${S.deck} carte`);
  if (loc === L.EXTRA && p !== D.me) return toast(`Extra Deck dell'avversario: ${S.extra.length} carte`);
  const list = loc === L.GRAVE ? S.grave : loc === L.REMOVED ? S.rem : S.extra;
  const acts = M.actionMap();
  const title = { [L.GRAVE]: 'Cimitero', [L.REMOVED]: 'Carte bandite', [L.EXTRA]: 'Extra Deck' }[loc] + (p !== D.me ? " dell'avversario" : '');
  if (!list.length) return toast(`${title}: vuoto`);
  const items = list.map((c, i) => ({ c, i, k: keyOf(p, loc, i) })).reverse();
  const s = openSheet(`<h2>${esc(title)} · ${list.length}</h2><div class="grid">${items.map(({ c, k }) => {
    const hidden = !c.code || (p !== D.me && (c.position & 0xA) && !c.isPublic);
    const a = acts.get(k);
    return `<button class="tile${a ? ' ' + (M.glowOf(a) || 'g-any') : ''}${!hidden && M.nomeNegato(c.code) ? ' negnome' : ''}" data-k="${k}">${hidden ? `<span class="back ${p === D.me ? 'mia' : 'opp'}"></span>` : `<img src="${M.imgS(c.code)}" alt="" loading="lazy">`}<span>${esc(hidden ? 'Carta coperta' : M.nameOf(c.code) + (loc === L.REMOVED && (c.position & 0xA) ? ' (coperta)' : ''))}</span></button>`;
  }).join('')}</div>`, { tall: true });
  s.querySelectorAll('[data-k]').forEach(b => {
    b.onclick = () => {
      const { c } = M.cardAt(b.dataset.k);
      if (!c || !c.code) return;
      showCard(c.code, c, title, acts.get(b.dataset.k) || [], activeEff(c.code, b.dataset.k));
    };
  });
}

/* ---------- bersagli e zone sul tavolo ---------- */
export function onTarget(k) {
  const D = M.getDuel(), req = D.req, i = M.targetSet().get(k);
  if (i === undefined) return false;
  if (req.type === 26) { M.answer({ type: 7, index: i }); return true; }
  if (D.tsel.has(i)) D.tsel.delete(i);
  else {
    if (D.tsel.size >= req.max) { if (req.max === 1) D.tsel.clear(); else return true; }
    D.tsel.add(i);
  }
  if (req.min === req.max && D.tsel.size === req.max && (req.max === 1 || req.selects.length === req.max)) { M.targetDone(); return true; }
  refresh();
  return true;
}
export function onPlace(k) {
  const D = M.getDuel(), z = M.placeSet().get(k);
  if (!z) return false;
  const i = D.picks.findIndex(x => keyOf(x.player, x.location, x.sequence) === k);
  if (i >= 0) D.picks.splice(i, 1); else D.picks.push(z);
  if (D.picks.length >= D.req.count) { M.answer({ type: D.req.type === 18 ? 10 : 9, places: D.picks }); return true; }
  refresh();
  return true;
}

/* ---------- barra in basso: fasi, suggerimenti, scelte in sospeso ---------- */
export function bar(busy) {
  const D = M.getDuel(), el = $('bar');
  if (!D || !el) return;
  const r = D.req && (D.req.player === D.me || D.askOpp === D.req) ? D.req : null;   // Sperimentale: anche le scelte dell'avversario
  let html = '';
  if (D.over) html = '';
  else if (busy || !r) html = `<span class="hint">${LOADING}${D.tp === D.me ? '' : "Turno dell'avversario…"}</span>`;
  else if (D.mode === 'target') {
    const n = M.targetPicked().size, multi = r.type === 15 && !(r.min === 1 && r.max === 1);
    const okAll = r.type === 15 && n >= Math.max(1, r.min) && n <= r.max;
    html = `<span class="hint">🎯 ${esc(D.hint || 'Tocca la carta sul campo')}${multi ? ` (${n}/${r.max})` : r.type === 26 && n ? ` · ✓ ${n} ${n === 1 ? 'scelta' : 'scelte'}` : ''}</span>
      <button class="btn" data-do="tlist">Lista</button>${(r.type === 15 || r.type === 26) && r.can_cancel ? '<button class="btn" data-do="tcancel">Annulla</button>' : ''}${r.type === 26 && r.can_finish ? '<button class="btn primary" data-do="tfinish">Fine</button>' : ''}${multi ? `<button class="btn primary" data-do="tok"${okAll ? '' : ' disabled'}>Conferma</button>` : ''}`;
  } else if (D.mode === 'place') html = `<span class="hint">${esc(D.hint || 'Scegli una zona')} (${D.picks.length}/${r.count})</span><button class="btn" data-do="autoplace">Automatico</button>`;
  else if (r.type === 11 || r.type === 10) {
    const can = [];
    if (r.type === 11 && r.to_bp) can.push(['bp', 'Battle Phase', 'red']);
    if (r.type === 10 && r.to_m2) can.push(['m2', 'Main Phase 2', '']);
    if (r.to_ep) can.push(['ep', 'Fine turno', '']);
    html = `${r.type === 10 ? '<span class="hint">Tocca un tuo mostro per attaccare</span>' : ''}${can.map(([d, l, c]) => `<button class="btn ${c}" data-do="${d}">${l}</button>`).join('')}`;
  } else if (D.minimized) html = `<button class="btn primary" data-do="reopen">▲ Riprendi la scelta</button><span class="hint">${esc(D.hint || '')}</span>`;
  el.innerHTML = html;
  el.querySelectorAll('[data-do]').forEach(b => { b.onclick = () => barAction(b.dataset.do); });
}
function barAction(what) {
  const D = M.getDuel(), r = D && D.req;
  if (!r) return;
  if (D.mode === 'target') {
    if (what === 'tlist') { D.forceList = true; ask(r); D.forceList = false; return; }
    if (what === 'tok') return M.targetDone();
    if (what === 'tcancel') return M.answer(r.type === 15 ? { type: 5, indicies: null } : { type: 7, index: null });
    if (what === 'tfinish') return M.answer({ type: 7, index: null });
  }
  switch (what) {
    case 'bp': return M.answer({ type: 1, action: 6, index: null });
    case 'ep': return r.type === 10 ? M.answer({ type: 0, action: 3, index: null }) : M.answer({ type: 1, action: 7, index: null });
    case 'm2': return M.answer({ type: 0, action: 2, index: null });
    case 'autoplace': return M.answer({ type: r.type === 18 ? 10 : 9, places: M.freePlaces(r) });
    case 'reopen': D.minimized = false; refresh(); return ask(r);
  }
}

/* la scelta che tocca a te non si vede da nessuna parte (finestra sparita): true = va riproposta */
export function sceltaPersa() {
  const D = M.getDuel(), r = D && D.req;
  if (!r || D.over || D.watch || D.minimized || D.mode || r.type === 10 || r.type === 11) return false;
  return (r.player === D.me || D.askOpp === r) && $('sheet').hidden && !document.getElementById('peek');
}

/* ---------- domande del motore (come askInner di Duelist Lab) ---------- */
export function ask(req) {
  askInner(req);
  // Modalità Sperimentale, "Decido io per l'avversario": si vede che la scelta è sua
  const D = M.getDuel(), sh = $('sheet');
  if (D && D.askOpp === req && !sh.hidden && !sh.querySelector('.ask-opp')) {
    const body = sh.querySelector('.sheet-body');
    if (body) body.insertAdjacentHTML('afterbegin', '<div class="ask-opp">🎭 Decidi per l\'avversario</div>');
  }
}
function askInner(req) {
  const D = M.getDuel();
  if (!D || D.req !== req) return;
  const t = req.type;
  const onClose = () => { if (D.req === req) { D.minimized = true; refresh(); } };
  const hint = D.hint;
  D.minimized = false;
  if (t === 11 || t === 10) { refresh(); return; }            // scelte sul tavolo
  if (t === 18 || t === 24) { D.mode = 'place'; D.picks = []; refresh(); return; }
  if (t === 12 || t === 13) {
    const text = t === 12 ? (M.descText(req.description, req.code, req.location) || `Usare l'effetto di «${M.nameOf(req.code)}»?`) : M.descText(req.description) || 'Confermi?';
    const s = openSheet(`${t === 12 ? infoHTML(req.code) : ''}<h2 class="q">${esc(text)}</h2>
      <div class="row"><button class="btn" data-yn="0">No</button><button class="btn primary" data-yn="1">Sì</button></div>`, { tall: t === 12, onClose });
    s.querySelectorAll('[data-yn]').forEach(b => { b.onclick = () => M.answer({ type: t === 12 ? 2 : 3, yes: b.dataset.yn === '1' }); });
    return;
  }
  if (t === 14 || t === 143) {
    const opts = t === 14 ? req.options.map(o => M.descText(o) || 'Opzione') : req.options.map(o => String(o));
    const s = openSheet(`<h2>${esc(hint || (t === 14 ? 'Scegli un effetto' : 'Scegli un numero'))}</h2>
      <div class="list">${opts.map((o, i) => `<button class="btn" data-o="${i}">${esc(o)}</button>`).join('')}</div>`, { onClose });
    s.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => M.answer(t === 14 ? { type: 4, index: +b.dataset.o } : { type: 19, value: +b.dataset.o }); });
    return;
  }
  if (t === 16) {
    const links = [];
    if (D.chainBy !== null && D.chainBy !== undefined) for (let n = D.chainMax || 0; n >= 1; n--) if (D.chainLinks[n]) links.push(D.chainLinks[n]);
    const title = req.forced ? 'Scegli quale effetto attivare' : links.length ? 'Vuoi attivare qualcosa in catena?'
      : D.prioAsk ? 'Hai la priorità: vuoi attivare subito un effetto?' : 'Vuoi attivare qualcosa?';
    const s = openSheet(`${links.length ? `<div class="links"><small>In catena</small>${links.map(l => `
      <div class="lk${l.mine ? ' mine' : ''}"><i>${l.n}</i><img src="${M.imgS(l.code)}" alt=""><span><b>${esc(M.nameOf(l.code))}</b><small>${l.mine ? 'Tu' : 'Avversario'}${l.targets && l.targets.length ? ' · bersaglio: ' + esc(l.targets.join(', ')) : ''}</small></span></div>`).join('')}</div>` : ''}
      <h2>${title}</h2>
      <div class="list">${req.selects.map((c, i) => `<button class="opt" data-o="${i}"><img src="${M.imgS(c.code)}" alt=""><span><b>${esc(M.nameOf(c.code))}</b><small>${esc(M.descText(c.description, c.code))}</small></span></button>`).join('')}</div>
      ${req.forced ? '' : '<div class="row"><button class="btn orange" data-no>No, continua</button></div>'}`, { onClose });
    s.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => M.answer({ type: 8, index: +b.dataset.o }); });
    const no = s.querySelector('[data-no]');
    if (no) no.onclick = () => M.answer({ type: 8, index: null });
    return;
  }
  if (t === 19) {
    const P = [[1, 'Attacco scoperto'], [4, 'Difesa scoperta'], [2, 'Attacco coperto'], [8, 'Difesa coperta']].filter(([p]) => req.positions & p);
    const s = openSheet(`${infoHTML(req.code)}<h2 class="q">In che posizione?</h2>
      <div class="list">${P.map(([p, l]) => `<button class="btn" data-o="${p}">${l}</button>`).join('')}</div>`, { tall: true, onClose });
    s.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => M.answer({ type: 11, position: +b.dataset.o }); });
    return;
  }
  if ((t === 15 || t === 26) && !D.forceList && M.fieldPickable(req)) { D.mode = 'target'; D.tsel = new Set(); refresh(); return; }
  if (t === 15 || t === 20 || t === 23) return askCards(req, onClose);
  if (t === 26) return askUnselect(req, onClose);
  if (t === 140 || t === 141) return askBits(req, onClose);
  if (t === 142) return askAnnounce(req, onClose);
  const auto = M.bot(req);        // tipo non gestito: risposta automatica
  if (auto) M.answer(auto);
}

/* ---------- scelta di carte: tocchi una carta e ne rileggi l'effetto prima di sceglierla ----------
   La scheda si apre sopra la finestra di scelta: «Scegli» (o «Togli») la prende, ✕ chiude e torni all'elenco */
function peek(c, on, onPick) {
  closePeek();
  const D = M.getDuel();
  const where = (M.LOC_NAME[c.location] || '') + (c.controller !== D.me ? ' (avversario)' : '');
  const el = document.createElement('div');
  el.id = 'peek';
  el.innerHTML = `<div class="sheet tall open peekbox" role="dialog" aria-label="Effetto della carta">
    <div class="sheet-head"><span class="grab"></span><button class="sheet-x" aria-label="Chiudi">✕</button></div>
    <div class="sheet-body">${infoHTML(c.code, null, where)}</div>
    <div class="row peek-acts"><button class="btn" data-x>Chiudi</button><button class="btn primary" data-pick>${on ? 'Togli' : 'Scegli questa'}</button></div></div>`;
  document.body.appendChild(el);
  el.querySelector('.sheet-x').onclick = closePeek;
  el.querySelector('[data-x]').onclick = closePeek;
  el.onclick = e => { if (e.target === el) closePeek(); };
  el.querySelector('[data-pick]').onclick = () => { closePeek(); onPick(); };
}
/* rileggere una carta senza chiudere la finestra sotto (es. Modalità Sperimentale): scheda sopra, «Chiudi» torna dov'eri.
   acts: tasti in più, es. [{ label: 'Togli', fn }] */
export function readCard(code, acts = []) {
  if (!M.info(code)) return;
  closePeek();
  const el = document.createElement('div');
  el.id = 'peek';
  el.innerHTML = `<div class="sheet tall open peekbox" role="dialog" aria-label="Carta">
    <div class="sheet-head"><span class="grab"></span><button class="sheet-x" aria-label="Chiudi">✕</button></div>
    <div class="sheet-body">${infoHTML(code, null, '')}</div>
    <div class="row peek-acts"><button class="btn" data-x>Chiudi</button>${acts.map((a, i) => `<button class="btn${a.primary ? ' primary' : ''}" data-k="${i}">${esc(a.label)}</button>`).join('')}</div></div>`;
  document.body.appendChild(el);
  el.querySelector('.sheet-x').onclick = closePeek;
  el.querySelector('[data-x]').onclick = closePeek;
  el.onclick = e => { if (e.target === el) closePeek(); };
  el.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { closePeek(); acts[+b.dataset.k].fn(); }; });
}
export function closePeek() { const el = document.getElementById('peek'); if (el) el.remove(); }
/* una carta nascosta (coperta dell'avversario) non ha testo da leggere: si sceglie subito */
const canPeek = (c, b) => c && c.code && M.info(c.code) && !b.querySelector('.back');

function tileHTML(c, i, on) {
  const D = M.getDuel();
  const facedown = !D.askOpp && c.controller !== D.me && ((c.position & 0xA) || [L.DECK, L.HAND, L.EXTRA].includes(c.location));
  const where = (M.LOC_NAME[c.location] || '') + (c.controller !== D.me ? ' · avv.' : '');
  const extra = c.amount !== undefined && c.amount > 0 ? ` · ${c.amount & 0xffff}${c.amount >>> 16 ? '/' + (c.amount >>> 16) : ''}` : '';
  return `<button class="tile${on ? ' on' : ''}" data-i="${i}">${facedown || !c.code ? `<span class="back ${c.controller === D.me ? 'mia' : 'opp'}"></span>` : `<img src="${M.imgS(c.code)}" alt="" loading="lazy">`}
    <span>${esc(facedown || !c.code ? 'Carta coperta' : M.nameOf(c.code))}</span><small>${esc(where + extra)}</small></button>`;
}
/* carte da scegliere: se ci sono carte tue e dell'avversario (es. «da qualsiasi Cimitero») prima le tue, poi le sue,
   ognuna col suo titolo; dentro, in ordine di zona (mano, campo, Cimitero, bandite…). L'indice data-i resta quello del motore */
const LOC_ORD = [L.HAND, L.MZONE, L.SZONE, L.GRAVE, L.REMOVED, L.EXTRA, L.DECK];
function tilesHTML(list, isOn) {
  const D = M.getDuel();
  const items = list.map((c, i) => ({ c, i }));
  const mine = items.filter(x => x.c.controller === D.me), theirs = items.filter(x => x.c.controller !== D.me);
  if (!mine.length || !theirs.length) return `<div class="grid">${items.map(x => tileHTML(x.c, x.i, isOn(x.i))).join('')}</div>`;
  const ord = x => { const k = LOC_ORD.indexOf(x.c.location & 0x7f); return (k < 0 ? 9 : k) * 1000 + x.i; };
  const grp = (t, arr, cls) => `<h4 class="tgrp ${cls}">${t} · ${arr.length}</h4><div class="grid">${arr.sort((a, b) => ord(a) - ord(b)).map(x => tileHTML(x.c, x.i, isOn(x.i))).join('')}</div>`;
  return grp('Le tue carte', mine, 'me') + grp("Carte dell'avversario", theirs, 'opp');
}
function askCards(req, onClose) {
  const D = M.getDuel(), chosen = new Set(), isSum = req.type === 23, list = req.selects;
  const valid = () => {
    const n = chosen.size;
    if (!isSum) return n >= Math.max(req.min, 1) && n <= req.max;
    const cards = [...req.selects_must, ...[...chosen].map(i => list[i])];
    let sums = new Set([0]);
    for (const c of cards) {
      const a = c.amount & 0xffff, b = c.amount >>> 16, nx = new Set();
      for (const s of sums) { nx.add(s + a); if (b) nx.add(s + b); }
      sums = nx;
    }
    if (req.max && (cards.length < req.min || cards.length > req.max)) return false;
    return req.select_max ? [...sums].some(s => s >= req.amount) : sums.has(req.amount);
  };
  const title = D.hint || (isSum ? `Scegli carte per un totale di ${req.amount}` : `Scegli ${req.min === req.max ? req.min : `da ${req.min} a ${req.max}`} carta/e`);
  const s = openSheet(`<h2>${esc(title)}</h2>
    <p class="muted small">Tocca una carta per rileggerne l'effetto</p>
    ${isSum && req.selects_must.length ? `<p class="muted">Già incluse: ${esc(req.selects_must.map(c => M.nameOf(c.code)).join(', '))}</p>` : ''}
    <div class="tiles"></div>
    <div class="row">${req.can_cancel ? '<button class="btn" data-cancel>Annulla</button>' : ''}<button class="btn primary" data-ok>Conferma</button></div>`, { tall: true, onClose });
  const draw = () => {
    s.querySelector('.tiles').innerHTML = tilesHTML(list, i => chosen.has(i));
    const ok = s.querySelector('[data-ok]');
    ok.disabled = !valid(); ok.textContent = `Conferma (${chosen.size})`;
  };
  s.querySelector('.tiles').onclick = e => {
    const b = e.target.closest('.tile');
    if (!b) return;
    const i = +b.dataset.i;
    const toggle = fromPeek => {
      let added = false;
      if (chosen.has(i)) chosen.delete(i);
      else { if (!isSum && chosen.size >= req.max) { if (req.max === 1) chosen.clear(); else return toast(`Puoi sceglierne al massimo ${req.max}`); } chosen.add(i); added = true; }
      draw();
      // «Scegli questa» che completa la scelta (raggiunto il numero massimo): si conferma subito, senza ripassare da «Conferma»
      if (fromPeek === true && added && !isSum && chosen.size === req.max && valid()) send();
    };
    if (canPeek(list[i], b)) peek(list[i], chosen.has(i), () => toggle(true)); else toggle();
  };
  const send = () => {
    const idx = [...chosen].sort((a, b) => a - b);
    M.answer(req.type === 15 ? { type: 5, indicies: idx } : req.type === 20 ? { type: 12, indicies: idx } : { type: 14, indicies: idx });
  };
  s.querySelector('[data-ok]').onclick = send;
  const c = s.querySelector('[data-cancel]');
  if (c) c.onclick = () => M.answer(req.type === 15 ? { type: 5, indicies: null } : { type: 12, indicies: null });
  draw();
}
function askUnselect(req, onClose) {
  const D = M.getDuel(), all = [...req.select_cards, ...req.unselect_cards];
  const s = openSheet(`<h2>${esc(D.hint || (req.can_finish ? 'Scegli altre carte o termina' : 'Scegli una carta'))}</h2>
    <div class="tiles">${tilesHTML(all, i => i >= req.select_cards.length)}</div>
    <div class="row">${req.can_cancel ? '<button class="btn" data-cancel>Annulla</button>' : ''}${req.can_finish ? '<button class="btn primary" data-fin>Fine</button>' : ''}</div>`, { tall: true, onClose });
  s.querySelector('.tiles').onclick = e => {
    const b = e.target.closest('.tile');
    if (!b) return;
    const i = +b.dataset.i, go = () => M.answer({ type: 7, index: i });
    if (canPeek(all[i], b)) peek(all[i], i >= req.select_cards.length, go); else go();
  };
  const f = s.querySelector('[data-fin]'), c = s.querySelector('[data-cancel]');
  if (f) f.onclick = () => M.answer({ type: 7, index: null });
  if (c) c.onclick = () => M.answer({ type: 7, index: null });
}
function askBits(req, onClose) {
  const D = M.getDuel(), isRace = req.type === 140, names = isRace ? M.RACES : M.ATTRS;
  const avail = names.map((n, b) => ({ n, b })).filter(({ b }) => isRace ? (BigInt(req.available) >> BigInt(b)) & 1n : (req.available >> b) & 1);
  const chosen = new Set();
  const s = openSheet(`<h2>${esc(D.hint || (isRace ? `Dichiara ${req.count} Tipo/i` : `Dichiara ${req.count} Attributo/i`))}</h2>
    <div class="list">${avail.map(({ n, b }) => `<button class="btn" data-b="${b}">${n}</button>`).join('')}</div>
    <div class="row"><button class="btn primary" data-ok disabled>Conferma</button></div>`, { onClose });
  s.querySelectorAll('[data-b]').forEach(b => {
    b.onclick = () => {
      const v = +b.dataset.b;
      if (chosen.has(v)) chosen.delete(v); else if (chosen.size < req.count) chosen.add(v);
      b.classList.toggle('primary', chosen.has(v));
      s.querySelector('[data-ok]').disabled = chosen.size !== req.count;
    };
  });
  s.querySelector('[data-ok]').onclick = () => M.answer(isRace ? { type: 16, races: [...chosen].map(b => 1n << BigInt(b)) } : { type: 17, attributes: [...chosen].map(b => 1 << b) });
}
/* nome da dichiarare (Mind Scan…): cerca in tutti i database del motore, comprese le carte appena uscite; con la rete anche per nome italiano,
   con la stessa ricerca della scheda «Carte» */
function askAnnounce(req, onClose) {
  const D = M.getDuel();
  const s = openSheet(`<h2>${esc(D.hint || 'Dichiara il nome di una carta')}</h2>
    <input class="field" id="annQ" placeholder="Nome in italiano o inglese…" autocomplete="off" autocapitalize="off" spellcheck="false">
    <div class="list" id="annRes"></div>`, { tall: true, onClose });
  const inp = s.querySelector('#annQ'), res = s.querySelector('#annRes'), MAX = 100, ita = new Map(); let timer = 0;
  const vale = id => { const ci = M.info(id); if (!ci) return false; try { return !req.opcodes || !req.opcodes.length || M.cardMatches(ci.data, req.opcodes); } catch { return true; } };
  const mostra = (ids, coda) => {
    res.innerHTML = ids.map(id => { const n = M.nameOf(id), i = ita.get(id); return `<button class="opt" data-id="${id}"><img src="${M.imgS(id)}" alt="" loading="lazy"><span><b>${esc(n)}</b>${i && i !== n ? `<small>${esc(i)}</small>` : ''}</span></button>`; }).join('') + (coda ? `<p class="small muted">${coda}</p>` : '');
    res.querySelectorAll('[data-id]').forEach(b => { b.onclick = () => M.answer({ type: 18, card: +b.dataset.id }); });
  };
  inp.oninput = () => {
    const v = inp.value.trim(); clearTimeout(timer); if (v.length < 2) return mostra([]);
    const qui = M.searchCards(v, 300).filter(vale).slice(0, MAX); mostra(qui, 'Cerco anche in italiano…');
    timer = setTimeout(async () => {
      let rete = [], no = false;
      try {
        const B = await import('./deckbuilder.js');
        for (const id of await B.search(v, {}, 'modern')) { const c = B.card(id), k = c && M.codiceDi(id, c.n); if (k) { rete.push(k); if (c.ni) ita.set(k, c.ni); } }
      } catch { no = true; }
      if (!inp.isConnected || inp.value.trim() !== v) return;   // nel frattempo hai scritto altro
      const ids = [...new Set([...qui, ...rete.filter(vale)])].slice(0, MAX);
      mostra(ids, no ? 'Senza internet si cerca solo per nome inglese.' : ids.length ? '' : 'Nessuna carta trovata.');
    }, 350);
  };
  setTimeout(() => inp.focus(), 260);
}

/* ---------- fine del duello ---------- */
/* due: duello a due (sfida.js) → { riga: punteggio, tasti: [[testo, funzione, id]] } al posto di «Rigioca» e «Menu» */
export function showEnd(won, again, exit, due = null) {
  const D = M.getDuel();
  const draw = D && D.over && D.over.winner < 0;
  const el = $('end');
  el.innerHTML = `<div class="end-box ${draw ? '' : won ? 'won' : 'lost'}"><b>${draw ? 'Pareggio' : won ? 'Hai vinto!' : 'Hai perso'}</b>
    ${D ? `<div class="end-lp"><span class="${won && !draw ? 'su' : ''}"><small>Tu</small><i>${Math.max(0, D.lp[D.me])}</i></span><em>LP</em><span class="${won || draw ? '' : 'su'}"><small>Oppo</small><i>${Math.max(0, D.lp[1 - D.me])}</i></span></div>
    <small>Duello finito al turno ${D.turn}</small>` : ''}
    ${D && D.over && D.over.reason === 'resa' ? `<small>· ${won ? "L'avversario si è arreso" : 'Ti sei arreso'}</small>` : ''}
    ${due && due.riga ? `<small class="end-match">${esc(due.riga)}</small>` : ''}
    <div class="row">${due ? due.tasti.map(([t, , id], i) => `<button class="btn${i ? '' : ' primary'}" data-due="${i}" id="${id}">${esc(t)}</button>`).join('') + '</div></div>' : `${again ? '<button class="btn primary" data-again>Rigioca</button>' : ''}<button class="btn${again ? '' : ' primary'}" data-exit>Menu</button></div></div>`}`;
  el.hidden = false;
  if (due) { el.querySelectorAll('[data-due]').forEach(b => { b.onclick = () => due.tasti[+b.dataset.due][1](); }); return; }
  if (again) el.querySelector('[data-again]').onclick = () => { el.hidden = true; again(); };   // nel duello a due non c'è
  el.querySelector('[data-exit]').onclick = () => { el.hidden = true; exit(); };
}

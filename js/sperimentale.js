/* ============================================================
   Duelist Lab 3D · MODALITÀ SPERIMENTALE e TEST MANI
   Prima del duello prepari la situazione di partenza: Life Points, mano, mostri, Magie/Trappole,
   Magia Terreno, Cimitero e carte bandite, per te e per l'avversario (Test mani: solo le due mani).
   Le situazioni si salvano in dl3d-sandbox; quelle di Duelist Lab (stesso browser) si leggono e basta.
   ============================================================ */
import * as M from '../core/motore.js';
import { saved as avvisa } from './mazzi.js';
import { KEY, DUELIST_LAB } from '../config.js';
import { openSheet, closeSheet, toast, readCard, closePeek } from './scelte.js';
import { fitLab } from './home.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const readJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const FIELD = 0x80000;   // TYPE_FIELD
const MAX = { hand: 10, gy: 40, rem: 40 };
// mz: 0–4 Zone Mostri, 5–6 Zone Mostri Extra (numerate dal punto di vista di chi le controlla: la 5 tua è la 6 dell'avversario)
// fill = «Completa la mano a caso»: con meno di 5 carte scelte le altre arrivano dal Deck; spento = in mano solo quelle scelte
const EMPTY = () => ({ lp: 8000, hand: [], fill: true, mz: [null, null, null, null, null, null, null], sz: [null, null, null, null, null], fz: null, gy: [], rem: [], pool: [] });
const gid = x => +(x && typeof x === 'object' ? x.id : x);
const SIDE = { mine: 'Tu', opp: 'Avversario' };
const SEC = { emz: 'Zona Mostri Extra', mz: 'Zona Mostri', sz: 'Zona Magie/Trappole', fz: 'Zona Terreno', hand: 'Mano', gy: 'Cimitero', rem: 'Carte bandite' };

/* ---------- carte: nome, tipo, se serve "evocato correttamente" ---------- */
function meta(id, names, eid) {
  const c = M.info(id) || (eid && M.info(eid));
  const t = c ? c.data.type : 0;
  const kind = !c ? 'any' : (t & M.T.MONSTER) ? 'monster' : (t & FIELD) ? 'field' : (t & M.T.SPELL) ? 'spell' : 'trap';
  const extra = !!c && M.isExtraType(t);
  const proc = kind === 'monster' && (extra || (t & M.T.RITUAL) || /cannot be normal summoned|must (first )?be special summoned/i.test(c.desc));
  const name = (c && c.name) || ((names && names[id]) || [])[0] || `Carta ${id}`;
  return { id: +id, name: name.replace(/ \(Pre-Errata\)$/i, ''), kind, extra, proc };
}
/* quali carte vanno in una zona */
function fits(m, sec) {
  if (m.kind === 'any') return true;
  if (sec === 'mz') return m.kind === 'monster';
  if (sec === 'emz') return m.kind === 'monster' && m.extra;   // Zona Mostri Extra: mostri dell'Extra Deck (Link, Xyz, Synchro, Fusion, Pendulum)
  if (sec === 'sz') return m.kind === 'spell' || m.kind === 'trap';
  if (sec === 'fz') return m.kind === 'field';
  if (sec === 'hand') return !m.extra;
  return true;
}

/* carte appena uscite: nel motore hanno un numero provvisorio (100000000 e oltre); il numero ufficiale,
   che serve per l'illustrazione e per la mano, si chiede a YGOPRODeck per nome */
async function officialId(eid) {
  const name = (M.info(eid) || {}).name;
  if (!name) return 0;
  try {
    const r = await fetch('https://db.ygoprodeck.com/api/v7/cardinfo.php?name=' + encodeURIComponent(name));
    const j = r.ok ? await r.json() : null;
    return (j && j.data && j.data[0] && +j.data[0].id) || 0;
  } catch { return 0; }
}
/* nomi delle carte prese da fuori: il motore le ritrova per nome (anche quelle col numero provvisorio) */
export const extraNames = b => Object.fromEntries((b.pool || []).map(c => [+c.id, [c.name]]));

/* ---------- salvataggi ---------- */
const store = () => readJSON(KEY.sandbox, {});
function save(key, B) {
  const all = store(), o = all[key];
  if (o && JSON.stringify([o.mine, o.opp]) === JSON.stringify([B.mine, B.opp])) return;   // niente di nuovo
  all[key] = { mine: B.mine, opp: B.opp, at: Date.now() };
  try { localStorage.setItem(KEY.sandbox, JSON.stringify(all)); avvisa(KEY.sandbox); } catch {}
}
/* situazione salvata in Duelist Lab per gli stessi due deck (solo deck del dispositivo o dell'account) */
function fromDuelistLab(mine, opp) {
  const raw = d => (/^(device|account):/.test(d.id) ? d.id.replace(/^[^:]+:/, '') : null);
  if (!raw(mine) || !raw(opp)) return null;
  const s = readJSON(DUELIST_LAB.settingsKey, {});
  const x = s && s.sandbox && s.sandbox[`${raw(mine)}|${raw(opp)}`];
  return x && x.mine && x.opp ? x : null;
}
function clean(b, pool) {
  const B = Object.assign(EMPTY(), JSON.parse(JSON.stringify(b || {})));
  const ok = new Set([...pool.keys(), ...B.pool.map(c => +c.id)]);
  const z = x => (x && ok.has(+x.id) ? { id: +x.id, pos: x.pos, np: !!x.np } : null);
  B.hand = B.hand.filter(id => ok.has(+id)).map(Number);
  B.gy = B.gy.filter(x => ok.has(gid(x)));
  B.rem = (B.rem || []).filter(x => x && ok.has(+x.id)).map(z);
  B.mz = [0, 1, 2, 3, 4, 5, 6].map(i => z(B.mz[i])); B.sz = [0, 1, 2, 3, 4].map(i => z(B.sz[i])); B.fz = z(B.fz);
  B.fill = B.fill !== false;
  B.lp = Math.max(1, Math.min(999999, Math.round(+B.lp || 8000)));
  return B;
}

/* ---------- carte usate nella situazione: entrano nel duello solo le copie usate di quelle prese da fuori ---------- */
const usedOf = (b, id) => [...b.hand, ...b.gy.map(gid), ...b.rem.map(x => x.id), ...[...b.mz, ...b.sz, b.fz].filter(Boolean).map(x => x.id)].filter(x => +x === +id).length;
export const extraCodes = b => (b.pool || []).flatMap(c => Array(usedOf(b, c.id)).fill(+c.id));

/* ============================================================
   apre il pannello; risolve { mine, opp, enh, both } oppure null (indietro)
   ============================================================ */
export function openLab(mode, deckMine, deckOpp, rules = 'modern') {
  const emz = rules === 'modern';   // Zone Mostri Extra: solo con le regole moderne
  const test = mode === 'test';
  const decks = { mine: deckMine, opp: deckOpp };
  const pools = {};
  for (const s of ['mine', 'opp']) {
    const p = new Map();
    for (const id of decks[s].cards) p.set(+id, (p.get(+id) || 0) + 1);
    pools[s] = p;
  }
  const key = `${test ? 'test:' : ''}${deckMine.id}|${deckOpp.id}`;
  const saved = store()[key];
  const B = { mine: clean(saved && saved.mine, pools.mine), opp: clean(saved && saved.opp, pools.opp) };
  const metaOf = new Map();
  const mOf = (s, id) => {
    const k = s + id;
    if (!metaOf.has(k)) { const pc = B[s].pool.find(c => +c.id === +id); metaOf.set(k, meta(id, pc ? { [id]: [pc.name] } : decks[s].names, pc && pc.eid)); }
    return metaOf.get(k);
  };
  const qtyOf = (s, id) => pools[s].get(+id) || (B[s].pool.some(c => +c.id === +id) ? 3 : 0);
  const free = (s, id) => qtyOf(s, id) - usedOf(B[s], id);
  const opts = M.getSettings();
  let enh = !!opts.sbEnh, both = !!opts.sbBoth;
  const dl = test ? null : fromDuelistLab(deckMine, deckOpp);

  const root = $('sbx');
  $('menu').hidden = true;
  root.hidden = false;
  return new Promise(resolve => {
    const done = v => { closeSheet(); closePeek(); root.hidden = true; root.innerHTML = ''; resolve(v); };
    const changed = () => { save(key, B); draw(); };
    const img = (s, id) => `<img src="${M.imgS(id)}" alt="${esc(mOf(s, id).name)}" loading="lazy" draggable="false">`;

    /* interruttore «Completa la mano a caso» (solo Sperimentale), con il conto delle carte che si avranno in mano */
    const HAND = 5, carte = n => (n === 1 ? '1 carta' : `${n} carte`);
    const fillSw = s => {
      const n = B[s].hand.length, on = B[s].fill;
      const d = !n ? 'Nessuna carta scelta: 5 a caso.' : n >= HAND ? `Mano già piena: ${carte(n)}, tutte scelte.`
        : on ? `${carte(n)} scelt${n === 1 ? 'a' : 'e'} + ${HAND - n} a caso dal Deck = mano da ${HAND}.` : `Solo ${n === 1 ? 'la carta scelta' : 'le ' + n + ' carte scelte'}: mano da ${n}.`;
      return `<button class="sbsw${on ? ' on' : ''}" data-fill="${s}" role="switch" aria-checked="${on}"><span><b>🎲 Completa la mano a caso</b><small>${d}</small></span><em>${on ? 'ON' : 'OFF'}</em></button>`;
    };
    const flipFill = s => { B[s].fill = !B[s].fill; changed(); };

    /* ---- vista: tutto il campo ---- */
    function draw() {
      const zone = (s, sec, i) => {
        const x = sec === 'fz' ? B[s].fz : B[s][sec][i];
        const tag = x ? (sec === 'mz' ? { 1: 'ATK', 4: 'DEF', 8: 'COP' }[x.pos || 1] : (x.pos & 0xA) ? 'COP' : '') : '';
        const label = sec === 'fz' ? 'Terreno' : sec === 'mz' ? 'Mostro' : 'M/T';
        return `<button class="sbz${x ? ' full' : ''}${x && sec === 'mz' && x.pos !== 1 ? ' def' : ''}" data-z="${s}|${sec}|${i}" aria-label="${label}">${x ? img(s, x.id) : `<i>${label}</i>`}${tag ? `<b>${tag}</b>` : ''}${x && x.np ? '<u>NO</u>' : ''}</button>`;
      };
      const pile = (s, sec, label) => {
        const l = B[s][sec], top = l[l.length - 1];
        return `<button class="sbz pile${l.length ? ' full' : ''}" data-z="${s}|${sec}|0" aria-label="${label}">${l.length ? img(s, gid(top)) : ''}<i>${label}</i>${l.length ? `<em>${l.length}</em>` : ''}</button>`;
      };
      const rows = (s, rev) => {
        const mon = [zone(s, 'fz', 0), ...[0, 1, 2, 3, 4].map(i => zone(s, 'mz', i)), pile(s, 'gy', 'Cimitero')];
        const st = ['<span></span>', ...[0, 1, 2, 3, 4].map(i => zone(s, 'sz', i)), pile(s, 'rem', 'Bandite')];
        return rev ? [...st.reverse(), ...mon.reverse()].join('') : [...mon, ...st].join('');
      };
      /* le due Zone Mostri Extra, tra i due campi: sinistra = la tua 5 (= 6 dell'avversario), destra = la tua 6 (= 5 dell'avversario) */
      const ezone = side => {
        const iMine = side ? 6 : 5, iOpp = side ? 5 : 6;
        const own = B.mine.mz[iMine] ? 'mine' : B.opp.mz[iOpp] ? 'opp' : null, x = own && B[own].mz[own === 'mine' ? iMine : iOpp];
        const tag = x ? { 1: 'ATK', 4: 'DEF', 8: 'COP' }[x.pos || 1] : '';
        return `<button class="sbz ez${x ? ' full ' + own : ''}${x && x.pos !== 1 ? ' def' : ''}" data-ez="${side}" aria-label="Zona Mostri Extra">${x ? img(own, x.id) : '<i>Extra</i>'}${tag ? `<b>${tag}</b>` : ''}${x && x.np ? '<u>NO</u>' : ''}</button>`;
      };
      const exRow = () => emz ? `<div class="sbg sbx"><span></span><span></span>${ezone(0)}<span></span>${ezone(1)}<span></span><span></span></div>` : '';
      const hand = s => `<button class="sbh" data-z="${s}|hand|0"><b>Mano</b>${B[s].hand.length ? B[s].hand.map(id => img(s, id)).join('') : `<small>${test ? '5 carte a caso' : '5 carte a caso'} · tocca per sceglierle</small>`}</button>${!test && B[s].hand.length && B[s].hand.length < HAND ? fillSw(s) : ''}`;
      const who = s => `<div class="sbw"><b>${SIDE[s]}</b><span>${esc(decks[s].name)}</span>${test ? '' : `<button class="btn small-btn" data-lp="${s}">LP ${B[s].lp} ✎</button>`}</div>`;
      const sw = (id, on, t, d) => `<button class="sbsw${on ? ' on' : ''}" id="${id}" role="switch" aria-checked="${on}"><span><b>${t}</b><small>${d}</small></span><em>${on ? 'ON' : 'OFF'}</em></button>`;
      root.innerHTML = `<div class="menu-box sb">
        <p class="kicker">${test ? '🧪 Test mani' : '🔬 Modalità Sperimentale'}</p>
        <p class="small muted">${test ? 'Scegli le carte della tua mano iniziale e di quella dell\'avversario (fino a 5): le altre arrivano a caso.' : 'Tocca una zona per mettere, cambiare o togliere carte. Tutto si salva da solo per questi due deck.'}</p>
        ${who('opp')}${hand('opp')}
        ${test ? '' : `<div class="sbg opp">${rows('opp', true)}</div>${exRow()}<div class="sbg">${rows('mine', false)}</div>`}
        ${hand('mine')}${who('mine')}
        ${test ? '' : sw('sbEnh', enh, '⚔️ Duella Enhanced', 'La battaglia si ferma a ogni passo, Damage Step compreso, e ti dice cosa si può attivare.')
          + sw('sbBoth', both, '🎭 Decido io per l\'avversario', 'Nel tuo turno le risposte dell\'avversario (catene, effetti, bersagli) le scegli tu.')}
        ${dl ? '<button class="btn ghost small-btn" id="sbDl">⬇ Usa la situazione salvata in Duelist Lab</button>' : ''}
        <div class="sbbar"><button class="btn" id="sbBack">Indietro</button><button class="btn" id="sbClear">Svuota</button><button class="btn primary" id="sbGo">Duella</button></div>
      </div>`;
      fitLab();
    }
    root.onclick = e => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.z) { const [s, sec, i] = t.dataset.z.split('|'); return (sec === 'hand' || sec === 'gy' || sec === 'rem') ? listSheet(s, sec) : zoneSheet(s, sec, +i); }
      if (t.dataset.fill) return flipFill(t.dataset.fill);
      if (t.dataset.ez) return exSheet(+t.dataset.ez);
      if (t.dataset.lp) return lpSheet(t.dataset.lp);
      if (t.id === 'sbEnh') { enh = !enh; M.setSettings({ sbEnh: enh }); return draw(); }
      if (t.id === 'sbBoth') { both = !both; M.setSettings({ sbBoth: both }); return draw(); }
      if (t.id === 'sbDl') { for (const s of ['mine', 'opp']) B[s] = clean(dl[s], pools[s]); toast('Situazione di Duelist Lab caricata'); return changed(); }
      if (t.id === 'sbClear') { B.mine = EMPTY(); B.opp = EMPTY(); return changed(); }
      if (t.id === 'sbBack') return done(null);
      if (t.id === 'sbGo') { save(key, B); return done({ mine: B.mine, opp: B.opp, enh: !test && enh, both: !test && both }); }
    };

    /* ---- elenco di carte da scegliere: quelle del deck libere, e (cercando) anche fuori dal deck ---- */
    function candidates(s, sec, q) {
      const ql = q.trim().toLowerCase();
      const ids = [...new Set([...pools[s].keys(), ...B[s].pool.map(c => +c.id)])];
      const own = ids.map(id => mOf(s, id)).filter(m => fits(m, sec) && free(s, m.id) > 0 && (!ql || m.name.toLowerCase().includes(ql)))
        .sort((a, b) => a.name.localeCompare(b.name));
      const eids = new Set(B[s].pool.map(c => +c.eid).filter(Boolean));
      const out = ql.length >= 2 ? M.searchCards(q).filter(id => !ids.includes(+id) && !eids.has(+id)).map(id => mOf(s, id)).filter(m => fits(m, sec)).slice(0, 30) : [];
      return { own, out };
    }
    function pickerHTML(s, sec, q) {
      const { own, out } = candidates(s, sec, q);
      const row = (m, ext) => `<button class="sbc" data-id="${m.id}"${ext ? ' data-ext="1"' : ''}>${img(s, m.id)}<span>${esc(m.name)}${ext ? '' : ` <small>×${free(s, m.id)}</small>`}</span></button>`;
      return `${own.length ? own.map(m => row(m)).join('') : '<p class="small muted">Nessuna carta del deck va qui.</p>'}
        ${out.length ? `<p class="small muted">Fuori dal deck (solo per la prova):</p>${out.map(m => row(m, true)).join('')}` : q.trim().length >= 2 ? '' : '<p class="small muted">Scrivi almeno 2 lettere del nome inglese per cercare anche fuori dal deck.</p>'}`;
    }
    function bindPicker(sh, s, sec, onPick) {
      const inp = sh.querySelector('.sbq'), list = sh.querySelector('.sbl');
      const fill = () => { list.innerHTML = pickerHTML(s, sec, inp.value); };
      inp.oninput = fill;
      list.onclick = async e => {
        const b = e.target.closest('.sbc');
        if (!b) return;
        let id = +b.dataset.id;
        if (b.dataset.ext) {
          const name = mOf(s, id).name;
          // numero provvisorio del motore → numero ufficiale (se la rete non risponde resta quello provvisorio, senza illustrazione)
          if (id >= 100000000) { b.disabled = true; const off = await officialId(id); if (off) { metaOf.delete(s + off); B[s].pool.push({ id: off, eid: id, name }); id = off; } }
          if (!B[s].pool.some(c => +c.id === id)) B[s].pool.push({ id, name });
        }
        onPick(id);
      };
      fill();
    }

    /* ---- una zona: carta, posizione, evocato correttamente ---- */
    function zoneSheet(s, sec, i) {
      const get = () => (sec === 'fz' ? B[s].fz : B[s][sec][i]);
      const ex = sec === 'mz' && i >= 5;   // Zona Mostri Extra
      const set = x => {
        if (sec === 'fz') B[s].fz = x; else B[s][sec][i] = x;
        if (ex && x) B[s === 'mine' ? 'opp' : 'mine'].mz[11 - i] = null;   // stessa zona vista dall'altro giocatore: si libera
        changed();
      };
      const title = ex ? `${SEC.emz} · ${SIDE[s]}` : `${SEC[sec]}${sec === 'fz' ? '' : ' ' + (i + 1)} · ${SIDE[s]}`;
      const render = () => {
        const x = get(), m = x && mOf(s, x.id);
        const pos = sec === 'mz' ? [[1, 'Attacco'], [4, 'Difesa'], [8, 'Coperto']] : sec === 'sz' ? [[1, 'Scoperta'], [0xA, 'Coperta']] : [];
        const sh = openSheet(`<h2>${title}</h2>
          ${x ? `<div class="sbcur"><button class="sbread" data-read="${x.id}" aria-label="Leggi la carta">${img(s, x.id)}<i>📖</i></button><div><b>${esc(m.name)}</b>
            ${M.info(x.id) ? `<p class="sbdesc">${esc(M.info(x.id).desc)}</p><button class="btn ghost small-btn" data-read="${x.id}">📖 Apri la carta</button>` : ''}
            ${pos.length ? `<div class="seg">${pos.map(([v, l]) => `<button data-pos="${v}" class="${(x.pos || (sec === 'mz' ? 1 : 0xA)) === v ? 'on' : ''}">${l}</button>`).join('')}</div>` : ''}
            ${sec === 'mz' && m.proc ? `<button class="sbsw${x.np ? '' : ' on'}" id="sbNp"><span><b>Evocato correttamente</b><small>Se è OFF non si può rianimare (come un mostro evocato senza la sua procedura).</small></span><em>${x.np ? 'NO' : 'SÌ'}</em></button>` : ''}
            <button class="btn" id="sbDel">Togli dalla zona</button></div></div><h3>Cambia carta</h3>` : ''}
          <input class="sbq" type="search" placeholder="Cerca per nome" autocomplete="off"><div class="sbl"></div>`, { tall: true });
        sh.querySelectorAll('[data-pos]').forEach(b => { b.onclick = () => { set(Object.assign({}, get(), { pos: +b.dataset.pos })); render(); }; });
        const np = sh.querySelector('#sbNp'); if (np) np.onclick = () => { set(Object.assign({}, get(), { np: !get().np })); render(); };
        const del = sh.querySelector('#sbDel'); if (del) del.onclick = () => { set(null); closeSheet(); };
        sh.querySelectorAll('[data-read]').forEach(b => { b.onclick = () => readCard(+b.dataset.read); });
        bindPicker(sh, s, ex ? 'emz' : sec, id => {
          const old = get();
          const pos = sec === 'mz' ? (old && old.pos) || 1 : sec === 'sz' ? (old && old.pos) || 0xA : 1;
          set({ id, pos, np: false });
          closeSheet();
        });
      };
      render();
    }
    /* ---- Zona Mostri Extra: se è occupata si apre la carta; se è libera si sceglie prima di chi è il mostro ---- */
    function exSheet(side) {
      const iMine = side ? 6 : 5, iOpp = side ? 5 : 6;
      if (B.mine.mz[iMine]) return zoneSheet('mine', 'mz', iMine);
      if (B.opp.mz[iOpp]) return zoneSheet('opp', 'mz', iOpp);
      const sh = openSheet(`<h2>${SEC.emz}</h2><p class="small muted">Di chi è il mostro in questa zona?</p>
        <div class="seg"><button data-who="mine">🙋 Tuo</button><button data-who="opp">🤖 Avversario</button></div>`);
      sh.querySelectorAll('[data-who]').forEach(b => { b.onclick = () => { closeSheet(); const w = b.dataset.who; zoneSheet(w, 'mz', w === 'mine' ? iMine : iOpp); }; });
    }
    /* ---- mano, Cimitero, bandite: elenco ---- */
    function listSheet(s, sec) {
      const max = sec === 'hand' && test ? 5 : MAX[sec];
      const render = () => {
        const l = B[s][sec];
        const sh = openSheet(`<h2>${SEC[sec]} · ${SIDE[s]} <small class="muted">${l.length}/${max}</small></h2>
          ${l.length ? `<p class="small muted">Tocca una carta per rileggerla o toglierla.</p><div class="sbchips">${l.map((x, k) => `<button data-k="${k}">${img(s, gid(x))}</button>`).join('')}</div>` : ''}
          ${sec === 'hand' && !test ? fillSw(s) : ''}
          ${l.length < max ? '<h3>Aggiungi</h3><input class="sbq" type="search" placeholder="Cerca per nome" autocomplete="off"><div class="sbl"></div>' : '<p class="small muted">Pieno.</p>'}`, { tall: true });
        const fl = sh.querySelector('[data-fill]'); if (fl) fl.onclick = () => { flipFill(s); render(); };
        // tocco: si apre la carta (rileggi l'effetto) con «Togli»; se non c'è il testo si toglie subito come prima
        sh.querySelectorAll('.sbchips [data-k]').forEach(b => { b.onclick = () => {
          const k = +b.dataset.k, id = gid(l[k]), drop = () => { l.splice(k, 1); changed(); render(); };
          if (M.info(id)) readCard(id, [{ label: 'Togli', fn: drop }]); else drop();
        }; });
        if (l.length < max) bindPicker(sh, s, sec, id => { l.push(sec === 'rem' ? { id, pos: 1 } : id); changed(); render(); });
      };
      render();
    }
    function lpSheet(s) {
      const sh = openSheet(`<h2>Life Points · ${SIDE[s]}</h2>
        <input class="sbq" id="sbLp" type="number" inputmode="numeric" min="1" max="999999" value="${B[s].lp}">
        <div class="seg">${[8000, 4000, 2000, 1000, 100].map(v => `<button data-v="${v}">${v}</button>`).join('')}</div>
        <button class="btn primary" id="sbLpOk">Fatto</button>`);
      const ok = v => { B[s].lp = Math.max(1, Math.min(999999, Math.round(+v || 8000))); changed(); closeSheet(); };
      sh.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => ok(b.dataset.v); });
      sh.querySelector('#sbLpOk').onclick = () => ok(sh.querySelector('#sbLp').value);
    }
    draw();
  });
}

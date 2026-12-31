/* ============================================================
   Duelist Lab 3D · SIDE DECK tra un duello e l'altro del match (sfida.js)
   - Un tocco sposta la carta: dal Main o dall'Extra al Side, e dal Side torna nel suo deck. Pressione lunga (o tasto destro): testo della carta
   - «Pronto» solo se Main ed Extra hanno lo stesso numero di carte di prima (così anche il Side)
   - Il deck salvato non cambia: vale solo per questo match
   - A tempo scaduto parte da solo col deck di adesso, o con l'ultimo valido
   apriSide({ deck, sez, adesso, rules, rv, titolo, scegli, scade, stato, pronto, lascia }) → { aggiorna(), chiudi() }
     sez = Main, Extra e Side di partenza (codici) · adesso = come li hai lasciati al duello prima · scegli = decidi tu chi inizia
     scade = istante (Date.now) · stato() → { fatto, testo } · pronto(sez, primo: 'io' | 'altro')
   ============================================================ */
import * as M from '../core/motore.js';
import { showCode } from './scelte.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NOMI = { main: 'Main Deck', extra: 'Extra Deck', side: 'Side Deck' }, SEZ = ['side', 'main', 'extra'];   // il Side in cima: è da lì che si parte
const copia = s => ({ main: s.main.slice(), extra: s.extra.slice(), side: s.side.slice() });

export function apriSide({ deck, sez, adesso, rules, rv, titolo, scegli, scade, stato, pronto, lascia, chat, emote }) {
  const el = document.createElement('section'); el.id = 'side'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Side Deck');
  let ora = copia(adesso || sez), valido = copia(ora), primo = 'io', vero = null, chiusa = false, t = 0;
  const giusto = () => ora.main.length === sez.main.length && ora.extra.length === sez.extra.length;
  el.innerHTML = `<header><div><h2>${esc(titolo)}</h2><p class="small muted" data-info></p></div><button class="ico" data-chat aria-label="Chat" title="Chat">💬</button><button class="ico" data-emote aria-label="Emote" title="Emote">😜</button><b data-t aria-label="Tempo rimasto"></b></header>
    <div class="sd-corpo"></div>
    <footer>${scegli ? `<div class="sd-chi"><span>Hai perso: scegli tu</span><div class="seg"><button data-p="io" class="on">Inizio io</button><button data-p="altro">Vado secondo</button></div></div>` : ''}
      <p class="sd-stato" role="status" hidden></p>
      <div class="sd-tasti"><button class="btn ghost" data-a="lascia">Lascia il match</button><button class="btn" data-a="base">Deck iniziale</button><button class="btn primary" data-a="ok">Pronto</button></div></footer>`;
  ($('game').parentNode || document.body).appendChild(el);
  const q = s => el.querySelector(s), corpo = q('.sd-corpo');
  q('[data-chat]').dataset.nuovi = ($('msgb') || { dataset: {} }).dataset.nuovi || ''; q('[data-chat]').onclick = chat; q('[data-emote]').onclick = emote;

  function disegna() {
    if (chiusa) return;
    const st = stato(), n = sez.side.length;
    el.classList.toggle('fatto', st.fatto);
    q('[data-info]').textContent = st.fatto ? 'Hai finito.' : n ? 'Tocca una carta per spostarla. Tienila premuta per leggerla.' : 'Questo deck non ha un Side: puoi solo premere Pronto.';
    q('.sd-stato').hidden = !st.testo; q('.sd-stato').textContent = st.testo || '';
    q('[data-a=ok]').hidden = q('[data-a=base]').hidden = st.fatto; q('[data-a=ok]').disabled = !giusto();
    if (q('.sd-chi')) q('.sd-chi').hidden = st.fatto;
    if (!vero) { corpo.innerHTML = '<p class="muted"><i class="spin"></i> Carico le carte…</p>'; return; }
    corpo.innerHTML = SEZ.filter(s => s !== 'extra' || sez.extra.length || ora.extra.length).map(s => {
      const m = ora[s].length, b = sez[s].length;
      return `<h3>${NOMI[s]} <em class="${m === b ? '' : 'no'}">${m}${m === b ? '' : ` / ${b}`}</em></h3><div class="sd-griglia">${ora[s].map((c, i) => {
        const x = vero.get(c) || c, nuova = s !== 'side' && ora[s].slice(0, i + 1).filter(y => y === c).length > sez[s].filter(y => y === c).length;
        return `<button data-s="${s}" data-i="${i}" class="${nuova ? 'nuova' : ''}" aria-label="${esc(M.nameOf(x))}, ${NOMI[s]}"><img src="${esc(M.imgS(x))}" alt="" loading="lazy" draggable="false"></button>`; }).join('')}</div>`;
    }).join('');
  }
  function sposta(s, i) {
    const c = ora[s][i]; if (c === undefined) return;
    const a = s !== 'side' ? 'side' : M.isExtraType(((M.info(vero.get(c) || c) || {}).data || {}).type || 0) ? 'extra' : 'main';
    ora[s].splice(i, 1); ora[a].push(c);
    if (giusto()) valido = copia(ora);
    const y = corpo.scrollTop; disegna(); corpo.scrollTop = y;
  }
  const via = () => { if (chiusa || stato().fatto) return; if (!giusto()) ora = copia(valido); pronto(copia(ora), primo); disegna(); };

  let lungo = 0, letto = false;
  const leggi = b => { letto = true; const c = ora[b.dataset.s][+b.dataset.i]; showCode(vero.get(c) || c); };
  corpo.addEventListener('pointerdown', e => { const b = e.target.closest('[data-i]'); letto = false; clearTimeout(lungo); if (b) lungo = setTimeout(leggi, 450, b); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave', 'scroll']) corpo.addEventListener(ev, () => clearTimeout(lungo), { passive: true });
  corpo.addEventListener('contextmenu', e => { const b = e.target.closest('[data-i]'); if (!b) return; e.preventDefault(); clearTimeout(lungo); if (!letto) leggi(b); });
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.i) { if (!letto && !stato().fatto) sposta(b.dataset.s, +b.dataset.i); return; }
    if (b.dataset.p) { primo = b.dataset.p; el.querySelectorAll('[data-p]').forEach(x => x.classList.toggle('on', x === b)); return; }
    if (b.dataset.a === 'ok') via(); else if (b.dataset.a === 'base') { ora = copia(sez); valido = copia(ora); disegna(); } else if (b.dataset.a === 'lascia') lascia();
  });
  const orologio = () => {
    const s = Math.max(0, Math.ceil((scade - Date.now()) / 1000)), fatto = stato().fatto;
    q('[data-t]').textContent = fatto ? '' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; q('[data-t]').classList.toggle('poco', s < 30);
    if (!s && !fatto) via();
  };
  t = setInterval(orologio, 500); disegna(); orologio();
  // codici veri delle carte (illustrazioni alternative, versioni Edison) e testi: li dà il motore
  const tutte = [...new Set([...sez.main, ...sez.extra, ...sez.side])];
  M.prepareDuel({ rules, rv, ai: 'off', mine: { ...deck, cards: tutte }, opp: { name: '', cards: [], names: {} } }).then(({ cfg }) => { vero = new Map(tutte.map((c, i) => [c, cfg.mine.cards[i]])); disegna(); },
    e => { console.warn('[side]', e); vero = new Map(); disegna(); });
  return { aggiorna: () => { const y = corpo.scrollTop, st = stato(); if (el.classList.contains('fatto') !== st.fatto) disegna(); else { q('.sd-stato').hidden = !st.testo; q('.sd-stato').textContent = st.testo || ''; } corpo.scrollTop = y; },
    chiudi: () => { chiusa = true; clearInterval(t); clearTimeout(lungo); el.remove(); } };
}
const $ = id => document.getElementById(id);

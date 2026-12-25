/* ============================================================
   Duelist Lab 3D · ANALISI DEL DECK
   - probabilità della mano iniziale (conto esatto, non simulato): starter, hand trap, board breaker, brick
   - ruolo di ogni carta del Main Deck: proposto leggendo il testo inglese, si corregge a mano
     (le correzioni stanno nelle impostazioni, una lista per deck: settings.ruoli[deck][carta])
   - composizione: tipi di carta, Livelli, Attributi, Tipi, Extra Deck
   Le carte, i nomi e i salvataggi li passa deckbuilder.js: qui niente rete e niente localStorage.
   ============================================================ */
export const RUOLI = [
  ['starter', 'Starter', 'Da sola fa partire la giocata'],
  ['extender', 'Extender', 'Continua la giocata o si evoca da sola'],
  ['handtrap', 'Hand trap', 'Si usa dalla mano nel turno dell\'avversario'],
  ['interruzione', 'Interruzioni', 'Trappole e carte che fermano l\'avversario dal campo'],
  ['breaker', 'Board breaker', 'Rompe il campo dell\'avversario'],
  ['brick', 'Brick', 'Carta che non vuoi vedere nella mano iniziale'],
  ['altro', 'Altro', 'Pescate, protezione, carte senza un ruolo chiaro']
];
const NOTI = new Set(RUOLI.map(r => r[0]));

/* staple che dal solo testo si capirebbero male */
const FISSI = new Map([
  ...[14558127, 14558128, 97268402, 10045474, 59438930, 73642296, 73642297, 27204311, 94145021, 23434538, 84192580, 42141493, 52038441, 24508238].map(x => [x, 'handtrap']),
  ...[15693423, 54693926, 24299458, 14532163, 12580477, 18144506, 18144507, 53129443, 8267140].map(x => [x, 'breaker']),
  [24224830, 'altro'], [65681983, 'altro'], [48130397, 'breaker'], [1475311, 'altro']   // protezione e pescate
]);

/* ---------- ruolo proposto (c = carta di deckbuilder: f frame, lv livello, d testo inglese) ---------- */
export function proponi(id, c) {
  if (FISSI.has(+id)) return FISSI.get(+id);
  if (!c || !c.d) return 'altro';
  const d = c.d.toLowerCase().replace(/graveyard/g, 'gy').replace(/\s+/g, ' ');
  const cerca = /\badd [^.;]{0,140}from your deck[^.;]{0,60}to your hand|\badd [^.;]{0,60}to your hand from your deck/.test(d);
  const dalDeck = /special summon [^.;]{0,140}from your (?:hand,? (?:or|and\/or) |hand, )?deck/.test(d);
  const manda = /(?:send|place|set|activate) [^.;]{0,120}(?:from your deck|directly from your deck)/.test(d);
  const tocca = /\b(?:negate|destroy|banish|return|shuffle|tribute|take control|change|look at your opponent)/.test(d);
  const rianima = /special summon [^.;]{0,120}(?:your|either|any) (?:hand|gy)|target(?:ing)? 1 [^.;]{0,20}monster in (?:your|either) gy; special summon/.test(d);
  if (/trap/.test(c.f)) return rianima ? 'extender' : tocca ? 'interruzione' : 'altro';
  if (/spell/.test(c.f)) {
    if (cerca || dalDeck || manda) return 'starter';
    if (rianima) return 'extender';
    if (/(?:destroy|banish|negate|take control|return|tribute|send)[^.]{0,90}(?:your opponent|opponent's|on the field|spells? (?:and|or|\/|&) ?traps?|spell\/trap|monsters?)/.test(d) && !/equip/i.test(c.r || '')) return 'breaker';
    if (/target [^.]{0,60}(?:opponent controls|on the field)[^.]{0,20}; (?:destroy|banish|return|take control|negate)/.test(d)) return 'breaker';
    return 'altro';
  }
  const daMano = /discard this card|this card (?:is )?in your hand|(?:reveal|send|banish|tribute) this card (?:in|from) your hand|from your hand to the gy|(?:discard|send) [^.;]{0,40}this card/.test(d);
  const siEvoca = /special summon (?:this card|it) ?(?:from your hand|\(from your hand|\.|,|;|in |by )|special summon this card|must (?:first )?be special summoned \(from your hand\)/.test(d);
  const turnoAltrui = /\(quick effect\)|during (?:either player's|your opponent's|the opponent's)|when (?:your opponent|an opponent's)|if your opponent/.test(d);
  if (daMano && turnoAltrui && /negate|destroy|banish|damage|draw|end the battle phase|gains? atk/.test(d) && !(siEvoca && !/negate|end the battle phase/.test(d))) return 'handtrap';
  if (/battle phase|direct(?:ly)? attack|battle damage/.test(d) && /special summon this card from your hand/.test(d) && /opponent/.test(d) && turnoAltrui && !cerca) return 'handtrap';
  const alto = (c.lv || 0) >= 7 && !/link/.test(c.f);
  if ((cerca || dalDeck || manda) && ((c.lv || 0) <= 4 || siEvoca || daMano)) return 'starter';
  if (siEvoca || /special summon [^.;]{0,100}from your (?:hand|gy)/.test(d) && !alto) return 'extender';
  if (/normal/.test(c.f) ? (c.lv || 0) >= 5 : alto && !daMano && !/normal summon(?:ed)?(?:\/set)? (?:this card )?without tribut/.test(d)) return 'brick';
  return 'altro';
}
export const ruoloDi = (id, c, miei) => miei && NOTI.has(miei[id]) ? miei[id] : proponi(id, c);

/* ---------- probabilità (ipergeometrica: pesca senza rimettere) ---------- */
function comb(n, k) { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; }
/* esattamente k copie in mano: N carte nel deck, K buone, n in mano */
export const esatte = (N, K, n, k) => comb(K, k) * comb(N - K, n - k) / comb(N, n);
export function almeno(N, K, n, k) { let s = 0; for (let i = 0; i < k; i++) s += esatte(N, K, n, i); return Math.max(0, 1 - s); }
/* almeno 1 starter e non più di 1 brick */
export function giocabile(N, S, B, n) {
  let s = 0;
  for (let i = 1; i <= n; i++) for (let j = 0; j <= 1; j++) s += comb(S, i) * comb(B, j) * comb(N - S - B, n - i - j);
  return s / comb(N, n);
}
export function analizza(main, card, miei) {
  const n = Object.fromEntries(RUOLI.map(r => [r[0], 0])), per = Object.fromEntries(RUOLI.map(r => [r[0], new Map()])); let senza = 0;
  for (const id of main) {
    const c = card(id), r = ruoloDi(id, c, miei);
    n[r]++; per[r].set(id, (per[r].get(id) || 0) + 1);
    if (!c || !c.d) senza++;
  }
  return { N: main.length, n, per, senza };
}
const pc = p => { const v = p * 100; return v > 0 && v < 0.5 ? '<1%' : v > 99.5 && v < 100 ? '>99%' : Math.round(v) + '%'; };

/* ---------- il pannello ----------
   x = { deck, sez, card, nome, thumb, kind, esc, nomi:{attr,race}, miei, salva(miei), apri(html), guarda(id) } */
let mano = 5, aperto = null;
export function apriAnalisi(x) {
  const { sez, card, esc } = x, edison = x.deck.rules === 'edison';
  let miei = Object.assign({}, x.miei); aperto = null;
  const s = x.apri('<div class="an"></div>'), box = s.querySelector('.an');
  const barre = (lista, tot) => { const m = Math.max(1, ...lista.map(l => l[1])); return `<div class="an-bars">${lista.map(([t, v]) => `<div class="an-bar"><span>${esc(t)}</span><i><u style="width:${v / m * 100}%"></u></i><b>${v}${tot ? `<small> · ${Math.round(v / tot * 100)}%</small>` : ''}</b></div>`).join('')}</div>`; };
  const conta = (ids, f) => { const m = new Map(); for (const id of ids) { const k = f(card(id)); if (k != null && k !== '') m.set(k, (m.get(k) || 0) + 1); } return [...m]; };
  const piu = l => l.sort((a, b) => b[1] - a[1]);

  function disegna() {
    const A = analizza(sez.main, card, miei), { N, n } = A, h = edison ? 6 : mano;
    const riga = (t, p, nota) => `<div class="an-p"><b>${pc(p)}</b><span>${t}<small>${nota}</small></span></div>`;
    const mon = sez.main.filter(id => x.kind(card(id)) === 'monster'), k = q => sez.main.filter(id => x.kind(card(id)) === q).length;
    const cop = v => v === 1 ? '1 carta' : v + ' carte';
    let prob = `<p class="small muted">Servono almeno ${h} carte nel Main Deck.</p>`;
    if (N >= h) prob = `<div class="an-ps">
        ${n.starter ? riga('Mano giocabile', giocabile(N, n.starter, n.brick, h), 'almeno 1 starter e al massimo 1 brick')
          : '<div class="an-p"><b>–</b><span>Mano giocabile<small>Nel testo non ho trovato starter. Se il tuo deck ne ha, segnali qui sotto in «Ruoli».</small></span></div>'}
        ${n.starter ? riga('Almeno 1 starter', almeno(N, n.starter, h, 1), cop(n.starter) + ' nel deck') : ''}
        ${riga('Almeno 1 hand trap', almeno(N, n.handtrap, h, 1), cop(n.handtrap) + ' nel deck')}
        ${riga('Almeno 1 board breaker', almeno(N, n.breaker, h, 1), cop(n.breaker) + ' nel deck')}
        ${riga('2 o più brick', almeno(N, n.brick, h, 2), cop(n.brick) + ' nel deck')}</div>`;
    box.innerHTML = `<h2 class="q">📊 Analisi</h2><p class="small muted">${esc(x.deck.name)} · Main Deck da ${N}</p>
      <h3>Mano iniziale</h3>
      ${edison ? '<p class="small muted">6 carte: in Edison pesca anche chi inizia.</p>'
        : `<div class="seg an-mano"><button data-h="5" class="${h === 5 ? 'on' : ''}" aria-pressed="${h === 5}">Inizio io · 5 carte</button><button data-h="6" class="${h === 6 ? 'on' : ''}" aria-pressed="${h === 6}">Vado secondo · 6 carte</button></div>`}
      ${prob}
      <h3>Ruoli</h3>
      <p class="small muted">I ruoli sono una proposta letta dal testo delle carte. Tocca un ruolo per vedere le carte e correggerle: le percentuali cambiano subito.</p>
      ${A.senza ? `<p class="small an-manca">⚠ ${A.senza === 1 ? 'Di 1 carta manca' : `Di ${A.senza} carte manca`} il testo (serve internet): per ora ${A.senza === 1 ? 'è' : 'sono'} in «Altro».</p>` : ''}
      <div class="an-ruoli">${RUOLI.map(([r, t, nota]) => `<div class="an-r r-${r}${aperto === r ? ' on' : ''}">
        <button data-r="${r}" aria-expanded="${aperto === r}"${n[r] ? '' : ' disabled'}><b>${n[r]}</b><span>${t}<small>${nota}</small></span><i>${n[r] ? (aperto === r ? '▴' : '▾') : ''}</i></button>
        ${aperto === r ? `<div class="an-cs">${[...A.per[r]].map(([id, q]) => `<div class="an-c"><button data-g="${id}" aria-label="Guarda ${esc(x.nome(id))}"><img src="${x.thumb(id)}" alt="" loading="lazy"></button>
          <span>${q > 1 ? q + '× ' : ''}${esc(x.nome(id))}${miei[id] ? '<small>scelto da te</small>' : ''}</span>
          <select class="field" data-s="${id}" aria-label="Ruolo di ${esc(x.nome(id))}">${RUOLI.map(z => `<option value="${z[0]}"${z[0] === r ? ' selected' : ''}>${z[1]}</option>`).join('')}</select></div>`).join('')}</div>` : ''}</div>`).join('')}</div>
      ${Object.keys(miei).length ? '<button class="btn an-reset" data-reset>↺ Rimetti i ruoli proposti</button>' : ''}
      <h3>Main Deck</h3>
      ${barre([['Mostri', k('monster')], ['Magie', k('spell')], ['Trappole', k('trap')]], N)}
      ${mon.length ? `<h4>Livelli</h4>${barre(conta(mon, c => c && c.lv).sort((a, b) => a[0] - b[0]).map(([a, b]) => ['Livello ' + a, b]))}
      <h4>Attributi</h4>${barre(piu(conta(mon, c => c && c.a)).map(([a, b]) => [x.nomi.attr(a), b]))}
      <h4>Tipi</h4>${barre(piu(conta(mon, c => c && c.r)).map(([a, b]) => [x.nomi.race(a), b]))}` : ''}
      ${sez.extra.length ? `<h3>Extra Deck</h3>${barre(piu(conta(sez.extra, c => c && ['fusion', 'synchro', 'xyz', 'link'].find(f => c.f.includes(f)))).map(([a, b]) => [{ fusion: 'Fusione', synchro: 'Synchro', xyz: 'Xyz', link: 'Link' }[a], b]))}` : ''}`;
  }
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.h) mano = +b.dataset.h;
    else if (b.dataset.r) aperto = aperto === b.dataset.r ? null : b.dataset.r;
    else if (b.dataset.g) return x.guarda(+b.dataset.g);
    else if ('reset' in b.dataset) { miei = {}; x.salva(miei); }
    else return;
    const fuoco = b.dataset.h ? `[data-h="${mano}"]` : b.dataset.r ? `[data-r="${b.dataset.r}"]` : null;
    disegna(); if (fuoco) box.querySelector(fuoco)?.focus({ preventScroll: true });
  };
  box.onchange = e => {
    const id = e.target.dataset.s; if (!id) return;
    if (e.target.value === proponi(id, card(id))) delete miei[id]; else miei[id] = e.target.value;
    x.salva(miei);
    if (!analizza(sez.main, card, miei).n[aperto]) aperto = null;
    disegna();
  };
  disegna();
  return { ridisegna: () => { if (box.isConnected) disegna(); } };
}

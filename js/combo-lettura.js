/* ============================================================
   Duelist Lab 3D · COMBO: lettura del testo
   Da un file di testo ricava lo schema della combo. Due formati:
   - il LOG COMPLETO dell'app (Replay › 📝): turni, mosse, conseguenze e fotografia del campo finale;
   - appunti scritti a mano: un passo per riga (o passi separati da →), con i nomi inglesi delle carte;
     le righe «Mano:» e «Campo finale:» (anche «Hand:», «End board:») sono facoltative.
   Poi legge il testo inglese delle carte del campo finale e ne ricava le interruzioni.
   Qui niente rete, niente schermo, niente localStorage: solo testo → dati.
   ============================================================ */

/* ---------- nomi delle carte dentro un testo ---------- */
const piatto = s => String(s).replace(/[’‘`]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-');
const PAROLA = /[\p{L}\p{N}]/u;
/* elenco = [[codice, nome]…] da M.allNames(); in caso di nome doppio vale il primo.
   ufficiali = nomi-carte.js: la carta si trova sia col nome del motore sia con quello ufficiale, e si mostra quello ufficiale */
export function indice(elenco, ufficiali = []) {
  const m = new Map(), id = new Map(), uff = new Map(ufficiali.map(x => [x[0], x[1]]));
  for (const [c, n] of elenco) { const k = piatto(n).toLowerCase(); if (!m.has(k)) m.set(k, { id: +c, name: uff.get(+c) || n, scritto: n }); if (!id.has(+c)) id.set(+c, n); }
  for (const [c, n] of ufficiali) if (id.has(c)) m.set(piatto(n).toLowerCase(), { id: c, name: n, scritto: n });
  return { nomi: m, id };
}
// parole comuni che sono anche nomi di carte: negli appunti non si prendono per carte
const COMUNI = new Set('set link fusion synchro xyz ritual summon special normal draw search send add effect chain token field hand deck main phase turn mano campo combo end board negate banish destroy tribute discard'.split(' '));
/* carte nominate in un testo, in ordine: [{ id, name, i, f, n }] (i–f = posizione, n = copie, da «×2»).
   libero = appunti a mano: maiuscole e minuscole non contano; vicine = carte già viste, per i nomi abbreviati («Ash») */
export function trova(ix, testo, libero = false, vicine = null) {
  const s = piatto(testo), low = s.toLowerCase(), out = [];
  for (let i = 0; i < s.length; i++) {
    if (i && PAROLA.test(s[i - 1]) || /\s/.test(s[i])) continue;
    let hit = null, f = 0;
    for (let e = Math.min(s.length, i + 90); e > i + 1; e--) {
      if (e < s.length && PAROLA.test(s[e]) && PAROLA.test(s[e - 1]) || /\s/.test(s[e - 1])) continue;
      const h = ix.nomi.get(low.slice(i, e));
      if (!h) continue;
      if (libero ? (/\s/.test(h.scritto) || /^\p{Lu}/u.test(s[i]) && !COMUNI.has(low.slice(i, e))) : s.slice(i, e) === piatto(h.scritto)) { hit = h; f = e; break; }
    }
    if (!hit && vicine && /\p{Lu}/u.test(s[i])) {
      const w = /^[\p{L}\p{N}:'-]{3,}/u.exec(s.slice(i)), k = w && w[0].toLowerCase();
      if (k && !COMUNI.has(k)) {
        const c = vicine.filter(v => piatto(v.name).toLowerCase().split(/[^\p{L}\p{N}:'-]+/u).includes(k));
        if (new Set(c.map(v => v.id)).size === 1) { hit = c[0]; f = i + w[0].length; }
      }
    }
    if (!hit) continue;
    const n = /^\s*[×x](\d+)(?!\d)/.exec(s.slice(f));
    out.push({ id: hit.id, name: hit.name, i, f, n: n ? +n[1] : 1 });
    i = f - 1;
  }
  return out;
}
const carta = c => ({ id: c.id, name: c.name, n: c.n || 1 });

/* ============================================================
   LOG DELL'APP
   ============================================================ */
const R_TURNO = /^[#═\s]*Turno (\d+) · (Tu|Avversario)[\s═]*$/;
const R_FASE = /^[─\-\s]*(Draw Phase|Standby Phase|Main Phase 1|Battle Phase|Main Phase 2|End Phase)[\s─]*$/;
export const eLog = t => String(t).split(/\r?\n/).some(r => R_TURNO.test(r));
const DA = [['dal Deck', 'dal Deck'], ["dall'Extra Deck", "dall'Extra Deck"], ['dalla mano', 'dalla mano'], ['dal Cimitero', 'dal Cimitero'], ['dalle carte bandite', 'dalle bandite'], ['dal campo', 'dal campo']];
const daDove = t => (DA.find(d => t.includes(' ' + d[0])) || [])[1] || '';

/* una riga della fotografia: "Nome (Attacco, ATK 1/DEF 2, negata, materiali: A, B), [Extra] Nome…" */
function zona(ix, t) {
  const out = []; let r = t.trim();
  if (!r || r === '—') return out;
  while (r) {
    r = r.replace(/^(\[Extra\] |, )+/, '');
    const c = trova(ix, r.slice(0, 95)).find(x => x.i === 0);
    if (!c) { const v = r.search(/, /); if (v < 0) break; r = r.slice(v + 2); continue; }
    r = r.slice(c.f);
    const q = /^ \(([^]*?)\)(?=, |$)/.exec(r), nota = q ? q[1] : '';
    if (q) r = r.slice(q[0].length);
    const mat = /materiali: (.*)$/.exec(nota);
    out.push({ id: c.id, name: c.name, n: 1, giu: /copert/.test(nota), neg: /negat/.test(nota.replace(/materiali:.*/, '')), dif: /^Difesa/.test(nota), mat: mat ? trova(ix, mat[1]).map(carta) : [] });
    if (!/^, /.test(r)) break;
  }
  return out;
}
function foto(ix, righe) {
  const F = { Tu: null, Avversario: null };
  for (const r of righe) {
    const m = /^\s*│ (Tu|Avversario) · (mano|mostri|Magie\/Trappole|Cimitero|bandite)(?: \(\d+\))?: (.*)$/.exec(r);
    if (!m) continue;
    const S = F[m[1]] || (F[m[1]] = { m: [], s: [], fz: [], hand: [], grave: [], rem: [] });
    if (m[2] === 'Magie/Trappole') { const [s, f] = m[3].split(' · Terreno: '); S.s = zona(ix, s); S.fz = f ? zona(ix, f) : []; }
    else S[{ mano: 'hand', mostri: 'm', Cimitero: 'grave', bandite: 'rem' }[m[2]]] = zona(ix, m[3]);
  }
  return F.Tu || F.Avversario ? F : null;
}

/* i turni del log: { n, chi, righe, prima (foto del campo a inizio turno), dopo (campo finale) } */
export function turni(ix, testo) {
  const T = []; let cur = null, ft = null; const mani = { Tu: [], Avversario: [] };
  const righe = String(testo).split(/\r?\n/);
  const chiudi = () => {
    if (!ft) return;
    const F = foto(ix, ft); ft = null;
    if (!F || !cur) return;
    // il campo finale di un turno è la prima fotografia scattata dopo (o quella finale del duello)
    for (const t of T) if (!t.dopo && (t !== cur || t.finale)) t.dopo = F;
    if (!cur.prima) cur.prima = F;
  };
  for (const r of righe) {
    if (/^════+ DECK USATI/.test(r)) break;
    const mt = R_TURNO.exec(r);
    if (mt) { chiudi(); cur = { n: +mt[1], chi: mt[2], righe: [], prima: null, dopo: null, finale: false }; T.push(cur); continue; }
    if (/^\s*┌/.test(r)) { chiudi(); ft = [r]; if (cur && /SITUAZIONE FINALE/.test(r)) cur.finale = true; continue; }
    if (/^\s*[│└]/.test(r)) { if (ft) ft.push(r); if (/└/.test(r)) chiudi(); continue; }
    const mi = /Mano iniziale( dell'avversario)?: (.*)$/.exec(r);
    if (mi && !cur) { mani[mi[1] ? 'Avversario' : 'Tu'] = trova(ix, mi[2]).map(carta); continue; }
    if (cur && r.trim()) cur.righe.push(r);
  }
  chiudi();
  for (const t of T) t.mano = t.n === 1 && mani[t.chi].length ? mani[t.chi] : t.prima && t.prima[t.chi] ? t.prima[t.chi].hand : [];
  return T;
}

/* le mosse di un turno, raggruppate in blocchi:
   { k: 'attiva'|'evoca'|'set'|'pesca'|'attacca', opp, c, da, tipo, eff, tg, neg, link, out: [{ v, c, da, tipo, testo }] } */
export function blocchi(ix, turno) {
  const B = []; let cur = null, catena = {}, attesa = [], fase = '';
  const nuovo = (k, x) => { cur = Object.assign({ k, opp: false, c: [], out: [], fase }, x); cur.out.push(...attesa.splice(0)); B.push(cur); return cur; };
  const C = t => trova(ix, t).map(carta);
  const conNome = n => [cur, ...Object.values(catena)].find(b => b && b.k === 'attiva' && b.c[0] && b.c[0].name === n);
  for (const riga of turno.righe) {
    const t = riga.replace(/^[\s•]+/, '').trim();
    const mf = R_FASE.exec(t); if (mf) { fase = mf[1]; cur = null; catena = {}; continue; }
    const me = /^⚡ effetto: (.*)$/.exec(t); if (me) { if (cur) cur.eff = me[1]; continue; }
    const opp = turno.chi === 'Tu' ? /(^|· )L'avversario /.test(t) : /(^|· )(Tu |Peschi )/.test(t);
    let m;
    if ((m = /^Catena (\d+) · (?:Tu attivi|L'avversario attiva) (l'effetto di )?(.+)$/.exec(t))) {
      const [a, b] = m[3].split(/ → |↳ bersaglio: |🎯 bersaglio: /), c = C(a);
      if (+m[1] === 1) catena = {};
      nuovo('attiva', { opp, c: c.slice(0, 1), effetto: !!m[2], da: daDove(a), link: +m[1], tg: b ? C(b) : [] });
      if (!c.length) cur.testo = a;
      catena[m[1]] = cur; continue;
    }
    if ((m = /^Si risolve Catena (\d+)/.exec(t))) { cur = catena[m[1]] || cur; continue; }
    if ((m = /tramite Evocazione (\S+) (.+)$/.exec(t))) {
      const [chi, src] = m[2].split(" con l'effetto di "), c = C(chi), s = src ? C(src)[0] : null, da = daDove(chi);
      const b = s ? conNome(s.name) || cur : cur && cur.k === 'attiva' && c[0] && cur.c[0] && cur.c[0].name === c[0].name ? cur : null;
      if (b) {
        const mat = attesa.splice(0); b.out.push(...mat);
        const u = b.out[b.out.length - 1];
        if (u && u.v === 'evoca' && u.da === da && u.tipo === m[1]) u.c.push(...c); else b.out.push({ v: 'evoca', tipo: m[1], c, da });
      } else nuovo('evoca', { opp, c, tipo: m[1], da });
      continue;
    }
    if ((m = /evoc(?:hi|a) Normalmente (.+)$/.exec(t))) { nuovo('evoca', { opp, c: C(m[1]), tipo: 'Normale' }); continue; }
    if (/Evocazione di Scoperta/.test(t)) { nuovo('evoca', { opp, c: C(t), tipo: 'di Scoperta' }); continue; }
    if (/usat[aeio] come materiale/.test(t)) { attesa.push({ v: 'materiale', c: C(t) }); continue; }
    if (/offert[aeio] come Tributo$/.test(t)) { attesa.push({ v: 'tributo', c: C(t) }); continue; }
    if ((m = /^(?:Tu posizioni|L'avversario posiziona) (?:coperta |una carta coperta )(.*)$/.exec(t))) {
      const c = C(m[1]), u = B[B.length - 1];
      if (u && u.k === 'set' && u.opp === opp) u.c.push(...c); else nuovo('set', { opp, c });
      cur = null; continue;
    }
    if (/^(Peschi|L'avversario pesca) /.test(t)) {
      const o = { v: 'pesca', c: C(t), testo: (/(\d+) cart/.exec(t) || [])[0] || '' };
      if (cur && cur.k === 'attiva') cur.out.push(o); else if (fase && (o.c.length || o.testo)) {   // la pescata di inizio turno non è un passo
        nuovo('pesca', { opp, c: o.c, testo: o.testo }); cur = null; }
      continue;
    }
    if (/ attacca( direttamente| )/.test(t)) { const [a, b] = t.split(' attacca'); nuovo('attacca', { opp: false, c: C(a).slice(0, 1), tg: C(b || ''), testo: /direttamente/.test(t) ? 'direttamente' : '' }); continue; }
    if (/^(Carte rivelate|Si risolve|⚔? ?Calcolo dei danni)/.test(t) || / (va|vanno) al Cimitero$/.test(t)) continue;
    if ((m = /^L'(?:attivazione|effetto) di (.+) viene negat/.exec(t))) { const n = C(m[1])[0], b = n && conNome(n.name); if (b) b.neg = true; continue; }
    // conseguenze: "FONTE verbo carte" oppure "carte viene/vengono …"
    if (/ torn(?:a|ano) sul campo/.test(t)) { if (cur) cur.out.push({ v: 'ritorna', c: C(t) }); continue; }
    const VERBI = [[/^(.+?) mett[ei] sul campo (.+)$/, 'piazza'], [/^(.+?) aggiunge (.+)$/, 'aggiunge'], [/^(.+?) nega (?:l'attivazione di|l'effetto di|gli effetti di) (.+)$/, 'nega'], [/^(.+?) distrugge (.+)$/, 'distrugge'], [/^(.+?) bandisce (.+)$/, 'bandisce'],
      [/^(.+?) fa scartare (.+)$/, 'scarta'], [/^(.+?) fa riprendere (.+)$/, 'riprende'], [/^(.+?) fa tornare in mano (.+)$/, 'rimbalza'], [/^(.+?) rimanda (.+)$/, 'rimette'], [/^(.+?) manda (.+)$/, 'manda']];
    let fatto = false;
    for (const [re, v] of VERBI) {
      if (!(m = re.exec(t))) continue;
      const src = C(m[1])[0], c = C(m[2]), b = (src && conNome(src.name)) || cur;
      const o = { v, c, da: v === 'manda' || v === 'riprende' || v === 'bandisce' || v === 'aggiunge' || v === 'piazza' ? daDove(m[2]) : '' };
      // agisce una carta diversa da quella che si sta risolvendo (Perfect Toon World bandisce mentre si risolve Evil Box)
      if (src && b && !(b.c[0] && b.c[0].name === src.name)) o.fonte = src;
      if (v === 'nega') { const x = c[0] && Object.values(catena).find(q => q !== b && q.c[0] && q.c[0].name === c[0].name); if (x) x.neg = true; }
      if (b) b.out.push(o); else nuovo('attiva', { opp, c: src ? [src] : [], out: [o] });
      fatto = true; break;
    }
    if (fatto) continue;
    if ((m = /(\d+) danni|(?:guadagn\S+|pag\S+) (\d+) LP/.exec(t))) {
      const o = { v: m[1] ? 'danni' : /pag/.test(t) ? 'paga' : 'guadagna', c: [], testo: (m[1] || m[2]) + ' LP', mio: turno.chi === 'Tu' ? /^Tu /.test(t) : /^L'avversario /.test(t) };
      if (cur) cur.out.push(o); continue;
    }
    if (/staccat[aeio].*(costo| per )/.test(t)) { if (cur) cur.out.push({ v: 'stacca', c: C(t).slice(0, 1) }); continue; }
    if (/staccat/.test(t)) continue;
    if ((m = /(scartat|mandat|bandit|offert|distrutt)[aeio]/.exec(t))) {
      const costo = /come costo| per /.test(t), v = { scartat: 'scarta', mandat: 'manda', bandit: 'bandisce', offert: 'tributo', distrutt: 'distrugge' }[m[1]];
      const o = { v, c: C(t.slice(0, m.index)), costo, da: daDove(t.slice(m.index)) };
      if (/come costo$/.test(t)) attesa.push(o); else if (cur) cur.out.push(o); continue;   // costo di una procedura: va con l'evocazione che segue
    }
    if (cur && C(t).length) cur.out.push({ v: 'altro', c: [], testo: t.slice(0, 160) });
  }
  if (attesa.length && B.length) B[B.length - 1].out.push(...attesa);
  return B;
}

/* ============================================================
   APPUNTI SCRITTI A MANO
   ============================================================ */
const R_FINALE = /^\W*(campo finale|end ?board|final board|board finale|tavola finale|campo)\W*[:=-]\s*(.*)$|^\W*(campo finale|end ?board|final board|board finale)\W*$/i;
const R_MANO = /^\W*(mano iniziale|mano di partenza|mano|hand|starting hand|starters?|cart[ae] inizial[ei]|cart[ae] di partenza|si parte con|partenza)\W*[:=-]\s*(.*)$|^\W*(mano iniziale|mano|starting hand)\W*$/i;
const TIPI = [['Link', /\blink\b/i], ['Synchro', /\bs[iy]nc(h?ro)?\b/i], ['Xyz', /\bxyz\b|overlay/i], ['Fusione', /\b(fus|fond)/i], ['Rituale', /\britual/i], ['Normale', /\bns\b|normal(e|mente)?\b|evocazione normale/i], ['Speciale', /\bss\b|special|\bevoc|\bsummon/i]];
const FA = [['rimette', /\b(rimett|rimisch|shuffle)/gi], ['riprende', /\b(recuper|riprend|recover)/gi], ['aggiunge', /\b(search|add|cerc|aggiun|prend|tutor)/gi], ['manda', /\b(send|mand|mill|dump|cimi)/gi], ['scarta', /\b(discard|scart|pitch)/gi], ['bandisce', /\b(banish|band|bandi)/gi], ['distrugge', /\b(destroy|distru|spacc|pop)/gi],
  ['pesca', /\b(draw|pesc)/gi], ['nega', /\b(negat|nega)/gi], ['tributo', /\b(tribut|offr)/gi], ['piazza', /\b(piazz|place|mett|posizion|set)\p{L}*/giu], ['rivela', /\b(rivel|reveal|mostra)/gi], ['evoca', /\b(ss|special|evoc|summon|revive|rianim)/gi], ['attiva', /\b(attiv|activat)/gi]];
/* il verbo più vicino prima della carta («aggiunge X e scarta Y» → aggiunge, scarta) */
const verbo = t => { let v = '', p = -1; for (const [k, re] of FA) for (const m of t.matchAll(re)) if (m.index > p) { p = m.index; v = k; } return v; };
const MINUTI = /\(?\d{1,2}:\d{2}\s*[-–—]\s*\d{1,2}:\d{2}\)?/;
/* extra(id) = la carta sta nell'Extra Deck? Serve a capire chi è il risultato e chi i materiali */
export function appunti(ix, testo, mie = [], extra = () => false) {
  let righe = String(testo).split(/\r?\n/).map(r => r.trim()).filter(Boolean);
  if (righe.length <= 3) righe = righe.flatMap(r => R_FINALE.test(r) || R_MANO.test(r) ? [r] : r.split(/\s*(?:→|⇒|=>|-+>|»)\s*/)).filter(Boolean);   // tutta la combo su una riga
  const viste = new Map(mie.map(c => [c.id, c]));
  const scritte = trova(ix, testo, true); for (const c of scritte) viste.set(c.id, c);
  // un nome abbreviato vale prima per le carte scritte per intero nel testo, poi per quelle dei tuoi deck
  const vic = [...viste.values()], cerca = r => { const a = trova(ix, r, true, scritte); const b = trova(ix, r, true, vic); return (b.length > a.length ? b : a).map(carta); };
  const B = [], mano = [], fine = []; let dove = 'passi', finale = false;
  for (const r0 of righe) {
    let r = r0, m;
    if ((m = R_FINALE.exec(r))) { dove = 'fine'; finale = true; r = m[2] || ''; } else if ((m = R_MANO.exec(r))) { dove = 'mano'; r = m[2] || ''; if (r) { mano.push(...cerca(r)); dove = 'passi'; continue; } }
    if (!r) continue;
    if (dove === 'fine') { const c = cerca(r), P = [scritte, vic].map(v => trova(ix, r, true, v)).find(p => p.length === c.length) || [];
      // «coperta», «in mano», «nel cimi» valgono per la carta vicina; scritti a inizio riga («Set: …», «In mano: …») per tutte
      const vale = (re, i) => re.test(r.slice(0, P[0] ? P[0].i : 0)) || re.test(P[i] ? r.slice(P[i].f, P[i + 1] ? P[i + 1].i : undefined).split(/[,;]|\be\b/)[0] : r);
      fine.push(...c.map((c, i) => ({ ...c, giu: vale(/\bset\b|copert/i, i), hand: vale(/\b(mano|hand)\b/i, i), grave: vale(/\bgy\b|cimi|graveyard/i, i) }))); continue; }
    if (dove === 'mano') { const c = cerca(r); if (c.length && !verbo(r) && !TIPI.some(f => f[1].test(r))) { mano.push(...c); continue; } dove = 'passi'; }
    const testa = /^\s*(#|[═=─*_]{2,})/.test(r) || /:\s*[*_]*$/.test(r) || MINUTI.test(r) && r.replace(MINUTI, '').trim().length < 60;
    r = r.replace(/^[#═=─\s]+|[═=─\s]+$/g, '').replace(/\*\*|__/g, '').replace(/^(\d+[.)\-:](?!\d)|[-*•])\s*/, '');
    if (!r) continue;
    const c = cerca(r);
    const fatti = B.some(b => b.k !== 'titolo' && b.k !== 'nota'), agisce = verbo(r) || TIPI.some(f => f[1].test(r)) || /→|->|=>|\b(effett|effect|usa|use)/i.test(r);
    if (!c.length) { B.push({ k: testa || (!fatti && r.length < 80 && !agisce) ? 'titolo' : 'nota', opp: false, c: [], out: [], testo: r.replace(/:$/, '') }); continue; }
    if (testa && (!agisce || !fatti && /combo/i.test(r))) { B.push({ k: 'titolo', c: [], out: [], testo: r.replace(/:$/, '') }); continue; }
    if (!fatti && !agisce) {   // prima dei passi: il titolo degli appunti, oppure le carte da cui si parte
      if (/combo|deck|guida|video|parte/i.test(r)) B.push({ k: 'titolo', c: [], out: [], testo: r }); else mano.push(...c);
      continue;
    }
    const opp = /\b(oppo|avversari|opponent)/i.test(r), P = trova(ix, r, true, vic).length === c.length ? trova(ix, r, true, vic) : trova(ix, r, true, scritte), inizio = r.slice(0, P[0] ? P[0].i : 0);
    const metti = (b, v, x) => { const u = b.out[b.out.length - 1]; if (u && u.v === v) u.c.push(x); else b.out.push({ v, c: [x] }); };
    const base = { opp, out: [], testo: r, appunti: true };
    if (/^\W*(set|posizion|copr)/i.test(r)) { B.push({ ...base, k: 'set', c }); continue; }
    const tipo = (TIPI.find(x => x[1].test(inizio)) || TIPI.slice(0, 5).find(x => x[1].test(r)) || [])[0];
    // Extra Deck: il risultato è la carta dell'Extra Deck; se ce n'è più d'una decide la frase («A con B + C» / «B + C → A»)
    if (['Link', 'Synchro', 'Xyz', 'Fusione'].includes(tipo) && c.some(q => extra(q.id))) {
      const E = c.map((q, i) => extra(q.id) ? i : -1).filter(i => i >= 0), dopo = P[1] ? r.slice(P[0].f, P[1].i) : '';
      const primo = E[0] === 0 && (E.length === 1 || /\b(con|usa|using|with|from|material|by)|[(:=←]|<-/i.test(dopo)), k = primo ? 0 : E[E.length - 1];
      // chi permette l'evocazione («Toon X: Fusione in Y con…») resta un materiale solo se viene unito agli altri
      const b = { ...base, k: 'evoca', tipo, c: [c[k]] };
      c.forEach((q, i) => { if (i === k) return; const v = i > k && !primo ? verbo(r.slice(P[i - 1].f, P[i].i)) || 'altro' : primo && i > 0 && /\b(aggiun|cerc|add|search|piazz|set|scart|mand|distru)/i.test(r.slice(P[i - 1].f, P[i].i)) ? verbo(r.slice(P[i - 1].f, P[i].i)) : 'materiale'; metti(b, v, q); });
      B.push(b); continue;
    }
    const evoca = TIPI.some(x => x[1].test(inizio)), b = { ...base, k: evoca ? 'evoca' : 'attiva', tipo: evoca ? tipo : '' };
    // «Cerca X con Y»: chi agisce è l'ultima carta
    const u = c.length - 1, retro = !evoca && c.length > 1 && /^(aggiunge|manda|pesca|piazza|riprende)$/.test(verbo(inizio)) && /\b(con|usando|tramite|grazie|with|using|via|off|di)\b[^,;]*$/i.test(r.slice(P[u - 1].f, P[u].i));
    b.c = [c[retro ? u : 0]];
    let v = retro ? verbo(inizio) : '';
    c.forEach((q, i) => { if (i === (retro ? u : 0)) return; const w = verbo(r.slice(i ? P[i - 1].f : 0, P[i].i)); if (w) v = w; metti(b, v || 'altro', q); });
    B.push(b);
  }
  let campo = fine, ricostruito = false;
  if (!finale) {   // campo finale non scritto: quello evocato e non più usato come materiale, più le carte posizionate
    ricostruito = true; campo = [];
    const via = c => { const k = campo.findIndex(x => x.id === c.id); if (k >= 0) campo.splice(k, 1); };
    for (const b of B) {
      if (b.opp) continue;
      for (const o of b.out) if (o.v === 'materiale') o.c.forEach(via);
      if (b.k === 'evoca') campo.push(...b.c); for (const o of b.out) if (o.v === 'piazza') campo.push(...o.c.map(c => ({ ...c, giu: /\bset\b|copert/i.test(b.testo || '') }))); if (b.k === 'set') campo.push(...b.c.map(c => ({ ...c, giu: true })));
      for (const o of b.out) if (o.v === 'evoca') campo.push(...o.c);
    }
  }
  return { mano, blocchi: B, campo, ricostruito };
}

/* ============================================================
   INTERRUZIONI (dal testo inglese delle carte)
   ============================================================ */
/* tipo → [nome, spiegazione, conta come interruzione?] */
export const INTER = {
  omni: ['Omni-negate', 'nega qualsiasi carta o effetto', 1],
  mostro: ['Negate di mostro', 'nega gli effetti dei mostri', 1],
  mt: ['Negate Magia/Trappola', 'nega Magie e Trappole', 1],
  magia: ['Negate Magia', 'nega le Magie', 1],
  trappola: ['Negate Trappola', 'nega le Trappole', 1],
  mirata: ['Negate mirata', 'nega solo certi effetti', 1],
  evoc: ["Negate dell'evocazione", 'annulla un\'evocazione', 1],
  campo: ['Nega effetti sul campo', 'spegne gli effetti di una carta scoperta', 1],
  bandisci: ['Bandisce', 'bandisce una carta', 1],
  distruggi: ['Distrugge', 'distrugge una carta', 1],
  manda: ['Manda al Cimitero', 'la manda al Cimitero senza distruggerla', 1],
  rimbalza: ['Rimanda in mano o nel Deck', 'toglie la carta dal campo', 1],
  tributo: ['Tributa', 'tributa mostri avversari', 1],
  controllo: ['Prende il controllo', 'ruba un mostro', 1],
  coperto: ['Gira coperto', 'mette un mostro coperto in Difesa', 1],
  scarta: ['Tocca la mano', "fa scartare o toglie carte dalla mano dell'avversario", 1],
  blocco: ['Blocco', "impedisce una mossa all'avversario", 1],
  attacco: ["Nega l'attacco", 'ferma un attacco', 0],
  evoca: ["Evoca nel turno dell'avversario", 'non interrompe da sola: dipende da cosa evochi', 0],
  pesca: ['Pesca a ogni sua mossa', "mette pressione, ma non ferma l'avversario", 0]
};
const NEGA = new Set(['omni', 'mostro', 'mt', 'magia', 'trappola', 'mirata', 'evoc', 'campo']);
export const eNegate = t => NEGA.has(t);

function frasi(desc) {
  const out = [];
  for (const riga of String(desc).replace(/\r/g, '').replace(/\bgraveyard\b/gi, 'GY').split('\n')) {
    for (const p of riga.split(/(?<=[.!)"])\s+(?=[A-Z("●])|(?=●)/)) {
      const s = p.trim(); if (!s) continue;
      if (/^●/.test(s) && out.length) out[out.length - 1] += ' ' + s; else if (/^\(/.test(s) && out.length && !/[.]$/.test(out[out.length - 1])) out[out.length - 1] += ' ' + s; else out.push(s);
    }
  }
  return out;
}
const TURNO_SUO = /^either player can|\(quick effect\)|(?:during|in) (?:your opponent's|either player's|the opponent's|any|each player's) (?:turn|main phase|battle phase|standby|draw|end)|when (?:your opponent|an opponent)|(?:when|if) (?:a|an|another|any)\b[^:;]{0,90}\bis activated|if your opponent (?:normal|special|summon|adds|would)|each time your opponent|when (?:a |your opponent |an? )[^:;]{0,60}would be (?:normal |special |flip )?summoned/i;
/* condizione (prima dei due punti) ed effetto vero (dopo il costo) di una frase */
function parti(f) {
  const d = f.search(/:(?!\w)/), cond = d >= 0 ? f.slice(0, d) : (/^(.*?)(?:, you can|\byou can\b)/i.exec(f) || [, f])[1];
  let eff = d >= 0 ? f.slice(d + 1) : f; const pv = eff.indexOf(';'); if (pv >= 0) eff = eff.slice(pv + 1);
  return { cond: cond.toLowerCase(), eff: eff.toLowerCase(), tutto: f.toLowerCase() };
}
function tipoNegate(cond) {
  if (/includes? (?:any|an?|the)|that targets|that would|by the effect|except/.test(cond) && /effect/.test(cond)) return 'mirata';
  const c = cond.replace(/you control[^,]*/g, ''), s = /spell/.test(c), t = /trap/.test(c), m = /monster(?:'s)? effect|effect monster|effect of an? [^,]*monster|monster card|monster [^,]{0,30}activates/.test(c);
  if (s && t && m) return 'omni'; if (s && t) return 'mt'; if (m && !s && !t) return 'mostro'; if (s) return 'magia'; if (t) return 'trappola';
  return 'omni';
}
function tipi(f, permanente) {
  const { cond, eff, tutto } = parti(f), T = [];
  if (permanente) {
    if (/(?:your opponent|neither player|players?|opponent's [^.]{0,60}) can(?:not| only)|neither player can|cannot (?:be )?(?:activate|added|special summon)|negate (?:the activated effects|(?:the effects of )?(?:all|any))|effects? [^.]{0,60}(?:are|is) negated|is banished instead|are banished instead/.test(tutto)
      && !/can(?:not)? (?:be )?target|^cannot be (?:special|normal)|cannot be destroyed|in response|cannot activate (?:cards or effects|their effects)[^.]{0,30}when|^you cannot|for the rest of this turn|cannot attack/.test(tutto) && !/^you /.test(tutto)) T.push('blocco');
    return T;
  }
  if (/negate the summon or (?:the )?activation/.test(eff)) T.push('evoc', tipoNegate(cond.split(/\bor\b(?= (?:when |if )?an? )/).slice(1).join(' or ') || cond));
  else if (/negate (?:the|that|its) (?:normal |special |flip |or )*summon|would be [^:]{0,30}summoned/.test(tutto) && /negate/.test(tutto) && !/activat/.test(cond)) T.push('evoc');
  else if (/negate (?:the|that|its) (?:spell|trap|card|monster|\/| )*(?:activation|effect\b)/.test(eff) && /activat/.test(cond)) T.push(tipoNegate(cond));
  else if (/negate (?:the|that) attack/.test(tutto)) T.push('attacco');
  else if (/negate[^.;]{0,90}effects?|effects? (?:are|is) negated|has its effects negated|have their effects negated/.test(eff)) T.push('campo');
  if (T.length && T[0] !== 'campo' && T[0] !== 'attacco') return T;       // «nega e distruggi»: è una sola interruzione, il negate
  const suo = /opponent|on the field|that (?:target|card|monster)|\bit\b|\bthem\b|both|those|all |other/.test(eff);
  if (/\bbanish(?!ed instead)/.test(eff) && suo && !/banish [^.;]{0,30}from (?:your opponent's|their) hand/.test(eff) && !/banish (?:it|them) (?:when|if)|when it leaves the field|banish this card/.test(eff) && !(/banish [^.;]{0,60}from your (?:gy|deck|hand|extra)/.test(eff) && !/opponent|field/.test(eff))) T.push('bandisci');
  if (/\bdestroy/.test(eff) && suo && !/destroy (?:it|this card) during the end phase|destroy this card/.test(eff)) T.push('distruggi');
  if (/send [^.;]{0,100}to the gy/.test(eff) && /opponent|on the field|that (?:target|card|monster)|send (?:it|them)/.test(eff) && !/from your (?:deck|hand|extra)/.test(eff)) T.push('manda');
  if (/(?:return|shuffle|place) [^.;]{0,110}(?:to|into|on) [^.;]{0,30}(?:hand|deck)/.test(eff) && /opponent|on the field|that (?:target|card|monster)|return (?:it|them)|the hand/.test(eff) && !/(?:return|shuffle) [^.;]{0,60}(?:your|from the) (?:gy|banish|hand)/.test(eff)) T.push('rimbalza');
  if (/tribute (?:as many|all|1 monster your opponent|that)|opponent[^.;]{0,40}tribute/.test(tutto)) T.push('tributo');
  if (/(?:take|gain) control/.test(eff)) T.push('controllo');
  if (/(?:change|switch)[^.;]{0,80}face-down defense/.test(eff)) T.push('coperto');
  if (/(?:opponent|their)[^.;]{0,50}hand[^.;]{0,60}(?:discard|banish|send|shuffle)|(?:discard|banish)[^.;]{0,40}(?:opponent's|their) hand|(?:your opponent|they)[^.;]{0,20}(?:must )?discards?/.test(eff)) T.push('scarta');
  if (!T.length && /(?:your opponent|neither player|they) cannot|cards cannot be added|is banished instead|cannot (?:be )?(?:activated?|special summon)/.test(eff) && !/^\s*you cannot/.test(eff) && !/in response|cannot target|this turn you cannot|you cannot/.test(eff)) T.push('blocco');
  if (T.includes('campo') && /neither player can/.test(eff)) T.unshift('blocco');
  if (T[0] === 'campo' && /banish it, and if you do/.test(eff)) T.reverse();
  if (!T.length && /draw/.test(eff) && /each time|for the rest|this turn/.test(tutto)) T.push('pesca');
  if (!T.length && /(?:link|synchro|xyz|fusion|special) summon (?:\d|it|this|up to|as many|that)/.test(eff)) T.push('evoca');
  return T;
}
/* c = { name, desc, tipo: 'mostro'|'magia'|'trappola', continua (resta sul campo), rapida }
   dove = 'campo' | 'coperta' | 'mano' | 'cimitero'; campoVuoto, cimiteroVuoto = per le carte che lo chiedono (Impermanence, Fuwalos, Dimension Shifter)
   → [{ t: [tipi], frase, volte }] */
export function interruzioni(c, dove, { campoVuoto = false, cimiteroVuoto = false } = {}) {
  const F = frasi(c.desc), out = [], mostro = c.tipo === 'mostro';
  if (mostro && dove === 'coperta') return out;
  for (const f of F) {
    const l = f.toLowerCase();
    if (/^(?:you can (?:only )?(?:use|activate)|this card can only|you can only)/.test(l) && !/;/.test(l)) continue;
    const mano = /(?:discard|send|reveal|banish|tribute|special summon|show) (?:[^.;:]{0,40})?this card(?: [^.;:]{0,20})?(?:from your hand)?|this card (?:is )?(?:in|from) your hand|from your hand to the gy/.test(l) && /this card/.test(l) && !/special summon this card from your gy/.test(l);
    const cimi = /this card (?:is )?(?:in|from) (?:your|the) gy|banish this card from/.test(l);
    const attiva = /[:;]/.test(f) || /you can|either player can/.test(l);
    if (/when this card is activated/.test(l) || dove === 'mano' && (/if you control no (?:cards|monsters)/.test(l) && !campoVuoto || /if you have no cards in your gy/.test(l) && !cimiteroVuoto)) continue;
    let ok;
    if (dove === 'mano') ok = mostro ? mano && !cimi && TURNO_SUO.test(f) && attiva : c.tipo === 'trappola' && campoVuoto && /from your hand/.test(c.desc.toLowerCase()) && !cimi;
    else if (dove === 'cimitero') ok = cimi && (mostro ? TURNO_SUO.test(f) : c.tipo === 'trappola' ? !/your main phase|your turn/.test(l) : TURNO_SUO.test(f));
    else if (cimi || mostro && /(?:discard|reveal|send) this card|this card (?:is )?(?:in|from) your hand|this card from your hand/.test(l)) ok = false;
    else if (mostro || dove === 'campo' && c.tipo === 'magia') ok = TURNO_SUO.test(f) && attiva;
    else ok = dove === 'campo' || c.continua ? attiva && (c.tipo === 'trappola' || TURNO_SUO.test(f)) : c.tipo === 'trappola' || c.rapida;
    if (ok && /during your (?:main|battle|standby|draw|end) phase|during your turn/.test(l) && !/opponent's|quick effect|either player/.test(l)) ok = false;
    let T = ok ? tipi(f, false) : [];
    // effetti sempre attivi delle carte scoperte: «your opponent cannot…»
    if (!T.length && !cimi && (dove === 'campo' || dove === 'coperta' && c.tipo === 'trappola' && c.continua) && !/[:;]/.test(f)) T = tipi(f, true);
    if (T[0] === 'blocco' && !/[:;]/.test(f)) { const u = out.find(o => o.fisso); if (u) { u.frase += ' ' + f; continue; } out.push({ t: T, frase: f, volte: 1, fisso: true }); continue; }   // blocchi sempre attivi: uno solo per carta
    if (T.length) out.push({ t: T, frase: f, volte: /twice per turn|up to twice/.test(l) ? 2 : 1, subito: dove === 'campo' && /this card that was [^.;]{0,20}summoned this turn/.test(l) });   // subito = vale solo nel turno in cui è stata evocata (W:P Fancy Ball)
  }
  // «solo 1 effetto di questa carta per turno, una volta sola»: vale un'interruzione sola
  if (out.length > 1 && /only (?:use|activate) 1 [^.]{0,110}effects? (?:of [^.]{0,60})?per turn, and only once/i.test(c.desc)) return [{ t: [...new Set(out.flatMap(o => o.t))], frase: out.map(o => o.frase).join(' '), volte: 1 }];
  return out;
}
/* le copie della stessa carta condividono il limite «once per turn» scritto col nome? */
export const unaPerTurno = desc => /you can only (?:use|activate) (?:this|each|1|the|either)\b[^.]{0,140}(?:once per turn|per turn)/i.test(desc);

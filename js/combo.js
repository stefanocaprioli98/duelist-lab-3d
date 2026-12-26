/* ============================================================
   Duelist Lab 3D · COMBO (Deck › 🧩 Combo)
   Carichi un file di testo (il log di un replay, o appunti tuoi) e diventa uno schema a blocchi:
   mano di partenza → ogni passo con quello che produce → campo finale → interruzioni, contate e spiegate.
   La lettura del testo è in combo-lettura.js; qui ci sono schermata e salvataggio (dl3d-combo, solo su questo dispositivo).
   ============================================================ */
import { KEY } from '../config.js';
import * as M from '../core/motore.js';
import * as K from './mazzi.js';
import * as L from './combo-lettura.js';
import { openSheet, closeSheet, toast, readCard } from './scelte.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MAX = 30, MAX_TESTO = 300000;
const leggi = () => { try { return JSON.parse(localStorage.getItem(KEY.combo)) || []; } catch { return []; } };
function scrivi(l) { try { localStorage.setItem(KEY.combo, JSON.stringify(l)); return true; } catch { toast('Memoria del dispositivo piena: combo non salvata'); return false; } }

let ix = null, el = null, cur = null, errore = '', carico = null;   // ix = nomi delle carte; el = contenitore; cur = id della combo aperta
/* i nomi e i testi delle carte sono nel database del motore: la prima volta si scarica */
function pronto() {
  if (ix) return Promise.resolve();
  return carico || (carico = M.loadEngine().then(() => { ix = L.indice(M.allNames()); errore = ''; }).catch(e => { errore = String(e.message || e); throw e; }).finally(() => { carico = null; }));
}
export const aperta = () => !!cur;
export function chiudi() { cur = null; disegna(); }

export function mostraCombo(body) {
  el = body;
  disegna();
  if (!ix) { const r = () => leggi().length && disegna(); pronto().then(r, r); }
}
const visibile = () => el && el.isConnected && el.classList.contains('cb');
export function lascia() { if (el) { el.classList.remove('cb'); el.onclick = el.onchange = null; } el = null; }

/* ---------- lettura di una combo salvata ---------- */
const memo = new Map();
function modello(c) {
  const k = `${c.id}|${c.turno}|${c.testo.length}|${c.at}`;
  if (memo.has(k)) return memo.get(k);
  let x;
  if (L.eLog(c.testo)) {
    const T = L.turni(ix, c.testo).map(t => ({ ...t, blocchi: L.blocchi(ix, t) }));
    // turno da mostrare: quello scelto, o tra i primi tre quello con più mosse
    const primi = T.slice(0, 3), t = T[c.turno] || primi.reduce((a, b) => b.blocchi.length > a.blocchi.length ? b : a, primi[0]);
    const S = t && t.dopo && t.dopo[t.chi];
    x = { log: true, T, t: T.indexOf(t), mano: t ? t.mano : [], blocchi: t ? t.blocchi : [], ricostruito: false,
      campo: S ? [...S.m.map(c => ({ ...c, z: 'm' })), ...S.s.map(c => ({ ...c, z: 's' })), ...S.fz.map(c => ({ ...c, z: 'f' }))] : [], inMano: S ? S.hand : [], cimitero: S ? S.grave : [] };
  } else {
    const mie = [...new Set(K.allDecks().flatMap(d => d.cards || []).map(Number))].map(id => ({ id, i: M.info(id) })).filter(c => c.i).map(c => ({ id: c.id, name: c.i.name }));
    const a = L.appunti(ix, c.testo, mie);
    x = { log: false, T: [], t: 0, mano: a.mano, blocchi: a.blocchi, ricostruito: a.ricostruito, campo: a.campo.filter(c => !c.hand && !c.grave).map(c => ({ ...c, z: tipoDi(c.id) === 'mostro' ? 'm' : 's' })),
      inMano: a.campo.filter(c => c.hand), cimitero: a.campo.filter(c => c.grave) };
  }
  x.inter = interruzioni(x);
  memo.clear(); memo.set(k, x);
  return x;
}
function tipoDi(id) { const i = M.info(id), t = i ? i.data.type : 1; return t & M.T.MONSTER ? 'mostro' : t & M.T.SPELL ? 'magia' : 'trappola'; }

/* tutte le interruzioni del campo finale: [{ k, c, dove, t, frase, volte, conta }] */
function interruzioni(x) {
  const out = [], viste = new Set(), vuoto = { campoVuoto: !x.campo.length, cimiteroVuoto: !x.cimitero.length };
  const vedi = (c, dove) => {
    const i = M.info(c.id); if (!i || c.neg) return;
    const t = i.data.type, tipo = tipoDi(c.id);
    // il limite «once per turn» scritto col nome vale per tutte le copie
    if (L.unaPerTurno(i.desc)) { if (viste.has(c.id + dove)) return; viste.add(c.id + dove); }
    L.interruzioni({ name: i.name, desc: i.desc, tipo, continua: !!(t & (tipo === 'magia' ? 0xA0000 : 0x20000)), rapida: !!(t & 0x10000) && tipo === 'magia' }, dove, vuoto).forEach((o, n) => {
      if (x.log && t & M.T.XYZ && c.mat && !c.mat.length && /detach|has material/i.test(o.frase)) return;   // Xyz rimasto senza materiali
      const copie = L.unaPerTurno(i.desc) ? 1 : c.n || 1, k = `${c.id}:${dove}:${n}`, gia = out.find(q => q.k === k);
      if (gia) gia.volte += o.volte * copie; else out.push({ k, c, dove, t: o.t, frase: o.frase, volte: o.volte * copie, conta: !!L.INTER[o.t[0]][2] && !o.subito, subito: o.subito });
    });
  };
  for (const c of x.campo) vedi(c, c.giu ? 'coperta' : 'campo');
  for (const c of x.inMano) vedi(c, 'mano');
  for (const c of x.cimitero) vedi(c, 'cimitero');
  return out;
}
const conta = (o, c) => (c.scelte && o.k in c.scelte ? c.scelte[o.k] : o.conta);
const nomeTipo = t => t.map(q => L.INTER[q][0]).join(' + ');

/* ---------- schermata ---------- */
function disegna() {
  if (!el || !el.isConnected) return;
  el.classList.add('cb');
  const lista = leggi(), c = cur && lista.find(q => q.id === cur);
  if (!c) cur = null;
  if (!ix && (c || lista.length)) { el.innerHTML = errore ? `<p class="small">Non riesco a caricare il database delle carte: ${esc(errore)}</p><button class="btn" data-c="riprova">Riprova</button>` : '<p class="muted small">Carico il database delle carte… (la prima volta serve internet)</p>'; eventi(); return; }
  if (c) try { dettaglio(c); } catch (e) { console.error(e); el.innerHTML = `<button class="btn" data-c="indietro">← Combo</button><p class="small">Non riesco a leggere questo testo: ${esc(e.message)}</p><button class="btn" data-c="testo">✎ Vedi il testo</button>`; }
  else elenco(lista);
  eventi();
}
const img = (id, cls = '') => `<img class="${cls}" src="${M.imgS(id)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`;
const mini = c => `<button class="cb-m${c.giu ? ' giu' : ''}" data-g="${c.id}" title="${esc(c.name)}">${img(c.id)}<span>${esc(c.name)}${c.n > 1 ? ` <b>×${c.n}</b>` : ''}</span></button>`;
const fila = l => l.length ? `<div class="cb-fila">${l.map(c => `<button data-g="${c.id}" class="cb-k${c.giu ? ' giu' : ''}" title="${esc(c.name)}" aria-label="${esc(c.name)}">${img(c.id)}${c.giu ? '<i>coperta</i>' : ''}${c.n > 1 ? `<b>×${c.n}</b>` : ''}</button>`).join('')}</div>` : '<p class="muted small">Nessuna carta.</p>';

function elenco(lista) {
  el.innerHTML = `<div class="db-sec-h"><h2>Le mie combo</h2><span class="muted small">${lista.length}</span></div>
    <div class="row db-new"><button class="btn primary" data-c="file">📄 Carica file .txt</button><button class="btn" data-c="incolla">✎ Scrivi o incolla</button></div>
    ${lista.length ? `<div class="db-list">${lista.map(c => { const x = (() => { try { return modello(c); } catch { return null; } })(), n = x ? x.inter.filter(o => conta(o, c)).reduce((s, o) => s + o.volte, 0) : 0, cop = x && (x.campo.find(q => q.z === 'm' && !q.giu) || x.campo[0] || x.blocchi.flatMap(b => b.c)[0]);
      return `<button class="db-deck" data-apri="${c.id}"><span class="db-thumb cb-cop">${cop ? `<img src="${M.imgArt(cop.id)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span><span class="cb-inf"><b>${esc(c.nome)}</b><small>${x ? `${passi(x)} passi · ${n === 1 ? '1 interruzione' : n + ' interruzioni'}` : 'testo non leggibile'}</small></span></button>`; }).join('')}</div>` : ''}
    <div class="cb-aiuto"><h3>Cosa posso caricare</h3>
      <p class="small"><b>Il log di un duello.</b> In 🎬 Replay tocca 📝, poi «🧩 Schema della combo»: arriva qui da solo. Va bene anche il .txt scaricato.</p>
      <p class="small"><b>Appunti tuoi</b>, un passo per riga, con i nomi inglesi delle carte:</p>
      <pre>Mano: Snake-Eye Ash
Normal Snake-Eye Ash, cerca Snake-Eyes Poplar
Special Snake-Eyes Poplar, cerca Original Sinful Spoils - Snake-Eye
Link Snake-Eye Ash + Snake-Eyes Poplar → I:P Masquerena
Campo finale: I:P Masquerena, Infinite Impermanence coperta</pre></div>`;
}
const passi = x => x.blocchi.filter(b => !b.opp).length;

const VERBO = { aggiunge: ['🔎', 'aggiunge alla mano'], evoca: ['✦', 'evoca'], manda: ['⬇', 'manda al Cimitero'], scarta: ['🗑', 'scarta'], bandisce: ['🌀', 'bandisce'], distrugge: ['💥', 'distrugge'], riprende: ['↩', 'riprende'],
  rimbalza: ['↩', 'fa tornare in mano'], rimette: ['🔁', 'rimette nel Deck'], pesca: ['🂠', 'pesca'], nega: ['⛔', 'nega'], materiale: ['⚙', 'materiali'], tributo: ['⚙', 'tributa'], stacca: ['⚙', 'stacca'], danni: ['💥', 'danni'], paga: ['💔', 'paga'], guadagna: ['💚', 'guadagna'], altro: ['→', ''] };
const COSTI = new Set(['materiale', 'tributo', 'stacca', 'paga']);
function blocco(b, n) {
  const titolo = b.k === 'evoca' ? (b.tipo ? `Evocazione ${b.tipo}` : 'Evocazione') : b.k === 'attiva' ? (b.effetto ? 'Attiva l\'effetto' : 'Attiva') : b.k === 'set' ? 'Posiziona' : b.k === 'pesca' ? 'Pesca' : b.k === 'attacca' ? 'Attacca' : 'Nota';
  const esce = o => { const [ic, v] = VERBO[o.v] || VERBO.altro;
    return `<li class="${o.costo || COSTI.has(o.v) ? 'costo' : ''}"><em>${ic} ${o.v === 'evoca' && o.tipo && o.tipo !== 'Speciale' ? `Evocazione ${o.tipo}` : o.costo ? 'costo: ' + v : v}${o.v === 'danni' ? (o.mio ? ' subiti' : ' all\'avversario') : ''}${o.da ? ` <small>${o.da}</small>` : ''}${o.testo ? ` <small>${esc(o.testo)}</small>` : ''}</em>${o.c.map(mini).join('')}</li>`; };
  const prima = b.out.filter(o => o.costo || COSTI.has(o.v)), poi = b.out.filter(o => !prima.includes(o));
  const testo = b.eff && !poi.length ? b.eff : b.testo && (b.k === 'nota' || !b.c.length) ? b.testo : '';
  return `<li class="cb-b k-${b.k}${b.tipo ? ' t-' + b.tipo.replace(/\W/g, '') : ''}${b.opp ? ' opp' : ''}${b.neg ? ' neg' : ''}">
    <header><i>${b.opp ? '!' : n}</i><b>${b.opp ? 'Avversario · ' : ''}${titolo}</b>${b.da ? `<small>${b.da}</small>` : ''}${b.link > 1 ? `<small>Catena ${b.link}</small>` : ''}${b.neg ? '<u>negato</u>' : ''}</header>
    ${prima.length ? `<ul>${prima.map(esce).join('')}</ul>` : ''}
    ${b.c.length ? `<div class="cb-chi">${b.c.map(mini).join('')}</div>` : ''}
    ${b.tg && b.tg.length ? `<ul><li><em>🎯 bersaglio</em>${b.tg.map(mini).join('')}</li></ul>` : ''}
    ${poi.length ? `<ul class="poi">${poi.map(esce).join('')}</ul>` : ''}
    ${testo ? `<p class="cb-t">${esc(testo)}</p>` : ''}</li>`;
}
const DOVE = { campo: 'sul campo', coperta: 'coperta', mano: 'in mano', cimitero: 'nel Cimitero' };
function dettaglio(c) {
  const x = modello(c), si = x.inter.filter(o => conta(o, c)), tot = si.reduce((s, o) => s + o.volte, 0);
  const per = new Map(); for (const o of si) { const k = nomeTipo(o.t); per.set(k, { n: (per.get(k) || { n: 0 }).n + o.volte, neg: L.eNegate(o.t[0]) }); }
  const gruppi = [...per].sort((a, b) => b[1].neg - a[1].neg || b[1].n - a[1].n);
  let n = 0;
  el.innerHTML = `<div class="row cb-testa"><button class="btn" data-c="indietro">← Combo</button><input class="field" data-nome maxlength="60" value="${esc(c.nome)}" aria-label="Nome della combo"></div>
    <div class="row db-new"><button class="btn" data-c="testo">✎ Testo</button><button class="btn" data-c="elimina">🗑 Elimina</button></div>
    ${x.T.length > 1 ? `<label class="cb-turno small">Turno da mostrare <select class="field" data-turno>${x.T.map((t, i) => `<option value="${i}"${i === x.t ? ' selected' : ''}>Turno ${t.n} · ${t.chi} (${t.blocchi.length} mosse)</option>`).join('')}</select></label>` : ''}
    <a class="cb-riass" href="#" data-c="fine"><b>${passi(x)}</b> passi <span>→</span> <b>${x.campo.length}</b> carte sul campo <span>→</span> <b>${tot}</b> ${tot === 1 ? 'interruzione' : 'interruzioni'}</a>
    <section class="cb-z"><h3>🖐 ${x.log && x.T[x.t] && x.T[x.t].n > 1 ? 'Mano a inizio turno' : 'Mano di partenza'}</h3>${x.mano.length ? fila(x.mano) : '<p class="muted small">Non indicata nel testo.</p>'}</section>
    ${x.blocchi.length ? `<ol class="cb-flow">${x.blocchi.map(b => blocco(b, b.opp ? 0 : ++n)).join('')}</ol>` : '<p class="small">In questo turno non ho trovato mosse.</p>'}
    <section class="cb-z fine" id="cbfine"><h3>🏁 Campo finale</h3>${x.ricostruito ? '<p class="muted small">Ricostruito dai passi, può sbagliare: per fissarlo aggiungi al testo la riga «Campo finale: …».</p>' : ''}${fila(x.campo)}
      ${x.inMano.length ? `<h4>In mano</h4>${fila(x.inMano)}` : ''}</section>
    <section class="cb-z inter"><h3>⛔ Interruzioni <b>${tot}</b></h3>
      ${gruppi.length ? `<div class="cb-gr">${gruppi.map(([k, v]) => `<span class="${v.neg ? 'neg' : ''}"><b>${v.n}</b>${k}</span>`).join('')}</div>` : '<p class="small">Nel testo delle carte finali non ho trovato interruzioni.</p>'}
      ${x.inter.map(o => `<div class="cb-i${conta(o, c) ? '' : ' no'}">${`<button class="cb-k" data-g="${o.c.id}" aria-label="Leggi ${esc(o.c.name)}">${img(o.c.id)}</button>`}
        <div><b>${nomeTipo(o.t)}${o.volte > 1 ? ` ×${o.volte}` : ''}</b><span>${esc(o.c.name)} · ${DOVE[o.dove]}</span><small>${o.subito ? 'solo nel turno in cui è stata evocata' : o.t.map(q => L.INTER[q][1]).join('; ')}</small><details><summary>Testo dell'effetto</summary><p>${esc(o.frase)}</p></details></div>
        <button class="cb-si" data-si="${o.k}" role="switch" aria-checked="${!!conta(o, c)}" aria-label="Conta questa interruzione">${conta(o, c) ? '✓ conta' : 'non conta'}</button></div>`).join('')}
      <p class="muted small">Lette dal testo delle carte: controlla sempre quelle con condizioni particolari. Tocca «conta» per toglierne o aggiungerne una al totale.</p></section>`;
}

/* ---------- azioni ---------- */
function eventi() {
  el.onclick = e => {
    const b = e.target.closest('button, a[data-c]'); if (!b || !el.contains(b)) return;
    if (b.dataset.g) return readCard(+b.dataset.g);
    if (b.dataset.apri) { cur = b.dataset.apri; disegna(); return inCima(); }
    if (b.dataset.si) return cambia(c => { const o = modello(c).inter.find(q => q.k === b.dataset.si); c.scelte = Object.assign({}, c.scelte, { [o.k]: !conta(o, c) }); }, `[data-si="${b.dataset.si}"]`);
    const a = b.dataset.c;
    if (a === 'indietro') { chiudi(); inCima(); }
    else if (a === 'fine') { e.preventDefault(); el.querySelector('#cbfine').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (a === 'riprova') { errore = ''; disegna(); pronto().then(disegna, disegna); }
    else if (a === 'file') scegliFile();
    else if (a === 'incolla') foglioTesto(null);
    else if (a === 'testo') foglioTesto(leggi().find(q => q.id === cur));
    else if (a === 'elimina') { const c = leggi().find(q => q.id === cur), s = openSheet(`<h2 class="q">Eliminare «${esc(c.nome)}»?</h2><div class="row"><button class="btn" data-no>Annulla</button><button class="btn primary" data-ok>Elimina</button></div>`);
      s.querySelector('[data-no]').onclick = closeSheet; s.querySelector('[data-ok]').onclick = () => { closeSheet(); scrivi(leggi().filter(q => q.id !== c.id)); chiudi(); toast('Combo eliminata'); }; }
  };
  el.onchange = e => {
    const t = e.target;
    if ('nome' in t.dataset) return cambia(c => { c.nome = t.value.trim() || c.nome; }, null, false);
    if ('turno' in t.dataset) return cambia(c => { c.turno = +t.value; });
  };
}
/* fuori dalla schermata: se si ridisegna mentre scegli il file, il file non va perso */
let scelta = null;
function scegliFile() {
  scelta = Object.assign(document.createElement('input'), { type: 'file', accept: '.txt,.log,.md,text/plain', multiple: true });
  scelta.onchange = () => { const f = [...scelta.files]; if (f.length) carica(f); };
  scelta.click();
}
const inCima = () => { const p = el && el.closest('.hpage'); if (p) p.scrollTop = 0; };
function cambia(f, fuoco, ridisegna = true) {
  const l = leggi(), c = l.find(q => q.id === cur); if (!c) return;
  f(c); scrivi(l); if (!ridisegna) return;
  disegna(); if (fuoco) el.querySelector(fuoco)?.focus({ preventScroll: true });
}
async function carica(files) {
  let ok = 0;
  for (const f of files) {
    if (f.size > MAX_TESTO * 2) { toast(`«${f.name}» è troppo grande`); continue; }
    if (await aggiungi(await f.text(), f.name.replace(/\.(txt|log|md)$/i, ''), files.length === 1)) ok++;
  }
  if (files.length > 1) { toast(`${ok} combo caricate`); disegna(); }
}
/* si salva solo quello che serve allo schema: niente elenco dei deck, e nei log lunghi solo i primi turni */
function riduci(t) {
  t = t.replace(/\r/g, '').replace(/\n════+ DECK USATI[^]*$/, '\n');
  if (!L.eLog(t) || t.length < 40000) return t;
  const p = t.split(/(?=^════+ Turno )/m); let s = p[0];
  for (let i = 1; i < p.length && (i < 4 || s.length + p[i].length < 40000); i++) s += p[i];
  return s;
}
/* aggiunge una combo da un testo; true se è stata salvata */
export async function aggiungi(testo, nome, apri = true) {
  testo = riduci(String(testo)).slice(0, MAX_TESTO);
  if (!testo.trim()) { toast('Il testo è vuoto'); return false; }
  if (!ix) toast('Carico il database delle carte…');
  try { await pronto(); } catch { disegna(); toast('Serve internet la prima volta, per il database delle carte'); return false; }
  const c = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at: Date.now(), nome: (nome || '').slice(0, 60) || 'Combo', testo };
  const x = modello(c);
  if (!x.blocchi.some(b => b.c.length)) { toast('Non ho trovato carte in questo testo: servono i nomi inglesi completi'); return false; }
  const l = leggi(); if (l.length >= MAX) { toast(`Massimo ${MAX} combo: eliminane una`); return false; }
  if (!scrivi([c, ...l])) return false;
  if (apri) { cur = c.id; if (visibile()) { disegna(); inCima(); } }
  return true;
}
function foglioTesto(c) {
  const s = openSheet(`<h2 class="q">${c ? 'Testo della combo' : 'Nuova combo'}</h2>
    <p class="small muted">Un passo per riga, con i nomi inglesi delle carte. «Mano:» e «Campo finale:» sono facoltative.</p>
    ${c ? '' : '<input class="field" id="cbn" maxlength="60" placeholder="Nome della combo">'}
    <textarea class="rplog cb-ta" id="cbt" spellcheck="false" placeholder="Incolla qui il log o scrivi i passi"></textarea>
    <button class="btn primary" id="cbok">${c ? 'Salva' : 'Crea lo schema'}</button>`, { tall: true });
  const ta = s.querySelector('#cbt'); if (c) ta.value = c.testo;
  s.querySelector('#cbok').onclick = async () => {
    if (c) { if (!ta.value.trim()) return toast('Il testo è vuoto'); closeSheet(); return cambia(q => { q.testo = riduci(ta.value).slice(0, MAX_TESTO); q.at = Date.now(); delete q.scelte; delete q.turno; }); }
    if (await aggiungi(ta.value, s.querySelector('#cbn').value.trim())) closeSheet();
  };
}

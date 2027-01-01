/* ============================================================
   Duelist Lab 3D · DECK › BANLIST: le liste ufficiali, divise per formato
   Modern (TCG), Edison (marzo 2010) e OCG (Giappone, solo da consultare: nel gioco non c'è quel formato).
   Dati e aggiornamento in banlist.js; carte, immagini e scheda le passa deckbuilder.js (D).
   Ci si arriva anche toccando «Edison: …» o «Modern: …» nella scheda di una carta: in quel caso c'è il tasto per tornare.
   ============================================================ */
import { KEY } from '../config.js';
import * as B from './banlist.js';
import * as K from './mazzi.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FORMATI = { modern: ['tcg', 'Modern', 'TCG'], edison: ['edison', 'Edison', 'Marzo 2010'], ocg: ['ocg', 'OCG', 'Giappone'] };
const INFO = { modern: 'La lista TCG di Konami per Europa e America: vale per i deck Modern.',
  edison: 'La lista di marzo 2010, quella del torneo di Edison: è storica e non cambia più.',
  ocg: 'La lista ufficiale di Konami per Giappone e Asia. Solo da consultare: i deck del gioco seguono Modern o Edison.' };
const GRUPPI = ['Proibite', 'Limitate', 'Semi-Limitate'], UNA = ['Proibita', 'Limitata', 'Semi-Limitata', 'Libera'], QUANTE = ['nessuna copia', '1 copia', '2 copie'];
const dal = s => { const [a, m, g] = s.split('-').map(Number), t = new Date(a, m - 1, g).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }); return g === 8 || g === 11 ? 'dall’' + t : 'dal ' + (g === 1 ? t.replace('1', '1º') : t); };
const data = s => dal(s).replace(/^dal(l’| )/, '');
const el = () => document.getElementById('banx');
/* ordini: per stato (come la lista ufficiale), per uscita della carta (un blocco per anno), per lista in cui è entrata, per tipo */
const ORDINI = { stato: 'Stato', uscita: 'Uscita della carta', entrata: 'Entrata in banlist', tipo: 'Tipo di carta' };
const TIPI = [['normal', 'Mostri Normali'], ['effect', 'Mostri con Effetto'], ['ritual', 'Mostri Rituale'], ['fusion', 'Mostri Fusione'], ['synchro', 'Mostri Synchro'], ['xyz', 'Mostri Xyz'], ['link', 'Mostri Link'], ['pendulum', 'Mostri Pendulum'],
  ['s:Normal', 'Magie Normali'], ['s:Quick-Play', 'Magie Rapide'], ['s:Continuous', 'Magie Continue'], ['s:Equip', 'Magie Equipaggiamento'], ['s:Field', 'Magie Terreno'], ['s:Ritual', 'Magie Rituale'],
  ['t:Normal', 'Trappole Normali'], ['t:Continuous', 'Trappole Continue'], ['t:Counter', 'Contro-Trappole']];
let ordine = 'stato', vecchie = false; try { const o = localStorage.getItem(KEY.banOrdine); if (o && ORDINI[o.replace('-', '')]) { ordine = o.replace('-', ''); vecchie = o[0] === '-'; } } catch {}
let fmt = 'modern', futura = false, q = '', miei = false, cerca = 0, punta = null, D = null, torna = null;

/* ---------- pallino sulla categoria Banlist: c'è una lista che non hai ancora visto ---------- */
const firma = () => ['tcg', 'ocg'].map(x => B.inVigore(x).dal + '/' + ((B.prossima(x) || {}).dal || '')).join(' ');
const vista = () => { try { return localStorage.getItem(KEY.banVista); } catch { return null; } };
export function banPallino() { const b = document.querySelector('#dbx .db-tabs [data-tab=ban]'); if (b) b.classList.toggle('nuova', vista() !== firma()); }

const normale = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const nome = r => D.card(r[0]) ? D.nome(r[0]) : r[3];   // finché la carta non è scaricata (o senza internet) il nome è in inglese
/* carte che stanno in uno dei tuoi deck di questo formato */
function nelDeck() {
  const s = new Set(); if (fmt === 'ocg') return s;
  for (const d of [...K.labDecks(), ...K.myDecks()]) if ((d.rules || 'modern') === fmt) for (const l of Object.values(K.sections(d))) for (const id of l) s.add(+id);
  return s;
}
const lista = () => { const f = FORMATI[fmt][0]; return (futura && B.prossima(f)) || B.inVigore(f); };

function disegna() {
  const e = el(); if (!e) return;
  const f = FORMATI[fmt][0], pross = B.prossima(f); if (!pross) futura = false;
  const l = lista(), mia = mie(), nMie = l.c.filter(r => r[1] < 3 && mia(r)).length;
  if (!nMie) miei = false;
  const camb = l.c.filter(r => r[2] != null && r[2] !== r[1]), t = B.controllata();
  e.innerHTML = `<div class="seg nw-fmt" role="group" aria-label="Formato">${Object.entries(FORMATI).map(([k, x]) => `<button data-fmt="${k}" class="${k === fmt ? 'on' : ''}" aria-pressed="${k === fmt}">${x[1]}<small>${x[2]}</small></button>`).join('')}</div>
    <div class="nw-info"><p class="nw-data">${l === pross ? 'Annunciata, in vigore' : 'In vigore'} <b>${dal(l.dal)}</b></p>
      <p class="nw-conti">${GRUPPI.map((g, i) => `<span class="banst b${i}">${g} <b>${l.c.filter(r => r[1] === i).length}</b></span>`).join('')}</p>
      <p class="small muted">${INFO[fmt]}</p>
      <p class="small muted">${fmt === 'edison' ? '' : `Controllata ${new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })} alle ${new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })} · <button class="nw-agg" data-agg>Ricontrolla</button> · `}Fonte: <a href="https://yugipedia.com/wiki/${encodeURIComponent(l.pagina.replace(/ /g, '_'))}" target="_blank" rel="noopener">Yugipedia</a></p></div>
    ${pross ? `<button class="btn nw-pross" data-futura>${futura ? '‹ Torna alla lista in vigore' : `🔔 Nuova lista: in vigore ${dal(pross.dal)} ›`}</button>` : ''}
    <div class="nw-filtri"><input class="field" type="search" data-q placeholder="Cerca una carta della lista" aria-label="Cerca una carta della lista" autocomplete="off" value="${esc(q)}">${nMie ? `<button class="btn${miei ? ' primary' : ''}" data-miei aria-pressed="${miei}">★ Nei tuoi deck (${nMie})</button>` : ''}
      <label class="nw-ord"><span>Ordina per</span><select class="field" data-ordine>${Object.entries(ORDINI).map(([k, x]) => `<option value="${k}"${k === ordine ? ' selected' : ''}>${x}</option>`).join('')}</select></label><button class="btn nw-verso" data-verso></button></div>
    ${camb.length ? `<details class="more nw-camb"><summary>Cosa è cambiato con questa lista (${camb.length})</summary>${camb.map(r => `<button class="nw-riga" data-c="${r[0]}"><img src="${D.thumb(r[0])}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><b>${esc(nome(r))}</b><span><i class="banst b${r[2]}">${UNA[r[2]]}</i> → <i class="banst b${r[1]}">${UNA[r[1]]}</i></span></button>`).join('')}</details>` : ''}
    <div class="nw-corpo"></div>
    <p class="nw-vuoto muted" hidden></p>
    ${torna ? `<button class="btn primary nw-torna" data-torna>‹ ${esc(torna.testo)}</button>` : ''}`;
  corpo();
}
const mie = () => { const s = nelDeck(); return r => [r[0], ...r[4]].some(i => s.has(i)); };
/* i blocchi di carte nell'ordine scelto: [titolo, nota, carte] */
function blocchi(c) {
  if (ordine === 'stato') return GRUPPI.map((g, i) => [g, QUANTE[i], c.filter(r => r[1] === i)]);
  const conta = x => `${x.length} ${x.length === 1 ? 'carta' : 'carte'}`, uscita = r => r[fmt === 'ocg' ? 7 : 6] || '';
  if (ordine === 'tipo') {
    const noti = new Set(TIPI.map(x => x[0])), altre = c.filter(r => !noti.has(r[5]));
    return [...TIPI.map(([k, n]) => [n, c.filter(r => r[5] === k)]), ['Altre', altre]].map(([n, x]) => [n, conta(x), x.sort((a, b) => a[1] - b[1])]);
  }
  const k = ordine === 'uscita' ? r => uscita(r).slice(0, 4) : r => r[8] || '', verso = vecchie ? 1 : -1, g = new Map();
  for (const r of c) g.has(k(r)) ? g.get(k(r)).push(r) : g.set(k(r), [r]);
  return [...g].sort(([a], [b]) => !a ? 1 : !b ? -1 : a < b ? -verso : verso).map(([a, x]) => [!a ? 'Data non disponibile' : ordine === 'uscita' ? a : data(a), conta(x),
    x.sort((a, b) => ordine === 'uscita' ? (uscita(a) < uscita(b) ? -verso : uscita(a) > uscita(b) ? verso : a[1] - b[1]) : a[1] - b[1])]);
}
function corpo() {
  const e = el(), mia = mie(), conData = ordine === 'uscita', v = e.querySelector('[data-verso]');
  const carta = r => `<button class="dcard" data-c="${r[0]}" data-n="${esc(normale(r[3]))}"${mia(r) ? ' data-mia' : ''}><img src="${D.thumb(r[0])}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><i class="ban b${r[1]}" title="${UNA[r[1]]}">${r[1] === 0 ? '✕' : r[1]}</i>${mia(r) ? '<i class="nw-mia" title="È in un tuo deck">★</i>' : ''}<span>${esc(nome(r))}</span>${conData && r[fmt === 'ocg' ? 7 : 6] ? `<small>${r[fmt === 'ocg' ? 7 : 6].split('-').reverse().join('/')}</small>` : ''}</button>`;
  e.querySelector('.nw-corpo').innerHTML = blocchi(lista().c.filter(r => r[1] < 3)).filter(b => b[2].length).map(([t, n, x]) => `<section class="nw-gr"><h3>${t} <small>${n}</small></h3><div class="db-grid big">${x.map(carta).join('')}</div></section>`).join('');
  v.hidden = ordine === 'stato' || ordine === 'tipo'; v.textContent = vecchie ? '↑ Dalla più vecchia' : '↓ Dalla più recente';
  filtra();
}
function salvaOrdine() { try { localStorage.setItem(KEY.banOrdine, (vecchie ? '-' : '') + ordine); } catch {} corpo(); }
/* la ricerca guarda il nome italiano e quello inglese */
function filtra() {
  const e = el(), p = normale(q).split(' ').filter(Boolean); let n = 0;
  e.querySelectorAll('.nw-gr').forEach(g => {
    let v = 0;
    g.querySelectorAll('.dcard').forEach(b => { const t = b.dataset.n + ' ' + normale(b.querySelector('span').textContent), ok = (!miei || 'mia' in b.dataset) && p.every(x => t.includes(x)); b.hidden = !ok; if (ok) v++; });
    g.hidden = !v; n += v; if (ordine !== 'stato') g.querySelector('h3 small').textContent = `${v} ${v === 1 ? 'carta' : 'carte'}`;
  });
  const c = e.querySelector('.nw-camb'); if (c) c.hidden = !!p.length || miei;
  const m = e.querySelector('.nw-vuoto'); m.hidden = !!n; if (!n) m.textContent = 'Nessuna carta con questo nome in questa lista.';
}
/* nomi italiani delle carte mai viste: si scaricano e si scrivono al loro posto, senza ridisegnare la pagina */
async function nomi() {
  const l = lista(), manca = l.c.filter(r => r[0] && !D.card(r[0])).map(r => r[0]);
  if (!manca.length) return;
  try { await D.ensureCards(manca); } catch { return; }
  if (lista() !== l || !el()) return;
  const m = new Map(l.c.map(r => [r[0], r]));
  el().querySelectorAll('.dcard').forEach(b => { b.querySelector('span').textContent = nome(m.get(+b.dataset.c)); });
  el().querySelectorAll('.nw-riga').forEach(b => { b.querySelector('b').textContent = nome(m.get(+b.dataset.c)); });
  if (q) filtra();
}
/* arrivo dalla scheda di una carta: la si porta in vista e la si fa lampeggiare */
function mostra() {
  if (!punta) return;
  const r = lista().c.find(r => r[1] < 3 && [r[0], ...r[4]].includes(punta)), b = r && el().querySelector(`.nw-gr .dcard[data-c="${r[0]}"]`); punta = null;
  if (!b) return;
  b.scrollIntoView({ block: 'center' }); b.classList.add('nw-qui'); setTimeout(() => b.classList.remove('nw-qui'), 3200);
}
function prepara(e) {
  e.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if ('torna' in b.dataset) { const t = torna; torna = null; t.vai(); }
    else if (b.dataset.fmt) { if (b.dataset.fmt !== fmt) { fmt = b.dataset.fmt; futura = miei = false; disegna(); nomi(); } }
    else if (b.dataset.c) { if (+b.dataset.c) D.peek(+b.dataset.c, fmt); }
    else if ('futura' in b.dataset) { futura = !futura; disegna(); nomi(); }
    else if ('verso' in b.dataset) { vecchie = !vecchie; salvaOrdine(); }
    else if ('miei' in b.dataset) { miei = !miei; disegna(); }
    else if ('agg' in b.dataset) { b.disabled = true; b.textContent = 'Controllo…'; ricontrolla(true, b); }
  });
  e.addEventListener('change', ev => { if (ev.target.matches('[data-ordine]')) { ordine = ev.target.value; salvaOrdine(); } });
  e.addEventListener('input', ev => { if (ev.target.matches('[data-q]')) { clearTimeout(cerca); cerca = setTimeout(() => { q = ev.target.value; filtra(); }, 120); } });
}
async function ricontrolla(subito, b) {
  try {
    const cambiata = await B.aggiorna(subito);
    if (el()) { if (cambiata) { disegna(); nomi(); } else if (subito) disegna(); segnaVista(); } else banPallino();
  } catch { if (b && b.isConnected) { b.disabled = false; b.textContent = 'Non riuscito: riprova'; } }
}
const segnaVista = () => { try { localStorage.setItem(KEY.banVista, firma()); } catch {} banPallino(); };
/* la categoria si apre: dove = { rules, id, torna: { testo, vai } } se si arriva dalla scheda di una carta */
export function mostraBanlist(body, dati, dove) {
  D = dati; body.onclick = null;
  if (dove) { fmt = dove.rules; futura = miei = false; q = ''; punta = dove.id; torna = dove.torna; }
  else if (!el()) torna = null;   // riaperta dalle categorie: niente da cui tornare
  if (!el()) { body.innerHTML = '<div id="banx"></div>'; prepara(el()); }
  disegna(); segnaVista(); mostra(); nomi(); ricontrolla(false);
}

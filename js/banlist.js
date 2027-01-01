/* ============================================================
   Duelist Lab 3D · BANLIST ufficiali (Deck › Banlist e controlli dei deck)
   - tcg = Modern, ocg = Giappone e Asia, edison = marzo 2010 (fissa).
   - Una copia sta nell'app (banlist-dati.js, creata da tools/banlist.mjs): c'è sempre, anche senza internet.
   - Le due liste vive si ricontrollano ogni 12 ore su Yugipedia, che ha una pagina per ogni lista con la data di inizio
     e lo stato precedente delle carte. YGOPRODeck arriva dopo (l'OCG di gennaio 2027 mancava) e salta qualche carta (Maliss).
   - Una lista annunciata ma non ancora in vigore sta in «prossima» ed entra da sola nel giorno giusto.
   Una lista = { pagina, dal: 'AAAA-MM-GG', al, c: [[id, stato, prima, nome inglese, [altre illustrazioni]], …] }
   stato e prima: 0 Proibita, 1 Limitata, 2 Semi-Limitata, 3 Libera, null = prima è uguale (non è cambiata).
   ============================================================ */
import { KEY } from '../config.js';
import { DATI } from './banlist-dati.js';

const WIKI = 'https://yugipedia.com/api.php?format=json&origin=*&';
const YGOPRO = 'https://db.ygoprodeck.com/api/v7/cardinfo.php?';
const CAT = { tcg: 'Category:TCG Advanced Format Forbidden & Limited Lists', ocg: 'Category:OCG Forbidden & Limited Lists' };
const MESI = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const STATO = { forbidden: 0, limited: 1, semi_limited: 2, no_longer_on_list: 3 };
const PRIMA = { forbidden: 0, limited: 1, 'semi-limited': 2, unlimited: 3 };
const OGNI = 12 * 36e5;
const due = n => String(n).padStart(2, '0');
const oggi = () => { const d = new Date(); return `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`; };
const dataDi = s => { const m = /(\w+) (\d{1,2}), (\d{4})/.exec(s || ''), k = m ? MESI.indexOf(m[1]) : -1; return k < 0 ? '' : `${m[3]}-${due(k + 1)}-${due(m[2])}`; };
const chiave = n => n.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');   // «Maliss <P> Dormouse» e «Maliss P Dormouse» sono la stessa carta

/* dal testo di una pagina di Yugipedia: date e carte (senza id) */
export function leggiPagina(pagina, testo) {
  const i = testo.indexOf('{{Limitation list'); if (i < 0) return null;
  const v = {}, c = []; let campo = '';
  for (const r of testo.slice(i).replace(/<!--[\s\S]*?-->/g, '').split('\n').slice(1)) {
    const m = /^\|\s*(\w+)\s*=\s*(.*)$/.exec(r);
    if (m) { campo = m[1]; if (!(campo in STATO)) v[campo] = m[2].trim(); if (!m[2] || !(campo in STATO)) continue; }
    else if (r.startsWith('}}')) break;
    if (!(campo in STATO)) continue;
    const [nome, resto = ''] = (m ? m[2] : r).split('//'), n = nome.replace(/\s*\(card\)\s*$/, '').trim(); if (!n) continue;
    const p = /prev::\s*([\w-]+)/.exec(resto);
    c.push([0, STATO[campo], p ? PRIMA[p[1].toLowerCase()] ?? null : null, n, []]);
  }
  const dal = dataDi(v.start_date);
  return dal && c.length >= 50 ? { pagina, dal, al: dataDi(v.end_date), c } : null;   // pagina a metà o rovinata: non si usa
}
/* id delle carte: prima quelle già note, poi YGOPRODeck per nome (a gruppi) e, se non basta, per nome simile */
export async function trovaId(lista, note) {
  const metti = (r, x) => { r[0] = +x.id; r[4] = (x.card_images || []).map(i => +i.id).filter(i => i !== +x.id); };
  for (const r of lista.c) { const k = note.get(chiave(r[3])); if (k) { r[0] = k[0]; r[4] = k[4]; } }
  const cerca = async q => { try { const j = await (await fetch(YGOPRO + q)).json(); return j.data || []; } catch { return []; } };
  let manca = lista.c.filter(r => !r[0]);
  for (let i = 0; i < manca.length; i += 30) {
    const g = manca.slice(i, i + 30), t = new Map((await cerca('name=' + encodeURIComponent(g.map(r => r[3]).join('|')))).map(x => [chiave(x.name), x]));
    for (const r of g) { const x = t.get(chiave(r[3])); if (x) metti(r, x); }
  }
  for (const r of lista.c.filter(r => !r[0])) {
    const x = (await cerca('fname=' + encodeURIComponent(r[3].split(/[^\p{L}\p{N}]+/u).filter(Boolean).join('%')))).find(x => chiave(x.name) === chiave(r[3]));
    if (x) metti(r, x);
  }
  return lista;
}
const wiki = async q => { const r = await fetch(WIKI + q); if (!r.ok) throw new Error('Yugipedia ' + r.status); return r.json(); };
const testoDi = p => { const r = ((p || {}).revisions || [])[0] || {}; return r.slots ? r.slots.main['*'] : r['*'] || ''; };
export async function pagine(titoli) {
  const j = await wiki('action=query&prop=revisions&rvprop=content&rvslots=main&titles=' + encodeURIComponent(titoli.join('|')));
  return Object.values(j.query.pages).map(p => leggiPagina(p.title, testoDi(p))).filter(Boolean);
}
/* le due liste più recenti di un formato: quella in vigore e, se c'è, quella annunciata */
export async function scarica(quale, note) {
  const j = await wiki('action=query&list=categorymembers&cmlimit=500&cmtype=page&cmtitle=' + encodeURIComponent(CAT[quale]));
  const quando = t => { const m = /^(\w+) (\d{4}) Lists \((?:TCG|OCG)\)$/.exec(t); return m && MESI.includes(m[1]) ? +m[2] * 12 + MESI.indexOf(m[1]) : 0; };
  const t = j.query.categorymembers.map(x => x.title).filter(quando).sort((a, b) => quando(b) - quando(a)).slice(0, 2);
  const l = (await pagine(t)).sort((a, b) => a.dal < b.dal ? -1 : 1);
  if (!l.length) throw new Error('Nessuna lista trovata');
  for (const x of l) await trovaId(x, note);
  return l;
}
export const noteDa = gruppi => new Map(gruppi.flat().flatMap(l => l.c).filter(r => r[0]).map(r => [chiave(r[3]), r]));

/* ---------- quello che usa l'app ---------- */
let salvate = null; try { salvate = JSON.parse(localStorage.getItem(KEY.banlist)); } catch {}
if (!salvate || salvate.v !== 2) salvate = null;   // prima della 1.2.0 qui c'era l'elenco di YGOPRODeck
const ultima = l => l[l.length - 1].dal;
/* se un aggiornamento dell'app porta una lista più nuova di quella salvata vale quella dell'app */
const liste = q => { const s = salvate && salvate[q]; return s && s.length && ultima(s) >= ultima(DATI[q]) ? s : DATI[q]; };
export const inVigore = q => { const l = liste(q), g = oggi(); return l.filter(x => x.dal <= g).pop() || l[0]; };
export const prossima = q => { const g = oggi(); return liste(q).find(x => x.dal > g) || null; };
/* quando è stata confrontata con la fonte l'ultima volta (millisecondi) */
export const controllata = () => Math.max(salvate ? salvate.t : 0, DATI.t);

const mappe = {};   // una mappa id → copie per formato, rifatta solo se cambia la lista in vigore
export function copie(q, id) {
  const l = inVigore(q), m = mappe[q] && mappe[q].l === l ? mappe[q] : (mappe[q] = { l, m: new Map(l.c.flatMap(r => [r[0], ...r[4]].map(i => [i, r[1]]))) });
  return m.m.get(+id) ?? 3;
}
/* ricontrolla le liste vive; true se è cambiato qualcosa */
let corsa = null;
export function aggiorna(subito) {
  if (corsa) return corsa;
  if (!subito && salvate && Date.now() - salvate.t < OGNI) return Promise.resolve(false);
  corsa = (async () => {
    const prima = JSON.stringify([liste('tcg'), liste('ocg')]), note = noteDa([DATI.tcg, DATI.ocg, DATI.edison, liste('tcg'), liste('ocg')]);
    const [tcg, ocg] = await Promise.all([scarica('tcg', note), scarica('ocg', note)]);
    salvate = { v: 2, t: Date.now(), tcg, ocg };
    try { localStorage.setItem(KEY.banlist, JSON.stringify(salvate)); } catch {}
    return JSON.stringify([liste('tcg'), liste('ocg')]) !== prima;
  })().finally(() => { corsa = null; });
  return corsa;
}

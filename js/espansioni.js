/* ============================================================
   Duelist Lab 3D · ESPANSIONI (filtro «Espansione» della ricerca carte, lo usa deckbuilder.js)
   - elenco delle uscite TCG di YGOPRODeck con data e numero di carte, dalla più recente; offline resta la copia salvata dal service worker
   espansioni() → [{ nome, titolo, data, anno, carte }] · filtroSet(nome) → parametri della ricerca · elencoHtml(lista, testo, scelta)
   ============================================================ */
const URL_SET = 'https://db.ygoprodeck.com/api/v7/cardsets.php';
const pulito = s => s.replace(/&apos;|&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* espansioni che il sito non trova per nome, perché nel suo database è scritto male: si chiedono le carte una per una */
const A_MANO = { 'Legendary 5D&apos;s Decks': '30983281,54656950,14558127,77202120,69167267,7602800,71645242,73580471,33698022,91351370,73218989,9012916,80254726,49003716,10602628,34976176,2009101,77152542,81105204,95040215,73652465,8571567,54594017,33236860,81470373,70465810,69973414,71187462,72714392,76913983,69031175,54082269,99092624,98884569,14087893,24224830,57496978,63436931,65681983,80054655,72218246,59839761,53855409,94145021,97474300,97268402,25789292,24299458,50091196,69584564,53503015,17201951,76524506,53325667,52038441,59438930,60643553,53567095,10045474,9742784,11069680,77075360,63977008,60800381,16327715,48686504,44887817,83764719,42141493,87126721,84192580,5318639,31006879,2295440,89932017,72924435,26118970,97682931,29177818,89252157,58062306,93708824,40139997,29107423,57458399,8529136,16449363,42711820,1050684,24696097,4290468,11747708,37799519,74892653,43834302,88901994,60306277,73628505,65079854,96363153,60283232,84335863,12213463,17720747' };

let pronte = null;
export function espansioni() {
  return pronte || (pronte = fetch(URL_SET).then(r => r.json()).then(l => l.map(x => ({ nome: x.set_name, titolo: pulito(x.set_name), data: /^[12]/.test(x.tcg_date || '') ? x.tcg_date : '', anno: /^[12]/.test(x.tcg_date || '') ? x.tcg_date.slice(0, 4) : '', carte: x.num_of_cards }))
    .sort((a, b) => b.data.localeCompare(a.data) || a.titolo.localeCompare(b.titolo))).catch(() => { pronte = null; throw new Error('Serve la connessione a internet'); }));
}
export const filtroSet = nome => A_MANO[nome] ? 'id=' + A_MANO[nome] : 'cardset=' + encodeURIComponent(nome);
export const nomeSet = (nome, anno) => pulito(nome) + (anno ? ` (${anno})` : '');
const semplice = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim();
/* l'elenco, diviso per anno; testo = parole del nome o anno, in qualunque ordine */
export function elencoHtml(lista, testo, scelta) {
  const parole = semplice(testo).split(' ').filter(Boolean), oggi = new Date().toISOString().slice(0, 10), l = lista.filter(x => { const t = semplice(x.titolo) + ' ' + x.anno; return parole.every(p => t.includes(p)); });
  if (!l.length) return '<p class="small muted">Nessuna espansione trovata.</p>';
  let anno = null, h = '';
  for (const x of l) {
    if (x.anno !== anno) { anno = x.anno; h += `<h4 class="es-anno">${anno || 'Senza data'}</h4>`; }
    const [a, m, g] = x.data.split('-'); h += `<button class="es-riga${x.nome === scelta ? ' on' : ''}" data-set="${esc(x.nome)}" data-anno="${x.anno}"><b>${esc(x.titolo)}</b><small>${x.data ? (x.data > oggi ? 'In arrivo il ' : '') + `${g}/${m}/${a} · ` : ''}${x.carte} ${+x.carte === 1 ? 'carta' : 'carte'}</small></button>`;
  }
  return h;
}

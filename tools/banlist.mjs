/* Crea js/banlist-dati.js, la copia delle banlist che sta nell'app (serve senza internet e alla prima apertura).
   L'app poi si aggiorna da sola: rifarla ogni tanto, quando esce una lista nuova.
   Uso: node tools/banlist.mjs   (dietro un proxy: NODE_USE_ENV_PROXY=1) */
import { writeFileSync, existsSync } from 'node:fs';
const dati = new URL('../js/banlist-dati.js', import.meta.url);
if (!existsSync(dati)) writeFileSync(dati, 'export const DATI = { t: 0, tcg: [], ocg: [], edison: [] };\n');
const B = await import('../js/banlist.js');
/* tutta la storia serve per «in lista dal»: si legge a gruppi di 50 pagine, con una pausa (Yugipedia blocca chi chiede troppo in fretta) */
const pausa = () => new Promise(r => setTimeout(r, 4000));
async function storia(quale) {
  const t = await B.titoli(quale), l = [];
  for (let i = 0; i < t.length; i += 50) { await pausa(); l.push(...await B.pagine(t.slice(i, i + 50), 1)); }
  l.sort((a, b) => a.dal < b.dal ? -1 : 1); for (const r of l[0].c) r[8] = l[0].dal;
  B.daQuando(l.slice(1), [l[0]]); console.log(quale, 'storia:', l.length, 'liste dal', l[0].dal); await pausa();
  return l;
}
const st = await storia('tcg'), so = await storia('ocg');
const edison = st.filter(x => x.pagina === 'March 2010 Lists (TCG)');
const g = new Date().toISOString().slice(0, 10), vive = l => { const v = l.filter(x => x.dal <= g).pop(); return l.filter(x => x === v || x.dal > g); };
const tcg = vive(st), ocg = vive(so);
for (const [i, x] of [...edison, ...tcg, ...ocg].entries()) await B.trovaId(x, B.noteDa([[...edison, ...tcg, ...ocg].slice(0, i)]));
const riga = l => `{pagina:${JSON.stringify(l.pagina)},dal:'${l.dal}',al:'${l.al}',c:[\n${l.c.map(r => JSON.stringify(r)).join(',\n')}]}`;
writeFileSync(dati, `/* Banlist ufficiali, copia dentro l'app: creata da tools/banlist.mjs (fonte: Yugipedia, id di YGOPRODeck). Non modificare a mano.
   Una riga = [id, stato, prima, nome inglese, altre illustrazioni, tipo, uscita TCG, uscita OCG, in lista dal]: vedi js/banlist.js */
export const DATI = { t: ${Date.now()},
tcg: [${tcg.map(riga).join(',')}],
ocg: [${ocg.map(riga).join(',')}],
edison: [${riga(edison[0])}] };
`);
for (const [n, l] of Object.entries({ tcg, ocg, edison })) for (const x of l) console.log(n, x.pagina, x.dal, [0, 1, 2, 3].map(s => x.c.filter(r => r[1] === s).length).join('/'), 'cambiate', x.c.filter(r => r[2] != null).length, 'senza id:', x.c.filter(r => !r[0]).map(r => r[3]).join(', ') || 'nessuna');

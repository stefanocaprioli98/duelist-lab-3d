/* Crea js/banlist-dati.js, la copia delle banlist che sta nell'app (serve senza internet e alla prima apertura).
   L'app poi si aggiorna da sola: rifarla ogni tanto, quando esce una lista nuova.
   Uso: node tools/banlist.mjs   (dietro un proxy: NODE_USE_ENV_PROXY=1) */
import { writeFileSync, existsSync } from 'node:fs';
const dati = new URL('../js/banlist-dati.js', import.meta.url);
if (!existsSync(dati)) writeFileSync(dati, 'export const DATI = { t: 0, tcg: [], ocg: [], edison: [] };\n');
const B = await import('../js/banlist.js');
const edison = await B.pagine(['March 2010 Lists (TCG)']);
await B.trovaId(edison[0], new Map());
const tcg = await B.scarica('tcg', B.noteDa([edison])), ocg = await B.scarica('ocg', B.noteDa([edison, tcg]));
const g = new Date().toISOString().slice(0, 10), vive = l => { const v = l.filter(x => x.dal <= g).pop(); return l.filter(x => x === v || x.dal > g); };
const riga = l => `{pagina:${JSON.stringify(l.pagina)},dal:'${l.dal}',al:'${l.al}',c:[\n${l.c.map(r => JSON.stringify(r)).join(',\n')}]}`;
writeFileSync(dati, `/* Banlist ufficiali, copia dentro l'app: creata da tools/banlist.mjs (fonte: Yugipedia, id di YGOPRODeck). Non modificare a mano.
   Una riga = [id, stato, prima, nome inglese, altre illustrazioni]: vedi js/banlist.js */
export const DATI = { t: ${Date.now()},
tcg: [${vive(tcg).map(riga).join(',')}],
ocg: [${vive(ocg).map(riga).join(',')}],
edison: [${riga(edison[0])}] };
`);
for (const [n, l] of Object.entries({ tcg, ocg, edison })) for (const x of l) console.log(n, x.pagina, x.dal, [0, 1, 2, 3].map(s => x.c.filter(r => r[1] === s).length).join('/'), 'cambiate', x.c.filter(r => r[2] != null).length, 'senza id:', x.c.filter(r => !r[0]).map(r => r[3]).join(', ') || 'nessuna');

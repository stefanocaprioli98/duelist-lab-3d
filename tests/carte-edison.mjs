/* Elenco delle carte utilizzabili in Edison: node tests/carte-edison.mjs */
import fs from 'node:fs';
import { CARTE_EDISON as C } from '../js/carte-edison.js';
let male = 0; const ok = (v, t) => { console.log(v ? 'OK  ' : 'MALE', t); if (!v) male++; };
const leggi = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
ok(C.size === 3784, 'numero di carte, illustrazioni comprese: ' + C.size);
for (const [id, n] of [[71564252, 'Thunder King Rai-Oh'], [44508094, 'Stardust Dragon'], [46986414, 'Dark Magician'], [26202165, 'Sangan'], [50321796, 'Brionac'], [31038159, 'Genesis Dragon']]) ok(C.has(id), n + ' dentro');
for (const [id, n] of [[13332685, 'Ame no Habakiri no Mitsurugi'], [14558127, 'Ash Blossom'], [70583986, 'Dewloren (Hidden Arsenal 2)'], [84013237, 'Number 39: Utopia']]) ok(!C.has(id), n + ' fuori');
const ban = [...leggi('../js/deckbuilder.js').match(/EDISON_BAN = \{(.*?)\}/)[1].matchAll(/(\d+):/g)].map(m => +m[1]);
ok(ban.length > 100 && ban.every(i => C.has(i)), `tutta la banlist di marzo 2010 è nell'elenco (${ban.length})`);
process.exit(male ? 1 : 0);

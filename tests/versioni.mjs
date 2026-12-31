/* L'effetto lo decide solo il formato: Edison = versione di allora, Modern = versione di oggi, anche se il deck chiede altro.
   Uso: node tests/versioni.mjs */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), realInit = createRequire(import.meta.url)('sql.js'), store = new Map();
globalThis.initSqlJs = () => realInit();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
console.warn = () => {}; console.debug = () => {};
const M = await import(pathToFileURL(path.join(root, 'core/motore.js')).href);
let male = 0; const ok = (v, t) => { console.log(v ? 'OK  ' : 'MALE', t); if (!v) male++; };
const V = Object.entries(M.ED_VERSIONI).map(([o, e]) => [+o, e]), oggi = V.map(x => x[0]), allora = V.map(x => x[1]);
const prova = async (rules, cards, versions, ai = 'normal') => { const x = { name: 'X', cards: [...cards, ...Array(10).fill(69140098)], versions }; const { cfg, missing } = await M.prepareDuel({ rules, rv: M.RULES_V, ai, speed: 'fast', mine: { ...x }, opp: { ...x } }); return { io: cfg.mine.cards.slice(0, cards.length), cpu: cfg.opp.cards.slice(0, cards.length), missing }; };
const uguali = (a, b) => a.length === b.length && a.every((c, i) => +c === +b[i]), forza = (da, a) => Object.fromEntries(da.map((c, i) => [c, a[i]]));
let r = await prova('edison', oggi); ok(uguali(r.io, allora) && uguali(r.cpu, allora) && !r.missing.length, `Edison: ${V.length} carte con la versione di allora`);
r = await prova('edison', oggi, undefined, 'hard'); ok(uguali(r.cpu, allora), 'Edison: anche per la CPU Difficile');
r = await prova('edison', oggi, forza(oggi, oggi)); ok(uguali(r.io, allora), 'Edison: il deck non può chiedere la versione di oggi');
r = await prova('modern', oggi); ok(uguali(r.io, oggi), 'Modern: versione di oggi');
r = await prova('modern', oggi, forza(oggi, allora)); ok(uguali(r.io, oggi), 'Modern: il deck non può chiedere la versione di allora');
r = await prova('modern', allora); ok(uguali(r.io, oggi), 'Modern: una carta col numero della versione Edison diventa quella di oggi');
process.exit(male ? 1 : 0);

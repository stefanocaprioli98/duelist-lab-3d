/* Banlist (js/banlist.js): lettura delle pagine di Yugipedia e copia dentro l'app. Uso: node tests/banlist.mjs (senza internet) */
import * as B from '../js/banlist.js';
import { DATI } from '../js/banlist-dati.js';
let ko = 0; const ok = (v, t) => { console.log(v ? 'OK  ' : 'KO  ', t); if (!v) ko++; };
const righe = (n, p) => Array.from({ length: n }, (_, i) => `${p} ${i}`).join('\n');
const pag = n => `testo\n{{Limitation list\n| start_date   = October 19, 2026\n| end_date     = \n| medium = TCG\n| forbidden    = \nMaliss P Dormouse // force-smw\nAerial Eater // prev::Unlimited\n${righe(n, 'Uno')}\n| limited      = \nVaso (card) // prev::Semi-Limited\n| semi_limited = \nDue\n| no_longer_on_list = \nTre // prev::Forbidden\n}}\n== Note ==\nAltro`;
const l = B.leggiPagina('x', pag(60)), r = n => (l.c.find(c => c[3] === n) || []).slice(1, 3).join();
ok(l.dal === '2026-10-19' && l.al === '' && l.c.length === 65, 'date e numero di carte');
ok(r('Maliss P Dormouse') === '0,' && r('Aerial Eater') === '0,3' && r('Vaso') === '1,2' && r('Due') === '2,' && r('Tre') === '3,0', 'stato e stato precedente');
ok(!B.leggiPagina('x', pag(5)) && !B.leggiPagina('x', 'niente'), 'pagina a metà o senza lista: scartata');
for (const [q, v] of Object.entries(DATI)) if (q !== 't') for (const x of v) ok(x.c.length > 100 && x.c.every(c => c[0] > 0 && c[1] >= 0 && c[1] <= 3) && /^\d{4}-\d\d-\d\d$/.test(x.dal), `${q} · ${x.pagina}: ${x.c.length} carte, tutte con id`);
for (const q of ['tcg', 'ocg', 'edison']) for (const x of DATI[q]) {
  const c = x.c.filter(r => r[1] < 3), strane = c.filter(r => !r[5] || !/^\d{4}-\d\d-\d\d$/.test(r[8]) || r[8] > x.dal || (r[2] != null && r[2] !== r[1]) !== (r[8] === x.dal));
  ok(!strane.length, `${q}: tipo e «in lista dal» coerenti coi cambi della lista ${strane.slice(0, 8).map(r => r[3] + ' ' + r[2] + '→' + r[1] + ' ' + r[8]).join('; ')}`);
  const senza = c.filter(r => !r[q === 'ocg' ? 7 : 6]); ok(senza.length < 2, `${q}: data di uscita (al massimo una senza) ${senza.map(r => r[3]).join('; ')}`);
}
const ed = B.inVigore('edison').c.find(r => r[3] === 'Dark Magician of Chaos'); ok(ed[6] === '2004-03-01', 'Dark Magician of Chaos: marzo 2004, non la ristampa');
const V = (dal, c) => ({ dal, c: c.map(([n, s]) => [1, s, null, n, [], '', '', '', '']) }), v1 = V('2030-01-01', [['A', 1], ['B', 0]]); v1.c[0][8] = '2020-01-01'; v1.c[1][8] = '2021-01-01';
const v2 = V('2030-04-01', [['A', 1], ['B', 1], ['C', 0]]); B.daQuando([V('2030-01-01', [['A', 1], ['B', 0]]), v2], [v1]);
ok(v2.c.map(r => r[8]).join() === '2020-01-01,2030-04-01,2030-04-01', 'lista nuova: chi non cambia tiene la sua data, chi cambia o entra prende la nuova');
const n = s => B.inVigore('edison').c.filter(c => c[1] === s).length;
ok(n(0) === 43 && n(1) === 70 && n(2) === 19, 'Edison: 43 proibite, 70 limitate, 19 semi-limitate');
ok(B.copie('edison', 26202165) === 1 && B.copie('edison', 46986414) === 3 && B.copie('edison', 18144507) === 0, 'Sangan 1, Mago Nero 3, Piumino dell\'Arpia 0 (anche con l\'altra illustrazione)');
process.exit(ko ? 1 : 0);

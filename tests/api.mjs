/* Prova di fase 1: un duello intero passando SOLO dall'API pubblica di core/motore.js
   (prepareDuel → startDuel → ganci setUI → answer), come farà la vista 3D.
   Il "giocatore" risponde da solo; la CPU gioca a livello Normale. Tempi accelerati 100 volte. */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const realInit = createRequire(import.meta.url)('sql.js');
globalThis.initSqlJs = () => realInit();
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
console.warn = () => {}; console.debug = () => {};

const M = await import(pathToFileURL(path.join(root, 'core/motore.js')).href);
const SAMPLE = [46986414, 46986414, 89631139, 89631139, 70781052, 70781052, 91152256, 91152256, 6368038, 6368038,
  40640057, 40640057, 38982356, 38982356, 15025844, 15025844, 77585513, 77585513, 4031928, 4031928,
  83764718, 12580477, 5318639, 5318639, 53129443, 19613556, 66788016, 66788016, 44095762, 44095762,
  62279055, 62279055, 97077563, 97077563, 4206964, 4206964, 72302403, 72302403, 25652259, 25652259];

const kinds = {}, asked = {}, toasts = [];
let renders = 0;
const fine = new Promise(res => {
  M.setUI({
    render() { renders++; const D = M.getDuel(); for (const f of D.fx) kinds[f.kind] = (kinds[f.kind] || 0) + 1; D.fx = []; },
    ask(req) { asked[req.type] = (asked[req.type] || 0) + 1; setTimeout(() => M.answer(M.proxyAnswer(req) || M.bot(req)), 0); },
    toast: t => toasts.push(t),
    showEnd: won => res(won)
  });
});
const t0 = Date.now();
const { cfg, missing } = await M.prepareDuel({ rules: 'edison', rv: M.RULES_V, ai: 'normal', speed: 'fast', mine: { name: 'Io', cards: SAMPLE }, opp: { name: 'CPU', cards: SAMPLE } });
const D = M.startDuel(cfg, { first: 'random' });
M.setTimeScale(100);
const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('il duello non è finito in 5 minuti')), 300000));
try {
  const won = await Promise.race([fine, timeout]);
  const rep = JSON.parse(localStorage.getItem('dl3d-replays') || '[]');
  console.log('carte mancanti:', missing.length ? missing : 'nessuna');
  console.log('vinto dal giocatore:', won, '| turni:', D.turn, '| LP:', D.lp, '| secondi:', Math.round((Date.now() - t0) / 1000));
  console.log('ridisegni:', renders, '| eventi per la grafica:', JSON.stringify(kinds));
  console.log('domande al giocatore per tipo:', JSON.stringify(asked));
  console.log('replay salvati in dl3d-replays:', rep.length, '| chiavi scritte:', [...store.keys()].join(', '));
  const bad = [...store.keys()].filter(k => !k.startsWith('dl3d-'));
  if (bad.length || !rep.length || !kinds.summon || !renders) { console.log('ERRORE'); process.exit(1); }
  console.log('OK');
  process.exit(0);
} catch (e) { console.log('ERRORE', e.message); process.exit(1); }

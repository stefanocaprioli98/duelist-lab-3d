/* Prova di fase 1: il motore estratto (core/motore.js) gioca ESATTAMENTE come quello di Duelist Lab v141.
   Scarica duel.js originale (commit 2e3c8c3) da GitHub, poi fa giocare CPU contro CPU gli stessi duelli
   (stesso seme del caso) con tutti e due e confronta ogni risposta data al motore, il registro, i LP e il vincitore.
   Uso: npm install && npm test   (serve la rete: database e script delle carte da GitHub) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const cache = path.join(here, '.cache');
const require = createRequire(import.meta.url);
const realInit = require('sql.js');

/* ---------- ambiente del browser simulato ---------- */
globalThis.initSqlJs = () => realInit();          // sql.js da npm (il percorso del browser non serve)
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.settings = {};                           // il duel.js originale le prende dall'app
globalThis.toast = () => {}; globalThis.dismissSheet = () => {}; globalThis.playSfx = () => {};
const memo = new Map(), realFetch = globalThis.fetch;
globalThis.fetch = (url, o) => {                    // stessa copia dei file per i due motori
  const k = String(url);
  if (!memo.has(k)) memo.set(k, realFetch(url, o).then(async r => ({ ok: r.ok, status: r.status, buf: await r.arrayBuffer() })));
  return memo.get(k).then(x => ({ ok: x.ok, status: x.status, arrayBuffer: async () => x.buf.slice(0), text: async () => new TextDecoder().decode(x.buf), json: async () => JSON.parse(new TextDecoder().decode(x.buf)) }));
};
console.warn = () => {};                            // avvisi degli script Lua

/* caso ripetibile */
let seedState = 1;
const seeded = () => { seedState = (seedState * 1103515245 + 12345) % 2147483648; return seedState / 2147483648; };
Math.random = seeded;

/* ---------- duel.js originale ---------- */
async function original() {
  fs.mkdirSync(cache, { recursive: true });
  const file = path.join(cache, 'duel.js');
  if (!fs.existsSync(file)) {
    const r = await realFetch('https://raw.githubusercontent.com/stefanocaprioli98/combo-lab/2e3c8c3/duel.js');
    if (!r.ok) throw new Error('duel.js originale non scaricato: ' + r.status);
    let src = await r.text();
    src += '\nexport const _t2 = { createDuel, onMsg, send, aiAnswer, bot, proxyAnswer, loadData, resolveDeck, prepareScripts, readState, RULES_V, get D() { return D; }, set D(v) { D = v; }, get E() { return E; } };\n';
    fs.writeFileSync(file, src);
  }
  fs.cpSync(path.join(root, 'engine'), path.join(cache, 'engine'), { recursive: true });
  fs.writeFileSync(path.join(cache, 'arena.js'), 'export const startArena = () => {}, stopArena = () => {}, showFieldArt = () => {}, shatterFieldArt = () => {}, setArenaPaused = () => {};\n');
  fs.writeFileSync(path.join(cache, 'gl-fx.js'), ['setFxClock', 'setFxLevel', 'fxOn', 'fxLand', 'fxImpact', 'fxEmbers', 'fxActivate', 'fxBossEmbers', 'fxIce', 'fxHit', 'fxTrail', 'fxStrike', 'fxLift', 'fxCharge', 'fxSlow', 'fxSlash', 'fxFinisher'].map(n => `export const ${n} = () => {};`).join('\n'));
  const m = await import(pathToFileURL(file).href);
  return m._t2;
}

const SAMPLE = [46986414, 46986414, 89631139, 89631139, 70781052, 70781052, 91152256, 91152256, 6368038, 6368038,
  40640057, 40640057, 38982356, 38982356, 15025844, 15025844, 77585513, 77585513, 4031928, 4031928,
  83764718, 12580477, 5318639, 5318639, 53129443, 19613556, 66788016, 66788016, 44095762, 44095762,
  62279055, 62279055, 97077563, 97077563, 4206964, 4206964, 72302403, 72302403, 25652259, 25652259];

const ser = v => JSON.stringify(v, (k, x) => typeof x === 'bigint' ? x.toString() + 'n' : x);

/* un duello CPU contro CPU, da cima a fondo, senza grafica */
async function play(M, rules, seed, lvl) {
  const cfg0 = { rules, rv: M.RULES_V, ai: lvl, mine: { name: 'A', cards: SAMPLE.slice() }, opp: { name: 'B', cards: SAMPLE.slice() } };
  await M.loadData(() => {});
  const rm = M.resolveDeck(cfg0.mine, rules, cfg0.rv), ro = M.resolveDeck(cfg0.opp, rules, cfg0.rv);
  const cfg = Object.assign({}, cfg0, { mine: Object.assign({}, cfg0.mine, rm), opp: Object.assign({}, cfg0.opp, ro) });
  await M.prepareScripts([...cfg.mine.cards, ...cfg.opp.cards]);
  seedState = seed;
  M.D = null;
  M.createDuel(cfg, 'me');
  const D = M.D, E = M.E;
  D.sim = true;                                      // come i "duelli ombra": niente pause per le animazioni
  const cpu = 1 - D.me, trace = [];
  let steps = 0;
  while (steps++ < 30000) {
    const st = E.core.duelProcess(D.h);
    for (const m of E.core.duelGetMessage(D.h)) M.onMsg(m);
    D.fx = [];
    if (D.over || st === 0 /* END */) break;
    if (st !== 1 /* WAITING */) continue;
    const req = D.req;
    if (!req) break;
    const resp = req.player === cpu ? (M.aiAnswer(req, lvl) || M.bot(req)) : (M.proxyAnswer(req) || M.bot(req));
    trace.push(req.type + ':' + ser(resp));
    M.send(resp);
  }
  // della cronologia si confronta quante righe ha, non il testo: qui le frasi sono più ricche (nomi di chi attacca, carte posizionate)
  const out = { steps, turn: D.turn, winner: D.over ? D.over.winner : null, lp: D.lp.slice(), field: ser(JSON.parse(JSON.stringify(M.readState(), (k, v) => k === 'status' || k === 'owner' ? undefined : v)))   /* status (negata) e owner (di chi è la sleeve): dati solo per la grafica */, log: D.log.length, trace };
  try { E.core.destroyDuel(D.h); } catch {}
  M.D = null;
  if (process.env.GUASTA === '1' && M === nuovo && out.trace.length > 50) out.trace[50] = 'x';   // prova che il test se ne accorge
  return out;
}

const { _test: N, readState: rsN, RULES_V: rvN } = await import(pathToFileURL(path.join(root, 'core/motore.js')).href);
const nuovo = { ...Object.fromEntries(['createDuel', 'onMsg', 'send', 'aiAnswer', 'bot', 'proxyAnswer', 'loadData', 'resolveDeck', 'prepareScripts'].map(k => [k, N[k]])),
  readState: rsN, RULES_V: rvN, get D() { return N.D; }, set D(v) { N.D = v; }, get E() { return N.E; } };
N.setEd(false);   // le regole nuove della CPU in Edison (30/12/2026) cambiano le mosse apposta: qui si spengono (si provano in cpu-edison.mjs)
const vecchio = await original();

let fail = 0, n = 0;
for (const rules of ['edison', 'modern'])
  for (const lvl of ['normal', 'easy'])
    for (const seed of [7, 4242, 99991]) {
      const a = await play(vecchio, rules, seed, lvl), b = await play(nuovo, rules, seed, lvl);
      const same = ser(a) === ser(b);
      n++; if (!same) fail++;
      console.log(`${same ? 'OK  ' : 'DIVERSO'} ${rules.padEnd(6)} cpu=${lvl.padEnd(6)} seme=${String(seed).padEnd(5)} ` +
        `risposte=${a.trace.length} turni=${a.turn} LP=${a.lp} vince=${a.winner}`);
      if (!same) {
        const i = a.trace.findIndex((x, j) => x !== b.trace[j]);
        console.log('   prima differenza alla risposta', i, '\n   vecchio:', a.trace[i], '\n   nuovo:  ', b.trace[i]);
      }
    }
console.log(`\n${n - fail}/${n} duelli identici`);
process.exit(fail ? 1 : 0);

/* Duello a due nel motore vero: due copie separate di core/motore.js (come due dispositivi) giocano lo stesso duello
   scambiandosi solo le scelte, scritte come testo e consegnate con un ritardo a caso.
   Controlla: stesso vincitore, stessi LP, stesse scelte e stessa impronta; rientro a metà; scelta diversa scoperta; resa; replay.
   Uso: node tests/duello-a-due.mjs [quanti duelli per coppia] [parte del nome della prova]   (serve la rete) */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { SACRED, DESTINY } from './mazzi-prova.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const realInit = createRequire(import.meta.url)('sql.js');
globalThis.initSqlJs = () => realInit();
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
console.warn = () => {}; console.debug = () => {}; console.error = () => {};
const memo = new Map(), vera = globalThis.fetch;   // i due motori scaricano una volta sola
globalThis.fetch = u => { const k = String(u); if (!memo.has(k)) memo.set(k, vera(k).then(async r => ({ ok: r.ok, status: r.status, buf: await r.arrayBuffer() })));
  return memo.get(k).then(x => ({ ok: x.ok, status: x.status, arrayBuffer: async () => x.buf.slice(0), text: async () => new TextDecoder().decode(x.buf), json: async () => JSON.parse(new TextDecoder().decode(x.buf)) })); };
const url = pathToFileURL(path.join(root, 'core/motore.js')).href;
const [A, B] = [await import(url + '?a'), await import(url + '?b')];
const CLASSICO = [46986414, 46986414, 89631139, 89631139, 70781052, 70781052, 91152256, 91152256, 6368038, 6368038, 40640057, 40640057, 38982356, 38982356, 15025844, 15025844,
  77585513, 77585513, 4031928, 4031928, 83764718, 12580477, 5318639, 5318639, 53129443, 19613556, 66788016, 66788016, 44095762, 44095762, 62279055, 62279055, 97077563, 97077563,
  4206964, 4206964, 72302403, 72302403, 25652259, 25652259];

/* un duello: opz.rientro = a quale scelta B si chiude e rientra; opz.guasta = a quale scelta il messaggio si rovina; opz.resa = a quale scelta A si arrende */
async function duello(rules, deckA, deckB, primoA, opz = {}) {
  const base = { rules, rv: A.RULES_V, ai: 'off', speed: 'fast', rete: true };
  const ca = (await A.prepareDuel({ ...base, mine: { name: 'A', cards: deckA }, opp: { name: 'B', cards: deckB } })).cfg;
  const cb = (await B.prepareDuel({ ...base, mine: { name: 'B', cards: deckB }, opp: { name: 'A', cards: deckA } })).cfg;
  const dati = A.improntaDati(ca) === B.improntaDati(cb);
  const me = primoA ? 0 : 1, setup = JSON.parse(JSON.stringify(A.setupRete(ca, me)));
  const mosse = new Map(), esito = {}; let rientrato = false, finito;
  const fine = new Promise(r => { finito = r; });
  const chiudi = (chi, v) => { esito[chi] = v; if (esito.a && esito.b) finito(); };
  const collega = (M, altro, chi) => {
    const manda = (n, x) => {
      let t = M.scriviScelta(x);
      if (opz.guasta && n >= opz.guasta && !esito.rotto) { esito.rotto = n; t = t.replace(/"i":\d+/, '"i":1'); }
      mosse.set(n, t);
      setTimeout(() => altro.ricevi(n, altro.leggiScelta(t)), Math.random() * 4);
      if (opz.rientro && chi === 'b' && n >= opz.rientro && !rientrato) { rientrato = true; setTimeout(rientra, 0); }
      if (n >= 4000 && !esito.ciclo) { esito.ciclo = true; finito(); }   // il giocatore automatico ripete la stessa mossa all'infinito: fin qui i due duelli erano uguali
      if (opz.resa && chi === 'a' && n >= opz.resa && !esito.arreso) { esito.arreso = true; setTimeout(() => { M.resa(M.getDuel().me); altro.resa(1 - altro.getDuel().me); }, 0); }
    };
    M.setUI({
      render() { M.getDuel().fx = []; }, toast() {}, dismissSheet() {}, attesa() {},
      ask(req) { const D = M.getDuel(); setTimeout(() => { if (M.getDuel() === D && D.req === req) M.answer(M.proxyAnswer(req) || M.bot(req)); }, 0); },
      showEnd(won) { const D = M.getDuel(); chiudi(chi, { won, lp: [...D.lp], turn: D.turn, over: D.over, imp: D.impronta, storia: M.scriviScelta(D.history) }); },
      reteGuasto(t) { chiudi(chi, { guasto: t }); if (opz.guasta) finito(); }
    });
    return manda;
  };
  const ma = collega(A, B, 'a'), mb = collega(B, A, 'b');
  const rientra = () => {
    B.endDuel();
    const storia = []; for (let n = 0; mosse.has(n); n++) storia.push(B.leggiScelta(mosse.get(n)).r);
    B.startDuel(cb, { rete: { setup: { me: 1 - me, ...setup }, manda: mb, storia } }); B.setTimeScale(1000);
  };
  B.startDuel(cb, { rete: { setup: { me: 1 - me, ...setup }, manda: mb } }); B.setTimeScale(1000);
  A.startDuel(ca, { rete: { setup: { me, ...setup }, manda: ma } }); A.setTimeScale(1000);
  await Promise.race([fine, new Promise((_, no) => setTimeout(() => no(new Error(`fermo: A ${A.getDuel()?.history.length} B ${B.getDuel()?.history.length}`)), 120000))]);
  return { dati, me, rientrato, ca, ...esito };
}
const uguali = e => e.ciclo ? !e.a?.guasto && !e.b?.guasto : e.a && e.b && !e.a.guasto && !e.b.guasto && e.a.imp === e.b.imp && e.a.storia === e.b.storia && String(e.a.lp) === String(e.b.lp) && (e.a.over.winner < 0 || e.a.won !== e.b.won);
let male = 0;
const filtro = process.argv[3] || '';
const prova = async (nome, f, ok) => {
  if (!nome.includes(filtro)) return;
  try { const e = await f(), b = e.dati && ok(e); if (!b) male++; console.log(b ? 'OK  ' : 'MALE', nome, e.ciclo ? '(4000 scelte uguali, poi fermato: il giocatore automatico gira a vuoto)' : '', e.a && !e.a.guasto ? `turni=${e.a.turn} LP=${e.a.lp} scelte=${JSON.parse(e.a.storia).length}` : e.b?.guasto || e.a?.guasto || '', b ? '' : JSON.stringify({ dati: e.dati, a: { ...e.a, storia: 0 }, b: { ...e.b, storia: 0 } })); }
  catch (e) { male++; console.log('MALE', nome, e.message); }
};
const N = +(process.argv[2] || 3), COPPIE = [['edison', CLASSICO, CLASSICO, 'classico-classico'], ['modern', SACRED, DESTINY, 'sacred-destiny'], ['modern', DESTINY, SACRED, 'destiny-sacred'], ['modern', CLASSICO, SACRED, 'classico-sacred']];
for (const [r, a, b, n] of COPPIE) for (let i = 0; i < N; i++) await prova(`${r} ${n} ${i % 2 ? 'inizia B' : 'inizia A'}`, () => duello(r, a, b, !(i % 2)), uguali);
for (const [r, a, b, n] of COPPIE) await prova(`${r} ${n} rientro a metà`, () => duello(r, a, b, true, { rientro: 12 }), e => e.rientrato && uguali(e));
await prova('duelli diversi: ce ne si accorge', () => duello('modern', SACRED, DESTINY, true, { guasta: 10 }), e => !!(e.a?.guasto || e.b?.guasto));
await prova('resa', () => duello('modern', SACRED, DESTINY, true, { resa: 8 }), e => !e.a.won && e.b.won && e.a.over.reason === 'resa');
// il replay salvato da chi gioca per secondo si rigioca uguale
await prova('replay del secondo giocatore', async () => {
  const e = await duello('modern', SACRED, DESTINY, false);
  const rep = JSON.parse(store.get('dl3d-replays')).find(r => r.mine === 'A'), { cfg } = await A.prepareDuel(rep.cfg);
  e.log = A.replayLog(cfg, rep); return e;
}, e => String(e.log.lp) === String(e.a.lp) && e.log.turn === e.a.turn && e.log.over.winner === e.a.over.winner);
console.log(male ? `${male} prove non riuscite` : 'tutto bene');
process.exit(male ? 1 : 0);

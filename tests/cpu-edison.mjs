/* CPU in Edison (docs/cpu-istruzioni.md, 30/12/2026), nel motore vero e con il giro di gioco dell'app, a ogni livello:
   non distrugge le proprie carte senza un vantaggio vero, e usa Enemy Controller sul mostro che attacca.
   Io seguo un copione: mosse = nel mio turno, in ordine (Main Phase); attacca = attacco con tutto quello che posso, nel mio turno.
   Uso: node tests/cpu-edison.mjs [parte del nome]      LOG=1 mostra le mosse      AI=normal|hard|easy solo quel livello */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const realInit = createRequire(import.meta.url)('sql.js');
globalThis.initSqlJs = () => realInit();
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
console.warn = () => {}; console.debug = () => {};
const M = await import(pathToFileURL(path.join(root, 'core/motore.js')).href), L = M.L;
const MST = 5318639, STORM = 19613556, GEAR = 37694547, GADJ = 50933533, EC = 98045062, BEWD = 89631139, GEMINI = 69140098, SCUDO = 44095762, BLACK = 53129443,
  RYKO = 21502796, SANGAN = 26202165, BUCO = 83555666, VORSE = 14898066, CURSE = 28279543, BREAKER = 71413901, TREEBORN = 12538374, DESC = 30213599, STELE = 99523325, CAIUS = 9748752;
const zone = (l, n, pos) => Array.from({ length: n }, (_, i) => { const x = (l || [])[i]; return x ? { id: Array.isArray(x) ? x[0] : x, pos: Array.isArray(x) ? x[1] : pos } : null; });
const lato = b => ({ lp: b.lp || 8000, mz: zone(b.mz, 7, 1), sz: zone(b.sz, 5, 10), fz: b.fz ? { id: b.fz, pos: 5 } : null, gy: b.gy || [], gyNp: [], rem: [] });
const carte = b => [...(b.mz || []), ...(b.sz || []), ...(b.fz ? [b.fz] : []), ...(b.gy || []), ...(b.mano || []), ...(b.deck || [])].map(x => Array.isArray(x) ? x[0] : x);
const usata = (x, c, chi = 'Avversario') => new RegExp(`Catena \\d+: ${M.nameOf(c)} \\(${chi}`).test(x.log);
const volte = (l, c) => l.filter(y => y === c).length;
/* primo: chi inizia ('opp' = la CPU). fine: turno dopo il quale ci si ferma */
const PROVE = [
  { nome: 'Mystical Space Typhoon con solo carte sue sul campo: non si usa', cpu: { mano: [MST], sz: [SCUDO] }, io: { mz: [BEWD] }, primo: 'opp', fine: 2,
    controlla: x => [usata(x, MST) && 'l\'ha usata', !x.magie.includes(SCUDO) && 'Mirror Force distrutta'] },
  { nome: 'Mystical Space Typhoon coperta, attacco: non colpisce le sue', cpu: { sz: [MST, SCUDO], mz: [[GEMINI, 8]] }, io: { mz: [GEMINI] }, primo: 'me', fine: 1,
    controlla: x => [usata(x, MST) && 'l\'ha usata'] },
  { nome: 'Mystical Space Typhoon con una mia carta: colpisce la mia', cpu: { mano: [MST], sz: [SCUDO] }, io: { sz: [BUCO] }, primo: 'opp', fine: 1,
    controlla: x => [!usata(x, MST) && 'non l\'ha usata', !x.magie.includes(SCUDO) && 'Mirror Force distrutta', x.mieMagie.length && 'la mia carta è ancora lì'] },
  { nome: 'Mystical Space Typhoon su Geartown: evoca dal Deck', cpu: { mano: [MST], fz: GEAR, deck: [GADJ] }, io: {}, primo: 'opp', fine: 1,
    controlla: x => [!x.campo.includes(GADJ) && 'Gadjiltron Dragon non evocato'] },
  { nome: 'Geartown senza Ancient Gear da evocare: non si distrugge', cpu: { mano: [MST], fz: GEAR }, io: {}, primo: 'opp', fine: 1,
    controlla: x => [usata(x, MST) && 'l\'ha usata'] },
  { nome: 'Heavy Storm con più carte sue: non si usa', cpu: { mano: [STORM], sz: [SCUDO, SCUDO] }, io: { sz: [BUCO] }, primo: 'opp', fine: 1,
    controlla: x => [usata(x, STORM) && 'l\'ha usata'] },
  { nome: 'Heavy Storm con più carte mie: si usa', cpu: { mano: [STORM] }, io: { sz: [BUCO, SCUDO] }, primo: 'opp', fine: 1,
    controlla: x => [!usata(x, STORM) && 'non l\'ha usata'] },
  { nome: 'Dark Hole con solo mostri suoi: non si usa', cpu: { mano: [BLACK], mz: [BEWD] }, io: {}, primo: 'opp', fine: 1,
    controlla: x => [usata(x, BLACK) && 'l\'ha usata', !x.campo.includes(BEWD) && 'Blue-Eyes distrutto'] },
  { nome: 'Dark Hole con un mio mostro forte: si usa', cpu: { mano: [BLACK] }, io: { mz: [BEWD] }, primo: 'opp', fine: 1,
    controlla: x => [!usata(x, BLACK) && 'non l\'ha usata'] },
  { nome: 'Breaker: il segnalino non si spende sulle sue carte', cpu: { mano: [BREAKER], sz: [SCUDO] }, io: {}, primo: 'opp', fine: 1,
    controlla: x => [!x.magie.includes(SCUDO) && 'Mirror Force distrutta'] },
  { nome: 'Enemy Controller in mano, nessun mostro: si posiziona', cpu: { mano: [EC] }, io: { mz: [BEWD] }, primo: 'opp', fine: 1,
    controlla: x => [usata(x, EC) && 'l\'ha usata nel suo turno', !x.magie.includes(EC) && 'non posizionata'] },
  { nome: 'Enemy Controller coperta, nessun mostro: non si usa nel suo turno', cpu: { sz: [EC] }, io: { mz: [BEWD] }, primo: 'me', fine: 2,
    controlla: x => [usata(x, EC) && 'l\'ha usata'] },
  { nome: 'Enemy Controller sul mio attacco diretto: in Difesa', cpu: { sz: [EC] }, io: { mz: [BEWD] }, attacca: true, primo: 'opp', fine: 2,
    controlla: x => [!usata(x, EC) && 'non l\'ha usata', x.posMia(BEWD) !== 4 && 'Blue-Eyes non è in Difesa', x.lp !== 8000 && `ha ${x.lp} LP`] },
  { nome: 'Enemy Controller sull\'attaccante giusto, non sull\'altro', cpu: { sz: [EC], mz: [[GEMINI, 4]] }, io: { mz: [VORSE, BEWD] }, attacca: BEWD, primo: 'opp', fine: 2,
    controlla: x => [!usata(x, EC) && 'non l\'ha usata', x.posMia(BEWD) !== 4 && 'Blue-Eyes non è in Difesa', x.posMia(VORSE) !== 1 && 'ha girato il mostro sbagliato'] },
  { nome: 'Enemy Controller: attacco che non fa danno, si tiene', cpu: { sz: [EC], mz: [[BEWD, 4]] }, io: { mz: [VORSE] }, attacca: true, primo: 'opp', fine: 2,
    controlla: x => [usata(x, EC) && 'l\'ha usata'] },
  { nome: 'Enemy Controller colpita da Mystical Space Typhoon: si usa in risposta', cpu: { sz: [EC] }, io: { mz: [BEWD], mano: [MST] }, mosse: [MST], primo: 'opp', fine: 2,
    controlla: x => [!usata(x, EC) && 'non l\'ha usata', x.posMia(BEWD) !== 4 && 'Blue-Eyes non è in Difesa'] },
  { nome: 'Enemy Controller nel suo turno se poi batte il mio mostro', cpu: { sz: [EC], mz: [VORSE] }, io: { mz: [CURSE] }, primo: 'me', fine: 2,
    controlla: x => [!usata(x, EC) && 'non l\'ha usata', x.nemici.includes(CURSE) && 'Curse of Dragon è ancora lì'] },
  // dal log commentato dall'utente (30/12/2026)
  { nome: 'Log, turno 5: Treeborn Frog da sola, Enemy Controller non si usa', cpu: { mano: [EC, CAIUS], mz: [TREEBORN] }, io: { mz: [DESC], fz: GEAR }, primo: 'me', fine: 2,
    controlla: x => [usata(x, EC) && 'l\'ha usata nel suo turno', !x.magie.includes(EC) && 'non posizionata'] },
  { nome: 'Log, turno 9: Battle Phase senza mostri, Enemy Controller non si usa', cpu: { mano: [EC] }, io: { mz: [GADJ], fz: GEAR }, primo: 'me', fine: 2,
    controlla: x => [usata(x, EC) && 'l\'ha usata nel suo turno', !x.magie.includes(EC) && 'non posizionata'] },
  { nome: 'Log, turno 11: Heavy Storm non si usa sulla mia Geartown, si posiziona', cpu: { mano: [STORM], mz: [[TREEBORN, 4]] }, io: { mz: [DESC, GADJ], sz: [STELE], fz: GEAR, deck: [GADJ] }, primo: 'me', fine: 2,
    controlla: x => [usata(x, STORM) && 'l\'ha usata', !x.magie.includes(STORM) && 'non posizionata', !x.mieMagie.includes(GEAR) && 'Geartown distrutta'] },
  { nome: 'Mystical Space Typhoon con solo la mia Geartown: non si usa', cpu: { mano: [MST] }, io: { fz: GEAR }, primo: 'opp', fine: 1,
    controlla: x => [usata(x, MST) && 'l\'ha usata'] },
  { nome: 'Mystical Space Typhoon con Geartown e una mia coperta: colpisce la coperta', cpu: { mano: [MST] }, io: { fz: GEAR, sz: [SCUDO] }, primo: 'opp', fine: 1,
    controlla: x => [!usata(x, MST) && 'non l\'ha usata', !x.mieMagie.includes(GEAR) && 'Geartown distrutta'] },
  { nome: 'Heavy Storm con Treeborn Frog nel Cimitero: niente bluff', cpu: { mano: [STORM], gy: [TREEBORN, TREEBORN] }, io: { mz: [BEWD] }, primo: 'opp', fine: 1,
    controlla: x => [x.magie.includes(STORM) && 'posizionata', usata(x, STORM) && 'usata'] },
];
const filtro = (process.argv[2] || '').toLowerCase(), livelli = process.env.AI ? [process.env.AI] : ['normal', 'hard', 'easy'];   // la Facile sbaglia apposta: di lei si controllano solo i «mai»
const mai = o => !/^Log/.test(o.nome) && /non si |non colpisce|si tiene/.test(o.nome);
let male = 0;
async function prova(o, ai) {
  if (M.getDuel()) M.endDuel();   // chiuso il duello della prova precedente
  let fine, D, mossa = 0; const fin = new Promise(r => { fine = r; });
  M.setUI({
    render() { const d = M.getDuel(); if (!d) return; d.fx = []; if (d.turn > o.fine) fine(); }, toast() {}, showEnd() { fine(); },
    ask(req) {
      D = M.getDuel();
      let r = null;
      const mio = D.tp === D.me;
      if (D.turn > o.fine) return fine();
      if (mio && req.type === 11) {
        const c = (o.mosse || [])[mossa], j = c ? req.activates.findIndex(y => y.code === c) : -1;
        if (j >= 0) { mossa++; r = { type: 1, action: 5, index: j }; }
        else r = { type: 1, action: o.attacca && req.to_bp && D.phase === 4 ? 6 : req.to_ep ? 7 : 6, index: null };
      } else if (mio && req.type === 10) {
        const j = o.attacca ? req.attacks.findIndex(a => o.attacca === true || a.code === o.attacca) : -1;
        r = j >= 0 && !D._att ? { type: 0, action: 1, index: j } : { type: 0, action: req.to_ep ? 3 : 2, index: null };
        if (j >= 0) D._att = 1;
      } else if (req.type === 15) {
        const j = req.selects.findIndex(y => y.controller !== D.me);
        if (j >= 0 && req.min === 1) r = { type: 5, indicies: [j] };
      } else if (req.type === 16 && !req.forced) r = { type: 8, index: null };
      r = r || M.bot(req);
      setTimeout(() => M.answer(r), 0);
    }
  });
  const mazzo = b => [...carte(b), ...Array(40).fill(GEMINI)], conf = b => ({ cards: mazzo(b), hand: b.mano && b.mano.length ? b.mano : [BEWD], fill: false, board: lato(b) });
  // BEWD in mano: carta che non si può giocare senza tributi
  const cpu = { ...o.cpu, mano: o.cpu.mano || [] }, io = { ...o.io, mano: o.io.mano || [] };
  const { cfg, missing } = await M.prepareDuel({ rules: 'edison', rv: M.RULES_V, ai, speed: 'fast', sandbox: true, mine: { name: 'Io', ...conf(io) }, opp: { name: 'CPU', ...conf(cpu) } });
  if (missing.length) throw new Error('carte mancanti: ' + missing);
  D = M.startDuel(cfg, { first: o.primo });
  M.setTimeScale(100);
  const scaduto = await Promise.race([fin.then(() => false), new Promise(r => setTimeout(() => r(true), 60000))]);
  D = M.getDuel();
  const zona = (p, loc) => (M._test.E.core.duelQueryLocation(D.h, { flags: 1 | 2, controller: p, location: loc }) || []).filter(c => c && c.code), cod = l => l.map(c => c.code), c = 1 - D.me;
  const x = { campo: cod(zona(c, L.MZONE)), magie: cod(zona(c, L.SZONE)), mano: cod(zona(c, L.HAND)), nemici: cod(zona(D.me, L.MZONE)), mieMagie: cod(zona(D.me, L.SZONE)), lp: D.lp[c],
    posMia: k => (zona(D.me, L.MZONE).find(m => m.code === k) || {}).position, log: D.log.map(l => l.text).join('\n') };
  const guai = o.controlla(x).filter(Boolean);
  if (scaduto) guai.push('tempo scaduto');
  if (mossa < (o.mosse || []).length) guai.push('la mia mossa non è partita');
  if (process.env.LOG) console.log(x.log);
  if (guai.length) male++;
  console.log(`${guai.length ? 'NO' : 'ok'}  [${ai}] ${o.nome}${guai.length ? '\n      ' + guai.join('; ') : ''}`);
}
for (const o of PROVE) if (o.nome.toLowerCase().includes(filtro)) for (const ai of livelli) if (ai !== 'easy' || mai(o)) await prova(o, ai);
console.log(male ? `ERRORE: ${male} prove non riuscite` : 'OK');
process.exit(male ? 1 : 0);

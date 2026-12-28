/* Prova delle combo Destiny HERO della CPU Difficile (core/combo-destiny.js), nel motore vero, senza grafica.
   Per ogni mano di partenza la CPU gioca il primo turno contro un avversario fermo, che al massimo attiva UNA carta
   (Ash, Fuwalos, Purulia); poi si controlla il campo rimasto.   Uso: node tests/destiny.mjs [parte del nome] */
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
const { H } = await import(pathToFileURL(path.join(root, 'core/combo-destiny.js')).href);
const FUW = 42141493, PUR = 84192580, BEWD = 89631139;
const n = (c, k) => Array(k).fill(c);
const DECK = [H.denier, H.dogma, ...n(H.overlord, 3), H.dreadmaster, H.servant, ...n(H.malicious, 2), H.angel, H.terra, ...n(H.city, 3), ...n(H.sabatiel, 3),
  ...n(H.poly, 2), H.furnace, ...n(H.impermanence, 3), ...n(H.ash, 3), ...n(FUW, 3), ...n(H.fusionDestiny, 3), H.rota, H.droll, H.maskChange, ...n(H.ogre, 3), H.crow,
  ...n(H.dpe, 2), 69394324, ...n(H.dreadnought, 2), 93657021, 90579153, H.darkLaw, H.chaos, 69946549, 51307986, ...n(H.crusader, 2), H.decimator, H.wonder];
const X = [H.ogre, H.ash, H.ogre];   // carte che non servono alla combo
/* [nome, mano, campo richiesto, { avv: carta attivata dall'avversario, su: in risposta a…, eff, angelo, pesca: carte pescate con Mulcharmy }] */
const PROVE = [
  ['Overlord', [H.overlord, ...X], [H.dpe, H.dogma, H.darkLaw, H.crow], { angelo: true }],
  ['ROTA', [H.rota, ...X], [H.dpe, H.dogma, H.darkLaw, H.crow], { angelo: true }],
  ['Dark City + 1 scarto', [H.city, ...X, H.droll], [H.dpe, H.dogma, H.chaos, H.darkLaw]],
  ['Terraforming + 1 scarto', [H.terra, ...X, H.droll], [H.dpe, H.dogma, H.chaos, H.darkLaw]],
  ['Fusion Destiny', [H.fusionDestiny, ...X], [H.dpe, H.dogma, H.dreadnought, H.denier, H.chaos, H.darkLaw], { angelo: true }],
  ['Sabatiel', [H.sabatiel, ...X], [H.dpe, H.dogma, H.dreadnought, H.denier, H.chaos, H.darkLaw], { angelo: true }],
  ['Overlord con Dreadmaster in mano', [H.overlord, H.dreadmaster, ...X], [H.dpe, H.darkLaw]],
  ['Purulia', [H.overlord, H.rota, ...X], [H.darkLaw], { avv: PUR, angelo: true, pesca: 1 }],
  ['Fuwalos: Overlord', [H.overlord, ...X], [H.dpe], { avv: FUW, pesca: 2 }],
  ['Fuwalos: Overlord + Malicious', [H.overlord, H.malicious, ...X], [H.dpe], { avv: FUW, pesca: 1 }],
  ['Fuwalos: Fusion Destiny', [H.fusionDestiny, ...X], [H.dpe], { avv: FUW, pesca: 1 }],
  ['Fuwalos: ROTA', [H.rota, ...X], [H.darkLaw], { avv: FUW, pesca: 1 }],
  ['Fuwalos in risposta a Overlord', [H.overlord, ...X], [H.dpe], { avv: FUW, su: H.overlord, pesca: 2 }],
  ['Ash su Overlord', [H.overlord, ...X], [H.darkLaw], { avv: H.ash, su: H.overlord, eff: 1 }],
  ['Ash su Overlord, Fusion Destiny in mano', [H.overlord, H.fusionDestiny, ...X], [H.dpe, H.darkLaw], { avv: H.ash, su: H.overlord, eff: 1 }]
];
const filtro = (process.argv[2] || '').toLowerCase();
let male = 0;
for (const [nome, mano, vuole, o = {}] of PROVE) {
  if (!nome.toLowerCase().includes(filtro)) continue;
  let fine, usata = false, D; const fin = new Promise(r => { fine = r; });
  M.setUI({
    render() { M.getDuel().fx = []; }, toast() {}, showEnd() { fine(); },
    ask(req) {
      D = M.getDuel();
      if (D.turn > 1 && D.phase >= 4) return fine();
      const lk = D.chainMax && D.chainBy !== D.me ? D.chainLinks[D.chainMax] : null;
      const quando = !o.su || (lk && lk.code === o.su && (o.eff == null || Number(String(lk.desc).split('@')[0]) - lk.code * 1048576 === o.eff));
      const j = o.avv && !usata && quando && req.type === 16 ? req.selects.findIndex(c => c.code === o.avv) : -1;
      if (j >= 0) usata = true;
      const r = j >= 0 ? { type: 8, index: j } : M.bot(req);
      setTimeout(() => M.answer(r), 0);
    }
  });
  const { cfg, missing } = await M.prepareDuel({ rules: 'modern', rv: M.RULES_V, ai: 'hard', speed: 'fast', sandbox: true,
    mine: { name: 'Io', cards: [...n(BEWD, 39), o.avv || BEWD], hand: [o.avv || BEWD], fill: true }, opp: { name: 'CPU', cards: DECK, hand: mano, fill: false } });
  D = M.startDuel(cfg, { first: 'opp' });
  M.setTimeScale(100);
  const scaduto = await Promise.race([fin.then(() => false), new Promise(r => setTimeout(() => r(true), 60000))]);
  const campo = p => M._test.E.core.duelQueryLocation(D.h, { flags: 1, controller: p, location: M.L.MZONE }).filter(c => c && c.code).map(c => c.code);
  const mio = campo(1 - D.me), pescate = D.log.filter(l => /^Peschi/.test(l.text)).length - 2;   // meno la mano iniziale e la pescata del turno 2
  const guai = [];
  if (missing.length) guai.push('carte non riconosciute: ' + missing.join(', '));
  if (scaduto) guai.push('tempo scaduto');
  if (o.avv && !usata) guai.push('l\'avversario non ha potuto attivare la sua carta');
  for (const c of vuole) if (!mio.includes(c)) guai.push('manca ' + M.nameOf(c));
  if (o.angelo && !campo(D.me).includes(H.angel)) guai.push('manca Dark Angel sul campo avversario');
  if (o.pesca != null && pescate !== o.pesca) guai.push(`carte fatte pescare: ${pescate} invece di ${o.pesca}`);
  if (guai.length) male++;
  console.log(`${guai.length ? 'NO' : 'ok'}  ${nome} → ${mio.map(M.nameOf).join(', ')}${guai.length ? '\n    ' + guai.join('; ') : ''}`);
}
console.log(male ? `ERRORE: ${male} prove non riuscite` : 'OK');
process.exit(male ? 1 : 0);

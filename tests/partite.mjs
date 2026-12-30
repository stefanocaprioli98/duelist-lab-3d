/* Situazioni prese dalle partite commentate dall'utente (docs/cpu-istruzioni.md, «Correzioni sulle partite del 29/12/2026»), nel motore vero.
   La CPU Difficile gioca il deck Sacred Beast + Fiendsmith con la mano di quella partita; l'avversario segue un copione:
     risposte: [{ carta, su, eff }]  attiva «carta» in risposta a «su»;   mosse: nel suo turno, in ordine (poi passa)
   Uso: node tests/partite.mjs [parte del nome]      LOG=1 mostra anche le mosse */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const realInit = createRequire(import.meta.url)('sql.js');
globalThis.initSqlJs = () => realInit();
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
console.warn = () => {}; const regole = []; console.debug = (...a) => regole.push(a.join(' '));
const M = await import(pathToFileURL(path.join(root, 'core/motore.js')).href);
const { SACRED: DECK } = await import('./mazzi-prova.mjs');
const { COMBO_CARDS: C } = await import(pathToFileURL(path.join(root, 'core/combo-libro.js')).href);
const ASH = 14558127, OGRE = 59438930, IMP = 10045474, DROLL = 94145021, ANIMA = 94259633, ONE = 2295440, CRASH = 95515789, BEWD = 89631139;
const L = M.L, n = (c, k) => Array(k).fill(c);
const NOI = [...n(BEWD, 20), ...DECK];
/* controlla(x): x.campo, x.magie, x.mano, x.cimitero = codici della CPU; x.pos(codice) = posizione; x.log = testo del registro; x.regole */
const sulCampo = (x, ...l) => l.filter(c => !x.campo.includes(c)).map(c => 'manca ' + M.nameOf(c));
const PROVE = [
  { nome: 'H1 · Hamon prima di Released, Ash su Hamon (da prima)', mano: [C.hamon, C.rilascio, C.fuwalos, DROLL, C.purulia], mia: [ASH], risposte: [{ carta: ASH, su: C.hamon }],
    controlla: x => [...sulCampo(x, C.ip), !x.log.includes(M.nameOf(C.rilascio)) && 'Released non giocata', x.campo.length < 2 && 'campo troppo vuoto'] },
  { nome: 'H2 · Hamon prima di Released, Ash su Hamon (ribalta)', mano: [C.hamon, C.rilascio, C.fuwalos, DROLL, C.purulia], primo: 'me', mia: [ASH], mio: { mz: [[BEWD, 1]] }, risposte: [{ carta: ASH, su: C.hamon }],
    controlla: x => [!x.log.includes(M.nameOf(C.rilascio)) && 'Released non giocata', x.nemici.includes(BEWD) && 'il mostro avversario è ancora lì'] },
  { nome: 'A · Ghost Ogre su Thunderclap, con Tract', mano: [C.incisore, ONE, C.rombo, C.rilascio, C.tract], mia: [OGRE], risposte: [{ carta: OGRE, su: C.rombo }],
    controlla: x => [...sulCampo(x, C.desirae, C.ip), !x.campo.some(c => [C.raviel, C.hamon, C.uria].includes(c)) && 'nessun Sacred Beast di Livello 10 per Combined Assault',
      x.campo.includes(C.gustavMax) && 'ha evocato Gustav Max', !x.magie.includes(C.assalto) && 'Combined Assault non posizionata'] },
  { nome: 'B · Ghost Ogre su Thunderclap e Ash su Uria', mano: [C.phara, ASH, C.rilascio, C.fuwalos, C.paradiso], mia: [OGRE, ASH], risposte: [{ carta: OGRE, su: C.rombo }, { carta: ASH, su: C.uria }],
    controlla: x => [...sulCampo(x, C.raviel), x.campo.filter(c => c === C.martire).length < 2 && 'Raviel non ha due Martyr da offrire', !x.magie.includes(C.paradiso) && 'Fallen Paradise non giocata', !/L'avversario pesca 2/.test(x.log) && 'non ha pescato 2 carte'] },
  { nome: 'C · mano senza combo', mano: [DROLL, C.martire, ASH, OGRE, IMP], mia: [BEWD],
    controlla: x => [x.campo.includes(ANIMA) && 'ha evocato Relinquished Anima', x.campo.length && 'ha evocato Martyr', !x.magie.includes(IMP) && 'Impermanence non posizionata'] },
  { nome: 'D · mostri deboli in Difesa', mano: [C.hamon, C.phara, C.fuwalos, OGRE, OGRE], mia: [BEWD],
    controlla: x => [...sulCampo(x, C.gustavRocket, C.uria, C.ip), ...[C.martire, C.uria].filter(c => x.pos(c) === 1).map(c => M.nameOf(c) + ' in Attacco')] },
  { nome: 'D2 · Combined Assault aspetta Released', mano: [C.hamon, C.lurrie, C.fuwalos, C.purulia, C.fuwalos], mia: [C.hamon, C.rilascio, C.rilascio, C.fuwalos, BEWD], mosse: [{ carta: C.hamon }, { carta: C.rilascio }],
    controlla: x => [!/Combined Assault contro Sacred Beasts Released/.test(x.regole) && 'Combined Assault non usata su Released', !/Sacred Beasts Released: effetto annullato/.test(x.log) && 'Released non è stata negata'] },
  { nome: 'D3 · S:P non bandisce due mostri propri', mano: [C.hamon, C.phara, C.fuwalos, OGRE, OGRE], mia: [C.martire, C.raviel, C.rombo, C.fuwalos, BEWD], mosse: [{ carta: C.martire, fa: 0 }, { carta: C.raviel }, { carta: C.rombo }],
    controlla: x => [/S:P bandisce/.test(x.regole) && !/bandisce un mostro dell'avversario/.test(x.regole) && 'S:P usata male'] },
  { nome: 'C2 · Impermanence su Evocatore', mano: [DROLL, C.fuwalos, ASH, OGRE, IMP], mia: [C.martire, C.hamon, C.raviel], mio: { mz: [[C.evocatore, 1]] }, mosse: [{ carta: C.evocatore }], scegli: [C.martire, C.raviel],
    controlla: x => [!/Infinite Impermanence su Summoner/.test(x.regole) && 'Impermanence non usata su Evocatore', !/Summoner of the Sacred Beasts: effetto annullato/.test(x.log) && 'Evocatore non è stato negato'] },
  { nome: 'C4 · Evocatore evocato da Fallen Paradise è immune', mano: [DROLL, C.fuwalos, ASH, OGRE, IMP], mia: [C.martire, C.martire, C.hamon, C.raviel, C.paradiso],
    mosse: [{ carta: C.paradiso }, { carta: C.paradiso }, { carta: C.evocatore }], scegli: [C.martire, C.rombo, C.raviel, C.evocatore], controlla: x => [/Catena 2: Infinite Impermanence/.test(x.log) && 'Impermanence sprecata su un mostro immune'] },
  // da qui il campo è preparato come nella Sperimentale; l'avversario passa il primo turno e la CPU gioca il secondo
  { nome: 'C3 · Released con 3 Thunderclap in campo', primo: 'me', mano: [C.rilascio], mia: [BEWD], lato: { sz: [C.rombo, C.rombo, C.rombo], gy: [C.martire] }, mio: { mz: [[C.evocatore, 1], [C.lurrie, 1]] },
    controlla: x => [...sulCampo(x, C.raviel), x.nemici.length && 'i mostri avversari sono ancora in campo', x.D.lp[x.D.me] > 0 && !x.magie.includes(C.assalto) && 'Combined Assault non posizionata', x.D.lp[x.D.me] > 2000 && 'Raviel non ha attaccato'] },
  { nome: 'D4 · S:P bandisce The Chaotic Phantasmal', primo: 'me', mano: [C.fuwalos], mia: [BEWD], lato: { mz: [[C.uria, 4], [C.sp, 1]], fz: C.paradiso }, mio: { mz: [[C.chaotic, 1]] }, risposte: [{ carta: C.chaotic, su: C.paradiso }],
    controlla: x => [!/S:P bandisce The Chaotic/.test(x.regole) && 'S:P non usata'] },
  { nome: 'D5 · Engraver toglie The Chaotic Phantasmal', primo: 'me', mano: [C.incisore, C.fuwalos, ASH], mia: [BEWD], lato: { mz: [[C.sequence, 1]], fz: C.paradiso, gy: [C.lurrie, C.requiem] }, mio: { mz: [[C.chaotic, 1]] },
    controlla: x => [x.nemici.includes(C.chaotic) && 'The Chaotic Phantasmal è ancora in campo', x.D.lp[x.D.me] === 8000 && 'non ha attaccato'] },
  { nome: 'D6 · Relinquished Anima e S:P', primo: 'me', mano: [OGRE], mia: [BEWD], lato: { mz: [[C.evocatore, 1], [C.martire, 4]] }, mio: { mz: [null, null, [C.gustavMax, 1], [C.raviel, 1]] },
    controlla: x => [x.nemici.length && 'restano mostri avversari: ' + x.nemici.map(M.nameOf), !/Evocazione Speciale di S:P Little Knight/.test(x.log) && 'non ha evocato S:P'] },
  { nome: 'D7 · Combined Assault dal Cimitero', primo: 'me', mano: [C.raviel, C.hamon, C.uria], mia: [BEWD], lato: { gy: [C.assalto] }, mio: { mz: [[C.gustavRocket, 1]] },
    controlla: x => sulCampo(x, C.chaotic) },
  { nome: 'D8 · ultimi 1200 danni con Fiendsmith\'s Lacrima', primo: 'me', mano: [OGRE], mia: [BEWD], lato: { mz: [[C.fsLacrima, 4], [C.martire, 4]], gy: [C.requiem] }, mio: { lp: 1200, mz: [[C.chaotic, 1]] },
    controlla: x => [x.D.lp[x.D.me] > 0 && 'l\'avversario ha ancora ' + x.D.lp[x.D.me] + ' LP'] }
];
const zone = (l, n, pos) => Array.from({ length: n }, (_, i) => { const x = (l || [])[i]; return x ? { id: Array.isArray(x) ? x[0] : x, pos: Array.isArray(x) ? x[1] : pos } : null; });
const lato = b => b && { lp: b.lp || 8000, mz: zone(b.mz, 7, 1), sz: zone(b.sz, 5, 1), fz: b.fz ? { id: b.fz, pos: 1 } : null, gy: b.gy || [], gyNp: [], rem: [] };
const filtro = (process.argv[2] || '').toLowerCase();
let male = 0;
for (const o of PROVE) {
  if (!o.nome.toLowerCase().includes(filtro)) continue;
  let fine, D, usate = 0, mossa = 0; const fin = new Promise(r => { fine = r; });
  regole.length = 0;
  const finito = () => D.turn > (o.mosse || o.primo === 'me' ? 2 : 1);
  M.setUI({
    render() { M.getDuel().fx = []; }, toast() {}, showEnd() { fine(); },
    ask(req) {
      D = M.getDuel();
      if (finito() && D.phase >= 2) return fine();
      let r = null;
      const lk = D.chainMax && D.chainBy !== D.me ? D.chainLinks[D.chainMax] : null, z = (o.risposte || [])[usate];
      if (z && req.type === 16 && lk && lk.code === z.su) { const j = req.selects.findIndex(c => c.code === z.carta); if (j >= 0) { usate++; r = { type: 8, index: j }; } }
      if (!r && o.mosse && D.tp === D.me && req.type === 11) {
        const m = o.mosse[mossa];
        if (m) for (const [l, a] of [[req.activates, 5], [req.summons, 0], [req.special_summons, 1], [req.spell_sets, 4]]) {
          const j = l.findIndex(c => c.code === m.carta && (m.fa == null || m.fa === a)); if (j >= 0) { mossa++; r = { type: 1, action: a, index: j }; break; }
        }
        if (!r) r = { type: 1, action: req.to_ep ? 7 : 6, index: null };
      }
      if (!r && o.scegli && D.tp === D.me && (req.type === 12 || req.type === 13)) r = { type: req.type === 12 ? 2 : 3, yes: true };
      if (!r && o.primo === 'me' && D.tp === D.me && req.type === 11) r = { type: 1, action: req.to_ep ? 7 : 6, index: null };
      if (!r && o.scegli && D.tp === D.me && req.type === 15) {
        const e = req.min === 1 ? req.selects.findIndex(c => c.code === C.evocatore) : -1;
        const v = c => c === req.selects[e] ? -1 : (o.scegli.indexOf(c.code) + 99) % 99;
        r = { type: 5, indicies: req.selects.map((c, i) => i).sort((a, b) => v(req.selects[a]) - v(req.selects[b])).slice(0, Math.max(req.min, 1)) };
      }
      if (!r && req.type === 16 && !req.forced && D.tp !== D.me) r = { type: 8, index: null };
      r = r || M.bot(req);
      setTimeout(() => M.answer(r), 0);
    }
  });
  const { cfg } = await M.prepareDuel({ rules: 'modern', rv: M.RULES_V, ai: 'hard', speed: 'fast', sandbox: true,
    mine: { name: 'Io', cards: NOI, hand: o.mia, fill: true, board: lato(o.mio) }, opp: { name: 'CPU', cards: DECK, hand: o.mano, fill: false, board: lato(o.lato) } });
  D = M.startDuel(cfg, { first: o.primo || 'opp' });
  M.setTimeScale(100);
  const scaduto = await Promise.race([fin.then(() => false), new Promise(r => setTimeout(() => r(true), 90000))]);
  const cpu = 1 - D.me, zona = loc => (M._test.E.core.duelQueryLocation(D.h, { flags: 1 | 2, controller: cpu, location: loc }) || []).filter(c => c && c.code);
  const cod = l => l.map(c => c.code), mm = zona(L.MZONE);
  const x = { D, nemici: (M._test.E.core.duelQueryLocation(D.h, { flags: 1, controller: D.me, location: L.MZONE }) || []).filter(c => c && c.code).map(c => c.code), campo: cod(mm), magie: cod(zona(L.SZONE)), mano: cod(zona(L.HAND)), cimitero: cod(zona(L.GRAVE)), log: D.log.map(l => l.text).join('\n'), regole: regole.join('\n'),
    pos: c => (mm.find(m => m.code === c && m.position === 1) || mm.find(m => m.code === c) || {}).position };
  const guai = o.controlla(x).filter(Boolean);
  if (scaduto) guai.push('tempo scaduto');
  if (usate < (o.risposte || []).length) guai.push('una risposta dell\'avversario non è partita');
  if (mossa < (o.mosse || []).length) guai.push(`mosse dell'avversario fatte: ${mossa} su ${o.mosse.length}`);
  if (guai.length) male++;
  if (process.env.LOG) console.log(x.log + '\n--- regole\n' + x.regole);
  console.log(`${guai.length ? 'NO' : 'ok'}  ${o.nome} → ${mm.map(m => M.nameOf(m.code) + (m.position === 1 ? '' : ' (D)')).join(', ')} | ${x.magie.map(M.nameOf).join(', ')} | mano ${x.mano.map(M.nameOf).join(', ')}${guai.length ? '\n    ' + guai.join('; ') : ''}`);
}
console.log(male ? `ERRORE: ${male} prove non riuscite` : 'OK');
process.exit(male ? 1 : 0);

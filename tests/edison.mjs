/* Ruling Edison provati nel motore vero (testi di edisonformat.com): Twin-Headed Behemoth, Ultimate Tyranno, Swords of Concealing Light,
   Gilasaurus, Cyber Blader, Necrovalley, Geartown, Ryko, Damage Step, replay, «quando» e «se», e i mostri dei deck più giocati. I due giocatori seguono un copione.
   Uso: node tests/edison.mjs [parte del nome]      LOG=1 mostra le mosse      RV=6 usa le regole di prima (per confronto) */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const realInit = createRequire(import.meta.url)('sql.js');
globalThis.initSqlJs = () => realInit();
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
console.warn = () => {}; console.debug = () => {};
const M = await import(pathToFileURL(path.join(root, 'core/motore.js')).href), N = M._test, L = M.L;
const RV = +process.env.RV || M.RULES_V;
const BEHE = 43586926, TYR = 15894048, SWO = 12923641, GILA = 45894482, BLA = 10248389, BEWD = 89631139, GEMINI = 69140098, BUCO = 53129443, BTH = 29401950,
  MEGA = 22046459, COMP = 94192409, TOM = 83011277, CALL = 97077563, MST = 5318639, LAW = 23471572, PECORA = 73915052, SANGAN = 26202165, ESIL = 74131780, ASCIA = 40619825, CS = 9596126, DM = 46986414, WOK = 80161395, MENTE = 37520316, REBORN = 83764719, GOYO = 7391448, KREBONS = 59575539, FISSURA = 81674782;
const SD = 44508094, JD = 57774843, RAI = 71564252, FORT = 5556499, GEAR = 42940404, CAIUS = 9748752, BRIO = 50321796, MOLE = 80344569, DAD = 65192027, SKILL = 82732705, ZERO = 40854197, DANDY = 15341821, PLAGUE = 33420078, RED = 88264978, FROG = 12538374, BSG = 65240384, LIBRO = 14087893, OPP = 93016201, WHIRL = 91351370, SHURA = 58820853, BORA = 49003716, NECRO = 47355498, VAYU = 72714392, SIR = 75498415, REAP = 23205979, NOB = 71044499, CAT = 14878871, RYKO = 21502796, HONEST = 37742478, LUM = 95503687, UMI = 22702055, MOUNT = 50913601, ARMOR = 69031175, MUDDY = 9126351, SNIPE = 84290642, AWING = 76913983, GT = 37694547, GADJ = 50933533, HEAVY = 19613556, FIBER = 78706415, PETEN = 52624755, DUST = 60082869, SHRINK = 55713623, RECR = 77044671, AFD = 25862681, MIRROR = 44095762, AGB = 10509340, GSOLD = 56094445, MONST = 54652250;
const STRADA = 58120309;
const ORIG = { [BRIO]: 511002993, [NECRO]: 511002998, [CAT]: 511002992, [RYKO]: 511003007,  [BEHE]: 511000868, [TYR]: 511003009, [SWO]: 511003008, [GILA]: 511003006, [BLA]: 511002991, [SANGAN]: 511002631, [GOYO]: 511002994 };
const e = (c, code) => c === code || c === ORIG[code];
const zone = (l, n, pos) => Array.from({ length: n }, (_, i) => { const x = (l || [])[i]; return x ? { id: Array.isArray(x) ? x[0] : x, pos: Array.isArray(x) ? x[1] : pos } : null; });
const lato = b => ({ lp: b.lp || 8000, mz: zone(b.mz, 7, 1), sz: zone(b.sz, 5, 10), fz: null, gy: b.gy || [], gyNp: [], rem: [] });
const carte = b => [...(b.mz || []), ...(b.sz || []), ...(b.gy || []), ...(b.mano || [])].map(x => Array.isArray(x) ? x[0] : x);

/* mosse: { turno: [[verbo, carta], …] }  verbi: usa, evoca, speciale, attacca (carta, bersaglio); rispondi: { carta: suCosa }; bersagli: ordine di preferenza */
async function gioca(o) {
  const mazzo = b => [...carte(b).filter(c => c !== PECORA), ...(b.deck || []), ...Array(40).fill(GEMINI)];
  const lay = b => ({ cards: mazzo(b), hand: b.mano && b.mano.length ? b.mano : [GEMINI], fill: false, board: lato(b) });
  const { cfg, missing } = await M.prepareDuel({ rules: 'edison', rv: RV, ai: 'normal', speed: 'fast', sandbox: true, mine: { name: 'Io', ...lay(o.io) }, opp: { name: 'Lui', ...lay(o.lui) } });
  if (missing.length) throw new Error('carte mancanti: ' + missing);
  await N.prepareScripts([PECORA]);
  N.createDuel(cfg, 'me');
  const D = M.getDuel(), C = N.E.core; D.sim = true;
  const tr = [], foto = {}, fatte = {}; let passi = 0;
  const zona = (p, loc) => (C.duelQueryLocation(D.h, { flags: 1 | 2 | 256 | 512, controller: p, location: loc }) || []).filter(c => c && c.code);
  const stato = () => [0, 1].map(k => { const p = k ? 1 - D.me : D.me; return { mz: zona(p, L.MZONE), sz: zona(p, L.SZONE), gy: zona(p, L.GRAVE).map(c => c.code), mano: zona(p, L.HAND).map(c => c.code), lp: D.lp[p] }; });
  while (passi++ < 3000) {
    const st = C.duelProcess(D.h);
    for (const m of C.duelGetMessage(D.h)) N.onMsg(m);
    D.fx = [];
    if (D.over || st === 0) break;
    if (st !== 1) continue;
    const req = D.req, mio = req.player === D.me; let r = null;
    if (req.type === 11 && D.turn > (o.turni || 1)) break;
    const lista = req.selects || [], mm = ((mio ? o.mosse : o.sue) || {})[D.turn] || [], id = (mio ? 'a' : 'b') + D.turn, n = fatte[id] || 0, mo = mm[n];
    if (req.type === 11) {
      const [v, c] = mo || [];
      const [k, a] = { setta: ['spell_sets', 4], scopri: ['pos_changes', 2], usaUltimo: ['activates', 5], usa: ['activates', 5], evoca: ['summons', 0], speciale: ['special_summons', 1] }[v] || [];
      const j = k ? req[k][v === 'usaUltimo' ? 'findLastIndex' : 'findIndex'](x => e(x.code, c)) : -1;
      if (j >= 0) { fatte[id] = n + 1; r = { type: 1, action: a, index: j }; }
      else if (v === 'attacca' && req.to_bp) r = { type: 1, action: 6, index: null };
      else { if (mo) tr.push({ saltata: mo.join(' ') }); r = { type: 1, action: req.to_ep ? 7 : 6, index: null }; }
    } else if (req.type === 10) {
      tr.push({ battaglia: req.attacks.map(x => x.code), fine: !!(req.to_ep || req.to_m2) });
      const j = mo && mo[0] === 'attacca' ? req.attacks.findIndex(x => e(x.code, mo[1])) : -1;
      if (j >= 0) { fatte[id] = n + 1; D._bers = mo[2]; r = { type: 0, action: 1, index: j }; }
      else if (req.to_ep) r = { type: 0, action: 3, index: null };
    } else if (req.type === 16) {
      if (lista.length) tr.push({ finestra: mio ? 'io' : 'lui', carte: lista.map(x => x.code), fase: D.phase });
      const su = D.chainMax ? D.chainLinks[D.chainMax] : null, z = ((mio ? o.mieRisposte : o.risposte) || []).find(x => !x.fatta && (!x.fase || x.fase === D.phase) && (!x.attacco || D.log.some(l => /attacca/.test(l.text))) && (x.su ? su && e(su.code, x.su) : x.sempre || x.sempreDopo && !su && D.log.some(l => l.text.includes(M.nameOf(x.sempreDopo) + ' → Cimitero'))));
      const j = z ? lista.findIndex(x => e(x.code, z.carta)) : -1;
      if (j >= 0) { z.fatta = true; r = { type: 8, index: j }; } else r = { type: 8, index: req.forced ? 0 : null };
    } else if (req.type === 15) {
      const pref = [D._bers, ...(o.bersagli || [])].filter(Boolean); D._bers = null;
      const v = x => { const i = pref.findIndex(c => e(x.code, c)); return i < 0 ? 99 : i; };
      r = { type: 5, indicies: lista.map((_, i) => i).sort((a, b) => v(lista[a]) - v(lista[b])).slice(0, Math.max(1, req.min)) };
    } else if (req.type === 12) r = { type: 2, yes: true }; else if (req.type === 13) r = { type: 3, yes: true };
    N.send(r || N.bot(req));
    foto[D.turn] = stato();
  }
  for (const [k, l] of [['a', o.mosse], ['b', o.sue]]) for (const t in l || {}) if ((fatte[k + t] || 0) < l[t].length && !tr.some(y => y.saltata)) tr.push({ saltata: l[t][fatte[k + t] || 0].join(' ') });
  const [io, lui] = stato(), log = D.log.map(l => l.text);
  if (process.env.LOG) console.log(log.join('\n'), '\n', JSON.stringify(tr));
  try { C.destroyDuel(D.h); } catch {}
  return { io, lui, foto, tr, log, saltate: o.puoMancare ? [] : tr.filter(t => t.saltata).map(t => 'mossa non fatta: ' + t.saltata) };
}
const n = (l, c) => l.filter(x => e(x.code ?? x, c)).length, FD = 8, DIF = 4;
const PROVE = [
  ['Behemoth · due copie tornano tutte e due, con 1000 ATK', { io: { mz: [BEHE, BEHE], mano: [BUCO] }, lui: { sz: [BTH] }, mosse: { 1: [['usa', BUCO]] } },
    x => [n(x.io.mz, BEHE) !== 2 && `sul campo ce ne sono ${n(x.io.mz, BEHE)}`, x.io.mz.some(c => c.attack !== 1000) && 'ATK diverso da 1000', x.tr.some(t => t.finestra === 'lui' && t.carte.includes(BTH)) && 'Bottomless attivabile']],
  ['Behemoth · ogni copia una volta sola', { turni: 3, io: { mz: [BEHE], mano: [BUCO, BUCO] }, lui: {}, mosse: { 1: [['usa', BUCO]], 3: [['usa', BUCO]] } },
    x => [n(x.foto[2][0].mz, BEHE) !== 1 && 'la prima volta non è tornato', n(x.io.mz, BEHE) && 'è tornato due volte']],
  ['Behemoth · ripreso in mano non si azzera', { turni: 3, io: { mz: [BEHE], mano: [BUCO, BUCO], sz: [COMP] }, lui: {}, bersagli: [BEHE], mosse: { 1: [['usa', BUCO]], 3: [['usa', COMP], ['evoca', BEHE], ['usa', BUCO]] } },
    x => [!x.io.gy.some(c => e(c, BEHE)) && 'non è nel Cimitero', n(x.io.mz, BEHE) && 'è tornato due volte']],
  ['Behemoth · Megamorph raddoppia l\'ATK originale', { turni: 3, io: { lp: 4000, mz: [BEHE], mano: [BUCO, MEGA] }, lui: {}, bersagli: [BEHE], mosse: { 1: [['usa', BUCO]], 3: [['usa', MEGA]] } },
    x => [x.io.mz[0]?.attack !== 3000 && `ATK ${x.io.mz[0]?.attack}`]],
  ['Behemoth · preso dall\'avversario e distrutto torna dal proprietario', { turni: 2, io: { mz: [BEHE] }, lui: { mano: [MENTE, BUCO] }, bersagli: [BEHE], sue: { 2: [['usa', MENTE], ['usa', BUCO]] } }, x => [n(x.io.mz, BEHE) !== 1 && 'non è tornato dal proprietario', n(x.lui.mz, BEHE) && 'è rimasto all\'avversario']],
  ['Behemoth · rianimato nello stesso turno: effetto non ancora usato', { turni: 3, io: { mz: [BEHE], mano: [BUCO, REBORN, BUCO] }, lui: {}, bersagli: [BEHE], mosse: { 1: [['usa', BUCO], ['usa', REBORN]], 3: [['usa', BUCO]] } }, x => [x.foto[2][0].mz[0]?.attack !== 1500 && 'non rianimato normalmente', x.io.mz[0]?.attack !== 1000 && 'non è tornato col suo effetto']],
  ['Behemoth · non si attiva se non viene distrutto (ripreso in mano)', { io: { mz: [BEHE], sz: [COMP], mano: [BUCO] }, lui: {}, bersagli: [BEHE], mosse: { 1: [['usa', COMP]] } }, x => [n(x.io.mz, BEHE) && 'è tornato senza essere distrutto']],
  ['Tyranno · con due copie una attacca tutti per prima', { io: { mz: [TYR, TYR, BEWD] }, lui: { mz: [TOM, GEMINI], deck: [TOM] }, turni: 3, bersagli: [TOM], mosse: { 3: [['attacca', TYR, TOM], ['attacca', TYR, TOM], ['attacca', TYR, TOM], ['attacca', TYR, GEMINI], ['attacca', BEWD]] } },
    x => { const b = x.tr.filter(t => t.battaglia); return [b[0].battaglia.some(c => c === BEWD) && 'Blue-Eyes poteva attaccare prima', b[0].fine && 'si poteva finire senza attaccare', b[1] && (b[1].battaglia.length !== 1) && `dopo il primo attacco possono attaccare in ${b[1].battaglia.length}`, b[1] && b[1].fine && 'poteva fermarsi dopo il primo attacco']; }],
  ['Tyranno · in Difesa non obbliga', { io: { mz: [[TYR, DIF], BEWD] }, lui: { mz: [GEMINI] }, turni: 3, mosse: { 3: [['attacca', BEWD, GEMINI]] } }, x => { const b = x.tr.find(t => t.battaglia); return [!b.battaglia.includes(BEWD) && 'Blue-Eyes non può attaccare']; }],
  ['Swords · copre i mostri, i Segna-Mostro vanno in Difesa', { io: { mano: [SWO] }, lui: { mz: [BEWD, PECORA] }, mosse: { 1: [['usa', SWO]] } },
    x => [x.lui.mz.find(c => c.code === BEWD).position !== FD && 'Blue-Eyes non coperto', x.lui.mz.find(c => c.code !== BEWD).position !== DIF && 'Segna-Mostro non in Difesa']],
  ['Swords · chi arriva dopo l\'attivazione resta scoperto', { io: { mano: [SWO] }, lui: { mz: [BEWD], sz: [CALL], gy: [DM] }, risposte: [{ carta: CALL, su: SWO }], mosse: { 1: [['usa', SWO]] } },
    x => [x.lui.mz.find(c => c.code === BEWD)?.position !== FD && 'Blue-Eyes non coperto', x.lui.mz.find(c => c.code === DM)?.position !== 1 && 'Dark Magician coperto o assente']],
  ['Swords · Mystical Space Typhoon in catena ferma tutto', { io: { mano: [SWO] }, lui: { mz: [BEWD], sz: [MST] }, bersagli: [SWO], risposte: [{ carta: MST, su: SWO }], mosse: { 1: [['usa', SWO]] } }, x => [x.lui.mz[0].position !== 1 && 'ha coperto lo stesso', n(x.io.sz, SWO) && 'Swords ancora sul campo']],
  ['Swords · si distrugge alla seconda Standby', { turni: 5, io: { mano: [SWO] }, lui: { mz: [BEWD] }, mosse: { 1: [['usa', SWO]] } }, x => [n(x.foto[4][0].sz, SWO) !== 1 && 'sparita prima', n(x.io.sz, SWO) && 'ancora sul campo']],
  ['Swords · seconda Standby saltata: resta sul campo', { turni: 7, io: { mano: [SWO], sz: [LAW] }, lui: { mz: [BEWD] }, mosse: { 1: [['usa', SWO]], 3: [['usa', LAW]] } }, x => [n(x.io.sz, SWO) !== 1 && 'non è più sul campo']],
  ['Gilasaurus · avversario evoca dal suo Cimitero, Normale ancora libera', { io: { mano: [GILA, GEMINI] }, lui: { gy: [BEWD] }, mosse: { 1: [['speciale', GILA], ['evoca', GEMINI]] } }, x => [n(x.lui.mz, BEWD) !== 1 && 'Blue-Eyes non evocato', n(x.io.mz, GEMINI) !== 1 && 'Evocazione Normale non possibile']],
  ['Gilasaurus · si evoca anche col Cimitero avversario vuoto', { io: { mano: [GILA] }, lui: {}, mosse: { 1: [['speciale', GILA]] } }, x => [n(x.io.mz, GILA) !== 1 && 'non evocato']],
  ['Cyber Blader · 2 mostri: Axe of Despair porta a 6200', { io: { mz: [BLA], mano: [ASCIA] }, lui: { mz: [GEMINI, GEMINI] }, bersagli: [BLA], mosse: { 1: [['usa', ASCIA]] } }, x => [x.io.mz[0].attack !== 6200 && `ATK ${x.io.mz[0].attack}`]],
  ['Cyber Blader · 3 mostri: annulla Dark Hole', { turni: 2, io: { mz: [BLA] }, lui: { mz: [GEMINI, GEMINI, GEMINI], mano: [BUCO] }, sue: { 2: [['usa', BUCO]] } }, x => [n(x.io.mz, BLA) !== 1 && 'Cyber Blader distrutta', x.lui.mz.length !== 3 && 'mostri avversari distrutti']],
  ['Cyber Blader · 3 mostri: non annulla Sangan nel Cimitero', { turni: 3, io: { mz: [BLA] }, lui: { mz: [SANGAN, GEMINI, GEMINI, GEMINI], deck: [ESIL] }, bersagli: [ESIL], mosse: { 3: [['attacca', BLA, SANGAN]] } }, x => [!x.lui.mano.includes(ESIL) && 'Sangan non ha cercato']],
  ['Cyber Blader · 3 mostri: Exiled Force offerto, restano 2, non è annullato', { turni: 2, io: { mz: [BLA] }, lui: { mz: [ESIL, GEMINI, GEMINI] }, bersagli: [BLA], sue: { 2: [['usa', ESIL]] } }, x => [n(x.io.mz, BLA) && 'Cyber Blader ancora sul campo']],
  ['Sangan · due copie nello stesso turno cercano tutte e due, e la carta cercata si usa subito', { io: { mz: [SANGAN, SANGAN], mano: [BUCO], deck: [ESIL, ESIL] }, lui: { mz: [], sz: [] }, bersagli: [ESIL], mosse: { 1: [['usa', BUCO], ['evoca', ESIL]] } },
    x => [n(x.io.mano, ESIL) + n(x.io.mz, ESIL) !== 2 && `Exiled Force cercate: ${n(x.io.mano, ESIL) + n(x.io.mz, ESIL)}`, n(x.io.mz, ESIL) !== 1 && 'carta cercata non evocabile']],
  ['Sangan · effetto della carta cercata usabile nello stesso turno', { io: { mz: [SANGAN], mano: [BUCO], deck: [ESIL] }, lui: { gy: [BEWD], sz: [CALL] }, bersagli: [ESIL, BEWD], risposte: [{ carta: CALL, sempreDopo: BUCO }], mosse: { 1: [['usa', BUCO], ['evoca', ESIL], ['usa', ESIL]] } },
    x => [!x.io.gy.includes(ESIL) && 'effetto di Exiled Force non usato', n(x.lui.mz, BEWD) && 'Blue-Eyes non distrutto']],
  ['Sangan · offerto come costo a inizio catena: non perde il tempismo', { io: { mz: [SANGAN], sz: [WOK], deck: [ESIL] }, lui: { sz: [MST] }, bersagli: [ESIL, SANGAN], risposte: [{ carta: MST, su: WOK }], mosse: { 1: [['usa', WOK]] } }, x => [n(x.io.mano, ESIL) !== 1 && 'non ha cercato', !x.lui.gy.includes(MST) && 'MST non in catena']],
  ['Goyo · basta un Tuner qualsiasi (Krebons, OSCURITÀ)', { io: { mz: [KREBONS, GEMINI], deck: [GOYO] }, lui: {}, mosse: { 1: [['speciale', GOYO]] } }, x => [n(x.io.mz, GOYO) !== 1 && 'non evocato']],
  ['Goyo · prende in Difesa il mostro distrutto', { turni: 3, io: { mz: [GOYO] }, lui: { mz: [BEHE] }, mosse: { 3: [['attacca', GOYO, BEHE]] } }, x => { const c = x.io.mz.find(y => e(y.code, BEHE)); return [!c && 'mostro non preso', c && c.position !== DIF && 'non è in Difesa']; }],
  ['Goyo · non si attiva se il mostro viene bandito (Dimensional Fissure)', { turni: 3, io: { mz: [GOYO], sz: [[FISSURA, 5]] }, lui: { mz: [BEHE] }, mosse: { 3: [['attacca', GOYO, BEHE]] } }, x => [n(x.io.mz, BEHE) && 'mostro preso', x.lui.mz.length && 'mostro non distrutto']],
  ['Chaos Sorcerer · priorità contro Bottomless Trap Hole', { io: { mano: [CS], gy: [BEWD, DM] }, lui: { mz: [BEWD], sz: [BTH] }, mieRisposte: [{ carta: CS, sempre: true }], risposte: [{ carta: BTH, su: CS }], bersagli: [BEWD, DM], mosse: { 1: [['speciale', CS]] } }, x => [n(x.io.mz, CS) && 'Chaos Sorcerer ancora sul campo', x.lui.mz.length && 'il bersaglio non è stato bandito', !x.lui.gy.includes(BTH) && 'Bottomless non usata']],
  ['Stardust ferma Dark Hole e torna in End Phase', { io: { mz: [SD] }, lui: { mano:[BUCO] }, turni: 2, mieRisposte: [{ carta: SD, su: BUCO }], sue: { 2: [['usa', BUCO]] } }, x => [n(x.io.mz, SD) !== 1 && 'Stardust non tornato', !x.log.join().includes('Stardust Dragon → Cimitero') && 'non offerto']],
  ['Brionac due volte nello stesso turno', { io: { mz: [BRIO], mano: [GEMINI, GEMINI] }, lui: { mz: [BEWD, DM] }, bersagli:[BEWD, DM, GEMINI], mosse: { 1: [['usa', BRIO], ['usa', BRIO]] } }, x => [x.lui.mz.length && 'restano ' + x.lui.mz.length]],
  ['Rai-Oh nega una Synchro', { io: { mz: [KREBONS, GEMINI], deck: [GOYO] }, lui: { mz: [RAI] }, risposte: [{ carta: RAI, sempre: true }], mosse: { 1: [['speciale', GOYO]] } }, x => [n(x.io.mz, GOYO) && 'Goyo sul campo', !x.lui.gy.includes(RAI) && 'Rai-Oh non usato']],
  ['Machina Fortress scarta se stessa', { io: { mano: [FORT, GEAR] }, lui: {}, bersagli: [FORT, GEAR], mosse: { 1: [['speciale', FORT]] } }, x => [n(x.io.mz, FORT) !== 1 && 'non evocata']],
  ['Caius offre Sangan: Sangan anello 1, Caius anello 2', { io: { mz: [SANGAN], mano: [CAIUS], deck: [ESIL] }, lui: { mz: [BEWD] }, bersagli: [ESIL, BEWD], mosse: { 1: [['evoca', CAIUS]] } }, x => { const l = x.log.join('|'); return [!/Catena 1: Sangan/.test(l) && 'Sangan non primo', !/Catena 2: Caius/.test(l) && 'Caius non secondo', x.lui.lp !== 8000 && 'danno senza OSCURITÀ']; }],
  ['Grand Mole riporta in mano anche contro ATK alto', { turni: 3, io: { mz: [MOLE] }, lui: { mz: [BEWD] }, mosse: { 3: [['attacca', MOLE, BEWD]] } }, x => [x.io.mz.length + x.lui.mz.length && 'qualcuno è rimasto', x.io.lp !== x.foto[2][0].lp && 'danno']],
  ['Dark Armed Dragon con priorità contro Bottomless', { io: { mano: [DAD], gy: [DM, DM, DM] }, lui: { mz: [BEWD], sz: [BTH] }, mieRisposte: [{ carta: DAD, sempre: true }], risposte: [{ carta: BTH, su: DAD }], bersagli: [BEWD], mosse: { 1: [['speciale', DAD]] } }, x => [x.lui.mz.length && 'bersaglio non distrutto', n(x.io.mz, DAD) && 'DAD ancora lì', !x.lui.gy.includes(BTH) && 'BTH non usata']],
  ['Plaguespreader con priorità dal Cimitero contro Bottomless', { io: { mano: [CS, GEMINI], gy: [PLAGUE, BEWD, DM] }, lui: { sz: [BTH] }, bersagli: [DM, BEWD, GEMINI], mieRisposte: [{ carta: PLAGUE, sempre: true }], mosse: { 1: [['speciale', CS]] } }, x => [n(x.io.mz, PLAGUE) !== 1 && 'non evocato']],
  ['Skill Drain non ferma Exiled Force offerto', { io: { mz: [ESIL], sz: [[SKILL, 5]] }, lui: { mz: [BEWD] }, bersagli: [BEWD], mosse: { 1: [['usa', ESIL]] } }, x => [x.lui.mz.length && 'annullato']],
  ['Skill Drain ferma Judgment Dragon', { io: { mz: [JD], sz: [[SKILL, 5]] }, lui: { mz: [BEWD] }, mosse: { 1: [['usa', JD]] } }, x => [!x.lui.mz.length && 'non annullato']],
  ['Absolute Zero in mano distrugge i mostri avversari', { io: { mz: [ZERO], sz: [COMP] }, lui: { mz: [BEWD, DM] }, bersagli: [ZERO], mosse: { 1: [['usa', COMP]] } }, x => [x.lui.mz.length && 'mostri ancora lì']],
  ['Dandylion scartata lascia 2 Segna-Mostro', { io: { mz: [BRIO], mano: [DANDY] }, lui: { mz: [BEWD] }, bersagli: [BEWD, DANDY], mosse: { 1: [['usa', BRIO]] } }, x => [x.io.mz.length !== 3 && 'mostri ' + x.io.mz.length]],
  ['Red-Eyes Darkness Metal: due copie, due evocazioni', { io: { mz: [RED, RED], gy: [BEWD, BEWD] }, lui: {}, bersagli: [BEWD], mosse: { 1: [['usa', RED], ['usa', RED]] } }, x => [n(x.io.mz, BEWD) !== 2 && 'evocati ' + n(x.io.mz, BEWD)]],
  ['Black Whirlwind cerca', { io: { mano: [SHURA], sz: [[WHIRL, 5]], deck: [BORA] }, lui: {}, bersagli: [BORA], mosse: { 1: [['evoca', SHURA]] } }, x => [n(x.io.mano, BORA) !== 1 && 'non cercato']],
  ['Swap Frog torna in mano più volte', { io: { mz: [MUDDY, GEMINI, DM] }, lui: {}, bersagli: [GEMINI, DM], mosse: { 1: [['usa', MUDDY]] } }, x => [n(x.io.mz, GEMINI) && 'non tornato']],
  ['Una sola Magia Terreno in tutto il campo', { turni: 2, io: { mano: [UMI] }, lui: { mano: [MOUNT] }, mosse: { 1: [['usa', UMI]] }, sue: { 2: [['usa', MOUNT]] } }, x => [!x.io.gy.includes(UMI) && 'Umi ancora attiva', n(x.lui.sz, MOUNT) !== 1 && 'Mountain non attiva']],
  ['Spirit Reaper distrutto se bersagliato', { io: { mz: [DAD], gy: [DM] }, lui: { mz: [REAP] }, bersagli: [DM, REAP], mosse: { 1: [['usa', DAD]] } }, x => [x.lui.mz.length && 'ancora lì']],
  ['Nobleman of Crossout su Big Shield Gardna coperto: annullata', { io: { mano: [NOB] }, lui: { mz: [[BSG, 8]] }, bersagli: [BSG], risposte: [{ carta: BSG, su: NOB }], mosse: { 1: [['usa', NOB]] } }, x => [n(x.lui.mz, BSG) !== 1 && 'Gardna bandito', x.lui.mz[0]?.position !== 4 && 'posizione ' + x.lui.mz[0]?.position]],
  ['Snipe Hunter più volte nello stesso turno', { io: { mz: [SNIPE], mano: [GEMINI, GEMINI, GEMINI] }, lui: { mz: [BEWD, DM, BEWD] }, bersagli: [BEWD, DM], mosse: { 1: [['usa', SNIPE], ['usa', SNIPE], ['usa', SNIPE]] } }, x => [x.io.mano.length > 1 && 'carte in mano ' + x.io.mano.length]],
  ['Treeborn Frog torna in Standby', { turni: 3, io: { gy: [FROG] }, lui: {}, mieRisposte: [{ carta: FROG, sempre: true }] }, x => [n(x.io.mz, FROG) !== 1 && 'non tornata']],
  ['Vayu dal Cimitero: Synchro con effetti annullati', { io: { gy: [VAYU, SIR], deck: [AWING] }, lui: {}, bersagli: [SIR, VAYU, ARMOR], mosse: { 1: [['usa', VAYU]] } }, x => [n(x.io.mz, AWING) !== 1 && 'Armor Master non evocato (Synchro ' + x.io.mz.map(c => M.nameOf(c.code)) + ')']],
  ['Necrovalley · non annulla Plaguespreader (non bersaglia)', { io: { mano: [NECRO, GEMINI], gy: [PLAGUE] }, lui: {}, mosse: { 1: [['usa', NECRO], ['usa', PLAGUE]] } }, x => [n(x.io.mz, PLAGUE) !== 1 && 'annullato']],
  ['Rescue Cat: due copie nello stesso turno, i mostri usano gli effetti (Mole)', { turni: 1, io: { mz: [CAT, CAT], deck: [RYKO, RYKO, RYKO, RYKO] }, lui: {}, bersagli: [RYKO], mosse: { 1: [['usa', CAT], ['usa', CAT]] } }, x => [!x.log.length && '', x.log.filter(l => /Ryko/.test(l)).length < 4 && "Ryko evocati meno di 4"]],
  ['Honest dalla mano', { turni: 3, io: { mz: [LUM], mano: [HONEST] }, lui: { mz: [BEWD] }, mieRisposte: [{ carta: HONEST, sempre: true }], mosse: { 3: [['attacca', LUM, BEWD]] } }, x => [x.lui.lp !== 7000 && 'LP ' + x.lui.lp, x.lui.mz.length && 'BEWD vivo']],
  ['Geartown · distrutta da MST: evoca', { io: { mano: [GT, MST], deck: [GADJ] }, lui: {}, bersagli: [GT, GADJ], mosse: { 1: [['usa', GT], ['usa', MST]] }, mieRisposte: [{ carta: GT, sempre: true }] }, x => [n(x.io.mz, GADJ) !== 1 && 'non evoca']],
  ['Geartown · io ne attivo un altra: perde il tempismo', { io: { mano: [GT, UMI], deck: [GADJ] }, lui: {}, mosse: { 1: [['usa', GT], ['usa', UMI]] }, mieRisposte: [{ carta: GT, sempre: true }] }, x => [n(x.io.mz, GADJ) && 'evoca lo stesso', !x.io.gy.includes(GT) && 'GT non distrutta']],
  ['Geartown · l avversario ne attiva una: evoca', { turni: 2, io: { mano: [GT], deck: [GADJ] }, lui: { mano: [UMI] }, bersagli: [GADJ], mosse: { 1: [['usa', GT]] }, sue: { 2: [['usa', UMI]] }, mieRisposte: [{ carta: GT, sempre: true }] }, x => [n(x.io.mz, GADJ) !== 1 && 'non evoca', !x.io.gy.includes(GT) && 'GT non distrutta']],
  ['Geartown · ne posiziono un altra: evoca', { io: { mano: [GT, UMI], deck: [GADJ] }, lui: {}, bersagli: [GADJ], mosse: { 1: [['usa', GT], ['setta', UMI]] }, mieRisposte: [{ carta: GT, sempre: true }] }, x => [n(x.io.mz, GADJ) !== 1 && 'non evoca', !x.io.gy.includes(GT) && 'GT non distrutta']],
  ['Geartown · distrutta all anello 2: perde il tempismo', { io: { mano: [GT, COMP, REBORN], gy: [DM], deck: [GADJ] }, lui: { sz: [MST] }, bersagli: [GT, DM, GADJ], risposte: [{ carta: MST, su: REBORN }], mosse: { 1: [['usa', GT], ['usa', REBORN]] }, mieRisposte: [{ carta: GT, sempre: true }] }, x => [n(x.io.mz, GADJ) && 'evoca lo stesso', !x.io.gy.includes(GT) && 'GT non distrutta']],
  ['Geartown · Heavy Storm: evoca', { io: { mano: [GT, HEAVY], deck: [GADJ] }, lui: {}, bersagli: [GADJ], mosse: { 1: [['usa', GT], ['usa', HEAVY]] }, mieRisposte: [{ carta: GT, sempre: true }] }, x => [n(x.io.mz, GADJ) !== 1 && 'non evoca']],
  ['Necrovalley · non annulla Goyo', { turni: 3, io: { mz: [GOYO], mano: [NECRO] }, lui: { mz: [GEMINI] }, mosse: { 1: [['usa', NECRO]], 3: [['attacca', GOYO, GEMINI]] } }, x => [n(x.io.mz, GEMINI) !== 1 && 'Goyo annullato']],
  ['Necrovalley · non annulla Red-Eyes Darkness Metal', { io: { mz: [RED], gy: [BEWD], mano: [NECRO] }, lui: {}, bersagli: [BEWD], mosse: { 1: [['usa', NECRO], ['usa', RED]] } }, x => [n(x.io.mz, BEWD) !== 1 && 'annullato']],
  ['Necrovalley avversaria · Treeborn torna', { turni: 5, io: { gy: [FROG] }, lui: { mano: [NECRO] }, sue: { 2: [['usa', NECRO]] }, mieRisposte: [{ carta: FROG, sempre: true }] }, x => [n(x.io.mz, FROG) !== 1 && 'annullata']],
  ['Necrovalley · annulla Monster Reborn', { io: { gy: [DM], mano: [NECRO, REBORN] }, lui: {}, bersagli: [DM], mosse: { 1: [['usa', NECRO], ['usa', REBORN]] } }, x => [n(x.io.mz, DM) && 'non annullata']],
  ['Necrovalley · annulla Fiber Jar', { io: { mz: [[FIBER, 8]], gy: [DM], mano: [NECRO] }, lui: { mz: [GEMINI] }, turni: 3, mosse: { 1: [['usa', NECRO]], 3: [['scopri', FIBER]] } }, x => [!n(x.lui.mz, GEMINI) && 'Fiber Jar non annullata']],
  ['Necrovalley · Dark Armed Dragon non può bandire', { io: { mz: [DAD], gy: [DM], mano: [NECRO] }, lui: { mz: [BEWD] }, bersagli: [DM, BEWD], mosse: { 1: [['usa', NECRO]] , 3: [['usa', DAD]]}, turni: 3, puoMancare: true }, x => [!x.lui.mz.length && 'ha bandito']],
  ['Ryko attaccato: distrugge l attaccante, poi macina 3, e va al Cimitero', { turni: 2, io: { mz: [[RYKO, 8]] }, lui: { mz: [BEWD] }, bersagli: [BEWD], sue: { 2: [['attacca', BEWD, RYKO]] } }, x => [x.lui.mz.length && 'attaccante vivo', x.io.gy.length !== 4 && 'Cimitero ' + x.io.gy.length]],
  ['Ryko: bersaglio tolto in catena, macina lo stesso', { turni: 3, io: { mz: [[RYKO, 8]] }, lui: { mz: [BEWD], sz: [COMP] }, bersagli: [BEWD], risposte: [{ carta: COMP, su: RYKO }], mosse: { 3: [['scopri', RYKO]] } }, x => [x.io.gy.length !== 3 && 'Cimitero ' + x.io.gy.length, x.lui.mz.length && 'BEWD in campo']],
  ['Man-Eater Bug attaccato: distrugge l attaccante anche se muore', { turni: 2, io: { mz: [[MONST, 8]] }, lui: { mz: [BEWD] }, bersagli: [BEWD], sue: { 2: [['attacca', BEWD, MONST]] } }, x => [x.lui.mz.length && 'vivo', !x.io.gy.includes(MONST) && 'Bug vivo']],
  ['Damage Step · Book, MST, Dust, Mirror no; Shrink e Honest sì', { turni: 3, io: { mz: [LUM], mano: [HONEST], sz: [LIBRO, MST, DUST, SHRINK] }, lui: { mz: [BEWD], sz: [LIBRO, MST, MIRROR, SHRINK] }, mosse: { 3: [['attacca', LUM, BEWD]] } }, x => { const d = x.tr.filter(t => t.fase === 8 && t.carte && t.carte.every(c => [HONEST, SHRINK].includes(c))), c = d.flatMap(t => t.carte); return [[LIBRO, MST, DUST, MIRROR].some(k => c.includes(k)) && 'carta non ammessa', !c.includes(SHRINK) && 'Shrink manca', !c.includes(HONEST) && 'Honest manca']; }],
  ['Ancient Fairy Dragon cerca un Terreno: Geartown perde il tempismo', { io: { mz: [AFD], mano: [GT], deck: [GADJ, UMI] }, lui: {}, bersagli: [GT, UMI, GADJ], mosse: { 1: [['usa', GT], ['usaUltimo', AFD]] } }, x => { return [n(x.io.mz, GADJ) && 'evoca lo stesso', !x.io.gy.includes(GT) && 'GT non distrutta', !x.io.mano.includes(UMI) && 'non ha cercato']; }],
  ['Geartown: Gadjiltron con 1 Tributo', { io: { mz: [GSOLD], mano: [GT, GADJ] }, lui: {}, mosse: { 1: [['usa', GT], ['evoca', GADJ]] } }, x => [n(x.io.mz, GADJ) !== 1 && 'non evocato']],
  ['Ancient Gear Beast attacca Ryko coperto: annullato', { turni: 2, io: { mz: [[RYKO, 8]] }, lui: { mz: [AGB] }, bersagli: [AGB], sue: { 2: [['attacca', AGB, RYKO]] } }, x => [!x.lui.mz.length && 'Beast distrutta', x.io.gy.length !== 1 && 'ha macinato: Cimitero ' + x.io.gy.length]],
  ['Peten offerto come tributo: perde il tempismo', { io: { mz: [PETEN], mano: [CAIUS], deck: [PETEN] }, lui: { mz: [BEWD] }, bersagli: [PETEN, BEWD], mosse: { 1: [['evoca', CAIUS]] } }, x => [n(x.io.mz, PETEN) && 'evoca lo stesso']],
  ['Pyramid Turtle distrutta in battaglia evoca nel Damage Step', { turni: 2, io: { mz: [RECR], deck: [PLAGUE] }, lui: { mz: [BEWD] }, bersagli: [PLAGUE], sue: { 2: [['attacca', BEWD, RECR]] }, mieRisposte: [{ carta: RECR, sempre: true }] }, x => [n(x.io.mz, PLAGUE) !== 1 && 'non evoca']],
  ['Royal Oppression in catena a Royal Oppression: Goyo resta annullato', { io: { mz: [KREBONS, GEMINI], deck: [GOYO] }, lui: { sz: [[OPP, 5]], lp: 700 }, risposte: [{ carta: OPP, sempre: true }], mosse: { 1: [['speciale', GOYO]] } }, x => [n(x.io.mz, GOYO) !== 1 && 'negato senza poter pagare 800 LP']],
  ['Replay · un mostro arrivato durante l attacco fa scegliere di nuovo', { turni: 3, io: { mz: [BEWD] }, lui: { mz: [GEMINI], sz: [CALL], gy: [DM] }, bersagli: [DM], risposte: [{ carta: CALL, sempre: true, fase: 8, attacco: true }], mosse: { 3: [['attacca', BEWD, GEMINI]] } }, x => [n(x.lui.mz, DM) && 'il secondo bersaglio non è stato offerto', n(x.lui.mz, GEMINI) !== 1 && 'attaccato il primo bersaglio']],
  ['Stardust da vera Synchro: si offre e torna in End Phase', { turni: 2, io: { mz: [KREBONS, 89386122], deck: [SD] }, lui: { mano: [BUCO] }, mosse: { 1: [['speciale', SD]] }, mieRisposte: [{ carta: SD, su: BUCO }], sue: { 2: [['usa', BUCO]] } }, x => [!x.log.join().includes('Stardust Dragon → Cimitero') && 'non offerto', n(x.io.mz, SD) !== 1 && 'non è tornato']],
  ['Stardust da Starlight Road: annulla ma non torna', { turni: 4, io: { mz: [GEMINI, GEMINI], sz: [STRADA], deck: [SD] }, lui: { mano: [BUCO, BUCO] }, bersagli: [SD], mieRisposte: [{ carta: STRADA, su: BUCO }, { carta: SD, su: BUCO }], sue: { 2: [['usa', BUCO], ['usa', BUCO]] } }, x => [n(x.io.mz, GEMINI) !== 2 && 'Dark Hole non annullato', !x.log.join().includes('Evocazione Speciale di Stardust Dragon') && 'mai evocato', !x.io.gy.includes(SD) && 'non è rimasto nel Cimitero', n(x.io.mz, SD) && 'è tornato lo stesso']]
];
const filtro = (process.argv[2] || '').toLowerCase(); let male = 0;
for (const [nome, o, controlla] of PROVE) {
  if (!nome.toLowerCase().includes(filtro)) continue;
  let guai; try { const x = await gioca(o); guai = [...x.saltate, ...controlla(x)].filter(Boolean); } catch (er) { guai = ['errore: ' + er.stack.slice(0, 300)]; }
  if (guai.length) male++;
  console.log(`${guai.length ? 'NO' : 'ok'}  ${nome}${guai.length ? '\n      ' + guai.join('; ') : ''}`);
}
console.log(male ? `ERRORE: ${male} prove non riuscite` : 'OK');
process.exit(male ? 1 : 0);

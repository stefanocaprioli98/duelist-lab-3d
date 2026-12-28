/* ============================================================
   LIBRO DELLE COMBO · deck Destiny HERO (solo CPU Difficile)
   Stesso formato di core/combo-libro.js (la spiegazione dei passi è lì). Le linee vengono dalle mosse dell'utente
   nei duelli di riferimento (docs/cpu-istruzioni.md, «Deck Destiny HERO»), non da quelle della CPU.
   In più, qui:
     dh: true    combo Destiny HERO: parte solo se il suo primo passo si può fare davvero in quel momento
     due: codice   di quella carta ne servono ancora 2 tra mano e Deck, una almeno nel Deck
     normale: true  serve l'Evocazione Normale;  carte: n  servono almeno n carte in mano
     droll: true  si può fare anche dopo Droll & Lock Bird (non cerca carte)
     dopo: true  solo dal secondo turno di gioco (si può attaccare)
     purulia: true  l'avversario ha attivato Mulcharmy Purulia (pesca per ogni evocazione dalla mano)
   Nei passi: { ordine: [codici], n } = scegli n carte, le prime di questa lista che ci sono (nuove: true = prima quelle non ancora in mano);
              prefMano: true = a parità di carta si usa la copia in mano (Malicious: l'altra deve restare nel Deck);
              sotto: codice = il mostro va nella zona indicata da quel Link.
   Le posizioni (tutti in Difesa nel primo turno), la Mask Change in End Phase e le interruzioni stanno in core/motore.js (regoleDH).
   ============================================================ */
export const H = {
  overlord: 62542673, city: 4663194, malicious: 9411399, servant: 98931282, dreadmaster: 40591390, dreadnought: 54641720,
  dpe: 60461804, dogma: 25158975, angel: 26964762, denier: 16605586, crow: 10808715, furnace: 58288218,
  darkLaw: 58481572, chaos: 23204029, crusader: 58004362, wonder: 1948619, decimator: 63813056,
  poly: 24094653, maskChange: 21143940, fusionDestiny: 52947044, rota: 32807846, terra: 73628505, sabatiel: 40237839,
  impermanence: 10045474, ash: 14558127, ogre: 59438930, droll: 94145021
};
const A = (carta, da, scelte, extra) => Object.assign({ fa: 'attiva', carta, da, scelte }, extra);
const K = (carta, scelte, extra) => Object.assign({ fa: 'catena', carta, scelte }, extra);
const X = (carta, scelte, extra) => Object.assign({ fa: 'evoca', carta, da: 'X', scelte }, extra);
const N = (carta, extra) => Object.assign({ fa: 'normale', carta, da: 'M' }, extra);
const DEST = [H.malicious, H.dogma, H.dreadmaster, H.denier, H.servant];

/* ---------- pezzi in comune ---------- */
// effetto di ricerca di Overlord: una carta dal Deck al Cimitero e Dark City in mano
const CERCA = manda => A(H.overlord, 'T', [{ tra: manda }, H.city], { eff: 1 });
const ALTRO_MALICIOUS = A(H.malicious, 'C', [H.malicious], { opzionale: true });
const OVERLORD = [N(H.overlord), CERCA(DEST), ALTRO_MALICIOUS];
// cerca n carte: prima quelle che non sono già in mano
const TROVA = (ordine, n) => ({ ordine, n, nuove: true });
const CITY = cerca => [A(H.city, 'M', []), A(H.city, 'T', [cerca], { eff: 1 })];
const SERVANT = distrugge => A(H.servant, 'M', [distrugge, H.poly], { eff: 0 });
// Tributo di Dreadmaster: Dreadnought cerca due carte
const DREADNOUGHT = prendi => [X(H.dreadnought, [H.dreadmaster]), K(H.dreadnought, [TROVA(prendi, 2)])];
const CRUSADER = (materiali, riporta, offre, cerca) => [
  X(H.crusader, [materiali]), K(H.crusader, [riporta]), A(H.crusader, 'T', [offre, cerca], { eff: 1 })
];
const CROW = bandisci => [A(H.crow, 'M', [{ tra: bandisci }], { eff: 0 }), K(H.crow, [H.furnace])];
// Furnace si rivela dalla mano: Mask Change, e si scarta quello che non serve
const FURNACE = scarto => A(H.furnace, 'M', [H.maskChange, scarto], { eff: 0, opzionale: true });
// Dark Angel (scartata) si evoca sul campo dell'avversario: gli nega ogni Magia. Servono 3 Destiny HERO nel Cimitero, quindi prima di Dogma
const ANGELO = A(H.angel, 'M', [H.angel], { opzionale: true });
const DOGMA = ordine => [{ fa: 'evoca', carta: H.dogma, da: 'C', scelte: [{ ordine, n: 3 }], opzionale: true }, K(H.dogma, [])];

/* ---------- Combo 1: Overlord ---------- */
const FINO_A_DREADNOUGHT = [
  ...OVERLORD, ...CITY(H.servant), SERVANT(H.overlord),
  A(H.poly, 'M', [H.dpe, [H.servant, H.malicious]]),
  A(H.dpe, 'T', [[H.dpe, H.city]], { eff: 0 }),
  K(H.city, []), K(H.dpe, [H.dreadmaster, [H.dpe, H.overlord]]),
  ...DREADNOUGHT([H.dogma, H.angel, H.denier, H.overlord])
];
const COMBO1 = [
  ...FINO_A_DREADNOUGHT,
  ...CRUSADER([H.overlord, H.dreadnought], H.overlord, H.overlord, H.crow),
  ...CROW([H.overlord]), FURNACE(H.dogma), ANGELO,
  ...DOGMA([H.dreadnought, H.malicious, H.servant, H.overlord, H.denier])
];
// dal secondo turno si attacca: Dreadnought resta in campo (il suo ATK è la somma di tutti gli altri Destiny HERO)
const COMBO1_DOPO = [
  ...FINO_A_DREADNOUGHT,
  ...CRUSADER([H.overlord, H.dpe], H.overlord, H.overlord, H.crow),
  ...CROW([H.overlord]), FURNACE(H.dogma),
  ...DOGMA([H.dreadmaster, H.servant, H.malicious, H.overlord, H.denier])
];

/* ---------- Combo 2: Dark City + 1 carta da scartare ---------- */
const CITY_DREADNOUGHT = prendi => [
  ...CITY(H.servant), SERVANT(H.city),
  K(H.city, [H.dreadmaster]), ...DREADNOUGHT(prendi)
];
const COMBO2 = [
  ...CITY_DREADNOUGHT([H.malicious, H.overlord, H.dogma, H.denier]),
  A(H.poly, 'M', [H.dpe, [H.malicious, H.dreadnought]]), A(H.malicious, 'C', [H.malicious]),
  X(H.wonder, [[H.malicious, H.servant]], { emz: true }),
  N(H.overlord, { sotto: H.wonder }), K(H.wonder, [H.poly]),
  CERCA([H.dogma, H.denier]), A(H.city, 'M', []),
  ...CRUSADER([H.overlord, H.wonder], H.servant, H.servant, H.crow),
  ...CROW([H.wonder]), FURNACE('scarto'),
  A(H.poly, 'T', [H.chaos, [H.furnace, H.crow]], { opzionale: true }),
  ...DOGMA([H.crow, H.furnace, H.overlord, H.malicious, H.servant])
];
// con l'Evocazione Normale già usata (es. Overlord fermata): senza Wonder Driver né Chaos
const COMBO2_CORTA = [
  ...CITY_DREADNOUGHT([H.malicious, H.dogma, H.overlord, H.denier]),
  A(H.poly, 'M', [H.dpe, [H.malicious, H.dreadnought]]), A(H.malicious, 'C', [H.malicious]),
  ...CRUSADER([H.malicious, H.servant], H.servant, H.servant, H.crow),
  ...CROW([H.malicious, H.servant]), FURNACE(H.dogma),
  ...DOGMA([H.dreadnought, H.malicious, H.servant, H.overlord, H.denier])
];

/* ---------- Combo 3: Fusion Destiny ---------- */
const COMBO3 = [
  A(H.fusionDestiny, 'M', [H.dpe, [H.overlord, H.malicious]], { prefMano: true }), A(H.malicious, 'C', [H.malicious]),
  X(H.crusader, [[H.dpe, H.malicious]]), K(H.crusader, [H.overlord]),
  CERCA([H.denier, H.dogma]),
  A(H.crusader, 'T', [H.overlord, H.crow], { eff: 1 }),
  ...CITY(H.servant), SERVANT(H.city),
  K(H.city, [H.dreadmaster, [H.denier, H.dpe]]), K(H.denier, [H.malicious]),
  ...DREADNOUGHT([H.dogma, H.angel, H.overlord, H.malicious]),
  N(H.crow, { opzionale: true }), K(H.crow, [H.furnace]), FURNACE(H.dogma),
  A(H.poly, 'M', [H.chaos, [H.furnace, H.crow]], { opzionale: true, emz: true }),
  ANGELO,
  ...DOGMA([H.crow, H.furnace, H.crusader, H.overlord, H.malicious])
];

/* ---------- Dreadmaster pescata: Dark City non può evocarla dal Deck, quindi fa da materiale per DPE ---------- */
const SENZA_DM = [
  A(H.poly, 'M', [H.dpe, [H.dreadmaster, H.servant]]),
  ...CRUSADER([H.overlord, H.malicious], H.overlord, H.overlord, H.crow),
  ...CROW([H.overlord]), FURNACE('scarto'), ANGELO
];
const DM_OVERLORD = [...OVERLORD, ...CITY(H.servant), SERVANT(H.city), K(H.city, [H.denier]), K(H.denier, [H.malicious]), ...SENZA_DM];
const DM_CITY = [...CITY(H.servant), SERVANT(H.city), K(H.city, [H.overlord]), CERCA(DEST), ALTRO_MALICIOUS, ...SENZA_DM];
const DM_DESTINY = [
  ...COMBO3.slice(0, COMBO3.findIndex(p => p.carta === H.city && p.fa === 'catena')),
  K(H.city, [{ tra: [H.overlord, H.denier] }]), A(H.poly, 'M', [H.dpe, [H.dreadmaster, H.servant]]),
  N(H.crow, { opzionale: true }), K(H.crow, [H.furnace]), FURNACE('scarto'), ANGELO
];

/* ---------- Overlord fermata (es. Ash Blossom): Malicious ha già evocato l'altra copia e da lì si continua ---------- */
const RIPRESA = [
  A(H.fusionDestiny, 'M', [H.dpe, [H.dreadmaster, { tra: [H.denier, H.servant, H.dogma] }]], { opzionale: true }),
  ...CRUSADER([H.overlord, H.malicious], H.overlord, H.overlord, H.crow),
  ...CROW([H.overlord, H.malicious]), FURNACE('scarto'), ANGELO
];

/* ---------- Combo 4: l'avversario ha attivato Purulia ----------
   Una sola evocazione dalla mano (Overlord): Dark City prende Dark Angel al posto di Servant, Crusader prende subito Furnace */
const COMBO4 = [
  A(H.rota, 'M', [H.servant], { opzionale: true }),
  ...OVERLORD, ...CITY(H.angel),
  ...CRUSADER([H.overlord, H.malicious], H.overlord, H.overlord, H.furnace),
  FURNACE({ tra: [H.servant, H.dogma, 'scarto'] }), ANGELO
];

/* ---------- Contro Fuwalos (pesca per ogni evocazione da Deck o Extra Deck) ----------
   Dall'utente: fargli pescare il meno possibile, ma lasciare almeno una interruzione.
   1 carta: Dark Law con Mask Change (End Phase) o DPE con Fusion Destiny / Polymerization.  2 carte: solo Overlord o solo Dark City. */
const FUW_DARKLAW = [N(H.overlord), CERCA(DEST)];                                // poi Mask Change nella End Phase
const FUW_CROW = [N(H.crow), K(H.crow, [H.furnace]), FURNACE('scarto')];
const FUW_POLY = [N(H.overlord), CERCA([H.dreadmaster, H.dogma, H.denier]), ...CITY(H.malicious), A(H.poly, 'M', [H.dpe, [H.malicious, H.overlord]])];
const FUW_CITY = [...CITY(H.servant), SERVANT(H.city), K(H.city, [H.dreadmaster, { ordine: [H.malicious, H.overlord], n: 2 }]),
  A(H.poly, 'M', [H.dpe, [H.servant, { tra: [H.malicious, H.dreadmaster] }]])];
const FUW_OVERLORD = [N(H.overlord), CERCA([H.malicious, H.dogma]), ...FUW_CITY];
// con Malicious o Dreadmaster in mano Dark City non evoca niente dal Deck: si pesca una carta sola
const FUW_MANO = c => [...CITY(H.servant), SERVANT(H.city), A(H.poly, 'M', [H.dpe, [c, H.servant]], { prefMano: true })];
const FUW_DESTINY = [A(H.fusionDestiny, 'M', [H.dpe, [H.dreadmaster, H.malicious]], { prefMano: true })];

const TERRA = A(H.terra, 'M', [H.city]), ROTA = A(H.rota, 'M', [H.overlord]), SABATIEL = A(H.sabatiel, 'M', [H.fusionDestiny], { eff: 0 });
const F = (nome, serve, passi, extra) => Object.assign({ nome: 'Destiny HERO contro Fuwalos: ' + nome, dh: true, tieni: [H.maskChange], fuwalos: true, serve, passi }, extra);
const D = (nome, serve, passi, extra) => Object.assign({ nome: 'Destiny HERO: ' + nome, dh: true, tieni: [H.maskChange], serve, passi }, extra);
const NOME = { [H.malicious]: 'Malicious', [H.dreadmaster]: 'Dreadmaster', [H.servant]: 'Servant', [H.denier]: 'Denier', [H.angel]: 'Dark Angel', [H.overlord]: 'Overlord' };
const GRANDI = [H.malicious, H.dreadmaster], PICCOLI = [H.angel, H.denier, H.servant, H.overlord];   // materiali di DPE: un HERO di Livello 6 o più e un Destiny HERO
const DM = { deck: [H.dreadmaster] }, DMP = { deck: [H.dreadmaster, H.poly] }, POLY = { deck: [H.poly] };
export const COMBO_DH = [
  // Fuwalos: prima quelle che fanno pescare 1 carta sola
  F('Fusion Destiny', [H.fusionDestiny], FUW_DESTINY, { droll: true }),
  F('Overlord + Mask Change', [H.overlord, H.maskChange], FUW_DARKLAW),
  F('Overlord + Furnace', [H.overlord, H.furnace], [...FUW_DARKLAW, FURNACE('scarto')]),
  F('Overlord in campo + Furnace', [H.furnace], [FURNACE('scarto')], { campo: [H.overlord] }),
  F('Crow', [H.crow], FUW_CROW),
  F('ROTA per Crow', [H.rota], [A(H.rota, 'M', [H.crow]), ...FUW_CROW], { normale: true }),
  F('Overlord + Polymerization', [H.overlord, H.poly], FUW_POLY),
  F('Overlord in campo + Polymerization', [H.poly], FUW_POLY.slice(1), { campo: [H.overlord] }),
  F('Sabatiel per Fusion Destiny', [H.sabatiel], [SABATIEL, ...FUW_DESTINY]),
  ...GRANDI.flatMap(c => [
    F(`Overlord + ${NOME[c]}`, [H.overlord, c], [N(H.overlord), CERCA([H.dogma, H.denier, H.malicious]), ...FUW_MANO(c)], { deck: [H.poly] }),
    F(`Overlord in campo + ${NOME[c]}`, [c], [CERCA([H.dogma, H.denier, H.malicious]), ...FUW_MANO(c)], { campo: [H.overlord], deck: [H.poly] }),
    F(`Dark City + ${NOME[c]}`, [H.city, c], FUW_MANO(c), { deck: [H.poly] }),
    F(`Terraforming + ${NOME[c]}`, [H.terra, c], [TERRA, ...FUW_MANO(c)], { deck: [H.poly] })
  ]),
  ...PICCOLI.flatMap(p => GRANDI.map(c => F(`Polymerization con ${NOME[c]} e ${NOME[p]}`, [H.poly, c, p], [A(H.poly, 'M', [H.dpe, [c, p]])], { droll: true }))),
  F('Overlord', [H.overlord], FUW_OVERLORD, DMP),
  F('Overlord in campo', [], FUW_OVERLORD.slice(1), { campo: [H.overlord], ...DMP }),
  F('Dark City', [H.city], FUW_CITY, DMP),
  F('Dark City già attiva', [], FUW_CITY.slice(1), DMP),
  F('Terraforming per Dark City', [H.terra], [TERRA, ...FUW_CITY], DMP),
  // Purulia
  D('Overlord contro Purulia', [H.overlord], COMBO4, { purulia: true }),
  D('Overlord in campo contro Purulia', [], COMBO4.slice(2), { purulia: true, campo: [H.overlord] }),
  // le combo dell'utente, e le carte che portano lì
  D('Overlord (per attaccare)', [H.overlord], COMBO1_DOPO, { dopo: true, ...DM }),
  D('Overlord', [H.overlord], COMBO1, DM),
  D('Overlord con Dreadmaster in mano', [H.overlord, H.dreadmaster], DM_OVERLORD, POLY),
  D('ROTA per Overlord (per attaccare)', [H.rota], [ROTA, ...COMBO1_DOPO], { dopo: true, normale: true, ...DM }),
  D('ROTA per Overlord', [H.rota], [ROTA, ...COMBO1], { normale: true, ...DM }),
  D('ROTA per Overlord con Dreadmaster in mano', [H.rota, H.dreadmaster], [ROTA, ...DM_OVERLORD], { normale: true, ...POLY }),
  D('Fusion Destiny', [H.fusionDestiny], COMBO3, { due: H.malicious, ...DMP }),
  D('Fusion Destiny con Dreadmaster in mano', [H.fusionDestiny, H.dreadmaster], DM_DESTINY, { due: H.malicious, ...POLY }),
  D('Sabatiel per Fusion Destiny', [H.sabatiel], [SABATIEL, ...COMBO3], { due: H.malicious, ...DMP }),
  D('Sabatiel per Fusion Destiny con Dreadmaster in mano', [H.sabatiel, H.dreadmaster], [SABATIEL, ...DM_DESTINY], { due: H.malicious, ...POLY }),
  D('Dark City + 1 scarto', [H.city], COMBO2, { normale: true, carte: 2, due: H.malicious, ...DMP }),
  D('Dark City con Dreadmaster in mano', [H.city, H.dreadmaster], DM_CITY, { due: H.malicious, ...POLY }),
  D('Terraforming per Dark City + 1 scarto', [H.terra], [TERRA, ...COMBO2], { normale: true, carte: 2, due: H.malicious, ...DMP }),
  D('Terraforming con Dreadmaster in mano', [H.terra, H.dreadmaster], [TERRA, ...DM_CITY], { due: H.malicious, ...POLY }),
  D('Dark City senza Evocazione Normale', [H.city], COMBO2_CORTA, { due: H.malicious, ...DMP }),
  D('Terraforming senza Evocazione Normale', [H.terra], [TERRA, ...COMBO2_CORTA], { due: H.malicious, ...DMP }),
  D('Overlord fermata, si continua con Malicious', [], RIPRESA, { campo: [H.overlord, H.malicious], deck: [H.furnace] }),
  // i pezzi sono già stati usati (es. Overlord fermata da Ash): almeno DPE in campo
  D('Fusion Destiny, solo DPE', [H.fusionDestiny], FUW_DESTINY, { droll: true }),
  D('Dark City, solo DPE', [H.city], FUW_CITY, DMP),
  D('Crow per Mask Change', [H.crow], FUW_CROW),
  D('Crow dalla mano per Mask Change', [H.crow], [...CROW([H.servant, H.malicious, H.denier, H.overlord]), FURNACE('scarto')], { deck: [H.furnace] }),
  ...PICCOLI.flatMap(p => GRANDI.map(c => D(`Polymerization con ${NOME[c]} e ${NOME[p]}`, [H.poly, c, p], [A(H.poly, 'M', [H.dpe, [c, p]])], { droll: true })))
];

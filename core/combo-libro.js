/* ============================================================
   LIBRO DELLE COMBO della CPU (solo CPU Difficile)
   Quando la CPU, nel suo turno, ha in mano le carte di "serve", esegue i passi uno dopo l'altro.
   Se un passo non si può più fare (l'avversario l'ha interrotta, manca una carta…) la CPU torna a ragionare da sola.

   Ogni passo è UNA mossa sul campo, con le scelte che arrivano dentro quella mossa:
     fa:    'attiva' (effetto o carta), 'evoca' (Evocazione Speciale da procedura: Xyz, Link, ecc.),
            'normale' (Evocazione Normale), 'posiziona' (Magia/Trappola coperta), 'catena' (effetto che si innesca e va scelto)
     carta: codice della carta;  da: 'M' mano, 'C' Cimitero, 'T' terreno, 'X' Extra Deck (se manca: ovunque)
     eff:   quale effetto della carta (0 il primo, 1 il secondo…), se la carta ne ha più d'uno attivabile
     scelte: le risposte alle domande dell'effetto, nell'ordine: un codice, una lista di codici, oppure
            'scarto' = una carta che non serve più alla combo, '*' = decide la CPU
     saltaSe: codice di una carta: se la CPU ce l'ha già in mano, il passo si salta (es. la carta da cercare è già stata pescata)
     (scartaPrima, nella combo: carte da scartare per prime quando in mano restano solo pezzi della combo)
     no:    true se alle domande «vuoi anche…?» di questo passo si risponde no (di solito si risponde sì)
     seInMano: { carta, scelte } — se al momento della scelta quella carta è già in mano, si usano queste scelte
            (es. Hamon: con Released già in mano cerca Thunderclap invece di Released)
     emz:   true se il mostro evocato va nella Zona Mostri Extra (per lasciare libere le zone normali)
     scelte può contenere { opzione: n }: la risposta n a «quale effetto?» (es. Fiendsmith's Lacrima: 1 = Evoca)
   ============================================================ */
const C = {
  // Sacred Beast
  hamon: 50251045, raviel: 96345184, uria: 23856331, rilascio: 38776201, evocatore: 22734799, martire: 59138498,
  rombo: 1259915, paradiso: 65861210, assalto: 50147815, gustavMax: 56910167, gustavRocket: 92359409, ip: 65741786,
  // Fiendsmith
  incisore: 60764609, tract: 98567237, lurrie: 97651498, requiem: 2463794, lacrima: 28803166,
  sequence: 49867899, desirae: 82135803, agnumday: 32991300, fsLacrima: 46640168,
  // Link generici
  wp: 4993187, sp: 29301450, perfectron: 13203964
};
export const COMBO_CARDS = C;

// carte da non usare come «scarto» durante una combo: appena vanno al Cimitero si evocano da sole
// e occupano una zona mostri che serve più avanti (es. Lurrie scartato da Gustav Rocket blocca i 2 Martyr)
export const NON_SCARTARE = [C.lurrie];

/* ---------- pezzi in comune (docs/cpu-istruzioni.md) ---------- */
// Hamon: cerca Released; se Released è già in mano (regola: prima Hamon, per far uscire l'eventuale Ash) cerca Thunderclap
const HAMON = { fa: 'attiva', carta: C.hamon, da: 'M', scelte: [C.rilascio, 'scarto'], seInMano: { carta: C.rilascio, scelte: [C.rombo, 'scarto'] } };
// partenza da Hamon (Released prende Raviel, Martire ed Evocatore)
const INIZIO_HAMON = [
  HAMON,
  { fa: 'attiva', carta: C.rilascio, da: 'M', scelte: [[C.raviel, C.martire, C.evocatore], [C.hamon, 'scarto']] },
  { fa: 'attiva', carta: C.raviel, da: 'M', scelte: [C.uria, 'scarto'] },
  { fa: 'attiva', carta: C.evocatore, da: 'M', eff: 0, scelte: [C.evocatore, C.raviel] },   // rivelo, scarto Evocatore stesso → Raviel dalla mano
  { fa: 'attiva', carta: C.evocatore, da: 'C', scelte: [C.hamon] }                         // dal Cimitero → Hamon
];
// partenza da Raviel: Raviel prende Hamon, Hamon prende Released, Released prende Uria, Martire ed Evocatore
const INIZIO_RAVIEL = [
  { fa: 'attiva', carta: C.raviel, da: 'M', scelte: [C.hamon, 'scarto'] },
  HAMON,
  { fa: 'attiva', carta: C.rilascio, da: 'M', scelte: [[C.uria, C.martire, C.evocatore], [C.hamon, 'scarto']] },
  { fa: 'attiva', carta: C.evocatore, da: 'M', eff: 0, scelte: [C.evocatore, C.raviel] },   // scarto Evocatore → Raviel dalla mano
  { fa: 'attiva', carta: C.evocatore, da: 'C', scelte: [C.hamon] }                         // dal Cimitero → Hamon
];
// da Martire fino a Gustav Max (uguale per le due partenze)
const MEZZO_BASE = [
  { fa: 'normale', carta: C.martire, da: 'M' },
  { fa: 'catena', carta: C.martire, scelte: [C.rombo] },                                    // piazzo Rombo di Tuono
  { fa: 'attiva', carta: C.rombo, da: 'T', scelte: [[C.rombo, C.rombo], C.uria, C.paradiso] }, // altri due, rivelo Uria, Paradiso
  { fa: 'attiva', carta: C.paradiso, da: 'T', eff: 1 },                                     // pesco 2
  { fa: 'attiva', carta: C.uria, da: 'M', scelte: [C.assalto, C.uria], saltaSe: C.assalto }, // prendo Assalto, scarto Uria
  { fa: 'attiva', carta: C.paradiso, da: 'T', eff: 0, scelte: [[C.rombo, C.rombo, C.rombo], C.uria] }, // 3 Rombo al GY → Uria
  { fa: 'posiziona', carta: C.assalto, da: 'M' },
  { fa: 'evoca', carta: C.gustavMax, da: 'X', scelte: [[C.raviel, C.hamon]] },
  { fa: 'attiva', carta: C.gustavMax, da: 'T', scelte: [C.raviel] }                        // stacco Raviel: 2000 danni
];
const MEZZO = MEZZO_BASE;
const ROCKET = { fa: 'evoca', carta: C.gustavRocket, da: 'X', scelte: [C.gustavMax, 'scarto'] };   // scarto 1 carta, uso Gustav Max
// ramo Tract: Lacrima resta in campo dall'inizio, quindi Gustav Max e Rocket vanno nella Zona Mostri Extra
// (emz: true), altrimenti dopo restano libere meno di 2 zone e Martire non può evocare gli altri due
const MEZZO_EMZ = MEZZO_BASE.map(p => p.carta === C.gustavMax && p.fa === 'evoca' ? Object.assign({ emz: true }, p) : p);
const ROCKET_EMZ = Object.assign({ emz: true }, ROCKET);
const MARTIRI_IP = [
  { fa: 'attiva', carta: C.martire, da: 'T', scelte: [[C.martire, C.martire]] },            // altri due Martire
  { fa: 'evoca', carta: C.ip, da: 'X', scelte: [[C.martire, C.martire]] }
];
// ramo Engraver: Engraver all'inizio (prende Tract); dopo I:P la parte Fiendsmith fino a Desirae con Sequence equipaggiata
const ENGRAVER_INIZIO = { fa: 'attiva', carta: C.incisore, da: 'M', scelte: [C.tract] };
const ENGRAVER_FINE = [
  { fa: 'attiva', carta: C.tract, da: 'M', scelte: [C.lurrie, C.lurrie] },                 // prendo Lurrie e lo scarto
  { fa: 'catena', carta: C.lurrie },                                                        // Lurrie si evoca dal Cimitero
  { fa: 'evoca', carta: C.requiem, da: 'X', scelte: [[C.lurrie]] },
  { fa: 'attiva', carta: C.requiem, da: 'T', scelte: [C.lacrima] },                        // Requiem → Lacrima
  { fa: 'catena', carta: C.lacrima, scelte: [C.incisore] },                                // Lacrima manda al GY un Engraver
  { fa: 'evoca', carta: C.sequence, da: 'X', scelte: [[C.lacrima, C.martire]] },
  // Desirae vuole "Fiendsmith Engraver" + 2 mostri LIGHT Fiend: Engraver (nel GY) + Lurrie + Requiem
  { fa: 'attiva', carta: C.sequence, da: 'T', scelte: [C.desirae, [C.incisore, C.lurrie, C.requiem]] },
  { fa: 'attiva', carta: C.sequence, da: 'T', scelte: [C.desirae] }                        // Sequence si equipaggia a Desirae
];
// ramo Tract: Tract all'inizio (Lurrie → Requiem → Lacrima, che manda Engraver al GY)
const TRACT_INIZIO = [
  { fa: 'attiva', carta: C.tract, da: 'M', scelte: [C.lurrie, C.lurrie] },
  { fa: 'catena', carta: C.lurrie },
  { fa: 'evoca', carta: C.requiem, da: 'X', scelte: [[C.lurrie]] },
  { fa: 'attiva', carta: C.requiem, da: 'T', scelte: [C.lacrima] },
  { fa: 'catena', carta: C.lacrima, scelte: [C.incisore] }
];
// dopo Gustav Rocket: i Martire e I:P (Martire vuole un altro Sacred Beast in campo: prima che Uria diventi materiale),
// poi Sequence, Fiendsmith's Lacrima, W:P, Engraver dal GY, Paradiso → Uria
const TRACT_FINE = [
  ...MARTIRI_IP,
  { fa: 'evoca', carta: C.sequence, da: 'X', scelte: [[C.lacrima, C.uria]] },
  { fa: 'attiva', carta: C.sequence, da: 'T', eff: 0, scelte: [C.fsLacrima, [C.lacrima, C.lurrie]] },
  { fa: 'catena', carta: C.fsLacrima, scelte: [C.incisore, { opzione: 1 }] },              // Engraver dal GY: evocato
  { fa: 'evoca', carta: C.wp, da: 'X', scelte: [[C.incisore, C.sequence]] },
  { fa: 'attiva', carta: C.incisore, da: 'C', scelte: [C.requiem] },                       // rimetto Requiem nell'Extra Deck, evoco Engraver
  { fa: 'attiva', carta: C.paradiso, da: 'T', eff: 0, scelte: [[C.fsLacrima, C.incisore, C.martire], C.uria] }
];

/* L'ordine conta: la CPU usa la prima combo di cui ha in mano tutte le carte di «serve».
   Con Engraver e Tract tutti e due in mano si segue il ramo Tract. */
export const COMBOS = [
  { nome: 'Sacred Beast + Fiendsmith: Hamon + Tract', serve: [C.hamon, C.tract], scartaPrima: [C.rilascio, C.paradiso, C.hamon],
    passi: [...TRACT_INIZIO, ...INIZIO_HAMON, ...MEZZO_EMZ, ROCKET_EMZ, ...TRACT_FINE] },
  { nome: 'Sacred Beast + Fiendsmith: Raviel + Tract', serve: [C.raviel, C.tract], scartaPrima: [C.rilascio, C.paradiso, C.raviel],
    passi: [...TRACT_INIZIO, ...INIZIO_RAVIEL, ...MEZZO_EMZ, ROCKET_EMZ, ...TRACT_FINE] },
  { nome: 'Sacred Beast + Fiendsmith: Hamon + Engraver', serve: [C.hamon, C.incisore], scartaPrima: [C.rilascio, C.paradiso, C.hamon],
    passi: [ENGRAVER_INIZIO, ...INIZIO_HAMON, ...MEZZO, ROCKET, ...MARTIRI_IP, ...ENGRAVER_FINE] },
  { nome: 'Sacred Beast + Fiendsmith: Raviel + Engraver', serve: [C.raviel, C.incisore], scartaPrima: [C.rilascio, C.paradiso, C.raviel],
    passi: [ENGRAVER_INIZIO, ...INIZIO_RAVIEL, ...MEZZO, ROCKET, ...MARTIRI_IP, ...ENGRAVER_FINE] },
  {
    nome: 'Sacred Beast: Hamon + 3 carte qualsiasi',
    serve: [C.hamon],
    // se in mano ci sono solo pezzi della combo, si scartano prima questi (ce n'è un'altra copia o si recuperano dopo)
    scartaPrima: [C.rilascio, C.paradiso, C.hamon],
    passi: [...INIZIO_HAMON, ...MEZZO, ROCKET, ...MARTIRI_IP]
  },
  { nome: 'Sacred Beast: Raviel + 3 carte che non servono', serve: [C.raviel], scartaPrima: [C.rilascio, C.paradiso, C.raviel],
    passi: [...INIZIO_RAVIEL, ...MEZZO, ROCKET, ...MARTIRI_IP] },
  {
    nome: 'Fiendsmith: Engraver da solo',
    serve: [C.incisore],
    passi: [
      { fa: 'attiva', carta: C.incisore, da: 'M', scelte: [C.tract] },
      { fa: 'attiva', carta: C.tract, da: 'M', scelte: [C.lurrie, C.lurrie] },                 // prendo Lurrie e lo scarto
      { fa: 'catena', carta: C.lurrie },                                                        // Lurrie si evoca dal Cimitero
      { fa: 'evoca', carta: C.requiem, da: 'X', scelte: [[C.lurrie]] },
      { fa: 'attiva', carta: C.requiem, da: 'T', scelte: [C.lacrima] },                        // Requiem → Lacrima
      { fa: 'catena', carta: C.lacrima, scelte: [C.incisore] },                                // Lacrima manda al GY un altro Engraver
      { fa: 'attiva', carta: C.incisore, da: 'C', scelte: [C.lurrie] },                        // rimetto Lurrie nel Deck, evoco Engraver
      { fa: 'evoca', carta: C.sequence, da: 'X', scelte: [[C.lacrima, C.incisore]] },
      { fa: 'attiva', carta: C.sequence, da: 'T', scelte: [C.desirae, [C.incisore, C.lacrima, C.requiem]] },
      { fa: 'evoca', carta: C.agnumday, da: 'X', scelte: [[C.desirae, C.sequence]] },
      { fa: 'attiva', carta: C.agnumday, da: 'T', scelte: [C.desirae] },                       // (non si attiva l'effetto di Desirae)
      { fa: 'attiva', carta: C.sequence, da: 'C', scelte: [C.desirae] }                        // Sequence dal GY equipaggiata a Desirae
    ]
  }
];

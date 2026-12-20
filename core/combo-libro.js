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
   ============================================================ */
const C = {
  // Sacred Beast
  hamon: 50251045, raviel: 96345184, uria: 23856331, rilascio: 38776201, evocatore: 22734799, martire: 59138498,
  rombo: 1259915, paradiso: 65861210, assalto: 50147815, gustavMax: 56910167, gustavRocket: 92359409, ip: 65741786,
  // Fiendsmith
  incisore: 60764609, tract: 98567237, lurrie: 97651498, requiem: 2463794, lacrima: 28803166,
  sequence: 49867899, desirae: 82135803, agnumday: 32991300
};
export const COMBO_CARDS = C;

// carte da non usare come «scarto» durante una combo: appena vanno al Cimitero si evocano da sole
// e occupano una zona mostri che serve più avanti (es. Lurrie scartato da Gustav Rocket blocca i 2 Martyr)
export const NON_SCARTARE = [C.lurrie];

export const COMBOS = [
  {
    nome: 'Sacred Beast: Hamon + 3 carte qualsiasi',
    serve: [C.hamon],
    // se in mano ci sono solo pezzi della combo, si scartano prima questi (ce n'è un'altra copia o si recuperano dopo)
    scartaPrima: [C.rilascio, C.paradiso, C.hamon],
    passi: [
      { fa: 'attiva', carta: C.hamon, da: 'M', scelte: [C.rilascio, 'scarto'] },
      { fa: 'attiva', carta: C.rilascio, da: 'M', scelte: [[C.raviel, C.martire, C.evocatore], [C.hamon, 'scarto']] },
      { fa: 'attiva', carta: C.raviel, da: 'M', scelte: [C.uria, 'scarto'] },
      { fa: 'attiva', carta: C.evocatore, da: 'M', eff: 0, scelte: [C.evocatore, C.raviel] },   // rivelo, scarto Evocatore stesso → Raviel dalla mano
      { fa: 'attiva', carta: C.evocatore, da: 'C', scelte: [C.hamon] },                        // dal Cimitero → Hamon
      { fa: 'normale', carta: C.martire, da: 'M' },
      { fa: 'catena', carta: C.martire, scelte: [C.rombo] },                                    // piazzo Rombo di Tuono
      { fa: 'attiva', carta: C.rombo, da: 'T', scelte: [[C.rombo, C.rombo], C.uria, C.paradiso] }, // altri due, rivelo Uria, Paradiso
      { fa: 'attiva', carta: C.paradiso, da: 'T', eff: 1 },                                     // pesco 2
      { fa: 'attiva', carta: C.uria, da: 'M', scelte: [C.assalto, C.uria], saltaSe: C.assalto },                 // prendo Assalto, scarto Uria
      { fa: 'attiva', carta: C.paradiso, da: 'T', eff: 0, scelte: [[C.rombo, C.rombo, C.rombo], C.uria] }, // 3 Rombo al GY → Uria
      { fa: 'posiziona', carta: C.assalto, da: 'M' },
      { fa: 'evoca', carta: C.gustavMax, da: 'X', scelte: [[C.raviel, C.hamon]] },
      { fa: 'attiva', carta: C.gustavMax, da: 'T', scelte: [C.raviel] },                       // stacco Raviel: 2000 danni
      { fa: 'evoca', carta: C.gustavRocket, da: 'X', scelte: [C.gustavMax, 'scarto'] },         // scarto 1 carta, uso Gustav Max
      { fa: 'attiva', carta: C.martire, da: 'T', scelte: [[C.martire, C.martire]] },            // altri due Martire
      { fa: 'evoca', carta: C.ip, da: 'X', scelte: [[C.martire, C.martire]] }
    ]
  },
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

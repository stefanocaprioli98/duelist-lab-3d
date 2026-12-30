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
     (scartaPrima, nella combo: tra le copie di troppo, quali scartare per prime; l'unica copia di un pezzo che serve non si scarta mai, se c'è altro)
     no:    true se alle domande «vuoi anche…?» di questo passo si risponde no (di solito si risponde sì)
     seInMano: { carta, scelte } — se al momento della scelta quella carta è già in mano, si usano queste scelte
            (es. Hamon: con Released già in mano cerca Thunderclap invece di Released)
     emz:   true se il mostro evocato va nella Zona Mostri Extra (per lasciare libere le zone normali)
     opzionale: true se il passo si salta quando non si può fare (invece di interrompere la combo)
     (sottoIP, nella combo: le due zone sotto I:P restano libere, per i Link dopo)
     senzaCampo: codice: il passo si salta se quella carta è già scoperta sul terreno (es. Paradiso giocato dalla mano)
     scelte può contenere { tra: [codici] }: la prima di queste carte che c'è
     prefBandite: true se, a parità di carta, si sceglie la copia bandita (Evocatore nella combo contro Fuwalos)
     seOppo: true: il passo si salta se l'avversario non ha mostri (Raviel che distrugge)
     fermi: true: tra le copie uguali si manda via quella che non attacca (in Difesa o in mano)
     fs:    true: passo della parte Fiendsmith, che si salta se l'avversario ha attivato Fuwalos (combo «ribalta»)
     negaOppo: true: le carte da negare sono quelle dell'avversario, prima le più importanti (Desirae nel proprio turno)
     finale, nella combo: i passi da fare dopo se si salta Gustav Max (con meno di 3 Sacred Beast grandi in campo non si fa:
            Combined Assault resterebbe senza Sacred Beast di Livello 10)
     coda: true, nella combo: finita, se in mano c'è Tract o Engraver si continua con la parte Fiendsmith (CODA_FS)
     rombi: true, nella combo: servono 3 Thunderclap già in campo e nessun Paradise
     zona: n: la Zona Mostri Extra (5 o 6) dove va il Link evocato (Relinquished Anima)
     scelte può contenere { opzione: n }: la risposta n a «quale effetto?» (es. Fiendsmith's Lacrima: 1 = Evoca)
   ============================================================ */
import { COMBO_DH } from './combo-destiny.js';
const C = {
  // Sacred Beast
  hamon: 50251045, raviel: 96345184, uria: 23856331, rilascio: 38776201, evocatore: 22734799, martire: 59138498,
  rombo: 1259915, paradiso: 65861210, assalto: 50147815, gustavMax: 56910167, gustavRocket: 92359409, ip: 65741786,
  // Fiendsmith
  incisore: 60764609, tract: 98567237, lurrie: 97651498, requiem: 2463794, lacrima: 28803166,
  sequence: 49867899, desirae: 82135803, agnumday: 32991300, fsLacrima: 46640168,
  // Link generici
  wp: 4993187, sp: 29301450, perfectron: 13203964,
  // aggiornamento del 22/12/2026
  anima: 94259633, chaotic: 7894706, phara: 82344137, evenly: 15693423, fuwalos: 42141493, purulia: 84192580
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
  { fa: 'catena', carta: C.martire, scelte: [{ tra: [C.rombo, C.paradiso] }] },              // piazzo Rombo di Tuono (Paradiso se i Rombo sono tutti in mano)
  { fa: 'attiva', carta: C.rombo, da: 'M', opzionale: true, senzaCampo: C.rombo },          // Rombo dalla mano, se nel Deck non ce n'erano
  { fa: 'attiva', carta: C.rombo, da: 'T', scelte: [[C.rombo, C.rombo], C.uria, C.paradiso] }, // altri due, rivelo Uria, Paradiso
  { fa: 'attiva', carta: C.paradiso, da: 'M', opzionale: true, senzaCampo: C.paradiso },    // Paradiso dalla mano, se nel Deck non ce n'erano
  { fa: 'attiva', carta: C.paradiso, da: 'T', eff: 1, opzionale: true },                    // pesco 2 (se non è già stato fatto)
  { fa: 'attiva', carta: C.uria, da: 'M', scelte: [C.assalto, C.uria], saltaSe: C.assalto, opzionale: true }, // prendo Assalto, scarto Uria
  { fa: 'attiva', carta: C.paradiso, da: 'T', eff: 0, opzionale: true, scelte: [[C.rombo, C.rombo, C.rombo], C.uria] }, // 3 Rombo al GY → Uria
  { fa: 'posiziona', carta: C.assalto, da: 'M', opzionale: true },
  { fa: 'evoca', carta: C.gustavMax, da: 'X', scelte: [[C.raviel, C.hamon]] },
  { fa: 'attiva', carta: C.gustavMax, da: 'T', scelte: [C.raviel] }                        // stacco Raviel: 2000 danni
];
const MEZZO = MEZZO_BASE;
const PRIMA_DI_PARADISO = 7;   // quanti passi di MEZZO_BASE vengono prima di pagare Paradiso
const ROCKET = { fa: 'evoca', carta: C.gustavRocket, da: 'X', scelte: [C.gustavMax, 'scarto'] };   // scarto 1 carta, uso Gustav Max
const MARTIRI_IP = [
  { fa: 'attiva', carta: C.martire, da: 'T', scelte: [[C.martire, C.martire]], opzionale: true },            // altri due Martire
  { fa: 'evoca', carta: C.ip, da: 'X', scelte: [[C.martire, C.lurrie]], opzionale: true },  // se Lurrie, scartato, occupa una zona: I:P si fa con lui
  { fa: 'evoca', carta: C.ip, da: 'X', scelte: [[C.martire, C.martire]], opzionale: true }  // non si può se S:P occupa la Zona Mostri Extra
];
// ramo Engraver: Engraver all'inizio (prende Tract); dopo I:P la parte Fiendsmith fino a Desirae con Sequence equipaggiata
// (PDF corretto del 21/12/2026: Engraver torna dal GY rimettendo Lurrie nel Deck; Sequence con Lacrima + Engraver)
const ENGRAVER_INIZIO = { fa: 'attiva', carta: C.incisore, da: 'M', scelte: [C.tract] };
const ENGRAVER_FINE = [
  { fa: 'attiva', carta: C.tract, da: 'M', scelte: [C.lurrie, C.lurrie] },                 // prendo Lurrie e lo scarto
  { fa: 'catena', carta: C.lurrie },                                                        // Lurrie si evoca dal Cimitero
  { fa: 'evoca', carta: C.requiem, da: 'X', scelte: [[C.lurrie]] },
  { fa: 'attiva', carta: C.requiem, da: 'T', scelte: [C.lacrima] },                        // Requiem → Lacrima
  { fa: 'catena', carta: C.lacrima, scelte: [C.incisore] },                                // Lacrima manda al GY un Engraver
  { fa: 'attiva', carta: C.incisore, da: 'C', scelte: [C.lurrie] },                        // rimetto Lurrie nel Deck, evoco Engraver
  { fa: 'evoca', carta: C.sequence, da: 'X', scelte: [[C.lacrima, C.incisore]] },
  // Desirae: "Fiendsmith Engraver" + 2 mostri LIGHT Fiend, dal Cimitero: Engraver, Requiem e Lacrima
  { fa: 'attiva', carta: C.sequence, da: 'T', scelte: [C.desirae, [C.incisore, C.requiem, C.lacrima]] },
  { fa: 'attiva', carta: C.sequence, da: 'T', scelte: [C.desirae] }                        // Sequence si equipaggia a Desirae
];
// ramo Engraver con Lacrima già in mano (correzione dell'utente, 22/12/2026): Released scarta Lacrima e Tract, mai Raviel o Hamon.
// Hamon resta in mano: Evocatore dal Cimitero riprende Uria (scartata da sola) e Paradiso evoca Hamon. Poi Engraver torna dal
// Cimitero (Lacrima nel Deck) → Requiem → Lacrima → un altro Engraver al Cimitero → Sequence con l'ultimo Martire → Desirae
const SCARTO_LAC = [C.lacrima, C.tract];
const LAC_HAMON = [ENGRAVER_INIZIO, HAMON,
  { fa: 'attiva', carta: C.rilascio, da: 'M', scelte: [[C.raviel, C.martire, C.evocatore], SCARTO_LAC] },
  { fa: 'attiva', carta: C.raviel, da: 'M', scelte: [C.uria, 'scarto'] }];
const LAC_RAVIEL = [ENGRAVER_INIZIO, { fa: 'attiva', carta: C.raviel, da: 'M', scelte: [C.hamon, 'scarto'] }, HAMON,
  { fa: 'attiva', carta: C.rilascio, da: 'M', scelte: [[C.uria, C.martire, C.evocatore], SCARTO_LAC] }];
const LAC_MEZZO = [
  { fa: 'attiva', carta: C.evocatore, da: 'M', eff: 0, scelte: [C.evocatore, C.raviel] },
  ...MEZZO_BASE.slice(0, PRIMA_DI_PARADISO),
  { fa: 'attiva', carta: C.evocatore, da: 'C', scelte: [{ tra: [C.uria, C.hamon, C.raviel] }], opzionale: true }
];
// se prima non c'era un Sacred Beast nel Cimitero (Assalto pescato: Uria resta in mano), Evocatore riprende quello staccato da Gustav Max
const EVO_DOPO = { fa: 'attiva', carta: C.evocatore, da: 'C', scelte: [{ tra: [C.uria, C.raviel, C.hamon] }], opzionale: true };
const LAC_FINE = [
  { fa: 'attiva', carta: C.paradiso, da: 'T', eff: 0, opzionale: true, scelte: [[C.rombo, C.rombo, C.rombo], C.hamon] },
  ...MEZZO_BASE.slice(PRIMA_DI_PARADISO + 1), EVO_DOPO, ROCKET, ...MARTIRI_IP,
  { fa: 'attiva', carta: C.incisore, da: 'C', scelte: [C.lacrima] },
  { fa: 'evoca', carta: C.requiem, da: 'X', scelte: [[C.incisore]] },
  { fa: 'attiva', carta: C.requiem, da: 'T', scelte: [C.lacrima] },
  { fa: 'catena', carta: C.lacrima, scelte: [C.incisore] },
  { fa: 'evoca', carta: C.sequence, da: 'X', scelte: [[C.lacrima, C.martire]] },
  { fa: 'attiva', carta: C.sequence, da: 'T', scelte: [C.desirae, [C.incisore, C.requiem, C.lacrima]] },
  { fa: 'attiva', carta: C.sequence, da: 'T', scelte: [C.desirae] }
];
// ramo Tract (PDF corretto del 21/12/2026): all'inizio solo Tract → Lurrie → Requiem (Requiem nella Zona Mostri Extra);
// il resto dopo Gustav Rocket
const TRACT_INIZIO = [
  { fa: 'attiva', carta: C.tract, da: 'M', scelte: [C.lurrie, C.lurrie] },
  { fa: 'catena', carta: C.lurrie },
  { fa: 'evoca', carta: C.requiem, da: 'X', emz: true, scelte: [[C.lurrie]] }
];
// dopo Gustav Rocket: i Martire e I:P sotto a Requiem, Requiem → Lacrima (manda Engraver al GY),
// Sequence con Lacrima + Martire, Fiendsmith's Lacrima (Lacrima + Lurrie) evoca Engraver, Engraver + Sequence → W:P
const LAC_O_ENG = { tra: [C.lacrima, C.incisore] };   // Lacrima; se si è dovuta scartare, Engraver
const TRACT_FINE = [
  ...MARTIRI_IP,
  { fa: 'attiva', carta: C.requiem, da: 'T', scelte: [LAC_O_ENG] },
  { fa: 'catena', carta: C.lacrima, scelte: [C.incisore] },
  { fa: 'evoca', carta: C.sequence, da: 'X', scelte: [[LAC_O_ENG, C.martire]] },
  { fa: 'attiva', carta: C.sequence, da: 'T', eff: 0, scelte: [C.fsLacrima, [C.lacrima, C.lurrie]] },
  { fa: 'catena', carta: C.fsLacrima, scelte: [C.incisore, { opzione: 1 }] },              // Engraver dal GY: evocato
  { fa: 'evoca', carta: C.wp, da: 'X', scelte: [[C.incisore, C.sequence]] }
];

// ramo Tract senza Gustav Max (partita del 29/12/2026, Ghost Ogre su Thunderclap): I:P sotto a Requiem, poi Desirae con Sequence equipaggiata
const TRACT_DESIRAE = [
  ...MARTIRI_IP,
  { fa: 'attiva', carta: C.requiem, da: 'T', scelte: [LAC_O_ENG] },
  { fa: 'catena', carta: C.lacrima, scelte: [C.incisore] },
  { fa: 'evoca', carta: C.sequence, da: 'X', scelte: [[LAC_O_ENG, C.martire]] },
  { fa: 'attiva', carta: C.sequence, da: 'T', eff: 0, scelte: [C.desirae, [C.incisore, C.requiem, C.lacrima]] },
  { fa: 'attiva', carta: C.sequence, da: 'T', eff: 1, scelte: [C.desirae] }
];
// combo Sacred Beast finita con Tract o Engraver pescati per strada (29/12/2026): si aggiunge Desirae
export const CODA_FS = { tract: ENGRAVER_FINE, incisore: [ENGRAVER_INIZIO, ...ENGRAVER_FINE] };

// l'avversario ha attivato Fuwalos (22/12/2026): niente evocazioni dal Deck o dall'Extra Deck.
// I primi passi (inizio + PRIMA_DI_PARADISO di MEZZO) sono uguali alla combo normale; poi Paradiso riprende Evocatore dalle bandite e ci si ferma
const PASSI_COMUNI = INIZIO_HAMON.length + PRIMA_DI_PARADISO;
const FUWALOS_FINE = [
  ...MEZZO_BASE.slice(0, PRIMA_DI_PARADISO),
  { fa: 'attiva', carta: C.paradiso, da: 'T', eff: 0, opzionale: true, scelte: [[C.rombo, C.rombo, C.rombo], C.evocatore], prefBandite: true },
  { fa: 'posiziona', carta: C.assalto, da: 'M', opzionale: true }
];
// partenza da Released senza Hamon né Raviel in mano (andando per secondi con Phara): Released prende Raviel, Martire ed Evocatore,
// Raviel prende Uria; Evocatore dal Cimitero e Paradiso portano in campo gli altri due Sacred Beast
const RILASCIO_PHARA = [
  { fa: 'attiva', carta: C.rilascio, da: 'M', scelte: [[C.raviel, C.martire, C.evocatore], [C.phara, 'scarto']] },
  { fa: 'attiva', carta: C.raviel, da: 'M', scelte: [C.uria, 'scarto'] },
  { fa: 'attiva', carta: C.evocatore, da: 'M', eff: 0, scelte: [C.evocatore, C.raviel] },
  ...MEZZO_BASE.slice(0, PRIMA_DI_PARADISO),
  { fa: 'attiva', carta: C.evocatore, da: 'C', scelte: [C.uria] },
  { fa: 'attiva', carta: C.paradiso, da: 'T', eff: 0, opzionale: true, scelte: [[C.rombo, C.rombo, C.rombo], C.hamon] },
  { fa: 'posiziona', carta: C.assalto, da: 'M', opzionale: true }
];

// Released senza Hamon né Raviel in mano, nel primo turno della CPU: Released prende Raviel, Hamon arriva con Paradiso.
// Con Tract o Engraver in mano si comincia da loro (correzione del 23/12/2026): se l'avversario ha Ash la usa lì, e Released si risolve
const RIL_INIZIO = scarti => [
  { fa: 'attiva', carta: C.rilascio, da: 'M', scelte: [[C.raviel, C.martire, C.evocatore], scarti] },
  { fa: 'attiva', carta: C.raviel, da: 'M', scelte: [C.uria, 'scarto'] }];
const RIL_MEZZO = [
  { fa: 'attiva', carta: C.paradiso, da: 'T', eff: 0, opzionale: true, scelte: [[C.rombo, C.rombo, C.rombo], C.hamon] },
  ...MEZZO_BASE.slice(PRIMA_DI_PARADISO + 1), EVO_DOPO, ROCKET];
const DUE = ['scarto', 'scarto'];

// RIBALTA: la CPU va per seconda (o ha davanti dei mostri) e deve pulire il campo e chiudere, non costruire una difesa.
// È la partita con cui l'utente ha battuto la CPU (26/12/2026): prima le carte che si possono perdere (Engraver, Raviel, Hamon, Tract),
// per far uscire le interruzioni; Released solo dopo; Raviel offre due Martire e distrugge tutto; Paradiso evoca gli attaccanti.
// Quasi ogni passo è opzionale: se l'avversario ne nega uno si va avanti con il resto
const opz = l => l.map(p => Object.assign({}, p, { opzionale: true }));
const RIB_ESCA = opz([
  ...ENGRAVER_FINE.slice(0, -2),
  { fa: 'attiva', carta: C.sequence, da: 'T', eff: 0, scelte: [C.desirae, [C.incisore, C.requiem, C.lacrima]] },
  { fa: 'attiva', carta: C.sequence, da: 'T', eff: 1, scelte: [C.desirae] },
  { fa: 'attiva', carta: C.desirae, da: 'T', eff: 0, seOppo: true, negaOppo: true }        // nega fino a 2 carte dell'avversario; nel suo turno si può rifare
]).map(p => Object.assign(p, { fs: true }));
const OFFERTA = { tra: [C.martire, C.evocatore, C.hamon, C.uria] };
const RIB_FINE = opz([
  ...MEZZO_BASE.slice(0, 5),                                                                // Martire → Rombo di Tuono → Paradiso
  { fa: 'attiva', carta: C.uria, da: 'M', scelte: [C.assalto, C.uria], saltaSe: C.assalto },
  { fa: 'attiva', carta: C.evocatore, da: 'M', eff: 0, scelte: [C.evocatore, C.raviel] },
  { fa: 'attiva', carta: C.paradiso, da: 'T', eff: 1 },
  { fa: 'attiva', carta: C.martire, da: 'T', scelte: [[C.martire, C.martire]] },
  { fa: 'attiva', carta: C.raviel, da: 'T', eff: 1, seOppo: true, scelte: [[C.martire, C.martire]] },
  { fa: 'attiva', carta: C.evocatore, da: 'C', scelte: [{ tra: [C.hamon, C.raviel, C.uria] }] },
  // senza posto per gli altri due Martire (es. Phara e il mostro rubato in campo): Raviel offre Martire e il Sacred Beast appena tornato
  { fa: 'attiva', carta: C.raviel, da: 'T', eff: 1, seOppo: true, scelte: [[OFFERTA, OFFERTA]] },
  { fa: 'attiva', carta: C.paradiso, da: 'T', eff: 0, scelte: [[C.rombo, C.rombo, C.rombo], { tra: [C.raviel, C.hamon] }] },
  { fa: 'posiziona', carta: C.assalto, da: 'M' }
]);
const RIB_ENGRAVER = Object.assign({}, ENGRAVER_INIZIO, { opzionale: true, fs: true });

/* primi: true = solo nel primo turno della CPU.
   fuwalos: true = solo se l'avversario ha attivato Fuwalos in questo turno (le altre allora non si usano).
   contro / prima / comuni: se Fuwalos arriva a combo iniziata, si passa alla combo «contro» (prima = passi davanti alla partenza,
   comuni = passi uguali nelle due). fs: true = usa la parte Fiendsmith. sb: true = serve il campo quasi vuoto
   campo / cimitero / deck: carte che devono essere scoperte sul terreno, nel Cimitero o nel Deck.
   ribalta: true = solo se l'avversario ha mostri che si possono distruggere (quindi mai nel primo turno del duello).
   L'ordine conta: la CPU usa la prima combo di cui ha in mano tutte le carte di «serve».
   Con Engraver e Tract tutti e due in mano si segue il ramo Tract. */
const CH = 'Sacred Beast contro Fuwalos: Hamon', CR = 'Sacred Beast contro Fuwalos: Raviel';
const vs = (contro, prima) => ({ contro, prima, comuni: PASSI_COMUNI, sb: true, fs: prima > 0 });
const LH = 'Sacred Beast contro Fuwalos: Hamon con Lacrima scartata', LR = 'Sacred Beast contro Fuwalos: Raviel con Lacrima scartata';
const LAC_FUW = [...LAC_MEZZO, { fa: 'attiva', carta: C.paradiso, da: 'T', eff: 0, opzionale: true, scelte: [[C.rombo, C.rombo, C.rombo], C.evocatore], prefBandite: true },
  { fa: 'posiziona', carta: C.assalto, da: 'M', opzionale: true }];
const lac = contro => ({ contro, prima: 1, comuni: LAC_HAMON.length - 1 + LAC_MEZZO.length, sb: true, fs: true });
const SOLO_FS = [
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
];
// 3 Thunderclap già in campo e in mano solo Released (partita del 29/12/2026, dall'utente): Martyr torna dal Cimitero e piazza Paradise,
// che con le 3 Thunderclap evoca Raviel; Raviel offre due Martyr, distrugge i mostri e attacca. Combined Assault resta coperta
const ROMBI = [
  { fa: 'attiva', carta: C.rilascio, da: 'M', scelte: [[C.uria, C.evocatore, C.martire], [C.evocatore, C.martire]] },
  { fa: 'attiva', carta: C.evocatore, da: 'C', scelte: [C.martire] },
  { fa: 'catena', carta: C.martire, scelte: [C.paradiso] },
  ...opz([
    { fa: 'attiva', carta: C.paradiso, da: 'T', eff: 0, scelte: [[C.rombo, C.rombo, C.rombo], C.raviel] },
    { fa: 'attiva', carta: C.paradiso, da: 'T', eff: 1 },
    { fa: 'attiva', carta: C.martire, da: 'T', scelte: [[C.martire, C.martire]] },
    { fa: 'attiva', carta: C.uria, da: 'M', scelte: [C.assalto, C.uria], saltaSe: C.assalto },
    { fa: 'attiva', carta: C.raviel, da: 'T', eff: 1, seOppo: true, scelte: [[C.martire, C.martire]] },
    { fa: 'posiziona', carta: C.assalto, da: 'M' }
  ])
];
const RF = 'Sacred Beast contro Fuwalos: Released';
const ril = prima => ({ contro: RF, prima, comuni: RIL_INIZIO(DUE).length + LAC_MEZZO.length, sb: true, fs: prima > 0 });
export const COMBOS = [
  { nome: 'Sacred Beast: Released con 3 Thunderclap in campo', rombi: true, serve: [C.rilascio], deck: [C.uria, C.evocatore, C.martire, C.paradiso], tieni: [C.uria, C.assalto], passi: ROMBI },
  { nome: 'Sacred Beast, ribalta il campo: Raviel', ribalta: true, sb: true, serve: [C.raviel], scartaPrima: [C.rilascio, C.paradiso, C.raviel],
    passi: [RIB_ENGRAVER, INIZIO_RAVIEL[0], ...opz([HAMON]), ...RIB_ESCA, ...opz([INIZIO_RAVIEL[2]]), ...RIB_FINE] },
  { nome: 'Sacred Beast, ribalta il campo: Hamon', ribalta: true, sb: true, serve: [C.hamon], scartaPrima: [C.rilascio, C.paradiso, C.hamon],
    passi: [RIB_ENGRAVER, HAMON, ...RIB_ESCA, ...opz(INIZIO_HAMON.slice(1, 3)), ...RIB_FINE] },
  { nome: 'Sacred Beast, ribalta il campo: Released', ribalta: true, sb: true, serve: [C.rilascio], scartaPrima: [C.paradiso, C.rilascio],
    passi: [RIB_ENGRAVER, ...RIB_ESCA, ...RIL_INIZIO(DUE).slice(0, 1), ...opz(RIL_INIZIO(DUE).slice(1)), ...RIB_FINE] },
  { nome: CH, fuwalos: true, sb: true, serve: [C.hamon], scartaPrima: [C.rilascio, C.paradiso, C.hamon], passi: [...INIZIO_HAMON, ...FUWALOS_FINE] },
  { nome: CR, fuwalos: true, sb: true, serve: [C.raviel], scartaPrima: [C.rilascio, C.paradiso, C.raviel], passi: [...INIZIO_RAVIEL, ...FUWALOS_FINE] },
  { nome: 'Sacred Beast + Fiendsmith: Hamon + Tract', ...vs(CH, TRACT_INIZIO.length), serve: [C.hamon, C.tract], scartaPrima: [C.rilascio, C.paradiso, C.hamon],
    finale: TRACT_DESIRAE, passi: [...TRACT_INIZIO, ...INIZIO_HAMON, ...MEZZO, ROCKET, ...TRACT_FINE] },
  { nome: 'Sacred Beast + Fiendsmith: Raviel + Tract', ...vs(CR, TRACT_INIZIO.length), serve: [C.raviel, C.tract], scartaPrima: [C.rilascio, C.paradiso, C.raviel],
    finale: TRACT_DESIRAE, passi: [...TRACT_INIZIO, ...INIZIO_RAVIEL, ...MEZZO, ROCKET, ...TRACT_FINE] },
  { nome: 'Sacred Beast + Fiendsmith: Hamon + Engraver + Lacrima', sottoIP: true, ...lac(LH), serve: [C.hamon, C.incisore, C.lacrima],
    passi: [...LAC_HAMON, ...LAC_MEZZO, ...LAC_FINE] },
  { nome: 'Sacred Beast + Fiendsmith: Raviel + Engraver + Lacrima', sottoIP: true, ...lac(LR), serve: [C.raviel, C.incisore, C.lacrima],
    passi: [...LAC_RAVIEL, ...LAC_MEZZO, ...LAC_FINE] },
  // solo come seguito delle due qui sopra, se Fuwalos arriva a combo iniziata
  { nome: LH, fuwalos: true, seguito: true, sb: true, serve: [C.hamon], passi: [...LAC_HAMON.slice(1), ...LAC_FUW] },
  { nome: LR, fuwalos: true, seguito: true, sb: true, serve: [C.raviel], passi: [...LAC_RAVIEL.slice(1), ...LAC_FUW] },
  { nome: 'Sacred Beast + Fiendsmith: Hamon + Engraver', sottoIP: true, ...vs(CH, 1), serve: [C.hamon, C.incisore], scartaPrima: [C.rilascio, C.paradiso, C.hamon],
    passi: [ENGRAVER_INIZIO, ...INIZIO_HAMON, ...MEZZO, ROCKET, ...MARTIRI_IP, ...ENGRAVER_FINE] },
  { nome: 'Sacred Beast + Fiendsmith: Raviel + Engraver', sottoIP: true, ...vs(CR, 1), serve: [C.raviel, C.incisore], scartaPrima: [C.rilascio, C.paradiso, C.raviel],
    passi: [ENGRAVER_INIZIO, ...INIZIO_RAVIEL, ...MEZZO, ROCKET, ...MARTIRI_IP, ...ENGRAVER_FINE] },
  {
    nome: 'Sacred Beast: Hamon + 3 carte qualsiasi', coda: true, sottoIP: true, ...vs(CH, 0),
    serve: [C.hamon],
    // se in mano ci sono solo pezzi della combo, si scartano prima questi (ce n'è un'altra copia o si recuperano dopo)
    scartaPrima: [C.rilascio, C.paradiso, C.hamon],
    passi: [...INIZIO_HAMON, ...MEZZO, ROCKET, ...MARTIRI_IP]
  },
  { nome: 'Sacred Beast: Raviel + 3 carte che non servono', coda: true, sottoIP: true, ...vs(CR, 0), serve: [C.raviel], scartaPrima: [C.rilascio, C.paradiso, C.raviel],
    passi: [...INIZIO_RAVIEL, ...MEZZO, ROCKET, ...MARTIRI_IP] },
  { nome: 'Sacred Beast: Phara + Released', secondi: true, sb: true, serve: [C.rilascio, C.phara], scartaPrima: [C.paradiso, C.rilascio],
    passi: RILASCIO_PHARA },
  // Released senza Hamon né Raviel in mano
  { nome: RF, fuwalos: true, primi: true, sb: true, serve: [C.rilascio], scartaPrima: [C.paradiso, C.rilascio], passi: [...RIL_INIZIO(DUE), ...LAC_FUW] },
  { nome: 'Sacred Beast + Fiendsmith: Released + Tract', primi: true, ...ril(TRACT_INIZIO.length), serve: [C.rilascio, C.tract], scartaPrima: [C.paradiso, C.rilascio],
    finale: TRACT_DESIRAE, passi: [...TRACT_INIZIO, ...RIL_INIZIO(DUE), ...LAC_MEZZO, ...RIL_MEZZO, ...TRACT_FINE] },
  { nome: 'Sacred Beast + Fiendsmith: Released + Engraver + Lacrima', primi: true, sottoIP: true, ...ril(1), serve: [C.rilascio, C.incisore, C.lacrima], scartaPrima: [C.paradiso, C.rilascio],
    passi: [ENGRAVER_INIZIO, ...RIL_INIZIO(SCARTO_LAC), ...LAC_MEZZO, ...LAC_FINE] },
  { nome: 'Sacred Beast + Fiendsmith: Released + Engraver', primi: true, sottoIP: true, ...ril(1), serve: [C.rilascio, C.incisore], scartaPrima: [C.paradiso, C.rilascio],
    passi: [ENGRAVER_INIZIO, ...RIL_INIZIO(DUE), ...LAC_MEZZO, ...RIL_MEZZO, ...MARTIRI_IP, ...ENGRAVER_FINE] },
  { nome: 'Sacred Beast: Released da sola', coda: true, sottoIP: true, primi: true, ...ril(0), serve: [C.rilascio], scartaPrima: [C.paradiso, C.rilascio],
    passi: [...RIL_INIZIO(DUE), ...LAC_MEZZO, ...RIL_MEZZO, ...MARTIRI_IP] },
  { nome: 'Fiendsmith: Tract da solo', fs: true, serve: [C.tract], passi: SOLO_FS },
  { nome: 'Fiendsmith: Engraver da solo', fs: true, serve: [C.incisore], passi: [ENGRAVER_INIZIO, ...SOLO_FS] },
  // seguiti di una combo interrotta: Requiem è rimasto in campo (es. Ash su Released dopo Tract), oppure Engraver è già nel Cimitero
  // e Lacrima è in mano (es. Droll dopo Engraver: non si aggiungono più carte, ma da qui si arriva lo stesso a Desirae)
  { nome: 'Fiendsmith: da Requiem in campo', fs: true, campo: [C.requiem], cimitero: [C.lurrie], serve: [], passi: SOLO_FS.slice(3) },
  { nome: 'Fiendsmith: Lacrima dalla mano', fs: true, cimitero: [C.incisore], deck: [C.incisore], serve: [C.lacrima], passi: [
    { fa: 'normale', carta: C.lacrima, da: 'M' },
    { fa: 'catena', carta: C.lacrima, scelte: [C.incisore] },                               // manda al Cimitero il secondo Engraver
    { fa: 'attiva', carta: C.incisore, da: 'C', scelte: [C.incisore] },                     // uno torna nel Deck, l'altro si evoca
    { fa: 'evoca', carta: C.requiem, da: 'X', scelte: [[C.incisore]] },
    { fa: 'attiva', carta: C.requiem, da: 'T', eff: 0, scelte: [C.incisore] },                      // Requiem evoca quello tornato nel Deck
    { fa: 'evoca', carta: C.sequence, da: 'X', scelte: [[C.lacrima, C.incisore]] },
    { fa: 'attiva', carta: C.sequence, da: 'T', eff: 0, scelte: [C.desirae, [C.incisore, C.requiem, C.lacrima]] },
    { fa: 'attiva', carta: C.sequence, da: 'T', eff: 1, scelte: [C.desirae] }] },
  // deck Destiny HERO (core/combo-destiny.js)
  ...COMBO_DH
];

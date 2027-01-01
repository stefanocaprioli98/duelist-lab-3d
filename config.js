/* ============================================================
   Nomi usati da Duelist Lab 3D per i dati nel browser.
   Duelist Lab e Duelist Lab 3D stanno sullo stesso dominio (stefanocaprioli98.github.io):
   condividono localStorage, IndexedDB e la Cache del service worker.
   Il service worker di Duelist Lab cancella le cache che iniziano con "combolab-shell-",
   quindi qui si usa SEMPRE il prefisso "dl3d-" e non si scrive mai nelle chiavi di Duelist Lab.
   ============================================================ */

export const APP_VERSION = '1.5.0';   // uguale a VERSION in sw.js
export const PREFIX = 'dl3d-';

/* chiavi di localStorage */
export const KEY = {
  settings: PREFIX + 'settings',   // impostazioni del duello (scelta della catena, pescata manuale, velocità replay)
  replays: PREFIX + 'replays',     // ultimi 20 duelli salvati
  duelDbs: PREFIX + 'duel-dbs',    // versione dei database delle carte già scaricati
  deckAccount: PREFIX + 'deck-account',   // copia dei deck letti dall'account di Duelist Lab (per giocare offline)
  deckYdk: PREFIX + 'deck-ydk',           // deck importati da file .ydk
  deckPick: PREFIX + 'deck-pick',         // ultimi deck scelti (tuo e avversario)
  sandbox: PREFIX + 'sandbox',            // situazioni della Modalità Sperimentale e di Test mani, per coppia di deck
  cards: PREFIX + 'cards',                // carte già viste nella sezione Deck (nomi e testi da YGOPRODeck)
  banlist: PREFIX + 'banlist',            // banlist TCG e OCG (Yugipedia), ricontrollate ogni 12 ore
  banVista: PREFIX + 'ban-vista',         // ultime banlist viste in Deck › Banlist (per il pallino)
  banOrdine: PREFIX + 'ban-ordine',       // ordine scelto in Deck › Banlist
  combo: PREFIX + 'combo',                // schemi delle combo (Deck › Combo): testo caricato, nome e scelte
  cloud: PREFIX + 'cloud'                 // stato del salvataggio nell'account (quando è cambiato cosa, deck .ydk tolti)
};

/* Duelist Lab: SOLO LETTURA. Chiave dei suoi dati sul dispositivo e progetto Firebase del suo account.
   Nell'account Duelist Lab 3D scrive solo nella sua sezione users/<id>/dl3d (combo e deck di Duelist Lab non si toccano). */
export const DUELIST_LAB = {
  dataKey: 'combolab.data.v1',
  settingsKey: 'combolab.settings.v1',     // solo lettura: situazioni della Modalità Sperimentale
  firebase: {
    apiKey: 'AIzaSyApGlnUewfuf1BqRR9e6qvwy7XxhxeXHYA',
    authDomain: 'combo--lab.firebaseapp.com',
    projectId: 'combo--lab',
    storageBucket: 'combo--lab.firebasestorage.app',
    messagingSenderId: '343425631690',
    appId: '1:343425631690:web:9df781cee2c2fca0da7b33'
  }
};

/* nomi delle cache del service worker */
export const CACHE = {
  shell: PREFIX + 'shell-' + APP_VERSION,
  images: PREFIX + 'img',
  duel: PREFIX + 'duel',
  api: PREFIX + 'api'      // risposte di YGOPRODeck
};

/* versione di Duelist Lab da cui è stato copiato il motore del duello */
export const ENGINE_FROM = { app: 'Duelist Lab', version: 'v141', commit: '2e3c8c3' };

/* ============================================================
   Nomi usati da Duelist Lab 3D per i dati nel browser.
   Duelist Lab e Duelist Lab 3D stanno sullo stesso dominio (stefanocaprioli98.github.io):
   condividono localStorage, IndexedDB e la Cache del service worker.
   Il service worker di Duelist Lab cancella le cache che iniziano con "combolab-shell-",
   quindi qui si usa SEMPRE il prefisso "dl3d-" e non si scrive mai nelle chiavi di Duelist Lab.
   ============================================================ */

export const APP_VERSION = '0.0.1';
export const PREFIX = 'dl3d-';

/* chiavi di localStorage */
export const KEY = {
  settings: PREFIX + 'settings',   // impostazioni del duello (scelta della catena, pescata manuale, velocità replay)
  replays: PREFIX + 'replays',     // ultimi 20 duelli salvati
  duelDbs: PREFIX + 'duel-dbs'     // versione dei database delle carte già scaricati
};

/* nomi delle cache del service worker */
export const CACHE = {
  shell: PREFIX + 'shell-' + APP_VERSION,
  images: PREFIX + 'img',
  duel: PREFIX + 'duel'
};

/* versione di Duelist Lab da cui è stato copiato il motore del duello */
export const ENGINE_FROM = { app: 'Duelist Lab', version: 'v141', commit: '2e3c8c3' };

/* ============================================================
   Duelist Lab 3D · SERVICE WORKER (uso offline)
   Vale solo per /duelist-lab-3d/. Le cache si chiamano tutte "dl3d-…" (come CACHE in config.js):
   Duelist Lab sta sullo stesso dominio e le sue cache "combolab-…" non vengono mai toccate.
   - file dell'app: prima la rete (gli aggiornamenti arrivano subito), poi la copia salvata
   - immagini (YGOPRODeck e assets/): prima la copia salvata, scaricate una volta sola
   - database ed effetti delle carte (ProjectIgnis): copia salvata subito, aggiornata in sottofondo
   - API (YGOPRODeck, elenco database su GitHub): prima la rete, poi la copia salvata
   ============================================================ */
const VERSION = '1.9.0';   // uguale a APP_VERSION in config.js
const SHELL_CACHE = 'dl3d-shell-' + VERSION;
const IMG_CACHE = 'dl3d-img', DUEL_CACHE = 'dl3d-duel', API_CACHE = 'dl3d-api';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'config.js', 'errata.json', 'assets/dorso-konami.webp', 'assets/modelli/teschio.bin', 'assets/modelli/anubi.bin', 'css/duello.css',
  'js/app.js', 'js/carte.js', 'js/ritaglio.js', 'js/espansioni.js', 'js/cronaca.js', 'js/lingering.js', 'js/video.js', 'js/cloud.js', 'js/amici.js', 'js/sfida.js', 'js/stanza-locale.js', 'js/stanza-online.js', 'js/side.js', 'js/chat.js', 'js/emote.js', 'js/formati.js', 'js/carte-edison.js', 'js/banlist.js', 'js/banlist-dati.js', 'js/banlist-vista.js', 'js/importa.js', 'js/jukebox.js', 'js/tempio-jukebox.js', 'js/deckbuilder.js', 'js/sleeve.js', 'js/analisi.js', 'js/combo.js', 'js/combo-lettura.js', 'js/nomi-carte.js', 'js/fps.js', 'js/home.js', 'js/home3d.js', 'js/tempio3d.js', 'js/tempio-pietra.js', 'js/tempio-scrigno.js', 'js/tempio-arredi.js', 'js/tempio-gatto.js', 'js/tempio-finestra.js', 'js/gatto-pelo.js', 'js/tempio-glifi.js', 'js/tempio-egizio.js', 'js/indietro.js', 'js/dorso.js', 'js/menu.js', 'js/mazzi.js', 'js/scelte.js', 'js/scena.js', 'js/terreni.js', 'js/terreni-bordi.js', 'js/terreni-kit.js', 'js/terreni-scenari.js', 'js/terreno-marmo.js', 'js/terreno-vetta.js', 'js/terreno-foresta.js', 'js/sperimentale.js', 'js/vista.js', 'js/esito.js', 'js/audio.js', 'js/dado.js',
  'core/motore.js', 'core/motore-worker.js', 'core/combo-libro.js', 'core/combo-destiny.js',
  'engine/index.js', 'engine/chunk-6GYI7QPM.js', 'engine/chunk-L5TW24SS.js', 'engine/ocgcore.sync-QT457TNR.js', 'engine/ocgcore.sync-VACWSK37.js',
  'vendor/three.min.js', 'vendor/sqljs/sql-wasm.js', 'vendor/sqljs/sql-wasm.wasm',
  'vendor/firebase/firebase-app.js', 'vendor/firebase/firebase-auth.js', 'vendor/firebase/firebase-firestore-lite.js', 'vendor/firebase/firebase-firestore.js',
  'vendor/fonts/fonts.css', 'vendor/fonts/chakra-petch-500.woff2', 'vendor/fonts/chakra-petch-700.woff2', 'vendor/fonts/inter.woff2', 'vendor/fonts/cinzel-700.woff2',
  'assets/emote/risata.webp', 'assets/emote/indica.webp', 'assets/emote/bambola.webp', 'assets/emote/serio.webp', 'assets/emote/gatto.webp',
  'assets/emote/stupito.webp', 'assets/emote/pensa.webp', 'assets/emote/sforzo.webp', 'assets/emote/fissa.webp', 'assets/emote/endboard.webp',
  'assets/tempio/m/pietra-c.webp', 'assets/tempio/m/pietra-n.webp', 'assets/tempio/m/pietra-r.webp', 'assets/tempio/m/intera-c.webp', 'assets/tempio/m/intera-n.webp', 'assets/tempio/m/intera-r.webp', 'assets/tempio/m/oro-c.webp', 'assets/tempio/m/oro-n.webp', 'assets/tempio/m/oro-r.webp', 'assets/tempio/m/ebano-c.webp', 'assets/tempio/m/ebano-n.webp', 'assets/tempio/m/ebano-r.webp', 'assets/tempio/m/colonna-c.webp', 'assets/tempio/m/colonna-n.webp', 'assets/tempio/m/colonna-r.webp', 'assets/tempio/m/fregio-c.webp', 'assets/tempio/m/fregio-n.webp', 'assets/tempio/m/fregio-r.webp', 'assets/tempio/m/vena.webp', 'assets/tempio/cielo-nuvole.webp', 'assets/tempio/cielo-luna-vera.webp',
  'assets/suoni/click.wav', 'assets/suoni/passaggio.wav', 'assets/cards/elenco.json', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  // l'elenco delle illustrazioni c'è solo sul sito pubblicato (lo crea l'automazione): se manca, pazienza
  e.waitUntil(caches.open(SHELL_CACHE).then(c => c.addAll(SHELL).then(() => c.add('img/elenco.json').catch(() => {}))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('dl3d-shell-') && k !== SHELL_CACHE).map(k => caches.delete(k))))
    // illustrazioni a parte (img/art/, assets/art/) di prima della 0.83: non servono più, si libera spazio sul dispositivo
    .then(() => caches.open(IMG_CACHE)).then(c => c.keys().then(rs => Promise.all(rs.filter(r => /\/(img|assets)\/art\//.test(r.url)).map(r => c.delete(r))))).catch(() => {})
    .then(() => self.clients.claim()));
});

async function networkFirst(req, cacheName, ms, fetcher) {
  const cache = await caches.open(cacheName);
  const net = fetcher().then(res => { if (res.ok) cache.put(req, res.clone()); return res; });
  try {
    return await Promise.race([net, new Promise((_, rej) => setTimeout(() => rej(new Error('lenta')), ms))]);
  } catch {
    const hit = (await cache.match(req, { ignoreSearch: req.mode === 'navigate' })) ||
      (req.mode === 'navigate' ? (await cache.match('./')) || (await cache.match('index.html')) : null);
    if (hit) { net.catch(() => {}); return hit; }
    return net;
  }
}
async function staleWhileRevalidate(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  const net = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; });
  if (hit) { net.catch(() => {}); return hit; }
  return net;
}
async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req, { ignoreVary: true }) || await caches.match(req, { ignoreVary: true });   // anche tra i file dell'app (SHELL)
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  if (url.hostname === 'raw.githubusercontent.com' && url.pathname.startsWith('/ProjectIgnis/')) e.respondWith(staleWhileRevalidate(req, DUEL_CACHE));
  else if (url.hostname === 'api.github.com' && url.pathname.startsWith('/repos/ProjectIgnis/')) e.respondWith(networkFirst(req, API_CACHE, 6000, () => fetch(req)));
  else if (url.hostname === 'images.ygoprodeck.com') e.respondWith(cacheFirst(req, IMG_CACHE));
  else if (url.hostname === 'db.ygoprodeck.com') e.respondWith(networkFirst(req, API_CACHE, 8000, () => fetch(req)));
  else if (url.origin === scope.origin && url.pathname.startsWith(scope.pathname)) {
    // immagini delle carte (assets/ nella repo, img/ messe online dall'automazione): non cambiano
    // canzoni (music/): vanno sempre in rete, il browser le chiede a pezzi mentre suonano
    if (/^music\/.+\.(mp3|m4a|ogg|opus|wav|aac)$/i.test(decodeURIComponent(url.pathname.slice(scope.pathname.length)))) return;
    if (/^(assets|img)\//.test(url.pathname.slice(scope.pathname.length)) && /\.(jpg|webp)$/.test(url.pathname)) e.respondWith(cacheFirst(req, IMG_CACHE));
    // librerie in vendor/ (Firebase, three, sql.js, font): versioni fisse, prima la copia salvata (niente attese con rete lenta)
    else if (url.pathname.slice(scope.pathname.length).startsWith('vendor/')) e.respondWith(cacheFirst(req, SHELL_CACHE));
    else e.respondWith(networkFirst(req, SHELL_CACHE, 3500, () => fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })));
  }
  // tutto il resto (Firebase per leggere i deck, ecc.) va direttamente in rete
});

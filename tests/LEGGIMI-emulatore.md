# Firebase finto per le prove

Le prove della sfida online (`regole-sfide.mjs`, `sfida-online.cjs`) usano l'emulatore ufficiale di Firebase: tutto resta su questo computer,
il Firebase vero non viene toccato. Serve Java 11 o più recente.

In una cartella fuori dalla repo:

1. `npm i firebase-tools@13`
2. copiarci `firestore.rules` della repo
3. creare `firebase.json`:
   `{"firestore":{"rules":"firestore.rules"},"emulators":{"auth":{"port":9099,"host":"127.0.0.1"},"firestore":{"port":8080,"host":"127.0.0.1"},"ui":{"enabled":false},"singleProjectMode":false}}`
4. `npx firebase emulators:start --project combo--lab --only auth,firestore`

Poi, dalla repo: `node tests/regole-sfide.mjs` e `node tests/sfida-online.cjs inviti|partita|rete|match|rivincita|chat|emote`.
`regole-sfide.mjs` svuota l'emulatore: non lanciarla insieme alle altre.

# Duelist Lab 3D: note per lo sviluppo

- Conversazioni, testi dell'app, commenti e messaggi di commit in italiano.
- Progetto separato da Duelist Lab (`stefanocaprioli98/combo-lab`): non modificare quella repo da qui.
- Dati nel browser: solo nomi con prefisso `dl3d-` (vedi `config.js`). Mai scrivere chiavi o cache di Duelist Lab
  (`combolab-*` e le chiavi di localStorage di Duelist Lab): le due app condividono il dominio.
- Il motore del duello viene da Duelist Lab v141: se si riporta una correzione da Duelist Lab, aggiornare `ENGINE_FROM` in `config.js` e il README.
- Duelist Lab si legge e basta: le chiavi `combolab.data.v1` (deck) e `combolab.settings.v1` (solo le situazioni della Sperimentale), e l'account Firebase (app separata `dl3d`, accesso in memoria, Firestore lite).
- Il service worker è `sw.js`: tenere `VERSION` uguale ad `APP_VERSION` di `config.js` e l'elenco `SHELL` aggiornato con i file nuovi.
- Librerie in locale (`vendor/`), niente CDN per il codice dell'app: deve funzionare offline.
- Le immagini delle carte di YGOPRODeck non hanno intestazioni CORS: per usarle come texture WebGL vanno servite dallo stesso dominio.
  Le carte intere di tutte le carte (`img/card/`; le illustrazioni si ritagliano da lì, `js/ritaglio.js`) le mette online l'automazione `.github/workflows/pubblica.yml`: non aggiungerle alla repo.
- Dopo ogni modifica dire se è stata provata e come (browser automatico, telefono vero, ecc.).
- A ogni commit che cambia l'app: aggiungi in cima a `CHANGELOG.md` la versione nuova con data e cosa cambia (anche più righe),
  e aggiorna il `README.md` se la modifica cambia cosa fa l'app (funzioni, schermate, impostazioni, file nuovi) e la riga «Versione attuale».
  Commit che non cambiano l'app (solo test o documenti): niente versione nuova, ma una riga sotto la versione in corso se serve.
- Numeri di versione (deciso con l'utente, 31/12/2026): dopo la 0.111.0 la prossima versione è la **1.0.0**. Da lì: il primo numero sale solo per
  una svolta grossa e lo decide l'utente; quello in mezzo per una funzione nuova che si nota (1.1.0); l'ultimo per correzioni e ritocchi (1.0.1).
  Più ritocchi dello stesso lavoro vanno in una versione sola. Le versioni vecchie nel `CHANGELOG.md` restano come sono.
- Alla fine di ogni lavoro (richiesta dell'utente, 28/12/2026) salvare tutti gli appunti in un `.md`: cosa è cambiato, scelte fatte e perché,
  prove (cosa è stato provato e cosa no), limiti noti. Quelli sulla CPU vanno in `docs/cpu-istruzioni.md`, tutti gli altri in cima a
  `docs/appunti.md`. La repo è pubblica: niente dati personali né riservati.
- Pubblicazione (richiesta dell'utente, 28/12/2026): finito e provato un lavoro, portarlo direttamente su `main` senza chiedere conferma
  (il push su `main` pubblica il sito). Mai push forzati; se una prova fallisce per colpa della modifica, prima si corregge.

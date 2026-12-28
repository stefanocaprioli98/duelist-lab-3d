# Appunti di lavoro

Gli appunti di ogni lavoro, dal più recente: cosa è cambiato, scelte, prove, limiti noti.
Il riassunto per versione è in [`CHANGELOG.md`](../CHANGELOG.md); le istruzioni della CPU sono in [`cpu-istruzioni.md`](cpu-istruzioni.md).

## 28/12/2026 · studio del deck Destiny HERO (nessuna modifica all'app)
- **Cosa:** documento «Combo Destiny Hero» dell'utente letto e riassunto in `cpu-istruzioni.md`, ultima sezione: 4 combo, interruzioni,
  gioco da seconda, vincoli e dubbi aperti. Testi delle carte controllati su YGOPRODeck.
- **Non fatto:** la CPU non sa ancora giocarle; le combo non sono state rigiocate nel motore.

## 28/12/2026 · 0.89.0 · finestra «Accedi» semplificata
- **Cosa:** via il testo sopra i campi e «Non hai un account? Creane uno» (`accountForm` in `js/menu.js`), con tutto il codice della
  creazione (`loadAccount` in `js/mazzi.js` fa solo l'accesso). Resta «Password dimenticata?».
- **Provato:** browser automatico, formato telefono: aspetto, password sbagliata, chiusura, apertura dal pulsante «Accedi» in alto.
- **Non provato:** telefono vero; accesso riuscito con un account vero.
- **Regola nuova:** i lavori finiti e provati vanno direttamente su `main`, senza chiedere (scritta in `CLAUDE.md`).
- **Limite noto:** è tolto solo il pulsante di questa app; per impedire davvero nuovi account va disattivata la registrazione in Firebase.

## 28/12/2026 · 0.88.0 · impostazioni del primo avvio e accesso all'apertura
- **Cosa:** impostazioni di partenza in `js/app.js` (scritte solo se manca `manualDraw`, cioè al primo avvio); `chiediAccesso()` in
  `js/menu.js`, chiamata quando `C.init` ha finito di cercare l'accesso salvato.
- **Scelte:** chi usava già l'app non vede cambiare niente. Con l'accesso fatto vincono le impostazioni dell'account; se sono di prima
  della 0.88 e non parlano dei terreni, valgono i valori di allora (`PRIMA_088` in `js/cloud.js`). La finestra torna a ogni apertura
  finché non si accede, e si può chiudere.
- **Provato:** browser automatico (formato telefono e PC): primo avvio, riapertura, impostazioni già presenti, offline, password sbagliata.
- **Non provato:** telefono vero; accesso riuscito con un account vero e arrivo delle sue impostazioni.
- **Da sistemare:** `tests/mazzi-3d.cjs` supera deck e accesso, poi si ferma: cerca `data-opt=first`, che nel menu non c'è più.

## 28/12/2026 · 0.87.0 · CPU Difficile, partite del 23 e 26/12
- **Cosa e perché:** dettagli in `cpu-istruzioni.md`, ultima sezione.
- **Dove:** combo in `core/combo-libro.js` (`RIB_ESCA`, `RIB_FINE`, `RIL_INIZIO`, `RIL_MEZZO`); regole in `core/motore.js`
  (`colpoFinale`, `trappolaDaPosare`, `ravielPulisce`, `codiciBase`, `ruleBlocks`, `comboScarto`).
- **Provato:** le tre mani commentate rigiocate nel motore; 60 mani a caso per versione, da prima e da seconda, con e senza
  interruzioni; due duelli nel browser automatico (finestra PC e formato telefono), grafica Bassa; `npm test` 12/12.
- **Non provato:** telefono vero; partite contro un giocatore vero; altri deck della CPU con le nuove regole, oltre a `npm test`.
- **Limiti noti:** contro Droll & Lock Bird cominciare da Tract o Engraver costa di più che cominciare da Released. Se Phara ruba un
  Raviel già negato da Desirae, la CPU può attivare quello invece del suo.
- **Da sistemare:** `tests/partita-3d.cjs` cerca pulsanti del menu che non ci sono più (`data-opt=first`) e si ferma subito.

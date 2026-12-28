# Appunti di lavoro

Gli appunti di ogni lavoro, dal più recente: cosa è cambiato, scelte, prove, limiti noti.
Il riassunto per versione è in [`CHANGELOG.md`](../CHANGELOG.md); le istruzioni della CPU sono in [`cpu-istruzioni.md`](cpu-istruzioni.md).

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

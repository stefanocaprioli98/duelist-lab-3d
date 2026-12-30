# Da fare

Le cose rimaste aperte in Duelist Lab 3D, raccolte dagli appunti. Quando una è fatta si toglie da qui e si scrive in
[`appunti.md`](appunti.md) (e in [`CHANGELOG.md`](../CHANGELOG.md) se cambia l'app).
Aggiornato al 30/12/2026, versione 0.100.2.

## Da provare
- [ ] Amici (0.91.0) sul Firebase vero: invito, richiesta, ON/OFF, stato nascosto
- [ ] Amici su un telefono vero, compreso il menu di condivisione dell'iPhone
- [ ] Amici, ultimo accesso (0.94.0): Firebase vero e telefono vero
- [ ] Amici: stato ON mentre si gioca un duello
- [ ] CPU con il deck Destiny HERO (0.90.0): telefono vero, altri deck avversari oltre a Sacred Beast e al deck classico
- [ ] CPU Sacred Beast dopo le correzioni della 0.92.0: telefono vero, altri deck avversari oltre al deck classico
- [ ] Sleeve e holo (0.93.0): telefono vero, account vero, registrazione video

## Da decidere
- [ ] Edison, effetti obbligatori di giocatori diversi innescati in momenti diversi: prima il giocatore di turno (edisonformat.com, app di oggi)
  o prima chi si è innescato prima (edisonformat.net, edisonrulings.org)?
- [ ] CPU Sacred Beast, Fallen Paradise piazzata da Martyr come esca: quando tocca a Martyr la CPU ha già scartato Thunderclap, perché
  le interruzioni si scartano dopo. Per usare l'esca dovrebbe buttare Ash o Impermanence al posto di Thunderclap: conviene?

- [ ] Edison, evocazioni fatte da un effetto (Mausoleum of the Emperor, Urgent Tuning, forse Ultimate Offering): nell'app Solemn Judgment le annulla,
  per edisonformat.com non può. Provato nel motore per le prime due
- [ ] Edison, Black Garden: per edisonrul.ing il Rose Token lo evoca sempre chi controlla Black Garden; nell'app chi controlla il mostro evocato
- [ ] Edison, D.D. Survivor bandito durante la End Phase: le fonti non sono d'accordo se torna subito o nella End Phase dopo

- [ ] Edison, Terreno: se attivo una mia Magia Terreno e viene annullata o distrutta in catena, quella che avevo già dovrebbe restare. Nell'app va subito
  nel Cimitero (lo fa il motore, che ha una sola casella). Se la nuova è dell'avversario funziona bene. Correzione difficile: non basta cambiare una carta

## Da completare
- [ ] CPU Destiny HERO: combo contro Fuwalos ed esempi di combo bloccata (li porta l'utente)
- [ ] CPU Destiny HERO: andando per prima perde più spesso di quanto vince contro il deck Sacred Beast (campione piccolo)

## Da sistemare
- [ ] Regole Firebase: il file `firestore.rules` sta solo nella repo `combo-lab`, ormai non più usata: portarlo qui

## Non c'è ancora
- Duello contro un amico: si vede chi è online, ma non si può giocare insieme

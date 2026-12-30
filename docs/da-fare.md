# Da fare

Le cose rimaste aperte in Duelist Lab 3D, raccolte dagli appunti. Quando una è fatta si toglie da qui e si scrive in
[`appunti.md`](appunti.md) (e in [`CHANGELOG.md`](../CHANGELOG.md) se cambia l'app).
Aggiornato al 30/12/2026, versione 0.93.0.

## Da provare
- [ ] Amici (0.91.0) sul Firebase vero: invito, richiesta, ON/OFF, stato nascosto
- [ ] Amici su un telefono vero, compreso il menu di condivisione dell'iPhone
- [ ] Amici: stato ON mentre si gioca un duello
- [ ] CPU con il deck Destiny HERO (0.90.0): telefono vero, altri deck avversari oltre a Sacred Beast e al deck classico
- [ ] CPU Sacred Beast dopo le correzioni della 0.92.0: telefono vero, altri deck avversari oltre al deck classico
- [ ] Sleeve e holo (0.93.0): telefono vero, account vero, senza rete, registrazione video

## Da decidere
- [ ] Inviti: dalla 0.89.0 l'app non crea account, quindi chi è invitato deve averne già uno.
  Oggi si crea solo da Duelist Lab, che l'utente non usa più (29/12/2026): decidere se rimettere «Crea account» nella 3D
- [ ] CPU Sacred Beast, Fallen Paradise piazzata da Martyr come esca: quando tocca a Martyr la CPU ha già scartato Thunderclap, perché
  le interruzioni si scartano dopo. Per usare l'esca dovrebbe buttare Ash o Impermanence al posto di Thunderclap: conviene?

## Da completare
- [ ] CPU Destiny HERO: combo contro Fuwalos ed esempi di combo bloccata (li porta l'utente)
- [ ] CPU Destiny HERO: andando per prima perde più spesso di quanto vince contro il deck Sacred Beast (campione piccolo)

## Da sistemare
- [ ] Regole Firebase: il file `firestore.rules` sta solo nella repo `combo-lab`, ormai non più usata: portarlo qui

## Non c'è ancora
- Duello contro un amico: si vede chi è online, ma non si può giocare insieme

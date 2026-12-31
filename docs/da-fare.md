# Da fare

Le cose rimaste aperte in Duelist Lab 3D, raccolte dagli appunti. Quando una è fatta si toglie da qui e si scrive in
[`appunti.md`](appunti.md) (e in [`CHANGELOG.md`](../CHANGELOG.md) se cambia l'app).
Aggiornato al 31/12/2026, versione 1.0.4.

## Da provare
- [ ] Tasto «Inizia il duello» (1.0.4) su un iPhone vero: era vuoto su Safari
- [ ] Importa .ydk (1.0.3) su un iPhone vero: scelta del file e testo incollato
- [ ] Amici (0.91.0) sul Firebase vero: invito, richiesta, ON/OFF, stato nascosto
- [ ] Sfida online (0.106.0): regole pubblicate dall'utente; da provare con due persone vere su due telefoni, anche iPhone
- [ ] Sfida online: capire i due blocchi visti una volta sola nelle prove (vedi appunti 0.110.0, cercare «BLOCCO»)
- [ ] Emote accanto al Deck e spunte di lettura (0.110.0): telefono vero
- [ ] Chat in duello (0.108.0): telefono vero, soprattutto la tastiera (su iPhone il pannello deve starle sopra)
- [ ] Match con Side, rivincita e messaggi rapidi (0.107.0): persone vere, telefono vero
- [ ] Amici su un telefono vero, compreso il menu di condivisione dell'iPhone
- [ ] Amici, ultimo accesso (0.94.0): Firebase vero e telefono vero
- [ ] Amici: stato ON mentre si gioca un duello
- [ ] CPU con il deck Destiny HERO (0.90.0): telefono vero, altri deck avversari oltre a Sacred Beast e al deck classico
- [ ] CPU Sacred Beast dopo le correzioni della 0.92.0: telefono vero, altri deck avversari oltre al deck classico
- [ ] Terreni epici (0.101.0): telefono vero, fluidità e batteria con Grafica Alta, soprattutto Giada, Foresta e Vetta
- [ ] Sleeve e holo (0.93.0): telefono vero, account vero, registrazione video

## Da decidere
- [ ] CPU Sacred Beast, Fallen Paradise piazzata da Martyr come esca: quando tocca a Martyr la CPU ha già scartato Thunderclap, perché
  le interruzioni si scartano dopo. Per usare l'esca dovrebbe buttare Ash o Impermanence al posto di Thunderclap: conviene?

- [ ] Edison, Black Garden: per edisonrul.ing il Rose Token lo evoca sempre chi controlla Black Garden; nell'app chi controlla il mostro evocato
- [ ] Edison, D.D. Survivor bandito durante la End Phase: le fonti non sono d'accordo se torna subito o nella End Phase dopo

- [ ] Edison, Terreno: se attivo una mia Magia Terreno e viene annullata o distrutta in catena, quella che avevo già dovrebbe restare. Nell'app va subito
  nel Cimitero (lo fa il motore, che ha una sola casella). Se la nuova è dell'avversario funziona bene. Correzione difficile: non basta cambiare una carta

## Da completare
- [ ] Stamp art (kanji): solo Rarity Collection 5; se escono altri set col timbro vanno aggiunti in `tools/immagini-sito.py`
- [ ] CPU Destiny HERO: combo contro Fuwalos ed esempi di combo bloccata (li porta l'utente)
- [ ] CPU Destiny HERO: andando per prima perde più spesso di quanto vince contro il deck Sacred Beast (campione piccolo)

## Da sistemare
- [ ] Regole Firebase: ora `firestore.rules` è qui; se Duelist Lab torna in uso, la sua copia non ha le sfide

## Non c'è ancora
- Sfida online: tempo per mossa (da decidere quanto e cosa succede quando scade)

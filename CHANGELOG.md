# Registro delle modifiche

Ogni versione pubblicata di Duelist Lab 3D, dalla più recente. La versione è `APP_VERSION` in `config.js`
(uguale a `VERSION` in `sw.js`). Le righe sono i messaggi dei commit di quella versione.

## 1.9.0 · 2027-01-02
- Deck → Carte: filtro **Espansione**. Elenco di tutte le uscite TCG divise per anno, dalla più recente, con data e numero di carte; si cerca per nome o anno. Scelta un'espansione si vedono tutte le sue carte, e si può restringere con nome, tipo di carta e formato
- Lo stesso filtro c'è anche quando si aggiungono carte a un deck
- Formato: aggiunto **Tutti i formati**, scelto all'inizio. «Modern» ora mostra solo le carte uscite in TCG

## 1.8.1 · 2027-01-02
- Finestra di Gioca: la luna è quella vera (mappa USGS e Clementine), con mari, crateri e raggi
- Il cielo segue l'ora vera del Nord Italia, con alba e tramonto calcolati giorno per giorno: di giorno c'è il sole, di notte è buio
- Il sole attraversa la finestra in tutto il giorno e la luna in tutta la notte, non più in 3 minuti
- Il raggio non è più un fascio netto: si allarga e sfuma allontanandosi, attorno c'è la luce diffusa del cielo, la macchia sul tavolo ha il bordo morbido e il vetro piega un poco l'immagine vicino alla cornice
- Menu: il suono di passaggio dei cinque tasti in basso è più basso, al 70% di prima
- Deck → Carte: tolta la carta «???», un segnaposto di YGOPRODeck che compariva per prima nell'elenco

## 1.8.0 · 2027-01-02
- Gioca (tema Tempio): finestra tonda con cornice di pietra e oro in alto sul muro di fondo, sopra l'Occhio di Horus
- Dalla finestra si vede il cielo che cambia: alba, giorno, tramonto e notte con le stelle; il sole e poi la luna passano da sinistra a destra. Un giorno intero dura 3 minuti e parte dall'ora vera
- La luce nella stanza segue il cielo: raggio, macchia di luce e ombre si spostano, cambiano colore e forza; di notte le luci calde si abbassano
- La stele con l'Occhio è un po' più piccola e più bassa; sul telefono in orizzontale la visuale di Gioca è più vicina
- Con «riduci movimento» il cielo resta fermo all'ora vera

## 1.7.1 · 2027-01-02
- Menu: toccando una carta di Yu-Gi-Oh (nei deck, in Carte, nella Banlist e nella Sperimentale) il clic non suona più

## 1.7.0 · 2027-01-02
- Menu: un clic digitale quando tocchi qualcosa che si apre o si preme (righe, pulsanti, carte, deck)
- Menu: un suono di passaggio sui cinque tasti in basso (Gioca, Deck, Replay, News, Impostazioni)
- I due suoni non partono toccando a vuoto e nemmeno durante duelli e replay; seguono «Effetti sonori» e «Volume generale»

## 1.6.1 · 2027-01-02
- Duello: un mostro coperto mentre attacca (per esempio con Libro della Luna) torna al centro della sua casella; prima restava spostato

## 1.6.0 · 2027-01-02
- Tempio: nuova pietra nerastra a mattoni con venature realistiche su muri, pavimento, colonne e tavolo; oro battuto e legno d'ebano con riflessi più veri (materiali PBR: colore, ruvidità, metallo, ombre nelle fughe)
- Più fluido passando da una stanza all'altra: le stanze si preparano in anticipo, poco dopo l'apertura, invece che al primo ingresso
- Grafica Auto: se il dispositivo fatica anche senza luce RTX, la stanza si disegna con meno punti

## 1.5.0 · 2027-01-01
- Gioca: cambiando «Formato» vanno subito sul tavolo gli ultimi due deck usati in quel formato (il tuo e quello della CPU), anche dopo aver chiuso l'app
- L'elenco dei deck mostra solo quelli del formato scelto
- I due deck sul tavolo sono sempre dello stesso formato: scegliendo o importando un deck dell'altro formato cambiano anche «Formato» e il secondo deck

## 1.4.0 · 2027-01-01
- Audio: nuovo «🔊 Volume generale» nelle Impostazioni e nel pannello 🔊 del duello. Alza e abbassa tutto insieme (musica nei duelli, musica del menu, effetti) senza spostare gli altri volumi; a zero è muto

## 1.3.0 · 2027-01-01
- Deck › Banlist: nuovo «Ordina per». Oltre allo stato: uscita della carta (un blocco per anno, con la data sotto ogni carta), entrata in banlist (un blocco per ogni lista, con la data davanti) e tipo di carta (Normali, Effetto, Rituale, Fusione, Synchro, Xyz, Link, Pendulum, poi Magie e Trappole divise). Le date si possono girare, e l'ordine scelto resta
- Scheda della carta nel deck building: l'effetto è sempre e solo in inglese. Prima poteva essere metà in inglese e metà in italiano
- Banlist: «Cosa è cambiato» trova anche i cambi non segnati dalla fonte (Perfectron Hydradrive Dragon), e le liste senza «(TCG)» nel titolo non vengono più saltate

## 1.2.0 · 2027-01-01
- Deck: nuova categoria «🚫 Banlist» con le liste ufficiali Modern (TCG), Edison (marzo 2010) e OCG (Giappone, solo da consultare): data di entrata in vigore, carte proibite, limitate e semi-limitate con la foto, cosa è cambiato rispetto alla lista precedente, ricerca per nome e filtro «★ Nei tuoi deck»
- Le liste TCG e OCG si ricontrollano da sole ogni 12 ore (o col tasto «Ricontrolla»); una lista annunciata si vede prima ed entra in vigore da sola nel giorno giusto. Un pallino rosso su «Banlist» segnala una lista mai vista. Una copia è dentro l'app: funziona anche senza internet
- Scheda della carta nel deck building: «Edison: Limitata» e «Modern: …» ora si toccano e portano alla banlist di quel formato, sulla carta; un tasto riporta alla ricerca o al deck di partenza
- I limiti Modern dei deck usano la stessa lista ufficiale: prima tre carte Maliss limitate risultavano libere
- Nuova scheda «📰 News» nella barra, tra Replay e Impostazioni: per ora solo «Work in progress»

## 1.1.1 · 2027-01-01
- Edison: le carte uscite dopo aprile 2010 sono segnate «Non utilizzabile» invece di «Libera» (scheda della carta, ricerca e deck). Non si possono aggiungere a un deck Edison, e un deck Edison che le contiene è segnato come non valido
- Tema Tempio, stanza delle Impostazioni: le teste nere sui vasi sono rifatte da zero e ora si riconosce Anubi (muso, orecchie cave, occhi d'oro, copricapo a righe)

## 1.1.0 · 2027-01-01
- Terreni epici: nuovo interruttore «💎 Grafica enhanced» nelle Impostazioni, acceso di base. Spento: campi più puliti, con caselle lisce, sfondo calmo, pochissime particelle e senza cascate, crateri, rocce, fulmini, nebbia e fasci di luce. Vale anche su PC, e si sceglie per ogni dispositivo
- «Ambiente animato» diventa «🧼 Campo Clean, no scene» e funziona al contrario: acceso si gioca sul campo blu di base senza effetti, spento sul terreno scelto. Chi aveva spento l'ambiente animato ora trova il campo blu
- Tolte le scene dei colpi finali: resta la cinematica normale
- Su PC la scheda della carta (ricerca ed editor dei deck) si apre in orizzontale: carta grande a sinistra, effetto accanto e confronto Edison / Modern in una terza colonna; le misure seguono lo schermo. Più larga anche la carta letta durante una scelta del duello

## 1.0.5 · 2027-01-01
- In duello la scheda della carta mostra solo il testo del formato in uso: il confronto tra Edison e Modern resta nell'editor dei deck e nella ricerca delle carte

## 1.0.4 · 2026-12-31
- Tema Tempio: su iPhone il tasto giallo «Inizia il duello» poteva apparire senza scritta

## 1.0.3 · 2026-12-31
- Importa un deck: su iPhone il file .ydk scelto poteva essere ignorato. Ora c'è una finestra dove si tocca direttamente «Scegli il file .ydk»
- Si può anche incollare il contenuto del file o un codice ydke://, e dare il nome al deck prima di salvarlo
- Accetta anche i file finiti in .ydk.txt; se un file non va, lo dice nella finestra

## 1.0.2 · 2026-12-31
- L'effetto delle carte lo decide solo il formato: nei duelli Edison sempre quello di allora, in quelli Modern sempre quello di oggi, anche se un deck importato chiede un'altra versione
- In Edison effetto originale anche per 11 carte vietate, usabili nei deck fuori lista: Chaos Emperor Dragon, Crush Card Virus, Dark Magician of Chaos, Dark Strike Fighter, Destiny HERO - Disk Commander, Exchange of the Spirit, Imperial Order, Makyura the Destructor, Ring of Destruction, Sinister Serpent, Witch of the Black Forest. Hanno anche il riquadro Edison / Modern (52 carte in tutto)
- Duello Edison: la scheda mostra in alto il testo Edison anche per le carte in cui cambia solo un limite o il ruling

## 1.0.1 · 2026-12-31
- Modificando un deck Edison, o cercando le carte col formato Edison, la scheda delle carte cambiate mostra subito in alto l'«Effetto Edison» invece di quello di oggi

## 1.0.0 · 2026-12-31
- L'app esce dalla numerazione «0.»: da qui il numero in mezzo sale per le funzioni nuove, l'ultimo per correzioni e ritocchi. Nessun'altra modifica rispetto alla 0.111.0

## 0.111.0 · 2026-12-31
- Scheda della carta: se tra Edison e Modern la carta funziona in modo diverso (Sangan, Brionac, Necrovalley…) c'è l'etichetta «⚖ Diversa tra Edison e Modern». Porta a un riquadro con i due testi originali in inglese, quello stampato all'epoca di Edison e quello di oggi, il formato in uso e le differenze in italiano. 41 carte, in duello, nel Side e nell'editor dei deck
- Dandylion, Level Eater, Fishborg Blaster e Cyber-Stein: un'errata recente ne ha cambiato l'effetto anche nei duelli Edison. In Edison tornano alla versione originale; in Modern seguono quella nuova
- Il nome delle carte Edison non mostra più «(Pre-Errata)» nella scheda

## 0.110.0 · 2026-12-31
- Le emote escono dal Deck di chi le manda e si fermano lì di fianco, non più in mezzo allo schermo
- L'emote che mandi la vedi grande come la vede l'altro
- Spunte di lettura nella chat del duello: ✓ inviato, ✓✓ letto (quando l'altro apre la chat)
- Corretto: un messaggio scritto appena rientrati nel duello poteva finire in mezzo a quelli vecchi

## 0.109.0 · 2026-12-31
- Emote e chat in qualsiasi momento, da tutti e due: anche durante caricamento, dadi, Side, scene a schermo intero e con carte, cronologia o domande aperte
- Due emote mandate insieme si vedono tutte e due; niente più attesa di 3 secondi: quelle di fila partono una al secondo
- Creando la sfida si sceglie «A cosa volete giocare?»: Edison o Modern. Da lì le regole e i deck tra cui scegliere
- Nel duello a due ognuno ha la sua musica: genere, canzone e volume non toccano l'altro
- Corretto: se l'avversario si arrendeva mentre toccava a te pescare, il risultato non compariva finché non toccavi il Deck

## 0.108.0 · 2026-12-31
- Chat nei duelli contro un amico: 💬 apre la conversazione, si scrivono messaggi liberi fino a 200 lettere o si manda una frase pronta
- Emote: 😜 ne apre 10, un tocco e compare grande sullo schermo dell'oppo; una ogni 3 secondi
- Chat ed emote si possono usare anche mentre il gioco ti fa una domanda
- Avviso in alto quando arriva un messaggio e numero dei messaggi da leggere su 💬
- La chat c'è anche durante il Side e a fine partita, e si ritrova rientrando dopo aver chiuso l'app
- Senza rete il messaggio resta su «invio…» e parte da solo quando torna

## 0.107.0 · 2026-12-31
- Sfida: si sceglie tra duello singolo e match al meglio di 3
- Side Deck tra un duello e l'altro del match: un tocco sposta la carta, 3 minuti di tempo, il deck salvato non cambia
- Nel match chi ha perso sceglie chi inizia; il punteggio si vede accanto ai LP e a fine duello
- Chi inizia lo decidono sempre i dadi, quando sono collegati tutti e due: chi vince sceglie se andare primo o secondo, all'altro compare «Inizi tu» o «Inizia l'oppo»
- Rivincita a fine partita, quando la vogliono tutti e due
- Messaggi rapidi 💬 durante il duello
- Nel match la resa vale per un solo duello; «Lascia il match» lo chiude
- Chi chiude l'app durante il Side rientra con punteggio e Side
- Corretto: a fine brano la musica del duello a due poteva saltare una canzone e restare muta su un dispositivo

## 0.106.0 · 2026-12-31
- Sfida online tra amici: tasto «⚔ Sfida» accanto a chi è ON, ognuno gioca dal suo dispositivo
- L'invito compare in alto su qualunque schermata: si accetta scegliendo un deck dello stesso formato, o si rifiuta
- Se l'amico sta già giocando, rifiuta, non risponde entro 3 minuti o ha un'altra versione dell'app, chi sfida lo legge
- Se cade la rete il duello aspetta; chi chiude l'app può rientrare quando la riapre
- Dopo un minuto che l'altro è assente si può chiudere il duello senza vincitore
- Musica allineata sull'ora del server
- Servono le regole nuove su Firebase (`firestore.rules`, ora in questa repo)
- Corretto: una finestra chiusa nell'istante in cui si apriva poteva riaprirsi da sola

## 0.105.0 · 2026-12-31
- Duello a due: la musica è la stessa per tutti e due, nello stesso punto
- ⏮ ⏭ e genere cambiano la musica a tutti e due; musica accesa o spenta e volume restano di ciascuno
- Chi riaccende la musica o rientra nel duello riprende dal punto in cui è l'altro

## 0.104.0 · 2026-12-31
- 👥 Duello a due, prima parte: si gioca contro un'altra persona invece che contro la CPU. Per ora solo tra due finestre dello stesso browser (Impostazioni › Duello a due); online arriverà dopo
- Ognuno sceglie il suo deck e vede il campo dal proprio lato; mano e carte coperte dell'avversario restano nascoste
- Se una finestra si chiude o si ricarica l'altra aspetta: rientrando si riprende da dove si era
- ✕ durante il duello a due: ci si arrende. Il duello finito si salva nei replay

## 0.103.0 · 2026-12-30
- VITTORIA / SCONFITTA / PAREGGIO: raggi di luce rifatti, morbidi e più discreti; non sgranano più, nemmeno su PC
- Scritta con i bordi lisci, lettere più distanziate e meno deformate; meno puntini luminosi
- Durante la scena finale sparisce anche la scheda «Negata» a lato
- Finestra di fine duello rifatta: Life Points dei due giocatori a confronto, turno, colore oro o rosso secondo il risultato
- Stesso stile per la fine del replay

## 0.102.0 · 2026-12-30
- Artwork delle carte: aggiunte le 58 versioni coi kanji (stamp art) di Rarity Collection 5, per esempio Infinite Impermanence, Ash Blossom, Maxx "C", Raigeki, Blue-Eyes White Dragon
- Si scelgono con le frecce nella scheda della carta («漢 Kanji (stamp art)») e si vedono ovunque: tavolo, mano, finestre, copertina del deck

## 0.101.0 · 2026-12-30
- I «Terreni sperimentali» si chiamano ora «Terreni epici»
- Nuova scelta «🎲 Casuale»: ogni duello, rivincita o replay esce un terreno diverso dal precedente
- Rifatti sette terreni (Acciaio notte, Ossidiana viola, Giada e ottone, Forgia di brace, Ghiacciaio, Foresta oscura, Vetta Antica): pietre con venature vere, bordi e lastre più dettagliati, nuovi scenari e oggetti sui piedistalli
- Cristalli sfaccettati con luce e fratture all'interno; rocce scolpite con crepe, muschio o neve
- Vetta Antica: colonne scanalate a rocchi, spezzate o intere col capitello, edera, lastricato con l'erba, pietre sospese
- Luce: riflessi veri su acqua, lava, ghiaccio e marmo (Grafica Alta), ombre portate (su PC e tablet), luci colorate vicino ai piedistalli
- Particelle nuove: fiocchi di neve, foglie, petali, bolle, scintille, stelle, fulmini, spore; sopra le carte quasi spariscono
- Marmo e oro: riflessi sul pavimento lucido e ombre
- Anteprime dei terreni rifatte
- Sui telefoni una versione più leggera degli stessi terreni

## 0.100.4 · 2026-12-30
- Duelli Edison: Solemn Judgment e Thunder King Rai-Oh non annullano più le evocazioni eseguite da un effetto: Ultimate Offering, Mausoleum of the Emperor, Urgent Tuning, Gemini Summoner, Cry Havoc!
- Solemn Judgment può ancora annullare l'attivazione di quelle carte e tutte le evocazioni normali e Synchro fatte senza effetti
- I replay salvati prima restano come erano
- Prove dei ruling Edison: da 156 a 167 situazioni

## 0.100.3 · 2026-12-30
- Duelli Edison, Early Trigger: tra gli effetti obbligatori va prima in catena quello che si è innescato prima, anche se è dell'avversario (Soul Exchange sul Sangan avversario per Caius: Sangan anello 1, Caius anello 2). Se si innescano nello stesso momento, prima il giocatore di turno
- I replay salvati prima restano con l'ordine di allora
- Prove dei ruling Edison: da 153 a 156 situazioni

## 0.100.2 · 2026-12-30
- Duelli Edison: con Prohibition la carta dichiarata si può evocare da Cimitero, Deck e bandite; resta senza effetti, non attacca, non cambia posizione e non fa da materiale Fusione o Synchro, ma si può offrire come Tributo
- Duelli Edison: le carte già sul Terreno quando si attiva Prohibition funzionano anche la prima volta che vanno nel Cimitero (per esempio Sangan)
- Duelli Edison: Elemental HERO Prisma non ha più costi, il materiale si manda nel Cimitero alla risoluzione
- Prove dei ruling Edison: da 116 a 134 situazioni, e non falliscono più per una pescata sfortunata
- Solo prove (app non cambiata): altre 19 situazioni su catene, Union, Gemini, Terreni, Earthbound Immortal, effetti di fase e Life Points

## 0.100.1 · 2026-12-30
- CPU in Edison (tutti i livelli): non distrugge più le proprie carte senza un vantaggio vero, come evocare con Geartown; vale per Mystical Space Typhoon, Heavy Storm, Dark Hole, Torrential Tribute, Breaker, Ryko e simili
- CPU in Edison: non distrugge la tua Geartown scoperta, che ti farebbe evocare
- CPU in Edison: Enemy Controller si posiziona coperta e si usa nella tua Battle Phase sul mostro che attacca; nel suo turno solo se poi può batterti un mostro o vincere
- CPU in Edison (Normale e Difficile): una Magia come Heavy Storm che non conviene usare può essere posizionata coperta per bluff

## 0.100.0 · 2026-12-30
- Terreno «Marmo e oro» rifatto da capo: marmo avorio e nero con le venature vere e oro che riflette la luce, al posto della pietra grigia
- Caselle: Zone Mostri in marmo avorio col sole d'oro, Zone Magie e Trappole in marmo nero col rosone, Zone Mostri Extra con la corona d'alloro; nomi delle zone incisi
- Colonne: 12 colonne scanalate con base, fascia d'oro e capitello a foglie, travi col fregio (prima 4 pilastri quadrati)
- Attorno: pavimento a scacchi di marmo con intarsi d'oro e sabbia portata dal vento (prima un lago dorato), gradini, bracieri accesi, anfore, monete, colonne cadute
- Piedistalli: piano di marmo nero col sole e piramide sospesa fra due cerchi d'oro che girano
- Gli altri terreni non cambiano; il colpo finale «Mille Lame» si svolge nel tempio nuovo

## 0.99.6 · 2026-12-30
- Duelli Edison, Future Fusion: non può più mostrare mostri che si evocano per contatto (Gladiator Beast Gyzarus e simili)
- Future Fusion: non si attiva se le Evocazioni Speciali sono bloccate (Vanity's Fiend)
- Prove dei ruling Edison: da 102 a 116 situazioni (Future Fusion, Royal Oppression, Gladiator Beast, Icarus Attack)

## 0.99.5 · 2026-12-30
- Duelli Edison, Necrovalley: annulla solo gli effetti che bersagliano carte nel Cimitero; Goyo Guardian e Red-Eyes Darkness Metal Dragon funzionano (prima venivano annullati)
- Necrovalley annulla anche Fiber Jar, Penguin Knight, Question e Agido, che sono eccezioni
- Prove dei ruling Edison: da 27 a 102 situazioni (Magie Terreno, tempismo, Flip, Damage Step, replay degli attacchi, mostri dei deck più giocati)

## 0.99.4 · 2026-12-30
- Duelli Edison: cinque carte usano l'effetto originale del 2010 invece di quello di oggi
- Twin-Headed Behemoth: ogni copia torna una volta per duello (prima una sola in tutto) e l'effetto è obbligatorio
- Ultimate Tyranno: se è in Attacco all'inizio della Battle Phase attacca per primo e deve attaccare tutti i mostri avversari; con due copie se ne sceglie una
- Swords of Concealing Light: copre solo i mostri presenti all'attivazione; i Segna-Mostro passano in Difesa
- Gilasaurus: l'avversario bersaglia il mostro da evocare dal suo Cimitero
- Cyber Blader con 3 mostri avversari: annulla solo ciò che si attiva o è attivo sul Terreno, quindi non più Sangan o D.D. Survivor
- I replay già salvati si rigiocano con le regole di quando sono stati giocati

## 0.99.3 · 2026-12-30
- Jukebox: la luce dell'arco è un tubo di vetro verde oliva acceso da dentro, più caldo e realistico (cuore ambrato, bordi scuri, riflesso); alone intonato alle candele

## 0.99.2 · 2026-12-30
- Jukebox: la luce verde dell'arco è uniforme e sempre accesa, con un alone leggero, e non scorre più; sui bassi si accende con un lampo molto più tenue

## 0.99.1 · 2026-12-30
- Musica del menu muta entrando nell'app dal telefono (si sentiva solo dopo un duello): corretto l'avvio al primo tocco e il volume che poteva restare a zero per tutto il brano
- Uscendo dall'app e tornando, l'audio fermato dal telefono si riaccende al primo tocco

## 0.99.0 · 2026-12-30
- Jukebox a ritmo di bassi: a ogni colpo di basso della musica del menu la luce verde dell'arco lampeggia e illumina di verde il muro dietro; tra un colpo e l'altro segue il livello dei bassi
- Più il basso è forte, più forte è il lampo. Funziona anche con le musiche aggiunte da te e non dipende dal volume
- Al massimo 3 lampi al secondo, per non dare fastidio agli occhi; con «riduci movimento» del telefono la luce resta ferma

## 0.98.0 · 2026-12-30
- Jukebox per la musica del menu: nel Tempio sta sotto gli ingranaggi delle Impostazioni, ad arco d'ebano e oro, con l'Occhio del Millennio, un papiro lungo e uno spartito scritto a penna. Toccandolo la telecamera si avvicina e si sceglie il brano
- Mentre la musica suona il papiro sale, i rulli girano e una luce verde corre lungo l'arco; in pausa si fermano
- Pannello: brano prima e dopo, pausa, «Casuale», volume. La scelta resta dopo la chiusura dell'app e segue l'account
- «Aggiungi una musica»: si può mettere un file audio proprio. Resta solo su quel dispositivo, non viene caricato online
- Con Clean, con Grafica Bassa e da tastiera il jukebox si apre da Impostazioni → Audio
- In «Casuale» il brano dopo è sempre diverso da quello appena sentito. Nei duelli non cambia niente: resta il lettore del tasto 🔊

## 0.97.0 · 2026-12-30
- Nuovo brano per il menu: «Menu of the Pharaoh»
- Aprendo l'app la musica del menu parte da un brano a caso, poi i brani vanno in fila (prima partiva sempre lo stesso)

## 0.96.0 · 2026-12-30
- Tolta l'opzione «Deck della sfida in 3D»: con Clean la scheda Gioca mostra sempre le due schede dei deck; nel Tempio non cambia niente
- Amici: «Mostra ultimo accesso» è acceso di base. Chi non lo vuole lo spegne dall'ingranaggio degli amici; chi l'aveva già spento resta spento

## 0.95.0 · 2026-12-30
- Tema: due sole modalità, «Il Tempio» e «Clean» (interfaccia semplice). Sotto si vedono solo i colori della modalità scelta: 5 per il Tempio, 6 per Clean (3 scuri e 3 chiari)
- Tornando a Clean si ritrova l'ultimo colore usato. Chi usava già un tema semplice resta com'era
- ⏩ Animazioni veloci: raddoppiano solo carte e combo; terreno, neve, lava, acqua e particelle dell'arena restano a velocità normale (anche nei replay a 1,5x e 2x)
- Tolta l'opzione «Deck come porta-deck 3D»: nella scheda Deck resta l'elenco (nel Tempio, lo scrigno)

## 0.94.0 · 2026-12-30
- Amici: accanto a chi è OFF si legge l'ultimo accesso («5 min fa», «2 h fa», «3 g fa»), se quell'amico ha scelto di mostrarlo
- Ingranaggio di Amici: due interruttori, «Visibile / Nascosto» e «Mostra ultimo accesso» (spento di base, segue l'account). Da nascosto l'orario non si vede mai

## 0.93.0 · 2026-12-30
- Sleeve: ogni deck può avere il suo retro, 16 disegni più il classico. Si sceglie in Deck, aprendo il deck, col tasto «Sleeve» (anche per il deck di prova e quelli di Duelist Lab)
- Tasto «✨ Holo»: riflesso arcobaleno e brillantini che cambiano con l'inclinazione della carta. Si accende deck per deck
- In duello: Deck, Extra Deck, carte coperte, pescate, mano dell'avversario, finestre di scelta e scene del colpo finale; tu e la CPU avete ognuno la sleeve del proprio deck
- Una carta coperta che cambia controllo tiene la sleeve del proprietario
- La scelta segue l'account e resta nei replay nuovi; «Prepara offline» scarica anche le sleeve dei due deck
- (solo prove, 30/12/2026) Riparate le prove nel browser: duelli interi, replay e duello senza rete

## 0.92.0 · 2026-12-30
- CPU Difficile con Sacred Beast: Gustav Max si evoca solo se restano Sacred Beast di Livello 10 per Combined Assault; altrimenti continua fino a Desirae con I:P
- CPU Difficile: Martyr, Uria piccola e gli altri mostri deboli restano in Difesa; con Raviel tiene due Martyr da offrire; Fallen Paradise è l'ultima carta da scartare
- CPU Difficile: Combined Assault si tiene per negare una carta sul terreno (Released compresa); Impermanence per un mostro che attiva un effetto, mai su uno immune
- CPU Difficile: S:P Little Knight non bandisce più due mostri propri e risponde a The Chaotic Phantasmal; Relinquished Anima si evoca solo se può prendere un mostro
- CPU Difficile, mosse nuove: Released con 3 Thunderclap in campo, Combined Assault dal Cimitero, Anima e S:P insieme, Engraver che toglie il mostro più forte, ultimi 1200 danni con Fiendsmith's Lacrima
- CPU Difficile: finita la combo Sacred Beast, se ha pescato Tract o Engraver aggiunge Desirae

## 0.91.0 · 2026-12-29
- Amici: il pulsante 👥 accanto all'account apre un pannellino con chi è ON e chi è OFF, più le richieste da accettare (numero rosso sul pulsante)
- Tutto il resto è nell'ingranaggio del pannello: stato Visibile o Nascosto, il tuo codice, «Invita un amico» con un link, aggiungi con il codice, nome, togli un amico
- Da nascosto gli amici ti vedono sempre OFF, su tutti i tuoi dispositivi; durante un duello risulti ON
- Stesse amicizie di Duelist Lab, con lo stesso account. L'email non viene mai mostrata

## 0.90.0 · 2026-12-28
- CPU Difficile: sa giocare il deck Destiny HERO. Combo da Doom Overlord, Dark City at Midnight, Fusion Destiny, Reinforcement of the Army, Terraforming e Sabatiel, prese dalle mosse dell'utente
- CPU Difficile con Destiny HERO: se va per prima Mask Change si usa nella End Phase (Dark Law), i mostri stanno in Difesa e Dark Angel va sul campo avversario; dal secondo turno la combo punta ad attaccare
- CPU Difficile con Destiny HERO: contro Fuwalos fa pescare 1 o 2 carte e lascia almeno una interruzione; contro Purulia evoca dalla mano una volta sola; se Overlord viene fermata continua con quello che ha
- CPU Difficile contro Destiny HERO: Ash Blossom su Overlord, Fusion Destiny e Dreadnought; non spreca Ghost Ogre, Raviel, Uria e Combined Assault dove non servono; niente Magie con Dark Angel sul proprio campo
- Skyborne Blue Cularsaw è riconosciuta anche nei deck importati da file .ydk (prima era una «Carta coperta»)

## 0.89.0 · 2026-12-28
- Finestra «Accedi» più semplice: solo email e password, senza il testo di spiegazione
- Tolta la creazione di un account dall'app

## 0.88.0 · 2026-12-28
- Primo avvio su un dispositivo nuovo: tema Tempio, terreno sperimentale acceso (Ghiacciaio) con ambiente animato; immagine delle Magie Terreno e scene dei colpi finali spente. Chi usava già l'app tiene le sue impostazioni
- Senza un account collegato, all'apertura compare subito la finestra «Accedi»; «Continua senza account» la chiude. Offline non compare

## 0.87.0 · 2026-12-28
- CPU Difficile, quando va per seconda: ribalta il campo. Prima fa uscire le interruzioni, poi Raviel distrugge i mostri e Fallen Paradise evoca gli attaccanti per chiudere il duello
- CPU Difficile: Tract ed Engraver prima di Released; se Fallen Paradise viene distrutta usa la seconda copia, evoca e pesca 2 carte
- CPU Difficile: a fine turno posiziona le Trappole e le Magie Rapide rimaste in mano, e scarta le interruzioni solo se non ha altro
- CPU Difficile: Desirae e Raviel non si sprecano più; combo interrotta da Ash o Droll: arriva comunque a Desirae
- CPU Difficile: riconosce i pezzi delle combo anche con l'illustrazione alternativa

## 0.86.0 · 2026-12-27
- Tema Tempio, deck aperto: dietro al pannello uno sfondo sfumato di un solo colore al posto della carta ingrandita che tremava; lo stesso in Carte, Combo e Ordina
- La telecamera non si tuffa più nel mazzo; con lo sfondo sfumato la stanza 3D si ferma e la scheda video riposa

## 0.85.0 · 2026-12-27
- Mind Scan e le altre carte che chiedono un nome: trovano anche le carte appena uscite (prima si cercava solo nel database principale)
- Il nome si può scrivere in italiano o in inglese, con le parole anche staccate; i risultati passano da 30 a 100
- Modalità Sperimentale: stessa ricerca a parole staccate e coi nomi ufficiali

## 0.84.0 · 2026-12-26
- Tema Tempio, scrigno: i deck stanno in piedi, con la carta di copertina rivolta verso di te, tra due fermalibri d'oro
- Aprendo il coperchio sale dalla cassa una gradinata d'ebano e velluto: un gradino per ogni riga di deck, col nome sull'alzata
- Telecamera di fronte invece che dall'alto; il sole d'oro sul muro si sposta e non disturba più i pulsanti

## 0.83.0 · 2026-12-26
- Tolti gli ologrammi dei mostri e il loro interruttore nelle Impostazioni: sul tavolo solo le carte, come già di base
- Sito più leggero di circa 350 MB (da circa 940 a circa 590): le illustrazioni a parte non ci sono più, si ritagliano dalla carta intera (deck in Gioca, colpi finali)
- Duello più leggero: via le luci e le figure invisibili che ogni mostro si portava dietro
- Deck per l'uso offline più veloci da scaricare: un'immagine per carta invece di due

## 0.82.0 · 2026-12-26
- Tema Tempio, scrigno rifatto: cofano d'ebano con oro solo su spigoli, filetti e segni, bordo con tasselli di lapislazzuli e angolari d'oro; dentro velluto imbottito blu notte (verde nei colori verdi), tolte le monete
- Scrigno aperto in penombra: luce di candela che segue quello che si guarda, niente più riflessi abbaglianti
- Deck nello scrigno più grandi e distanziati: 3 per riga sul telefono, 5 sul PC; targhetta d'ebano con le lettere d'oro
- Tema Tempio, Replay: prima la telecamera arriva davanti al papiro, poco dopo compare l'elenco

## 0.81.0 · 2026-12-26
- Tema Tempio, Deck: aprendo lo scrigno si vedono subito i deck dentro, mentre il coperchio si alza la telecamera sale e guarda la cassa dall'alto
- I deck sono mazzetti di carte in 3D con in cima la carta di copertina, ognuno in uno scomparto d'oro con la targhetta del nome; toccandone uno la telecamera ci scende sopra
- Interno dello scrigno rifatto: fondo di smalto a stelle d'oro, geroglifici sulle pareti, pietre e scarabei sul bordo, scarabeo alato dentro il coperchio, monete d'oro nello spazio libero
- Tema Tempio, Gioca: il tasto per invertire i deck è un cartiglio d'oro con la scritta «Inverti»

## 0.80.1 · 2026-12-26
- Tema Tempio, Replay: le partite sono un elenco a righe scritto sul papiro (deck, data, turno, esito, LP) invece che carte appese; toccando una riga si rivede, con 📝 si apre il log

## 0.80.0 · 2026-12-26
- Tema Tempio: i deck stanno nello scrigno (si tocca e si apre sull'elenco, con Modern ed Edison) e i replay sono appesi alla bacheca di papiro, uno per carta: copertina del tuo deck, esito, data e avversario; toccandone uno si rivede o si apre il log
- Temi: il predefinito è Tempio, con le sue 5 combinazioni di colori; restano i 6 semplici (Ossidiana, Grafite, Nero OLED, Perla, Sabbia, Menta). Tolti Arena, Millennium, Eroi, Signer, Barian, Pendulum, Cyberse, Torneo, Reattore, Tesseract, Forgia e Piedistalli: chi ne usava uno passa a Tempio

## 0.79.0 · 2026-12-26
- Account: si salvano anche le combo caricate e le situazioni della Modalità Sperimentale e di Test mani
- Account: chiudendo o cambiando app le ultime modifiche partono subito, senza aspettare 3 secondi; se il salvataggio non riesce riprova da solo
- Account: i deck di Duelist Lab si rileggono da soli all'avvio e quando riapri l'app (sola lettura, al massimo ogni 5 minuti)
- Account: la scheda dice che il salvataggio è automatico; il tasto ora si chiama «Controlla adesso»

## 0.78.0 · 2026-12-26
- Duello che si fermava: se una finestra di scelta si apriva mentre la precedente si stava ancora chiudendo, spariva dopo un attimo e non si poteva più rispondere. Ora resta aperta
- Duello che si fermava: la CPU aspetta il calcolo in parallelo al massimo 20 secondi (prima all'infinito, se il telefono lo chiudeva), poi decide con le regole semplici; un errore in un calcolo della CPU, in un'immagine o in un'animazione non blocca più la partita
- Guardiano: una scelta tua che non si vede si riapre dopo 2 secondi; una CPU ferma da 45 secondi riparte
- Impostazioni: «Immagini al secondo (FPS)» con Auto, 30, 60, 120, MAX e interruttore «Mostra gli FPS» (numero in alto a destra)

## 0.77.2 · 2026-12-26
- Log e Cronologia: quando una carta agisce mentre si risolve l'effetto di un'altra, la mossa è scritta a nome suo («Perfect Toon World bandisce Funny Dark Rabbit», non più «Evil Box bandisce…») e c'è la riga del mostro che torna sul campo
- Log: carte messe sul campo a faccia in su da un effetto («Funny Dark Rabbit mette sul campo Perfect Toon World dal Deck»), materiali delle Fusioni rimessi nel Deck o banditi scritti come materiali, danno dell'ultimo attacco e vittoria (prima il log si fermava un attimo prima)
- Nomi ufficiali delle carte in tutto il gioco, non solo nella sezione Combo
- Combo: le nuove righe entrano nello schema; la mossa di un'altra carta ha la freccia tratteggiata con il suo nome; la pescata di inizio turno non conta come passo; frecce al posto giusto anche appena aperto lo schema

## 0.77.1 · 2026-12-26
- Combo: riconosce anche i nomi ufficiali delle carte che nel motore hanno ancora il nome provvisorio (113 carte: per esempio «Perfect Toon World» non diventa più «Toon World», e «Comic Cat» è mostrata come «Animimicat»)

## 0.77.0 · 2026-12-26
- Combo: disegno rifatto come un vero schema a blocchi. Carte grandi, frecce che collegano ogni passo al successivo (anche quando si va a capo) e, dentro il passo, materiali → carta → risultati, con scritto sulla freccia cosa succede
- Mano di partenza e campo finale fanno parte dello schema; i titoli degli appunti dividono la combo in parti
- Appunti letti meglio: risultato e materiali non si scambiano più nelle evocazioni dall'Extra Deck, ogni carta ha il suo verbo («aggiunge X e scarta Y»), titolo e carta iniziale non contano come passi, sotto ogni passo c'è la frase originale, «coperta» vale solo per la carta vicina

## 0.76.0 · 2026-12-26
- Nuova sezione Deck › «🧩 Combo»: da un file .txt (il log di un duello, o appunti con un passo per riga) nasce uno schema a blocchi: mano di partenza, ogni passo con costi, materiali e risultati, campo finale
- In fondo allo schema le interruzioni: quante sono e di che tipo (omni-negate, negate di mostro, negate Magia/Trappola, bandisce, distrugge, blocco…), lette dal testo delle carte in campo, coperte, in mano e nel Cimitero. Con «conta / non conta» si correggono
- Replay › 📝: tasto «🧩 Schema della combo», senza passare dal file
- Se il log ha più turni si sceglie quale mostrare; le combo si rinominano, si modificano e si eliminano (massimo 30, salvate solo su questo dispositivo)
- Temi chiari: fuori dal duello ora si leggono il testo delle carte, i riquadri di testo, gli avvisi e i tasti blu

## 0.75.0 · 2026-12-25
- Modalità Sperimentale: interruttore «🎲 Completa la mano a caso», separato per te e per l'avversario. Acceso (di base): le carte scelte + altre a caso dal Deck fino a 5; spento: in mano solo quelle scelte
- Sotto l'interruttore c'è scritto quante carte avrai in mano; la scelta si salva con la situazione e nei replay

## 0.74.0 · 2026-12-25
- Copertina dei deck: se per quella carta hai scelto l'extended art, ora si vede anche da fuori (parete dei deck del Tempio, elenco e porta-deck 3D, deck aperto, schermata Gioca, scelta del deck)
- Nei riquadri piccoli si inquadra il disegno della carta, senza nome e testo
- Cambiando artwork la copertina si aggiorna subito, senza ricaricare

## 0.73.0 · 2026-12-25
- Nuovo pulsante «📊 Analisi» dentro ogni deck: probabilità della mano iniziale (mano giocabile, starter, hand trap, board breaker, brick), con 5 o 6 carte; in Edison sempre 6
- Ruolo di ogni carta del Main Deck (starter, extender, hand trap, interruzione, board breaker, brick, altro): proposto leggendo il testo, si corregge a mano e resta salvato per quel deck
- Composizione: mostri, magie e trappole, Livelli, Attributi, Tipi, Extra Deck

## 0.72.0 · 2026-12-25
- VITTORIA e SCONFITTA rifatte e attaccate all'azzeramento dei Life Points, su tutti i campi: il conto precipita a 0, lo 0 si crepa ed esplode, le schegge si ricompongono nella parola
- Vittoria in metallo dorato con raggi e braci; Sconfitta in metallo rosso che si spacca e crolla; nuova scritta PAREGGIO se i Life Points vanno a zero a tutti e due
- Nelle scene dei colpi finali la scritta arriva dentro la scena, sul campo distrutto; se la salti, conto e scritta si vedono sul campo normale
- Se l'avversario può ancora rispondere al colpo, la scena non mostra più i Life Points a zero in anticipo

## 0.71.0 · 2026-12-25
- Scene dei colpi finali: l'attacco che azzera i Life Points diventa una scena a tutto schermo che distrugge il campo. Quattro scene, ognuna solo sul suo terreno sperimentale: Forgia di brace, Ghiacciaio, Marmo e oro, Ossidiana viola. Sugli altri campi resta il finale di prima
- Nella scena ci sono l'illustrazione e la carta di chi attacca, le carte vere sul campo e i Life Points rimasti; vale anche quando vince l'avversario
- Un tocco, un clic o un tasto salta la scena
- Impostazioni > Terreni sperimentali: interruttore «Scene dei colpi finali» (acceso di base)
- Se il dispositivo rallenta la scena abbassa da sola la risoluzione; se non riesce a partire si vede il finale normale. Niente scena con le animazioni Veloci o mentre si registra il video del replay

## 0.70.0 · 2026-12-25
- Extended art: aggiunte 19 carte che mancavano (es. Blue-Eyes Toon Dragon, Toon Dark Magician Girl, Borrelend Dragon, Chaos Angel, Supreme King Z-ARC); 6 di queste sono per ora solo in giapponese

## 0.69.0 · 2026-12-25
- Deck aperto: le carte si spostano trascinandole, senza passare da «Modifica» (telefono: tieni premuto e trascina; PC: clicca e trascina, Esc annulla)
- Si passa tra Main e Side, e tra Extra e Side per i mostri dell'Extra Deck: le sezioni non adatte si spengono
- Mentre trascini, in basso compare una barra con le sezioni: ci lasci la carta senza scorrere tutto il deck
- Tenendo premuta una carta senza spostarla resta il − per toglierla

## 0.68.0 · 2026-12-24
- Zona Magie e Trappole (e Terreno): tolta la cornice colorata fissa, per entrambi i giocatori; una carta si illumina d'oro solo se ha un effetto attivabile

## 0.67.0 · 2026-12-23
- Regole dei colori uguali e leggibili su tutti i campi: bordino scuro attorno a ogni segnale (oro, azzurro, rosso, bianco, verde, rosa)
- Giada, Ghiacciaio, Marmo e oro, Foresta e Vetta: bordi delle caselle e luci del piano più spenti, così non coprono i segnali
- Zona libera da scegliere: il contorno verde pulsa, quello fermo resta solo la cornice delle Magie

## 0.66.0 · 2026-12-23
- Materiali per le evocazioni dall'Extra Deck (e bersagli multipli): le carte già scelte sul campo hanno contorno bianco e spunta ✓, quelle ancora selezionabili restano rosse; in basso il conto delle scelte
- Quando una carta torna nel Deck e il Deck viene mescolato, si vede il mazzo che si mescola (per entrambi i giocatori)
- Musica: ogni duello parte con un brano a caso tra tutti e nessuno si ripete finché non sono passati tutti; il genere si sceglie dal tasto 🔊 e vale per quel duello
- Scheda di un mostro Xyz: le miniature dei materiali non si allargano più sopra la carta; più grandi e in griglia

## 0.65.1 · 2026-12-23
- Mostri messi nella Zona Magie e Trappole (es. gli Angelechy): cornice verde come le Magie, non più gialla. Il giallo resta solo per gli effetti attivabili

## 0.65.0 · 2026-12-23
- Il gatto della stanza Gioca è rifatto in 3D più realistico: pelo vero a strati, muso scolpito, orecchie cave, baffi, occhi a sfera con palpebre, muscoli e zampe con le dita, ombra sotto il corpo

## 0.64.0 · 2026-12-23
- Extended art prese da Master Duel (18 carte, es. Super Polymerization e The Chaotic Phantasmal Sacred Beasts): ora con nome, attributo, stelle, effetto e ATK/DEF, ricalcati dalla carta normale

## 0.63.0 · 2026-12-23
- PC, deck aperto e scheda Carte: riquadro più largo e fino a 12 carte per riga
- PC, clic fuori dal riquadro = tasto indietro: deck, Carte, Ordina, Replay e Impostazioni
- PC, Impostazioni (tema Tempio): riquadro centrato con spazio ai lati
- Stanza delle Impostazioni: tolte le ragnatele

## 0.62.0 · 2026-12-23
- Mind Scan: la carta dichiarata appare in grande, viene congelata dal raggio di Mind Scan e resta grigia
- Mind Scan: riquadro «❄ Negata» a lato del campo e carta piccola su Mind Scan finché la negazione dura (toccali per leggere la carta)
- Le copie della carta dichiarata diventano grigie sul campo e, col fiocco di ghiaccio, nelle mani e nel Cimitero; scheda con «Effetti negati da Mind Scan»
- Registro del duello: riga «Mind Scan nega gli effetti di …»

## 0.61.1 · 2026-12-22
- Impostazioni, terreni sperimentali: miniature rifatte coi bordi nuovi

## 0.61.0 · 2026-12-22
- Tempio: geroglifici veri (falco, scarabeo, ankh, Anubi, Thot…) scavati nella pietra di colonne, pareti, tavolo e altare
- Tempio, Replay: scrigno rifatto con cornici, colonnine, scarabeo alato, occhio di Horus in rilievo 3D, cobra e sole a raggi
- Tempio, Deck: papiro dipinto con divinità, colonne di geroglifici, bordi colorati, pieghe e rotoli coi pomelli d'oro
- Tempio, Gioca: stele con l'occhio di Horus in oro e smalto e due cobra sopra l'altare
- Terreni sperimentali: bordi rifatti in tutti e 8, con un fregio diverso per tema, cordoni di perle, staffe con gemma e angoli 3D
- Terreni sperimentali: fasce scolpite ai lati e al centro del campo, caselle con cornice lavorata, lastricato con crepe

## 0.60.0 · 2026-12-22
- Tempio, stanza Gioca: un gatto nero con gli occhi gialli gira nel buio; si ferma, si siede, ti guarda, si lecca la zampa e riparte
- Tempio: fiamme di candele e bracieri nuove, che si piegano e guizzano; la cera s'illumina da dentro
- Tempio, bacheca dei deck su PC: miniature molto più grandi
- Musica del menu: a fine brano sfuma, 10 secondi di silenzio e riparte in dissolvenza
- Terreno Foresta oscura: tolte le foglioline incise sulle caselle

## 0.59.0 · 2026-12-22
- Contorno giallo delle carte con effetto attivabile un po' più luminoso, in mano e sul campo (con un alone morbido)
- PC: turno e fasi sempre al centro sotto il campo, anche coi terreni sperimentali; sulle finestre piccole i Life Points non le coprono
- PC: sulle finestre basse la mano non copre più i tasti a destra (✕, 🕒)
- Musica: ogni duello parte con una canzone a caso, diversa da quella di prima
- Musica: dissolvenze di 3 secondi tra menu e duello, in uscita e in entrata
- Scelta dei deck: Modern prima di Edison

## 0.58.0 · 2026-12-22
Le prime canzoni
- 16 canzoni create con Suno: 10 Metal, 2 Classical, 3 Electronic nei duelli e 1 nel menu
- Il titolo mostrato è quello della canzone, senza prefisso e genere (duel_metal_Iron_Clash.mp3 → «Iron Clash»)
- Impostazioni → Audio: riga «Musica creata con Suno»

## 0.57.1 · 2026-12-22
- Musica nei duelli: nuovo genere Electronic (file duel_electronic_1.mp3); tasti dei generi su due colonne

## 0.57.0 · 2026-12-22
Musica nel duello: genere, brano precedente e successivo
- Tasto 🔊: scelta Tutte / Metal / Classical, tasti ⏮ ⏭ e titolo della canzone; la scelta del genere è anche in Impostazioni → Audio
- Il genere si legge dal nome del file (duel_metal_1.mp3, duel_classical_1.mp3); generi nuovi compaiono da soli
- Se la canzone che suona è già del genere scelto continua, altrimenti sfuma e ne parte un'altra

## 0.56.0 · 2026-12-22
Correzioni alla CPU Difficile dal duello commentato (docs/cpu-istruzioni.md, ultima sezione)
- Scarti nelle combo: mai l'unica copia di un pezzo che serve ancora (es. Raviel con Released)
- Nuova combo Raviel/Hamon + Engraver + Lacrima: Released scarta Lacrima e Tract, si chiude anche con Desirae e Sequence
- Ramo Engraver: le zone sotto I:P restano libere, così la parte Fiendsmith arriva fino in fondo
- Nuove partenze: Released da sola (primo turno) e Tract da solo; dopo un'interruzione la CPU continua con quello che resta
- Uria prende sempre Combined Assault e va al Cimitero; Requiem prima di Sequence; chiusura con W:P e I:P invece di A Bao A Qu
- Turno dell'avversario: Combined Assault evoca il Sacred Beast che manca, poi Uria e The Chaotic Phantasmal; Raviel non si usa se Perfectron è pronto; Perfectron anche con W:P + I:P
- Ash sulla Magia Terreno/Continua che cerca dal Deck; A Bao A Qu distrugge la carta che sta attivando l'effetto

## 0.55.3 · 2026-12-22
- Impostazioni: la musica del menu sta nella sezione «Audio», insieme a musica nei duelli ed effetti sonori

## 0.55.2 · 2026-12-22
- Tema Tempio: teschi rifatti in tutte le stanze con un cranio umano vero (modello CC0 di Vladimir Petkovic) e pelle d'osso antico nuova: pori, macchie, crepe, suture, denti e orbite scure; ogni teschio ha macchie diverse. Stessa pelle per le ossa delle Impostazioni

## 0.55.1 · 2026-12-22
- Tema Tempio, scheda Gioca su PC e tablet in orizzontale: tavolo, deck e occhio al centro dello schermo; sotto, una scheda bassa e larga con tutte le scelte e «Inizia il duello» al centro
- La scena misura titolo e pannello e si inquadra da sola nello spazio libero, a ogni grandezza di finestra; telefono in orizzontale e tablet in piedi: l'occhio non finisce più sotto il titolo o fuori dal bordo

## 0.55.0 · 2026-12-22
- Duello: tasto ⏳ in alto a destra con gli effetti ancora attivi (lingering): chi li ha usati, in quale turno, fino a quale turno durano, su quali carte; un numerino dice quanti sono
- L'elenco arriva dal motore: un effetto finito o tolto sparisce da solo; le carte nascoste non vengono mai rivelate

## 0.54.0 · 2026-12-22
- CPU Difficile, istruzioni del 22/12/2026: Purulia e poi Fuwalos nella Draw Phase dell'avversario; Martyr e Thunderclap tornano in mano dal Cimitero nella End Phase
- CPU Difficile: due combo Sacred Beast contro Fuwalos (partenza Hamon o Raviel); se Fuwalos arriva a combo iniziata la CPU cambia combo dallo stesso punto
- CPU Difficile: Phara mostra Released prima di attivarla; da seconda ruba un mostro e lo usa per S:P; con Evenly Matched la attiva a fine Battle Phase e fa la combo in Main Phase 2
- CPU Difficile, dal secondo turno: Engraver dal Cimitero, Sequence → The Chaotic Phantasmal, Released dal Cimitero, Thunderclap e Paradise, Raviel che distrugge i mostri (se il loro testo non dà vantaggi)
- CPU Difficile, nel turno avversario: Raviel offre Martyr ed Evocatore, Combined Assault dal Cimitero evoca The Chaotic Phantasmal, che nega fino a 3 volte
- CPU Difficile: non spreca più Chaotic, Rocket, Desirae e i Sacred Beast come materiali Link, tributi o costo di Fallen Paradise e Raviel
- Corretto: se lo stesso mostro attivava un effetto due volte nello stesso turno, la CPU rispondeva solo alla prima

## 0.53.0 · 2026-12-22
- Duello, schermo in verticale: i tasti (zoom, ⏩, audio, cronologia, ✕) stanno in fila in alto accanto ai Life Points della CPU e non coprono più il Cimitero e le altre zone
- Duello, schermo in verticale: i tuoi Life Points stanno accanto a turno e fasi, non più sopra il campo
- Scritte, tasti, simboli e carte della mano della CPU si adattano al dispositivo (dal telefono piccolo al tablet), nella home e nel duello
- Tema Tempio, Gioca: sugli schermi bassi la scena si inquadra da sola perché il tavolo resti sopra il pannello
- Impostazioni: restano salvate anche con la memoria del dispositivo piena (si toglie prima il replay più vecchio) e l'app chiede al browser di non cancellare i dati
- Modalità Sperimentale: il nome del giocatore non è più coperto dal tasto dei Life Points
- Tolti i suoni di cambio schermata e la loro sezione nelle Impostazioni
- (documenti) `docs/cpu-istruzioni.md`: aggiornamento del 22/12/2026 annotato, non ancora applicato, con i dubbi 12-19

## 0.52.0 · 2026-12-22
- Impostazioni: nuova sezione «Musica menu» con interruttore e volume; suona il file `music/menu.mp3` (o altri che cominciano per «menu»), sfuma quando inizia il duello e riprende al ritorno
- Impostazioni: nuova sezione «Suono cambio schermata» con 10 suoni da ascoltare e scegliere (più «Nessuno»), con effetto da sinistra a destra secondo la direzione

## 0.51.0 · 2026-12-22
- Tema Tempio: teschi realistici in tutte le stanze (orbite, naso, zigomi, denti e mandibola scolpiti, crepe e macchie dell'osso)
- Tema Tempio, Impostazioni: ingranaggi di metallo consumato che riflette le candele, con bordi rialzati, mozzi e bulloni
- Tema Tempio, Impostazioni: stanza più ricca: nicchia di pietra con fregio di geroglifici, vasi canopi, ossa, lanterne appese a catene, ragnatele, papiri, monete, macerie e ombre a terra

## 0.50.1 · 2026-12-22
- Tema Tempio, Gioca: col telefono in verticale la scena del duello è più vicina, il tavolo riempie la larghezza dello schermo

## 0.50.0 · 2026-12-22
- Tema Tempio, Gioca: la visuale resta centrata e ondeggia appena da sola; il dito e il mouse non la spostano più
- Tema Tempio: sala più scura e macabra, con candele accese, teschi e colonne egizie nuove (fusto a fascio di papiri, geroglifici luminosi, capitello a loto)
- Tema Tempio, Gioca: campo sul tavolo ridisegnato con tutte le zone in verticale, più Terreno, Extra Deck, Deck, Cimitero e Zone Mostri Extra
- Tema Tempio, Impostazioni: prima si vedono gli ingranaggi al centro; toccandoli le impostazioni si aprono a tutto schermo, «← Chiudi» o il gesto indietro riportano agli ingranaggi
- Terreni sperimentali: nuovo campo Foresta oscura (alberi neri, lucciole, funghi luminosi, raggi di luna, occhi nel buio)
- Terreni sperimentali: cascate più lente e solo in Acciaio notte e Giada; tolte da Forgia di brace, Ghiacciaio e Marmo e oro (qui ora ci sono piramidi d'oro)

## 0.49.0 · 2026-12-22
- Tema Tempio, Deck: le bacheche sono fogli di papiro srotolati (fibre, bordi sfrangiati, disegni egizi sbiaditi, aste d'oro) lunghi quanto l'elenco dei deck
- Tema Tempio, Deck: deck più piccoli, 4 per riga sul telefono in verticale invece di 3; nomi scritti a inchiostro, più piccoli se una parola è lunga

## 0.48.0 · 2026-12-22
- Tema Tempio, Deck: corretti su iPhone (Safari) i deck sovrapposti che non si aprivano: le righe della griglia avevano altezza zero
- Tema Tempio, Deck: due bacheche separate, Modern (quella iniziale) ed Edison; passando dall'una all'altra la telecamera fa un passo indietro, si sposta di lato e si riavvicina
- Tema Tempio, Replay: scrigno sempre centrato (prima l'inquadratura restava spostata verso il punto toccato) e apertura senza le carte che uscivano

## 0.47.0 · 2026-12-22
- Tema Tempio, Replay: scrigno d'oro con l'occhio del Millennio; toccandolo il coperchio si alza, escono luce e carte e l'elenco dei replay occupa tutto lo schermo; «← Chiudi» o il gesto indietro lo richiudono
- Tema Tempio, Deck: i deck sono carte appese al muro 3D (carta di copertina e nome piccolo) che scorrono col dito; toccandone una ci si tuffa dentro il deck, tornando indietro lo zoom si riallontana e si ritrova lo stesso punto dell'elenco
- Gesto indietro in un file solo (js/indietro.js), usato da Deck e Replay

## 0.46.0 · 2026-12-22
- Tema Tempio: sul tavolo ci sono i due deck che si sfidano, come porta-deck 3D con copertina, nome e «VS» al centro; il tasto ⇄ li fa girare l'uno attorno all'altro e toccandone uno si cambia deck
- Tema Tempio, correzioni: tolti i puntini colorati attorno ai bagliori su iPhone; la freccina nelle righe dei deck compare anche con «Deck della sfida in 3D» acceso

## 0.45.0 · 2026-12-22
- Nuovo tema «Tempio»: una sala con 4 porte di pietra e 4 stanze (tavolo del duello, parete dei deck, specchio dei replay, banco con gli ingranaggi); cambiando scheda si cammina da una stanza all'altra, con la porta che si alza
- 5 combinazioni di colori del Tempio: Oro e nero, Nero oro e smeraldo, Verde scuro e oro, Sabbia d'oro, Fuoco verde
- Col tema Tempio anche i menu cambiano: stanza libera in alto, pannello compatto a righe (si tocca una riga per cambiare valore), barra con icone a linea; al computer e in orizzontale il pannello sta a destra

## 0.44.0 · 2026-12-22
- Telefono in orizzontale: duello ridisegnato per lo schermo basso; campo tutto visibile al centro, a sinistra Life Points e fasi, a destra strumenti e tasti, mano avversaria che sporge dal bordo alto, spazio per la tacca
- Numeri sul campo: un solo valore per mostro, ATK se è in Attacco e DEF se è in Difesa; verde se è aumentato, rosso se è diminuito rispetto alla carta stampata
- Tocco su una carta del campo: si apre la carta intera in grande con ATK e DEF attuali (verde/rosso anche sulla carta), le azioni sotto e il tasto «Mostra originale» per rivederla com'è stampata; dalla mano si apre con «Dettagli»

## 0.43.0 · 2026-12-22
- Tolto il terreno sperimentale «Libro Toon» (chi lo aveva scelto passa ad Acciaio notte)
- Vetta Antica: tolta anche la freccia nel cerchio al centro

## 0.42.0 · 2026-12-22
- Impostazioni, Tema: menu che «esplode»; chiuso si vede solo il tema in uso, toccandolo tutti i temi schizzano fuori dal pulsante con uno scoppio di scintille, e un altro tocco li richiude (con «Riduci movimento» si apre senza animazione)

## 0.41.0 · 2026-12-22
- Terreni sperimentali: interruttore «Immagine delle Magie Terreno» (acceso di base); spento, una Magia Terreno attiva non copre più il campo con la sua immagine. Col tavolo normale non cambia niente

## 0.40.1 · 2026-12-22
- Vetta Antica: tolte le frecce (punte di lancia) dalle zone; resta solo quella nel cerchio al centro

## 0.40.0 · 2026-12-22
- Terreni sperimentali: nuovo terreno «Vetta Antica», rovine in cima a una montagna sopra le nuvole (colonne spezzate, pilastri, lastricato color sabbia, gradinata, nuvole e foschia che si muovono)
- Cronologia del duello (🕒): di nuovo un elenco unico, tutto insieme; blu = le tue mosse, rosso = quelle dell'avversario

## 0.39.0 · 2026-12-22
- Cronologia del duello (🕒) a due colonne: le tue mosse a destra in blu, quelle dell'avversario a sinistra in rosso, col nome quando cambia chi agisce; gli effetti attivati stanno in un riquadro pieno con scritto «Effetto attivato · Catena N»; i risultati di un effetto hanno il colore di chi lo ha attivato
- Catena sul campo (in alto a sinistra): riquadri blu per i tuoi effetti, rossi per quelli dell'avversario

## 0.38.0 · 2026-12-22
- Forgia di brace: caselle lisce, senza spaccature; al centro una fiamma incisa
- Ghiacciaio: pilastri di ghiaccio attorno al campo (alti dietro e agli angoli, bassi davanti) al posto di quelli di pietra
- Ossidiana viola: nebbiolina viola che si muove attorno al campo; sopra le carte resta appena un velo
- Libro Toon: meno colori (rosso, verde e crema) e più dettagli: scatole regalo sulla riva e che galleggiano nel fossato, bastoni di caramella a strisce

## 0.37.0 · 2026-12-22
- Terreni sperimentali: nuovo campo «Libro Toon», in stile cartone animato: un libro pop-up in un prato, con contorni neri, colori piatti e ombre a gradini; zone con stella, saetta, lapide e vortice; attorno fossato, cascate, alberi, funghi, nuvole, stelline e bolle, più una stella e una bomba con gli occhi che saltellano. Con «Ambiente animato» spento o Grafica Bassa restano libro, prato e fossato fermi

## 0.36.0 · 2026-12-22
- Impostazioni → «Terreni sperimentali» (spento di base): acceso, si sceglie il campo del duello tra 6 terreni di pietra in rilievo con anteprima: Acciaio notte, Ossidiana viola, Giada e ottone, Forgia di brace, Ghiacciaio, Marmo e oro. Vale dal duello (o replay) successivo
- Ogni terreno ha un ambiente animato attorno: cascate e laghi di acqua, lava o sabbia d'oro, crateri che eruttano, vortice con rocce sospese, neve e aurora; l'interruttore «Ambiente animato» lo toglie, e con Grafica Bassa si spegne da solo
- Coi terreni sperimentali le colonne sono un po' più vicine (lastre più larghe) e le fasi hanno uno sfondo scuro; con l'interruttore spento non cambia niente e `js/terreni.js` non viene eseguito

## 0.35.1 · 2026-12-21
- Tema Piedistalli: sul telefono in verticale l'oggetto della scheda sta a metà schermo (prima in alto, dietro i deck); il volo da un oggetto all'altro ora si allontana verso l'alto (si vede tutta la stanza), gira e poi scende veloce sull'oggetto scelto

## 0.35.0 · 2026-12-21
- Deck sul telefono: gesto «indietro». Con un deck aperto, trascinando il dito dal bordo sinistro verso destra la pagina segue il dito; lasciando dopo 90 px (o con uno scatto veloce) si torna all'elenco dei deck, altrimenti la pagina torna al suo posto

## 0.34.2 · 2026-12-21
- Duello sul telefono: carte nella mano dell'avversario grandi il doppio (da 26 a 50 px di larghezza; 62 px quando se ne vede il fronte); con tante carte il ventaglio si stringe per non toccare i pulsanti

## 0.34.1 · 2026-12-21
- Impostazioni: i temi sono in fondo, dopo tutte le altre impostazioni (prima erano in cima)

## 0.34.0 · 2026-12-21
- Scheda Gioca: tasto ⇄ per scambiare i deck rifatto in vetro coi colori del tema (prima era un tondo arancione), con bagliore che pulsa col colore dello sfondo
- Deck della sfida in 3D: trascinando col dito (o col mouse) il porta-deck gira (fino a ±70° di lato, ±25° in su e in giù) e lasciando torna al suo posto con un piccolo rimbalzo; un tocco senza trascinare apre ancora l'elenco dei deck

## 0.33.0 · 2026-12-21
- Tema Piedistalli: 6 colori della stanza, tendenti allo scuro (Notte, Abisso, Brace, Smeraldo, Ametista, Carbone); si scelgono in Impostazioni sotto i temi (la riga si vede solo con Piedistalli); anche i menu prendono le tinte del colore scelto. Predefinito: Notte (come prima)

## 0.32.0 · 2026-12-21
- Impostazioni → Aspetto: cursore «Sfocatura dello sfondo» (da spenta a 12 px) per lo sfondo della home dietro i pannelli; predefinito spenta
- Impostazioni → Aspetto: interruttore «Deck della sfida in 3D»: nella scheda Gioca i due deck diventano porta-deck 3D girati verso il centro; predefinito spento (restano le due schede)

## 0.31.2 · 2026-12-21
- CPU Difficile, combo Sacred Beast + Fiendsmith corrette (PDF aggiornato): ramo Engraver con Engraver che torna dal GY (Lurrie nel Deck) e Sequence da Lacrima + Engraver; ramo Tract nuovo (Requiem all'inizio, I:P sotto Requiem, Sequence da Lacrima + Martyr, campo finale con W:P)

## 0.31.1 · 2026-12-21
- Tema Piedistalli: col telefono in orizzontale l'oggetto ora sta al centro (prima finiva tagliato a sinistra, dietro i pannelli)

## 0.31.0 · 2026-12-21
- Tema Piedistalli (Nuclei 3D): 4 oggetti in cerchio, uno per scheda (Gioca spade, Deck mazzo, Replay bobina, Impostazioni ingranaggi); cambiando scheda la telecamera vola all'oggetto, toccando un oggetto si apre la sua scheda; sul computer l'oggetto sta a sinistra del pannello

## 0.30.0 · 2026-12-21
- Temi: 3 nuovi temi «Nuclei 3D» (Reattore, Tesseract, Forgia), ognuno col suo nucleo e luce RTX (pavimento a specchio, bagliore, vetro che rifrange); RTX con Grafica Alta, in Auto si spegne da sola se il telefono fatica
- Tema predefinito: Perla (chiaro, fermo) per chi non ha mai scelto un tema; chi l'ha scelto lo tiene

## 0.29.9 · 2026-12-21
- CPU Difficile: regole generali (Uria spacca Continue/Terreno scoperte, Ghost Ogre sulla carta di Opening to e4, nessun effetto o evocazione che farebbe perdere per danni come con Destrier, mostri deboli in Difesa)
- CPU Difficile: combo Sacred Beast + Fiendsmith coi rami Tract ed Engraver (Hamon prende Thunderclap, Gustav nella Zona Extra Mostro)
- CPU Difficile: interruzioni nel turno avversario (Desirae nega 2 carte avversarie, Assalto combinato, I:P → S:P, W:P → Perfectron, S:P bandisce), mai sulle proprie carte né su Magie attivate dalla mano
- (documenti) `docs/cpu-istruzioni.md`: risposta 9, differenze rispetto al PDF

## 0.29.8 · 2026-12-21
- Menu: CPU solo «Ferma» o «Difficile» (tolte Facile e Normale; chi le aveva scelte passa a Difficile)
- (documenti) `docs/cpu-istruzioni.md`: risposte 6–11 e regola dei danni completata

## 0.29.7 · 2026-12-21
- Replay: tasto «📝 Log» accanto a ogni replay, genera il log completo del duello in testo (Copia / Scarica .txt), con tutte le carte visibili, la situazione a ogni Main Phase e i deck usati
- (documenti) Nuovo `docs/cpu-istruzioni.md`: istruzioni per la CPU annotate, non ancora applicate

## 0.29.6 · 2026-12-21
- Scheda carta: giallo solo sugli effetti usati che non si possono più riattivare nel turno (soft per copia, hard per nome)

## 0.29.5 · 2026-12-21
- Deck builder: '✎ Modifica' per spostare le carte trascinandole (tieni premuto dal telefono, trascina col mouse)

## 0.29.4 · 2026-12-21
- Effetti usati: tutti quelli del turno (anche sì/no fuori catena), reset quando la carta lascia il campo tranne hard OPT

## 0.29.3 · 2026-12-21
- Effetto evidenziato: una frase con 'you can' senza ':' chiude l'effetto precedente (Perfect Toon World: solo l'add)

## 0.29.2 · 2026-12-21
- Effetto evidenziato: solo parti attivabili (niente testo sempre attivo di Terreno/Continue/Equip)

## 0.29.1 · 2026-12-21
- Magie/Trappole con effetto attivabile: contorno oro come i mostri (cornice colorata nascosta)

## 0.29.0 · 2026-12-21
- Scelta carte: prima le tue, poi quelle dell'avversario, con titolo e in ordine di zona

## 0.28.9 · 2026-12-21
- Bersaglio: freccia solo da carte sul campo; da mano/Cimitero/bandite solo il mirino

## 0.28.8 · 2026-12-21
- Scheda carta: 'Effetto attivato in questo turno' solo per il giocatore che l'ha attivato

## 0.28.7 · 2026-12-21
- Carte negate sul campo: grigie (carta e ologramma) finché restano negate
- Test confronto: ignora lo stato 'negata' nel campo finale (serve solo alla grafica)

## 0.28.6 · 2026-12-21
- Duello: turno sopra le fasi, via 'Tocca a te' e 'Tocca una carta illuminata', margine minimo in alto

## 0.28.5 · 2026-12-21
- Mano CPU visibile: carte più grandi (Mind Scan, rivelate, 👁)

## 0.28.4 · 2026-12-21
- Temi chiari (Perla, Sabbia, Menta); bordo degli effetti attivabili fermo che brilla appena (0.28.4)

## 0.28.3 · 2026-12-21
- Replay: mano e carte coperte dell'avversario visibili di base, tasto 👁 per spegnerle (0.28.3)

## 0.28.2 · 2026-12-21
- Duello: fasce di turno e fasi piu grandi con entrata e uscita pulite (0.28.2)

## 0.28.1 · 2026-12-21
- Temi statici scuri, bordo animato sugli effetti attivabili, niente scritta Effetto dal Cimitero, replay salvabile anche a inizio duello (0.28.1)

## 0.28.0 · 2026-12-21
- Duello: turno e fasi sotto il campo; uscendo a meta chiede se salvare il replay (finiti: salvati da soli) (0.28.0)

## 0.27.9 · 2026-12-21
- Impostazioni: interruttori Ologrammi (spenti di base: solo carte) e porta-deck 3D (spento: elenco) (0.27.9)

## 0.27.8 · 2026-12-21
- Duello: effetto giusto evidenziato dalle bandite/Cimitero, Token in cronologia, sfondo Deck che si muove appena (0.27.8)

## 0.27.7 · 2026-12-21
- Cronologia: evocazioni uguali di seguito su una riga (0.27.7)

## 0.27.6 · 2026-12-20
- Duello: contatore delle evocazioni avversarie su Nibiru in mano (0.27.6)

## 0.27.5 · 2026-12-20
- Duello: file delle zone un po' piu distanziate (0.27.5)

## 0.27.4 · 2026-12-20
- Duello: ologrammi della Zona Mostri Extra non piu coperti (0.27.4)

## 0.27.3 · 2026-12-20
- Duello: bersaglio fuori dal campo solo con mirino rosso sul mucchio (0.27.3)

## 0.27.2 · 2026-12-20
- Duello: carte bandite coperte restano coperte (0.27.2)

## 0.27.1 · 2026-12-20
- Duello: bersaglio anche nel Cimitero/bandite/mano, animazione degli effetti dal Cimitero (0.27.1)

## 0.27.0 · 2026-12-20
- Duello: bersagli visibili, materiali Xyz, effetto attivato evidenziato, cronologia piu dettagliata (0.27.0)

## 0.26.9 · 2026-12-20
- Formato: «Attuali» diventa «Modern» in tutto il simulatore (0.26.9)

## 0.26.8 · 2026-12-20
- Deck: porta-deck 3D al posto di elenco/griglia, con apertura animata (coperchio, carte a ventaglio, zoom) (0.26.8)

## 0.26.7 · 2026-12-20
- Deck: visuale Elenco / Griglia nell'elenco dei deck (0.26.7)

## 0.26.6 · 2026-12-20
- Sperimentale: con «Carte CPU» si vedono anche le carte che la CPU posa coperte durante il duello; da PC anteprima grande col mouse sulla mano CPU (0.26.6)

## 0.26.5 · 2026-12-20
- Home: volo nel nucleo sincronizzato col cambio di scheda (stessa durata e curva) (0.26.5)

## 0.26.4 · 2026-12-20
- Home: passaggio tra le schede più lento; entrando/uscendo da Deck la pagina aspetta il volo nel nucleo (0.26.4)

## 0.26.3 · 2026-12-20
- Sperimentale: Zone Mostri Extra nell'editor del campo (regole Modern) (0.26.3)

## 0.26.2 · 2026-12-20
- Home 3D: entrata nel nucleo più veloce (0.26.2)

## 0.26.1 · 2026-12-20
- Home 3D: volo dentro il nucleo passando a Deck, sfondo fermo e scuro nella scheda Deck (0.26.1)

## 0.26.0 · 2026-12-20
- Retro originale anche in duello; cornici dei deck col colore del tema, bordo che ruota e bagliore (0.26.0)

## 0.25.1 · 2026-12-20
- Home 3D: carte in orbita col retro originale (0.25.1)

## 0.25.0 · 2026-12-20
- Home: sfondo 3D scuro (nucleo olografico, carte in orbita, griglia, particelle) coi colori del tema (0.25.0)

## 0.24.1 · 2026-12-20
- Dado: chi vince sceglie chi inizia (0.24.1)

## 0.24.0 · 2026-12-20
- Sperimentale: tasto ↶ Annulla, torna indietro di quante mosse vuoi (0.24.0)

## 0.23.2 · 2026-12-20
- Dado: numeri crittografici, faccia leggibile, pareggio scritto e risultato con i numeri (0.23.2)

## 0.23.1 · 2026-12-20
- Combo Sacred Beast più robusta con pezzi già in mano; pausa dopo il dado (0.23.1)

## 0.23.0 · 2026-12-20
- Temi rifatti: Arena, Millennium, Eroi, Signer, Barian, Pendulum, Cyberse, Torneo (0.23.0)

## 0.22.0 · 2026-12-20
- 0.22.0: versioni extended art (da Yugipedia) scegliibili tra gli artwork delle carte

## 0.21.1 · 2026-12-20
- 0.21.1: tolto lo stile carte «Full art» disegnato (non era quello voluto)

## 0.21.0 · 2026-12-20
- 0.21.0: stile carte «Full art» (tavolo 3D e mano) nelle Impostazioni

## 0.20.0 · 2026-12-20
- 0.20.0: scelta dell'artwork alternativo per ogni carta (Deck Builder), visibile ovunque

## 0.19.9 · 2026-12-20
- 0.19.9: ologrammi più piccoli, quelli della CPU più bassi e avanti (si vedono le sue Magie/Trappole coperte)

## 0.19.8 · 2026-12-20
- 0.19.8: libro delle combo della CPU Difficile (Sacred Beast Fiendsmith)

## 0.19.7 · 2026-12-20
- PC: schermata Sperimentale / Test mani più grande (v0.19.7)

## 0.19.6 · 2026-12-20
- PC: home ingrandita meno (v0.19.6)

## 0.19.5 · 2026-12-20
- Deck .ydk: le carte con illustrazione alternativa diventano la carta base (v0.19.5)

## 0.19.4 · 2026-12-20
- PC: home a misura di schermo e titolo centrato (v0.19.4)

## 0.19.3 · 2026-12-20
- PC: LP vicino ai deck, fasi sotto al campo, mano avversaria più grande; Magia Terreno a piena risoluzione; contorno netto delle carte usabili (v0.19.3)

## 0.19.2 · 2026-12-20
- Roll The Dice: lancio di due dadi 3D per decidere chi inizia (v0.19.2)

## 0.19.1 · 2026-12-20
- Volumi di musica ed effetti regolabili dal tasto 🔊 durante il duello (v0.19.1)

## 0.19.0 · 2026-12-20
- Musica nei duelli (cartella music/) ed effetti sonori sintetizzati, tasto 🔊 e sezione Audio (v0.19.0)

## 0.18.6 · 2026-12-19
- Fasce delle fasi più lunghe, secondo la Velocità della CPU (v0.18.6)

## 0.18.5 · 2026-12-19
- Animazioni di caricamento (grande e piccola) con i colori del tema (v0.18.5)

## 0.18.4 · 2026-12-19
- «Chi inizia?» dopo DUELLA (in Sperimentale e Test mani dopo aver preparato le carte) (v0.18.4)

## 0.18.3 · 2026-12-19
- Sperimentale: le carte piazzate si possono aprire e rileggere (v0.18.3)

## 0.18.2 · 2026-12-19
- Deck: tasto ⇅ Ordina, i deck si spostano trascinandoli (v0.18.2)

## 0.18.1 · 2026-12-19
- 4 temi scuri con glow: Ombra, Eclissi, Cremisi, Spettro (v0.18.1)

## 0.18.0 · 2026-12-19
- Più fluido su PC, «Scegli questa» conferma subito, deck doppi tolti, animazione scambio deck, Informazioni centrate (v0.18.0)

## 0.17.8 · 2026-12-19
- Deck building da PC: carta grande passando col mouse (v0.17.8)

## 0.17.7 · 2026-12-19
- Duello da PC: campo meno zoomato all'avvio (v0.17.7)

## 0.17.6 · 2026-12-19
- Deck building da PC: si allarga su tutto lo schermo in orizzontale (v0.17.6)

## 0.17.5 · 2026-12-19
- Deck building da PC: carte più grandi, scheda carta centrata, ricerca più larga (v0.17.5)

## 0.17.4 · 2026-12-19
- Duello da PC: LP, fasi, tasti e mano più grandi, campo meno zoomato (v0.17.4)

## 0.17.3 · 2026-12-19
- Grafica da PC: colonna centrale, DUELLA centrato, carte del deck più grandi (v0.17.3)

## 0.17.2 · 2026-12-19
- Sperimentale: la casella Carte CPU scopre anche le carte coperte sul campo (v0.17.2)

## 0.17.1 · 2026-12-19
- Sperimentale: casella per mostrare/nascondere la mano della CPU (v0.17.1)

## 0.17.0 · 2026-12-19
- Temi più ricchi: sfondi, particelle diverse per tema, Cyber e Abisso (v0.17.0)

## 0.16.0 · 2026-12-19
- Temi nelle Impostazioni; la ✕ nella scelta del deck elimina qualsiasi deck (v0.16.0)

## 0.15.11 · 2026-12-19
- Si può eliminare anche il deck di prova (v0.15.11)

## 0.15.10 · 2026-12-19
- Accesso: Firebase dai file salvati e ricarica se il modulo non arriva (v0.15.10)

## 0.15.9 · 2026-12-19
- Elimina deck per tutti i deck, 'Modern' nella schermata Gioca (v0.15.9)

## 0.15.8 · 2026-12-19
- Deck: tolta la scritta 'modificato da Duelist Lab' dall'elenco (v0.15.8)

## 0.15.7 · 2026-12-19
- Deck: vibra la copia premuta, non la prima uguale (v0.15.7)

## 0.15.6 · 2026-12-19
- Deck: tieni premuto una carta per toglierla (v0.15.6)

## 0.15.5 · 2026-12-19
- Deck di Duelist Lab modificabili qui come versione tua (v0.15.5)

## 0.15.4 · 2026-12-19
- Niente zoom della pagina e niente selezione tenendo premuto (v0.15.4)

## 0.15.3 · 2026-12-19
- Deck: scegli la carta di copertina (v0.15.3)

## 0.15.2 · 2026-12-19
- v0.15.2: Inizia con Io, Oppo, Roll The Dice

## 0.15.1 · 2026-12-19
- v0.15.1: sezione Deck divisa tra Attuali ed Edison

## 0.15.0 · 2026-12-19
- v0.15.0: nuova schermata principale a 4 schede

## 0.14.0 · 2026-12-19
- v0.14.0: sezione Deck e carte
- Schermata principale a 4 schede (Gioca, Deck, Replay, Impostazioni) con sfondo animato e carte 3D

## 0.13.0 · 2026-12-19
- v0.13.0: dati salvati nell'account (deck .ydk, replay, impostazioni) e creazione account
- Sezione Deck e carte: crea e modifica i tuoi deck, ricerca carte con filtri, banlist

## 0.12.2 · 2026-12-19
- v0.12.2: «Password dimenticata?» nell'accesso all'account
- Account: crea account, accesso che resta, deck .ydk, replay e impostazioni salvati nell'account

## 0.12.1 · 2026-12-19
- v0.12.1: pulsante dell'account nella schermata iniziale

## 0.12.0 · 2026-12-19
- v0.12.0: video MP4 dei replay, barra per saltare, replay interattivo, anteprima effetto nelle scelte
- Menu: pulsante dell'account in alto a destra con l'email in parte nascosta

## 0.11.0 · 2026-12-18
- v0.11.0: CPU Difficile più forte nel Moderno
- Replay: barra per saltare a un punto, video MP4 del replay, anteprima effetto nelle scelte
- Replay interattivo: toccando una carta il replay va in pausa e si apre la scheda

## 0.10.6 · 2026-12-18
- v0.10.6: cronologia dettagliata (chi fa cosa, con quale carta)
- CPU Difficile più forte nel Moderno

## 0.10.5 · 2026-12-18
- v0.10.5: i tuoi Life Points in basso, quelli dell'avversario in alto

## 0.10.4 · 2026-12-18
- v0.10.4: niente cerchio magico per le carte attivate dalla mano o dal Cimitero

## 0.10.3 · 2026-12-18
- v0.10.3: leggera rotazione del campo con un dito

## 0.10.2 · 2026-12-18
- v0.10.2: campo uniforme (zone dello stesso colore, tavolo senza bordi netti)

## 0.10.1 · 2026-12-17
- v0.10.1: la CPU aspetta la fine vera delle animazioni e fa una pausa; didascalia delle sue mosse

## 0.10.0 · 2026-12-17
- v0.10.0: effetti per Attributo, entrata dei boss, attivazioni, animazioni veloci, replay

## 0.9.0 · 2026-12-17
- v0.9.0: colpo finale cinematico
- Effetti per Attributo, entrata dei boss, Magie Rapide e Trappole Contro, animazioni veloci, replay
- Unione di effetti per Attributo, boss, attivazioni, animazioni veloci e replay

## 0.8.3 · 2026-12-17
- Come in Duella: bersaglio negli anelli della catena, ATK totale sotto i Life Points, zone bloccate segnate sul campo (v0.8.3)
- Colpo finale cinematico: bande nere, energia che converge, rallentatore, impatto con onde d'urto e fermo immagine, K.O. con VITTORIA/SCONFITTA
- Colpo finale: regia da ultimate (cut-in HD, raggio, impact frame, cupola, KO con LP in frantumi)
- Colpo finale: tre varianti di esplosione (nova, vortice, spuntoni) al posto della cupola
- Colpo finale: tenuta solo l'esplosione nova, tolte cupola e varianti di prova
- Unione del colpo finale cinematico

## 0.8.2 · 2026-12-16
- Bagliore più leggero, niente righe sulle carte coperte (profondità a 24 bit), le carte che l'avversario mette coperte non mostrano la faccia (v0.8.2)

## 0.8.1 · 2026-12-16
- Più fluido: nebulosa disegnata una volta sola, Alta a 2x, qualità automatica che misura solo quando qualcosa si muove (v0.8.1)

## 0.8.0 · 2026-12-16
- v0.8.0: nuova grafica (bloom, nebulosa, foil, frantumi, danni, negate di ghiaccio) e illustrazioni WebP 384

## 0.7.1 · 2026-12-16
- Menu: titolo "Scegli i deck" al posto di "Duello olografico" (v0.7.1)
- Allinea il ramo delle animazioni con main
- Grafica: bloom, nebulosa, pulviscolo, carte arrotondate con ombre, foil sui boss, frantumi, numeri dei danni, art WebP 384

## 0.7.0 · 2026-12-16
- Carte intere sul tavolo: l'automazione scarica tutte le carte (WebP 360 px) e la faccia sul tavolo è identica a quella vera (v0.7.0)

## 0.6.9 · 2026-12-16
- Faccia delle carte sul tavolo: doppia risoluzione, nome intero, testo che si adatta, tipo di Magia/Trappola (v0.6.9)

## 0.6.8 · 2026-12-16
- Pulsante Cronologia: tutto quello che è successo nel duello, turno per turno (v0.6.8)
- Prova di confronto: della cronologia conta il numero di righe, non il testo

## 0.6.7 · 2026-12-16
- Carta pescata in primo piano con l'immagine vera, nitida (v0.6.7)
- Prototipo: negate a tema ghiaccio (blocco che imprigiona la carta e va in frantumi)

## 0.6.6 · 2026-12-16
- Tavolo sempre dritto: niente ondeggiamento della telecamera (v0.6.6)

## 0.6.5 · 2026-12-16
- Edison: la Magia Terreno si proietta su tutto il tavolo (v0.6.5)

## 0.6.4 · 2026-12-16
- Magia Terreno: una proiezione per giocatore, intensità media (v0.6.4)

## 0.6.3 · 2026-12-16
- Magia Terreno più evidente sul tavolo (v0.6.3)

## 0.6.2 · 2026-12-16
- Sperimentale: ricerca anche tra le carte appena uscite, con illustrazione (v0.6.2)

## 0.6.1 · 2026-12-16
- Tavolo sempre dritto e controllo delle illustrazioni (v0.6.1)

## 0.6.0 · 2026-12-16
- Fase 6: Modalità Sperimentale, Test mani e opzioni del duello (v0.6.0)
- Scelta del deck divisa per formato: Edison e Attuali
- Unisce la fase 6: Modalità Sperimentale, Test mani, opzioni del duello (v0.6.0)

## 0.5.1 · 2026-12-16
- Mano avversaria fuori dal 3D e animazione della pescata (v0.5.1)

## 0.5.0 · 2026-12-16
- Fase 5: effetti per tipo di evocazione, qualità grafica, risparmio batteria (v0.5.0)
- Unisce la fase 5: rifiniture (v0.5.0)

## 0.4.2 · 2026-12-16
- Retro delle carte più simile a quello classico

## 0.4.1 · 2026-12-16
- Retro delle carte in stile Yu-Gi-Oh! e mano dell'avversario in ordine

## 0.4.0 · 2026-12-16
- Fase 4: i tuoi deck (Duelist Lab, account, .ydk) e gioco offline
- Fase 4: i tuoi deck e gioco offline
- Illustrazioni di tutte le carte sul tavolo 3D, pubblicate dall'automazione
- Togli la cache di Python dalla repo

## 0.0.1 · 2026-12-16
- Fase 0: repo di Duelist Lab 3D con motore copiato da Duelist Lab v141
- Fase 1: motore del duello separato dalla grafica (core/motore.js)
- Fase 2: campo 3D collegato al motore, partite vere contro la CPU
- Fase 3: giocabile in verticale sul telefono
- Zoom del campo con due dita, rotella e trascinamento
- Fase 3: giocabile in verticale, con zoom a due dita
- Zoom più robusto sui telefoni veri, pulsanti + e −, versione nel menu

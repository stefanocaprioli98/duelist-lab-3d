# Duelist Lab 3D

Progetto parallelo a [Duelist Lab](https://github.com/stefanocaprioli98/combo-lab):
qui si gioca la **Duella in 3D**, pensata per iPhone in verticale (funziona anche da PC).
Ci sono anche la sezione Deck (crea e modifica deck, ricerca carte) e i replay; combo, Magic e guide restano in Duelist Lab.

**Versione attuale: 1.9.0.** Cosa è cambiato in ogni versione: [`CHANGELOG.md`](CHANGELOG.md).

App non ufficiale, per uso personale. Dati e immagini delle carte da
[YGOPRODeck](https://ygoprodeck.com/api-guide/).

## Stato

Questa parte descrive le fasi 0–6; le funzioni arrivate dopo sono in «Aggiunte dopo la fase 6», più sotto.

**Fase 6: Modalità Sperimentale.** Si gioca contro la CPU di Duelist Lab (Facile, Normale, Difficile), con regole Edison o attuali.
Nella schermata iniziale scegli il tuo deck e quello della CPU tra:
- il deck classico di prova;
- i deck di Duelist Lab salvati su questo dispositivo (stesso browser: si leggono e basta);
- i deck dell'account di Duelist Lab (email e password, **solo lettura**; se ne tiene una copia per giocare offline);
- i file `.ydk` importati.
In Gioca, cambiando «Formato» vanno sul tavolo gli ultimi due deck usati in quel formato e l'elenco mostra solo i suoi deck; scegliendo un deck dell'altro formato le regole lo seguono. «Prepara questi deck per giocare offline» scarica database, effetti e immagini:
poi il duello parte anche senza internet.

In partita: mostri olografici, Magie/Trappole che si illuminano solo con un effetto attivabile, catene, attacchi, pile.
Tocchi una carta e compare un menu con le sue azioni; la mano è a ventaglio; la telecamera
zooma da sola su evocazioni, attacchi e attivazioni; sopra ogni mostro un solo
numero: ATK se è in Attacco, DEF se è in Difesa, verde se è aumentato e rosso se è diminuito. Toccando una carta del campo
si apre intera e in grande, con ATK e DEF attuali, le azioni e «Mostra originale». Il telefono si può usare anche in
orizzontale: campo al centro, Life Points e fasi a sinistra, strumenti e tasti a destra.
Con due dita, i pulsanti + e − o la rotella del mouse si ingrandisce il campo; ingrandito, un dito lo sposta;
un dito (a zoom normale) gira e inclina un po' il campo, al massimo ±11°; il pulsante ⟲ o il doppio clic tornano al tavolo intero e dritto.
Ogni tipo di evocazione ha il suo effetto: Synchro (stelle quante i Livelli, poi anelli), Xyz (galassia; le sfere dei
materiali girano intorno al mostro), Link (circuito; le frecce Link restano sul tavolo), Fusione (vortice), Rituale (fiamme),
Pendulum (arco). Nel menu «Grafica»: Auto (scende da sola se il telefono fatica), Alta, Media, Bassa.
Effetti grafici: sfondo a nebulosa con pulviscolo luminoso, carte con angoli arrotondati
e ombra morbida, effetto foil sui mostri boss, bagliore (bloom) solo in qualità Alta. Negate a tema ghiaccio, mostri distrutti
che vanno in frantumi, banditi risucchiati da un vortice, numeri dei danni che esplodono con scossa e bordi rossi.
Come in Duella: nella catena, sotto ogni carta, il bersaglio dell'effetto; sotto i Life Points l'ATK totale dei mostri
in Attacco (con «LETALE» se basta a chiudere il duello); le zone bloccate hanno una croce rossa e toccandole si legge il perché.
Colpo finale: quando un attacco azzera i Life Points parte una cinematica (solo con quell'attacco): aura di fiamme,
cut-in con l'artwork della carta, sfera di energia e raggio, impatto con esplosione «nova»; poi i Life Points dello
sconfitto vanno in frantumi e compare VITTORIA o SCONFITTA. Se l'attacco viene fermato, la scena si chiude da sola.
Ogni mostro evocato ha un effetto del suo Attributo: Terra (polvere e rocce), Acqua (getto e onde), Fuoco (colonna
di fiamme), Vento (vortice), Luce (raggi), Oscurità (nebbia e fiamme viola), Divino (colonna d'oro); lo stesso, più corto,
quando attacca. I boss (Livello 7 o più, Extra Deck, Rituali, ATK 2800+) entrano con uno stacco con la loro illustrazione.
Le Magie e Trappole attivate si alzano verso di te con una stella di luce; Magia Rapida (⚡, linee di velocità e fulmini)
e Trappola Contro (⛔, timbro rosso e doppia onda) hanno un'entrata tutta loro.
Tasto ⏩ in partita (o «Animazioni» nelle opzioni): animazioni veloci, tutto al doppio e senza cinematiche.
«🎬 Replay» nella schermata iniziale: le ultime 20 partite rigiocate con tutte le animazioni, con pausa, una mossa avanti
e velocità 0,5x–2x.
La CPU aspetta che le animazioni siano davvero finite e poi fa una pausa per leggere il campo (più lunga con
«Velocità della CPU: Lenta»); sotto la barra in alto una scritta dice cosa ha appena fatto.
Da fermo il tavolo si ridisegna a metà velocità per consumare meno batteria.
La mano dell'avversario è una fila di dorsi piccoli sotto la barra in alto (le carte rivelate si toccano per leggerle);
ogni pescata, anche quella della Draw Phase, si vede: la carta esce dal Deck, si gira davanti a te e scende nella mano.
Nella schermata iniziale, «Modalità»:
- **🧪 Test mani**: scegli le carte della mano iniziale tua e dell'avversario (fino a 5, le altre a caso);
- **🔬 Sperimentale**: prepari Life Points, mano, mostri (ATK, DEF o coperti; «evocato correttamente» sì/no),
  Magie/Trappole, Terreno, Cimitero e bandite per tutti e due, anche con carte fuori dal deck. Se scegli meno di 5 carte in mano,
  **🎲 Completa la mano a caso** aggiunge le altre dal Deck (spento: in mano solo quelle scelte). Con **⚔️ Duella Enhanced**
  la battaglia si ferma a ogni passo; con **🎭 Decido io per l'avversario** le sue risposte nel tuo turno le scegli tu.
  Le situazioni si salvano per coppia di deck (`dl3d-sandbox`); quelle preparate in Duelist Lab sullo stesso dispositivo si possono caricare (solo lettura).
In «Altre opzioni»: velocità della CPU, pescata a tocco sul Deck o automatica, risposte in catena Auto/Manuale/Mai. La CPU può anche stare ferma.
La vecchia demo grafica è in `demo.html`.

| Fase | Cosa | Stato |
|---|---|---|
| 0 | Repo, motore copiato, Three.js locale, demo grafica | fatta |
| 1 | Separare il motore del duello dalla grafica (`duel.js` di Duelist Lab) | fatta |
| 2 | Campo 3D collegato al motore: partite vere | fatta |
| 3 | Giocabile in verticale: menu al tocco, mano a ventaglio, zoom automatici | fatta |
| 4 | Deck dall'account di Duelist Lab (solo lettura) o `.ydk`, modalità offline | fatta |
| 5 | Rifiniture: effetti per tipo di evocazione, qualità grafica, prestazioni | fatta |
| 6 | Modalità Sperimentale e Test mani, Enhanced, Decido io per l'avversario, opzioni del duello | fatta |
| 7 | Home a schede, account, sezione Deck, temi, audio, replay e video, informazioni di gioco nel duello | fatta (0.11–0.29) |

## Aggiunte dopo la fase 6 (0.11 – 0.29)

**Schermata principale.** Quattro schede: Gioca, Deck, Replay, Impostazioni. Col tema Tempio (predefinito) dietro al menu
c'è una stanza 3D per ogni scheda; coi temi semplici lo sfondo è fermo.
«Chi inizia?» dopo DUELLA: Io, Oppo o 🎲 Roll The Dice (due dadi 3D, chi vince sceglie).

**Terreni epici** (Impostazioni; al primo avvio accesi col Ghiacciaio): 8 campi di pietra in rilievo per il duello, più «🎲 Casuale» che ne sceglie uno diverso a ogni duello, rivincita o replay. **Acciaio notte** (spade incatenate, cascate, fulmini), **Ossidiana viola** (cristalli di ametista e geodi sul vortice), **Giada e ottone** (colonne a loto, lanterne, bambù, ninfee, cascate), **Forgia di brace** (colonne di basalto e bracieri sulla lava), **Ghiacciaio** (cristalli di ghiaccio, aurora, neve), **Marmo e oro** (tempio di marmo venato e sabbia), **Foresta oscura** (alberi col muschio, funghi luminosi, lucciole, occhi nel buio), **Vetta Antica** (colonne scanalate spezzate sopra le nuvole). Pietre, cristalli, riflessi, luci e ombre sono disegnati dal codice. Con «Campo Clean, no scene» acceso si gioca sul campo blu di base, senza effetti; con Grafica Bassa l'ambiente animato si spegne da solo; i riflessi veri su acqua, lava e marmo ci sono solo con Grafica Alta, le ombre portate solo su PC e tablet. «Grafica enhanced» (accesa di base, scelta separata per ogni dispositivo: non passa dall'account) si può spegnere per avere campi più sgombri: caselle lisce, sfondo calmo, pochissime particelle, niente cascate, crateri, fulmini, nebbia e riflessi. Valgono dal duello successivo. L'interruttore «Immagine delle Magie Terreno» decide se una Magia Terreno attiva copre il campo scelto.

**Tema** (Impostazioni): due modalità, **Il Tempio** e **Clean**, ognuna coi suoi colori. Il predefinito è **Il Tempio**, 4 stanze di pietra dietro 4 porte, una per scheda (News non ce l'ha ancora), e si cammina da una all'altra. In Gioca c'è il tavolo coi due deck scelti (toccandoli si cambiano); in Deck uno scrigno con l'occhio del Millennio: è un cofano d'ebano, oro e lapislazzuli foderato di velluto; toccandolo si alza il coperchio, dalla cassa sale una gradinata coi deck in piedi, mazzi 3D con davanti la carta scelta, divisi tra Modern ed Edison; in Replay una bacheca di papiro con l'elenco delle partite (deck, data, turno, esito e LP: toccando una riga si rivede, con 📝 si apre il log); in Impostazioni una macchina di ingranaggi che si tocca per aprirle a tutto schermo. 5 combinazioni di colori: Oro e nero, Nero oro e smeraldo, Verde scuro e oro, Sabbia d'oro, Fuoco verde. Luce «RTX» (riflessi sul pavimento, bagliore) con Grafica Alta, e con Auto finché il telefono regge ~40 fotogrammi al secondo. **Clean** è l'interfaccia semplice e ferma, senza 3D né particelle, in 6 colori: scuri (Ossidiana, Grafite, Nero OLED) e chiari (Perla, Sabbia, Menta); tornando a Clean si ritrova l'ultimo colore usato. Chi usava uno dei temi tolti passa a Tempio.

**FPS** (Impostazioni, `js/fps.js`): quante immagini al secondo disegnare (Auto = risparmio batteria quando non succede niente, 30, 60, 120, MAX; mai oltre la frequenza dello schermo) e interruttore «Mostra gli FPS», numero in alto a destra anche in duello.

**Duello che non si ferma**: calcolo della CPU in parallelo con scadenza di 20 secondi (`conScadenza`), errori della CPU e delle animazioni isolati, guardiano in `js/app.js` che riapre una scelta sparita (2 s) e fa ripartire una CPU ferma (45 s, `sblocca`).

**Aspetto** (Impostazioni): cursore **Sfocatura dello sfondo** (spenta di base, fino a 12 px) per sfocare lo sfondo della home dietro i pannelli.
**Animazioni veloci** (Impostazioni o ⏩ nel duello): carte e combo al doppio della velocità; terreno e ambiente dell'arena restano a velocità normale.
Il campo del duello resta sempre scuro.

**Account** (email e password, Firebase): deck `.ydk`, replay, combo, situazioni della Sperimentale e impostazioni salvati nell'account e uguali su ogni dispositivo
(`js/cloud.js`, Firestore `users/<uid>/dl3d`). Tutto automatico: 3 secondi dopo ogni modifica, subito se chiudi o cambi app, all'avvio, al ritorno della rete. I dati di Duelist Lab si leggono e basta.
**Jukebox** (`js/jukebox.js`): sceglie la musica del menu. Nel Tempio si tocca il jukebox sotto gli ingranaggi delle Impostazioni, altrimenti c'è il tasto in Impostazioni → Audio.
Si sceglie un brano fisso o «Casuale» e si può aggiungere un file audio proprio (fino a 20, 30 MB l'uno), che resta solo su quel dispositivo (IndexedDB `dl3d-musica`).
Nel Tempio la luce verde del jukebox si accende un poco a ritmo coi bassi del brano (`menuBassi` in `js/audio.js`).

**Amici** (`js/amici.js`): il pulsante 👥 accanto all'account apre un piccolo pannello con chi è ON e chi è OFF, più le richieste da accettare. Tutto il resto è
nell'ingranaggio: interruttori «Visibile» e «Mostra ultimo accesso» (acceso di base: gli amici leggono da quanto sei OFF, per esempio «2 h fa»), il tuo codice, link d'invito, aggiungi con il codice, nome, togli un amico. Le amicizie sono le stesse di Duelist Lab
(raccolte Firestore `social`, `codes`, `friendships`, `presence`; regole in `firestore.rules` della repo `combo-lab`).
Senza un account collegato la finestra «Accedi» si apre da sola a ogni apertura dell'app (non offline); si può continuare senza account.

**Sfida online** (`js/sfida.js`, `js/stanza-online.js`): in Amici, «⚔ Sfida» accanto a chi è ON. L'amico vede l'invito in alto, accetta con un deck dello stesso formato e il duello parte. Chi sfida sceglie prima il formato («A cosa volete giocare?», Edison o Modern): da lì le regole e i deck proposti.
Ognuno gioca dal suo dispositivo; i due motori fanno girare lo stesso duello e passano da Firestore solo le scelte. Senza rete il duello aspetta, chi chiude l'app rientra riaprendola.
Si gioca un duello singolo o un match al meglio di 3: tra un duello e l'altro c'è il Side (`js/side.js`), e chi ha perso sceglie chi inizia. Chi inizia il primo duello lo decidono i dadi, a giocatori collegati: chi vince sceglie se andare primo o secondo.
A fine partita c'è la rivincita; in duello, nel Side e a fine partita 💬 apre la chat (`js/chat.js`): messaggi liberi e frasi pronte. I messaggi spariscono con la stanza. 😜 manda un'emote (`js/emote.js`, immagini in `assets/emote/`), che esce di fianco al Deck di chi la manda, grande uguale per tutti e due. In chat ✓ vuol dire inviato, ✓✓ letto.
Servono le regole di `firestore.rules` («sfide tra amici»). Limite: ogni dispositivo conosce tutto il duello; l'app nasconde le carte coperte, ma chi sa programmare potrebbe leggerle.

**Duello a due, prova** (`js/sfida.js`, Impostazioni): due persone si sfidano da due finestre dello stesso browser, senza account. I due motori fanno girare lo stesso duello
(stesso seme, stessi deck mescolati) e si scambiano solo le scelte, con un'impronta che si accorge subito se i due duelli diventano diversi. Se una finestra si ricarica può rientrare. Niente «Rigioca», Annulla o 👁.
La musica se la sceglie ognuno per conto suo (🔊).

**Volume generale** (Impostazioni › Audio e tasto 🔊 del duello): regola insieme musica dei duelli, musica del menu ed effetti.

**Banlist** (Deck › Banlist): liste ufficiali Modern, Edison e OCG con data, cambi, ricerca, carte dei tuoi deck e ordine per stato, uscita, entrata in lista o tipo; ci si arriva anche toccando «Edison: …» o «Modern: …» nella scheda di una carta. **News** (quinta scheda): in lavorazione.

**Deck e carte** (`js/deckbuilder.js`): crei, copi, importi (`.ydk`) e modifichi i deck; ricerca carte con filtri (anche per espansione TCG, dalla più recente, con anno e data) e banlist;
copertina del deck; artwork alternativo, extended art e versione coi kanji (stamp art, 58 carte di Rarity Collection 5) dove esistono (anche sulla copertina del deck); sleeve per ogni deck, con effetto holo; i deck di Duelist Lab si modificano come «versione tua».
Elenco dei deck ordinabile trascinando (⇅ Ordina). Sul telefono, con un deck aperto, si torna all'elenco trascinando il dito dal bordo sinistro verso destra.
In un deck aperto le carte si spostano trascinandole (telefono: tieni premuto e trascina; PC: clicca e trascina, Esc annulla),
anche tra Main, Extra e Side: mentre trascini, in basso compare una barra con le sezioni dove lasciarla. L'ordine scelto resta.
Tenendo premuta una carta senza spostarla compare il − per toglierla.

**Duello: grafica.** Sul tavolo ci sono solo le carte, che negli attacchi si muovono.
Turno e fasi sotto il campo, con fasce grandi all'inizio di ogni fase. Carte con effetto attivabile: contorno oro fermo che brilla appena
(anche Magie/Trappole). Carte **negate**: grigie finché restano negate. **Nome da dichiarare** (Mind Scan…): si cerca in italiano (serve la rete) o in inglese, comprese le carte appena uscite. **Mind Scan**: la carta dichiarata si congela e resta grigia
a lato (`#nomineg`) e su Mind Scan finché dura (`nomiNegati()` in `core/motore.js`, `doNomeNeg` in `js/vista.js`). Mano della CPU: dorsi piccoli, carte grandi quando sono visibili
(Mind Scan, rivelate, 👁). Musica (`music/`) ed effetti sonori, tasto 🔊: ogni duello parte con un brano a caso tra tutti, senza ripetizioni finché non sono passati tutti; genere per quel duello (Tutte, Metal, Classical, Electronic), ⏮ ⏭ e titolo. Nel menu: musica propria (i file `music/menu…`): si parte da un brano a caso, poi vanno in fila.

**Duello: informazioni.** Bersagli con mirino (blu tuoi, rossi della CPU) e freccia dalla carta che bersaglia (solo se è sul campo);
materiali Xyz; contatore di Nibiru; carte bandite coperte che restano coperte. **🕒 Cronologia** dettagliata (`js/cronaca.js`): chi fa cosa,
con quale carta, su quali carte. Nella scheda di una carta: in catena è evidenziata la parte di testo dell'effetto attivato;
dopo, è **gialla** solo la parte degli effetti già usati che nel turno **non si possono più riattivare**
(«Once per turn» per copia, «You can only use this effect of X … per turn» per nome; senza limiti resta bianca).
Scelte di carte da tutti e due i Cimiteri: prima le tue, poi quelle dell'avversario.

**Replay** (scheda Replay): barra per saltare, pausa, velocità, tocco su una carta per leggerla, mano e carte coperte della CPU visibili
(tasto 👁), **video MP4** (`js/video.js`). I duelli finiti si salvano da soli; uscendo a metà si sceglie se salvarlo.
**📝 Log completo** (tasto accanto a ogni replay): il duello si rigioca di nascosto, senza animazioni, e diventa un testo
da copiare o scaricare (.txt): ogni mossa, catena, bersaglio ed effetto attivato, con tutte le carte visibili (anche mano e
coperte dell'avversario), la situazione completa a inizio di ogni Main Phase, la situazione finale e i deck usati.
Se una carta agisce dentro la risoluzione di un'altra (Perfect Toon World), la mossa è a nome suo: la annuncia il motore (HINT_CARD).
Serve a rileggere le scelte della CPU (`M.replayLog` in `core/motore.js`, `logText` in `js/cronaca.js`).

**CPU e Sperimentale.** Nel menu la CPU è solo **Ferma** o **Difficile** (Facile e Normale tolte dalla 0.29.8: chi le
aveva scelte passa a Difficile; il codice della Normale resta nel motore perché la Difficile lo usa). CPU Difficile più forte nel Modern, con un libro di combo (`core/combo-libro.js`).
Istruzioni insegnate (combo, interruzioni, regole): `docs/cpu-istruzioni.md`; dalla 0.29.9 applicate nella
Difficile: regole generali (Uria su Continue/Terreno scoperte, Ghost Ogre contro Opening to e4, niente effetti che
farebbero perdere per danni, mostri in Difesa), combo Sacred Beast + Fiendsmith (rami Tract ed Engraver) e
interruzioni nel turno dell'avversario (Desirae, Assalto combinato, S:P, Perfectron). Nel registro le scelte
appaiono come «[IA] regola: …». Dalla 0.54.0: Fuwalos/Purulia nella Draw Phase, combo contro
Fuwalos, Phara con Released o Evenly, mosse dal secondo turno in poi, The Chaotic Phantasmal. Sperimentale: ↶ Annulla mosse,
Zone Mostri Extra nell'editor, carte piazzate da rileggere, casella «Carte CPU».

## Da dove viene il motore

Copiato da **Duelist Lab v141** (commit `2e3c8c3`, 15/12/2026):

- `engine/`: motore EDOPro per il browser (licenza MIT, vedi `engine/LICENSE.md`)
- `core/motore.js`: la parte di `duel.js` senza grafica (dati delle carte, regole Edison, ciclo del motore,
  CPU Facile/Normale/Difficile, Battle Phase passo per passo, replay). Il codice di regole e CPU è identico all'originale
- `js/formati.js`: riquadro «Edison / Modern» nella scheda delle carte che cambiano tra i due formati, solo mentre si costruisce il deck (elenco e differenze in italiano); nei deck Edison la scheda apre con l'effetto Edison
- `js/importa.js`: importa un deck da file `.ydk`, testo incollato o codice `ydke://`
- `js/banlist.js`, `js/banlist-dati.js`, `js/banlist-vista.js`: banlist ufficiali TCG, Edison e OCG (Deck › Banlist e limiti dei deck), da Yugipedia con una copia nell'app; la copia si rifà con `node tools/banlist.mjs`
- `js/carte-edison.js`: elenco fisso delle carte utilizzabili in Edison (uscite entro aprile 2010)
- `errata.json`: testi originali delle carte: versioni Edison del motore, testo stampato entro aprile 2010 e testo di oggi (usati dal riquadro)

Le correzioni fatte dopo in Duelist Lab **non arrivano da sole**: vanno riportate a mano.
Per vedere cosa manca: le voci del `CHANGELOG.md` di Duelist Lab successive alla v141.

## Convivenza con Duelist Lab

Le due app stanno sullo stesso dominio, quindi condividono i dati del browser.
Duelist Lab 3D usa solo nomi che iniziano con `dl3d-` (vedi `config.js`) e non scrive mai nei dati di Duelist Lab.
- I deck di Duelist Lab sul dispositivo si **leggono** dalla sua chiave `combolab.data.v1`: mai scritta.
- L'account si legge con un'app Firebase separata (nome `dl3d`) e accesso solo in memoria: non tocca l'accesso di Duelist Lab,
  non salva password né sessioni, e legge soltanto (`getDocs` di Firestore "lite"). Dopo la lettura esce subito.
- Il service worker (`sw.js`) vale solo per `/duelist-lab-3d/` e usa cache `dl3d-…`: quelle `combolab-…` non le tocca.

## File

- `index.html`: il gioco (schermata iniziale e duello 3D); `css/duello.css` il suo stile
- `js/app.js`: avvio, scelte della schermata iniziale, collegamento tra motore e vista
- `js/mazzi.js`: da dove arrivano i deck (prova, Duelist Lab sul dispositivo, account, `.ydk`) e conversione per il motore
- `js/menu.js`: scelta dei deck nella schermata iniziale, accesso all'account, import `.ydk`
- `sw.js`: service worker per giocare offline
- `vendor/firebase/`: Firebase 10.14.1 (app, auth, firestore-lite; licenza Apache-2.0), in locale
- `vendor/fonts/`: caratteri Chakra Petch, Inter e Cinzel (licenza OFL), in locale
- `.github/workflows/pubblica.yml`: pubblica il sito con le illustrazioni di tutte le carte
- `tools/immagini-sito.py`: scarica le illustrazioni che mancano (lo usa l'automazione)
- `js/espansioni.js`: elenco delle espansioni TCG per il filtro della ricerca carte
- `js/deckbuilder.js`: sezione Deck e carte (deck, ricerca, banlist, copertina, artwork, trascinamento delle carte)
- `js/cloud.js`: dati salvati nell'account (deck, replay, impostazioni)
- `js/amici.js`: amici, richieste e stato online
- `js/sfida.js`: duello a due (creare, entrare, rientrare, arrendersi); `js/stanza-locale.js`: lo scambio tra due finestre
- `js/emote.js`: emote del duello a due (😜)
- `js/chat.js`: chat del duello a due (💬)
- `js/side.js`: schermata del Side tra un duello e l'altro del match
- `js/stanza-online.js`: lo scambio tra due dispositivi (Firestore), inviti, battito e ora del server
- `firestore.rules`: regole Firebase (account, amici, sfide); si incollano a mano nella console Firebase
- `js/cronaca.js`: cronologia dettagliata del duello (🕒; blu = tu, rosso = avversario) e log completo in testo dei replay (📝)
- `js/lingering.js`: finestra ⏳ «Effetti ancora attivi» nel duello; i dati li dà `lingering()` in `core/motore.js` (script Lua `LNG_LUA`)
- `js/sperimentale.js`: modalità Sperimentale e Test mani
- `js/video.js`: video MP4 dei replay
- `js/tempio-gatto.js`: il gatto nero della stanza Gioca (tema Tempio): pose, passo, comportamento
- `js/tempio-finestra.js`, `assets/tempio/cielo-*.webp`: la finestra tonda di Gioca, il cielo con alba e tramonto veri del Nord Italia, sole e luna che passano e la luce che li segue (luna: mappa USGS e Clementine, pubblico dominio); nuvole e luna le rifà `tools/cielo.py`
- `js/gatto-pelo.js`: pelo a strati, testa scolpita, orecchie e baffi del gatto
- `js/tempio-egizio.js`: dettagli egizi del tema Tempio (colonne, fregi, divinità, targhe d'oro, papiro)
- `js/tempio-pietra.js`, `assets/tempio/`: pietra nera venata, oro ed ebano del Tempio, mappe PBR già pronte (in `m/` la misura per i telefoni);
  si rifanno con `node tools/pietre.cjs` (disegni in `tools/pietre.js`)
- `js/tempio-glifi.js`: geroglifici dal carattere Noto Sans Egyptian Hieroglyphs (licenza OFL, `assets/OFL-geroglifici.txt`) e calcolo del rilievo
- `js/audio.js`: musica (`music/`, elenco `music/playlist.json` fatto dall'automazione), musica del menu ed effetti sonori; clic del menu (`assets/suoni/`)
- `js/dado.js`: Roll The Dice (dadi 3D per chi inizia)
- `js/home.js`, `js/home3d.js`: particelle e sfondo 3D della schermata principale
- `js/terreni.js`: terreni epici del duello (si carica solo se accesi); anteprime in `assets/terreni/`
- `js/combo.js`: «🧩 Combo» nella scheda Deck: schermata, schema a blocchi, salvataggio in `dl3d-combo` (solo sul dispositivo)
- `js/combo-lettura.js`: legge il log dell'app o gli appunti a mano e ricava passi, campo finale e interruzioni (dal testo inglese delle carte)
- `js/nomi-carte.js`: nomi ufficiali delle carte che nel motore hanno ancora quello provvisorio (per la scheda Combo)
- `js/sleeve.js`: sleeve dei deck (elenco, scelta, holo); immagini in `assets/sleeve/`, disegno sulle carte 3D in `js/scena.js`
- `js/analisi.js`: «📊 Analisi» di un deck: probabilità della mano iniziale, ruolo delle carte (correggibile), composizione
- `js/esito.js`: conto dei Life Points che va a zero e scritta VITTORIA / SCONFITTA / PAREGGIO
- `js/finali.js`: scene dei colpi finali su Forgia di brace, Ghiacciaio, Marmo e oro, Ossidiana viola (con `js/finali/`): **scollegate dalla 1.1.0**, l'app non le carica
- `js/terreni-bordi.js`: cornici, fregi e angoli dei terreni epici, uno stile per tema
- `js/terreni-kit.js`: parti in comune dei terreni epici: pietre, cristalli, rocce, metalli, riflessi, particelle, fulmini, fasci di luce
- `js/terreni-scenari.js`: scenari e oggetti sui piedistalli di ogni terreno (spade, lanterne, bracieri, cristalli…)
- `js/terreno-foresta.js`: alberi, funghi luminosi, felci, erba, raggi di luna e occhi nel buio della «Foresta oscura»
- `js/terreno-marmo.js`: terreno «Marmo e oro» (marmi venati disegnati dal codice, campo, colonne, arredi, pavimento con la sabbia, fuochi)
- `js/terreno-vetta.js`: terreno epico «Vetta Antica» (rovine sopra le nuvole)
- `js/jukebox.js`: pannello del jukebox e musiche aggiunte da chi gioca
- `js/tempio-jukebox.js`: il jukebox del Tempio in 3D e lo spartito sul papiro
- `js/tempio3d.js`: tema Tempio, una stanza 3D per ogni scheda della home
- `js/tempio-scrigno.js`: interno dello scrigno, gradinata coi deck 3D in piedi e vista di fronte
- `js/tempio-arredi.js`: teschio scolpito e oggetti della stanza delle Impostazioni (vasi, ossa, lanterne)
- `assets/modelli/teschio.bin`: teschio 3D del tema Tempio, alleggerito dal modello «Skull» di Vladimir Petkovic (Khronos glTF Sample Assets, licenza CC0 1.0); lo legge `teschioGeo()` in `js/tempio-arredi.js`
- `js/indietro.js`: gesto «indietro» dal bordo sinistro (Deck e Replay); su PC clic fuori dal riquadro = indietro (`clicFuori`)
- `js/dorso.js`: retro delle carte disegnato (di riserva al retro originale `assets/dorso-konami.webp`)
- `core/combo-libro.js`: combo della CPU Difficile; `core/combo-destiny.js`: quelle del deck Destiny HERO (prova: `node tests/destiny.mjs`)
- `tests/partite.mjs`: situazioni prese dalle partite commentate dall'utente, rigiocate nel motore vero (`node tests/partite.mjs [nome]`, `LOG=1` mostra le mosse)
- `CHANGELOG.md`: cosa cambia in ogni versione; `CLAUDE.md`: regole per chi sviluppa
- `tests/cpu-edison.mjs`: comportamento della CPU in Edison (distruzioni, Enemy Controller, bluff) a ogni livello (`node tests/cpu-edison.mjs [nome]`)
- `tests/edison.mjs`: ruling Edison provati nel motore vero (`node tests/edison.mjs [nome]`, `RV=6` usa le regole di prima)
- `tests/partita-3d.cjs`: duello intero nel browser, con deck, sleeve e replay a scelta (`MIO=sample CPU=sacred REPLAY=1`, elenco nel file)
- `tests/duello-a-due.mjs`: due motori separati giocano lo stesso duello (`node tests/duello-a-due.mjs [quanti] [nome]`); `tests/duello-a-due-3d.cjs`: lo stesso con due finestre del browser
- `tests/musica-a-due.cjs`: nel duello a due ognuno ha la sua musica
- `tests/tasto-duello.cjs`: il tasto che inizia il duello ha la scritta in ogni tema
- `tests/importa.cjs`: importare un deck con schermo e tocco da iPhone
- `tests/versioni.mjs`: l'effetto delle carte dipende solo dal formato (Edison = di allora, Modern = di oggi)
- `tests/formati.mjs`: il riquadro «Edison / Modern» spiega tutte le carte che il motore tratta in modo diverso; `tests/formati-3d.cjs`: il riquadro nell'app vera
- `tests/formato-sfida.cjs`: scelta Edison o Modern quando si crea la sfida
- `tests/regole-sfide.mjs`, `tests/sfida-online.cjs`: regole e sfida online su un Firebase finto (`tests/LEGGIMI-emulatore.md`)
- `tests/mazzi-prova.mjs`: i deck usati dalle prove
- `tests/mazzi-3d.cjs`: prova della fase 4 (deck dal dispositivo, `.ydk`, errore di accesso, duello, offline)
- `js/scena.js`: scena 3D (tavolo, telecamera con inquadratura automatica, particelle, effetti)
- `js/vista.js`: trasforma gli eventi del motore in animazioni e allinea il tavolo allo stato del duello
- `js/scelte.js`: finestre e pulsanti per rispondere al motore (catena, bersagli, zone, posizione, …)
- `js/carte.js`: texture delle carte; immagini da `assets/cards` e `img/card` se ci sono, altrimenti faccia disegnata
- `tests/zoom-3d.cjs`: prova dello zoom a due dita con tocchi veri di Chromium
- `demo.html`: la demo grafica della fase 0
- `tools/scarica-immagini.py`: scarica da YGOPRODeck le immagini delle carte per il tavolo 3D
- `core/motore.js`: il motore del duello senza grafica. La vista si collega con `setUI({...})` (ganci: render, ask, toast, showEnd, …),
  legge gli eventi da animare in `getDuel().fx` e risponde con `answer()`
- `core/motore-worker.js`: corsia separata dove la CPU Difficile prova le sue alternative
- `vendor/sqljs/`: sql.js 1.10.3 (licenza MIT), in locale per funzionare offline
- `tests/`: prove automatiche (`npm install && npm test`, servono rete e Node 18+)
  - `confronto.mjs`: il motore estratto gioca esattamente come `duel.js` di Duelist Lab v141 (CPU contro CPU, stesso seme)
  - `api.mjs`: un duello intero passando solo dall'API pubblica, come farà la vista
  - `browser.html`: CPU Difficile con il Worker, da aprire nel browser con un server locale
  - `partita-3d.cjs`: un duello intero nella pagina 3D con Playwright (errori, schermate)
- `config.js`: nomi per i dati nel browser e versione del motore copiato
- `vendor/three.min.js`: Three.js r149 (licenza MIT, `vendor/three-LICENSE`), in locale per funzionare offline
- `assets/demo/`: immagini delle carte usate dalla demo
- `js/ritaglio.js`: ritaglia l'illustrazione dalla carta intera
- `assets/cards/`: immagini delle carte per il tavolo 3D (per ora quelle del deck di prova)

## Immagini delle carte nel 3D

YGOPRODeck non dà al browser il permesso (CORS) di usare le sue immagini come texture WebGL.
Nella mano e nelle finestre si usano direttamente; sul tavolo 3D solo immagini dello stesso sito:
- **`img/card/`: le carte intere** (circa 15.000, 360 px, WebP, circa 450 MB): la faccia delle carte sul tavolo, identica a quella vera.
  Da qui si ritagliano anche le illustrazioni (`js/ritaglio.js`). **Non stanno nella repo**:
  le scarica l'automazione `.github/workflows/pubblica.yml` (con `tools/immagini-sito.py`) a ogni pubblicazione,
  solo quelle che mancano, e le tiene da parte nella cache di GitHub. Il 2 di ogni mese aggiunge le carte nuove.
- `assets/cards/`: le carte del deck di prova, con la carta intera (`tools/scarica-immagini.py`).

Sul tavolo la carta è la carta intera se c'è, altrimenti una cornice disegnata (nome, Livello, ATK/DEF).

**Impostazione necessaria:** Settings → Pages → Source = «GitHub Actions» (il sito lo pubblica l'automazione, non più il ramo).
- `engine/`, `errata.json`, `icons/`: da Duelist Lab

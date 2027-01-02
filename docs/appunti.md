# Appunti di lavoro

Gli appunti di ogni lavoro, dal più recente: cosa è cambiato, scelte, prove, limiti noti.
Il riassunto per versione è in [`CHANGELOG.md`](../CHANGELOG.md); le istruzioni della CPU sono in [`cpu-istruzioni.md`](cpu-istruzioni.md).
Le cose ancora aperte sono in [`da-fare.md`](da-fare.md).

## 02/01/2027 · 1.9.0 · ricerca per espansione e «Tutti i formati»
- **Richiesto dall'utente:** «Tutti i formati» scelto all'inizio nella ricerca carte; ricerca per espansione con l'anno di fianco, uscite TCG dalla più recente alla più vecchia.
- **Dati:** `cardsets.php` di YGOPRODeck (circa 1040 uscite), letto la prima volta che si apre l'elenco. Le uscite future sono segnate «In arrivo il…», quelle senza data stanno in fondo. Il numero di carte è quello dichiarato dal sito: può contare anche le ristampe della stessa carta, quindi a volte è più alto delle carte mostrate.
- **Elenco al posto delle carte**, non una tendina: con mille voci una tendina sul telefono non si può cercare.
- **Legendary 5D's Decks:** nel database del sito il nome è scritto male e la ricerca per nome non trova nulla. In `js/espansioni.js` (`A_MANO`) ci sono i numeri delle sue 104 carte. Le altre espansioni con apostrofi, & e simboli sono state controllate una per una e rispondono.
- **Formati:** «Tutti» non mette i bollini della banlist e comprende le carte uscite solo in Giappone; «Modern» = uscite in TCG (`format=tcg`). Nei deck Modern la ricerca resta com'era, senza questo limite.
- **Limiti:** sei uscite (per esempio «Adidas collaboration card») sono in elenco ma il sito non ha carte collegate: esce «Nessuna carta trovata».
- **Provato:** `tests/espansioni.cjs` (nuovo), nome insieme a espansione in italiano e inglese, foto su telefono e PC, `npm test`. Non visto su un telefono vero.

## 02/01/2027 · 1.8.1 · luna vera e cielo all'ora del Nord Italia
- **Richiesto dall'utente:** luna realistica (quella disegnata con le formule sembrava finta), movimento lungo tutta la notte, buio di notte e luce di giorno come nel Nord Italia.
- **Luna:** `tools/cielo.py` proietta su una sfera la mappa `moon_4k.jpg` di Stellarium (USGS e Clementine, pubblico dominio). È sempre piena: la fase vera non è seguita. Nome di file nuovo perché le immagini di `assets/` restano nella copia salvata.
- **Ora:** `oggi()` in `js/tempio-finestra.js` calcola alba e tramonto a 45,5° N 9,5° E, in ora universale: ora legale e fuso del dispositivo non contano. Il chiarore comincia 45 minuti prima dell'alba, giorno pieno dopo un'ora e mezza; al tramonto il contrario. La luna sorge al tramonto e cala all'alba (semplificazione).
- **Luce più fisica** (chiesta dall'utente, «non così diretto»): `fascio()` è una campana integrata lungo la vista, con bordo che si allarga, calo con la distanza, diffusione in avanti (Henyey-Greenstein) e colori appena separati sul bordo; l'alone è la formula della luce sparsa da un punto. Di notte il fascio è più largo che di giorno. Il faro ha la penombra al massimo. Una campana larga anche per l'alone lasciava una macchia scura sopra la finestra: scartata.
- **Carta «???» in Carte** (segnalata con una schermata): schede finte di YGOPRODeck (ce n'è più di una, con numeri diversi), segnaposto per le carte non rivelate nei tornei. Escluse dal nome in `api()` di `js/deckbuilder.js`; l'elenco continua a caricarsi scorrendo anche se la prima pagina ha 59 carte invece di 60.
- **Suono di passaggio:** al 70% di prima (`suoniMenu` in `js/audio.js`), chiesto dall'utente; segue come sempre «Effetti sonori» e «Volume generale».
- **Ombre:** rifatte solo quando l'astro si è spostato (ogni 20 secondi circa), quindi il costo misurato nella 1.8.0 sparisce.
- **Provato:** orari di quattro giorni dell'anno, `tests/finestra.cjs`, foto su PC e telefono, uso offline, `npm test`, `tests/mazzi-3d.cjs`, `tests/clic-menu.cjs`. Non visto né ascoltato su un telefono vero.

## 02/01/2027 · 1.8.0 · finestra tonda con sole e luna che passano
- **Richiesto dall'utente:** dopo otto bozze (tonda o laterale, per alba, giorno, tramonto, notte) ha scelto la tonda, senza il cerchio dorato interno; sole e luna non fermi, devono passare, e la luce nella stanza deve variare di conseguenza.
- **Scelte:** un giorno dura 180 secondi (`GIORNO` in `js/tempio-finestra.js`), metà sole e metà luna, e parte dall'ora vera. Sole a sinistra → raggio verso destra, e viceversa. I colori dei momenti stanno in `MOMENTI`. La laterale è stata scartata anche perché sul telefono non si vedeva.
- **Leggerezza:** nessuna luce in più: in Gioca il faro del soffitto (`sole` in `js/tempio3d.js`) diventa il sole o la luna, e uscendo torna al suo posto mentre è spento. Il raggio è una formula sola per punto (la bozza ne faceva 56 passi). Le ombre si rifanno ogni 120 ms, 300 sui telefoni.
- **Misure (Chromium senza scheda grafica, schermo piccolo, tre giri alternati con la 1.7.1):** fotogramma da 150-167 a 183-200 ms; togliendo solo il rifacimento delle ombre torna a 150. Lì le ombre si rifanno a ogni fotogramma; a 60 al secondo, sul telefono, sarebbe uno su 18.
- **Provato:** `tests/finestra.cjs`, foto di tutte le ore su PC e telefono, cinque colori, Grafica Alta, Auto e Media, cammino Gioca → Impostazioni → Gioca, uso offline, `tests/mazzi-3d.cjs` e `npm test`.
- **Limiti:** non visto su un telefono vero. Il raggio si ferma su altare, tavolo, deck e colonne (scritti a mano nel programma `aria`): spostandoli va aggiornato; il gatto non lo ferma. Per fermare l'ora nelle prove: `ORA.fissa` (0 mezzanotte, 0,5 mezzogiorno).

## 02/01/2027 · 1.7.1 · niente clic sulle carte
- **Richiesto dall'utente:** via il clic toccando una carta. Le carte sono nell'elenco `CARTA` in `js/audio.js`; i deck (anche quelli con la carta in copertina) lo tengono.
- **Provato:** `tests/clic-menu.cjs` (carta della Banlist; in Carte l'elenco non si è caricato, ma il pulsante è dello stesso tipo) e `npm test`.

## 02/01/2027 · 1.7.0 · clic e passaggio nel menu
- **Richiesto dall'utente**, coi suoi due file audio: clic su tutto ciò che si apre, suono di passaggio sui cinque tasti in basso; non a vuoto, non in duello, solo nel menu.
- **File:** `assets/suoni/click.wav`, tagliati 0,23 secondi di silenzio all'inizio (il clic sarebbe arrivato in ritardo). `passaggio.wav`: abbassato di 3,5 dB (l'originale superava il massimo) e sfumato dopo 0,95 secondi, dove è già quasi muto. WAV e non MP3, che aggiunge un altro po' di silenzio.
- **Cosa suona** (`siPreme()` in `js/audio.js`): pulsanti, link, tendine, caselle e tutto ciò che ha il cursore a mano; gli oggetti 3D passano da `home3dOnPick` (se cambiano scheda fanno il passaggio). Non suonano volumi, caselle di testo, tocchi a vuoto e la scelta del dado, che ha già i suoi suoni.
- **Provato:** `tests/clic-menu.cjs` nel browser automatico (conta i suoni partiti) e `npm test`. Non ascoltato su un telefono vero.

## 02/01/2027 · 1.6.1 · carta fuori posto se coperta mentre attacca
- **Segnalato dall'utente** con una schermata: Libro della Luna sul mostro della CPU che attacca, la carta coperta resta fuori dalla casella.
- **Causa:** nell'attacco la carta segue la «guida» del mostro scoperto (arretra di 0,35 e si solleva). Coperta la carta, `decorate()` in `js/vista.js` toglie la guida e nessuno la riportava indietro.
- **Correzione:** `alPosto()` la fa tornare al centro in 0,3 secondi.
- **Provato:** `tests/coperta-in-attacco.cjs` nel browser automatico (KO sulla 1.6.0, OK ora; anche l'attacco annullato col mostro scoperto) e `npm test`. Lo stato del campo lo mette la prova: non è stata giocata davvero la carta Libro della Luna.

## 02/01/2027 · 1.6.0 · pietra nera e materiali PBR nel Tempio
- **Richiesto dall'utente:** stanze con albedo, ruvidità, metallo e ambient occlusion; pietra a mattoni con venature realistiche, non bucherellata, nerastra. Deve essere fluido, soprattutto da mobile.
- **Mappe già pronte** (`assets/tempio/`, 1024 punti; `m/` 640 punti per i telefoni, tutte nella copia offline): le disegna `tools/pietre.js`, le salva `tools/pietre.cjs`. Calcolarle nell'app costava circa 6 secondi di processore contro 2,5.
- **Due letture per punto invece di quattro:** ombra delle fughe dentro il colore; rilievo (rosso, verde) e ruvidità (blu) uniti in un'immagine sola (`unisci()` e `pbr()` in `js/tempio-pietra.js`). Metallo fisso per materiale: oro 1, pietra 0. La prima versione, con tre mappe separate, era più lenta di quella pubblicata.
- **Scatto entrando in una stanza:** erano i programmi della scheda grafica preparati sul momento. `scalda()` in `js/tempio3d.js` disegna in anticipo ogni materiale in un quadratino invisibile, uno ogni 50 ms. Entrando in Deck i programmi nuovi passano da 6 a 0, in Impostazioni da 7 a 1.
- **Telefono:** riflesso del pavimento a un terzo invece che a metà. **Auto:** dopo la luce RTX si riducono i punti disegnati (75%, poi 60%); si misura solo a stanze preparate.
- **Misure (Chromium senza scheda grafica, schermo da telefono piccolo, tre giri alternati con la 1.5.0):** scatto peggiore verso Deck da circa 850 a 500 ms, verso Impostazioni da 830 a 655; fotogramma da fermo alla pari nelle stanze misurate (Gioca, Deck, Impostazioni).
- **Limiti:** sono tempi di un computer senza scheda grafica, servono solo al confronto; la fluidità vera va vista su un telefono. Le immagini di `assets/` restano nella copia salvata per sempre: se si rifanno le pietre, cambiare nome alla cartella. La parete dietro gli ingranaggi di Impostazioni ha ancora i blocchi grandi.

## 01/01/2027 · 1.5.0 · deck per formato in Gioca
- **Richiesto dall'utente:** con «Formato» Modern l'elenco mostra solo i deck Modern e sul tavolo vanno gli ultimi due usati in Modern; idem per Edison.
- **Dati:** `dl3d-deck-pick` ora è `{ mine, opp, modern: {mine, opp}, edison: {mine, opp} }` (viaggia con le impostazioni dell'account; le versioni vecchie leggono solo `mine`/`opp`).
- **Da dove arrivano i due deck** (`ultimi()` in `js/menu.js`): quelli ricordati; la prima volta quelli dell'ultimo replay di quel formato, riconosciuti dalle carte (i replay non hanno il nome del deck); altrimenti i primi due dell'elenco, col deck di prova in fondo.
- **Nessun deck di un formato:** il formato cambia lo stesso, i deck sul tavolo restano e un avviso lo dice.
- **Provato (browser automatico, tema Tempio, telefono e PC col tavolo 3D):** tocco su «Formato», elenchi filtrati, ultimi deck dal replay e ricordati dopo la ricarica, Inverti, «Gioca con questo deck» di un altro formato, deck eliminati, nessun deck; `npm test`, `importa.cjs`, `formato-sfida.cjs`, `mazzi-3d.cjs` (aggiornata: cercava la vecchia finestra d'importazione). **Non provato:** telefono e PC veri, passaggio tra dispositivi con l'account.

## 01/01/2027 · 1.4.0 · volume generale
- **Richiesto dall'utente:** un volume unico per tutto. Impostazione `volume` (0–1, manca = 1), salvata nell'account come gli altri volumi.
- **Come:** in `js/audio.js` un ultimo regolatore (`generale`) prima delle casse: ci passano le due musiche e gli effetti. Un suono nuovo va collegato lì, non a `ctx.destination`.
- **Provato (browser automatico, file audio finto):** misurato il segnale in uscita: metà al 50%, zero da muto anche con un effetto, 30% dopo la ricarica, su telefono e PC; comandi nelle Impostazioni e nel duello; `npm test`. **Non provato:** ascolto su telefono e PC veri, passaggio tra dispositivi con l'account.

## 01/01/2027 · 1.3.0 · ordini della banlist, effetti solo in inglese
- **Richiesto dall'utente:** ordinare la banlist per data di uscita, a blocchi con la data davanti, o per tipo. «Data di uscita» si poteva leggere in due modi (uscita della carta o della lista che l'ha colpita): ci sono tutti e due.
- **«Entrata in banlist»** = la lista da cui la carta ha lo stato di oggi senza interruzioni, ricavata confrontando tutte le liste (83 TCG dal 2002, 89 OCG dal 1999) in `tools/banlist.mjs`. Le liste nuove la ereditano (`daQuando` in `js/banlist.js`).
- **Uscita della carta:** da YGOPRODeck; per il TCG vale la più vecchia tra la sua data e quella dei set (Dark Magician of Chaos risultava del 2005, è del 2004).
- **Yugipedia blocca chi fa troppe richieste di fila:** lo strumento chiede 50 pagine per volta con una pausa. L'app ne fa 4 ogni 12 ore.
- **Effetti:** il testo italiano di YGOPRODeck a volte è tradotto a metà (Amorphage Goliath). Ora si tiene solo quello inglese; i nomi restano in italiano con l'inglese sotto.
- **Provato (browser automatico):** i quattro ordini sulle tre liste, telefono e PC; verso, ricerca, ordine ricordato dopo la ricarica; aggiornamento vero da Yugipedia e senza; effetto inglese anche per una carta salvata prima solo in italiano; `tests/banlist.mjs`, `carte-edison.mjs`, `formati.mjs`, `npm test`. **Non provato:** telefono e PC veri.
- **Limiti:** Mitsurugi Prayers non ha la data OCG nella fonte («Data non disponibile»).

## 01/01/2027 · 1.2.0 · Deck › Banlist e scheda News vuota
- **Richiesto dall'utente:** banlist Modern, Edison e OCG con la data, prima in una sezione News, poi spostate dentro Deck come quarta categoria; News resta come quinta scheda con «Work in progress». Dalla scheda della carta, «Edison: …» e «Modern: …» portano alla banlist.
- **Fonte: Yugipedia**, non YGOPRODeck: ha una pagina per lista con data e stato precedente (`{{Limitation list}}`), e accetta le richieste dal browser. Il 1º gennaio YGOPRODeck aveva ancora l'OCG di ottobre e non segnava tre Maliss nel TCG. È un wiki: una pagina con meno di 50 carte o senza data viene scartata.
- **File:** `js/banlist.js` (lettura, aggiornamento, `copie(formato, id)` usata anche dai controlli dei deck), `js/banlist-dati.js` (copia nell'app, creata da `tools/banlist.mjs`), `js/banlist-vista.js` (pagina). L'elenco `EDISON_BAN` in `deckbuilder.js` è stato tolto dopo aver controllato che i limiti fossero identici.
- **Chiavi:** `dl3d-banlist` ha una forma nuova (`v: 2`; quella vecchia si ignora), `dl3d-ban-vista` serve per il pallino.
- **News:** nel tema Tempio non ha una stanza. Si resta dove si è, dietro al velo (`home3dTab(-1)`). L'animazione d'ingresso è da decidere con l'utente.
- **Provato (browser automatico):** PC e telefono, temi Tempio (anche con le stanze 3D), grafite e perla; i tre formati, ricerca, filtro, cambi, scheda → banlist → ritorno (dalla ricerca e da un deck); senza internet; data finta di dicembre 2026 con la lista OCG annunciata. `tests/banlist.mjs`, `carte-edison.mjs`, `formati.mjs`, `npm test`. **Non provato:** telefono e PC veri, account vero.
- **Limiti:** in OCG la data di controllo è quella di Yugipedia, aggiornata dai suoi volontari. L'OCG non vale per i deck.

## 01/01/2027 · 1.1.1 · Edison: «Non utilizzabile» per le carte uscite dopo
- **Segnalato dall'utente** su Ame no Habakiri no Mitsurugi: «Edison: Libera». Si guardava solo la banlist di marzo 2010, quindi tutto il resto risultava libero.
- **Scelta:** elenco fisso in `js/carte-edison.js`, non un controllo sulla data. Le date di YGOPRODeck sono sbagliate per alcune promo (Thunder King Rai-Oh, Genesis Dragon, Exodius), e il secondo Hidden Arsenal risulta di gennaio 2010 ma in America è uscito a luglio. La lista Edison di YGOPRODeck è quella a cui rimanda edisonformat.com. Le carte premio dei tornei ne sono fuori.
- **Provato:** `tests/carte-edison.mjs`; nel browser scheda di cinque carte, avviso e segni su un deck Edison con una carta di oggi; `npm test`, `formati.mjs`. L'aggiunta rifiutata non è stata provata a parte (usa lo stesso limite delle carte proibite).
- **Limiti:** l'avviso non blocca il duello: un deck Edison non valido si può giocare come prima. In Modern le carte mai uscite in America restano «Libera».

## 01/01/2027 · 1.1.1 · teste di Anubi sui vasi (tema Tempio)
- **Segnalato dall'utente:** «quei cosi neri» non si capivano. Erano un cono, una palla per naso e due coni per orecchie.
- **Come:** modello scolpito da `tools/anubi.py` (volumi fusi, 11.000 triangoli, 127 KB) in `assets/modelli/anubi.bin`, stesso formato di `teschio.bin`; il caricatore di `js/tempio-arredi.js` ora serve per tutti e due. Colori, occhi e righe li disegna il materiale (`anubiMat`) sulla forma. L'apertura del copricapo è scritta uguale nei due file: se si cambia in uno va cambiata nell'altro.
- **Vasi girati di più verso il centro:** visto di fronte il muso nero spariva.
- **Provato:** Chromium, PC (anche col jukebox aperto) e schermo da telefono, nessun errore. **Non provato:** telefono vero e fluidità.

## 01/01/2027 · 1.1.0 · «Grafica enhanced» per i terreni epici, scheda della carta in orizzontale su PC
- **Richiesto dall'utente:** sugli schermi piccoli lava, effetti e dettagli distraevano. Prima preparata come 1.0.6 automatica sui telefoni (mai pubblicata), poi trasformata in un interruttore acceso di base: chi vuole lo spegne.
- **Interruttore:** impostazione `terrRicca` (manca = accesa). `js/app.js` → `preparaTerreno(..., ricca)` in `js/scena.js` → opzione `sobrio` di `crea()` in `js/terreni.js`. `js/cloud.js` non la salva nell'account (`senzaLocali`): così si può spegnere sul telefono e tenere accesa sul PC.
- **«Campo Clean, no scene»** (era «Ambiente animato», al contrario): acceso = tavolo blu di base. Prima, spento l'ambiente, restavano pietra, colonne e colori del tema: non era il «campo basic blu» chiesto. Usa ancora `terrFx` (falso = Clean acceso). Con Clean acceso la scelta del terreno e «Grafica enhanced» sono bloccate.
- **Scene dei colpi finali tolte** («al momento non mi interessa»): via interruttore, richiami in `js/vista.js` e file dal service worker. I file `js/finali.js` e `js/finali/` restano nella repo, scollegati, se un giorno si rivogliono.
- **Cosa toglie Grafica enhanced spenta:** disegni e tacche nelle caselle, punte della cornice, scogli, cascate, crateri, nebbia, aurora, fulmini, fasci di luce, riflessi, oggetti vicino al campo. Lago e pavimenti hanno uno shader più calmo (`SOBRIO`). Restano colori del tema, cornice, medaglione, piedistalli e architettura ai lati.
- **Scheda della carta (`#dbpeek`):** solo stile, griglia da 900 px in su con schermo orizzontale e alto più di 520 px; da 1200 px il confronto diventa la terza colonna. Su telefoni e schermi verticali resta com'era. La scheda del duello (`.sheet.zoom`) era già orizzontale.
- **Provato (browser automatico):** tre duelli veri su telefono partendo dagli interruttori (ricco, meno effetti, Clean); gli 8 terreni con meno effetti anche su PC; Clean acceso blocca le altre scelte e resta dopo la ricarica; scheda con e senza confronto a sette misure di schermo; `formati-3d.cjs`; `npm test`; un duello intero fino al colpo finale e alla schermata di fine (`partita-3d.cjs`).
- **Non provato:** telefono e PC veri, fluidità e batteria; l'account vero (che l'interruttore non passi da un dispositivo all'altro è controllato solo nel codice).
- **Limite:** le anteprime nelle Impostazioni mostrano sempre la versione completa.

## 01/01/2027 · 1.0.5 · confronto Edison / Modern solo nel deck building
- **Richiesto dall'utente:** sul telefono, in duello, la scheda era troppo piena. Tolti etichetta e riquadro da `js/scelte.js` (duello, replay e Side usano la stessa scheda). Resta il testo giusto per il formato (`testoDuello`).
- **Provato:** `formati-3d.cjs` (telefono Edison, PC Modern): in duello nessun confronto e testo giusto, nell'editor e nella ricerca il riquadro c'è ancora; `npm test`. Telefono vero no; Side e replay non provati a parte.

## 31/12/2026 · 1.0.4 · tasto giallo senza scritta su iPhone
- **Segnalato dall'utente** con una schermata di Safari su iPhone (1.0.2, tema Tempio): tasto «Inizia il duello» vuoto.
- **Causa probabile, non riprodotta:** la scritta era aggiunta dallo stile (`::after`) dentro un testo a grandezza zero. Ora ci sono due scritte vere in `index.html` e il tema mostra la sua.
- **Provato:** Chromium con schermo da iPhone, telefono in orizzontale e PC, temi Tempio e grafite; il tocco avvia il duello. **Non provato:** Safari e iPhone veri.

## 31/12/2026 · 1.0.3 · importare i .ydk da iPhone
- **Segnalato dall'utente:** da iOS l'import dei .ydk non va.
- **Causa probabile, non confermata:** il campo del file era creato al volo e mai messo nella pagina; su iOS può perdere il file scelto. Ora sta nella finestra e si tocca lui, senza `click()` dal codice. Nessun filtro sul tipo, come prima.
- **Via di riserva:** testo incollato o codice `ydke://` (`testoYdk` in `js/mazzi.js`). Un pezzo solo, `js/importa.js`, per la sezione Deck e per la scelta del deck.
- **Provato:** `importa.cjs` in Chromium con schermo e tocco da iPhone 13 (file, `.ydk.txt`, a capo di ogni tipo, file sbagliato, testo, ydke, dalla scelta del deck); `npm test`. **Non provato:** Safari e iPhone veri.

## 31/12/2026 · 1.0.2 · l'effetto lo decide solo il formato
- **Regola dell'utente:** i deck Edison devono avere per forza gli effetti Edison, i deck Modern quelli recenti.
- **Versioni scelte nel deck (`versions`):** i deck importati da Duelist Lab potevano chiedere una versione diversa. Dalle regole versione 14 `resolveDeck` le ignora e guarda solo il formato; in Modern una carta col numero della versione Edison diventa quella di oggi. I replay vecchi restano com'erano.
- **Controllo delle errata:** delle carte di `errata.json` uscite entro aprile 2010 e non ancora gestite, 11 hanno un effetto davvero diverso e sono tutte vietate in Edison: aggiunte in `ED_ORIG14`. Le altre (Dragon Seeker, Emissary, Toon World, Splendid Venus, Wulf…) nel testo TCG stampato allora fanno la stessa cosa: non toccate.
- **Scheda in duello:** `testoDuello` in `js/formati.js`. Se cambia solo il ruling e c'è un effetto da colorare resta il testo del motore.
- **Provato:** `versioni.mjs` (anche per la CPU Difficile); `edison.mjs` 181 situazioni, 11 nuove (con `REG=modern` ne falliscono 10: Crush Card Virus passa anche lì perché il risultato controllato è lo stesso); `cpu-edison.mjs`; `duello-a-due.mjs`; `npm test`; `formati-3d.cjs`; un duello Edison intero nel browser. Telefono vero no.
- **Limiti:** in uno stesso duello le regole sono una sola e seguono il tuo deck (o la scelta fatta a mano nel menu): contro una CPU con un deck dell'altro formato, anche il suo segue le tue. Per le errata si dipende dalle versioni originali presenti in ProjectIgnis.

## 31/12/2026 · 1.0.1 · nei deck Edison si vede subito l'effetto Edison
- **Richiesto dall'utente.** Prima in alto c'era sempre il testo di oggi in italiano, anche in un deck Edison. Ora per le 41 carte del riquadro c'è il testo stampato all'epoca (`testoEdison` in `js/formati.js`), con l'etichetta «Effetto Edison». Vale per il deck, per «Aggiungi carte» e per la scheda Carte col filtro Edison.
- **Scelta:** testo in inglese, perché una versione italiana di allora non c'è nei dati. Le carte che non cambiano restano in italiano. I deck Modern sono come prima.
- **Provato:** `formati-3d.cjs` (telefono Edison, PC Modern): deck, ricerca nella scheda Carte e duello; `formati.mjs`; `npm test`. Non provati: telefono vero; «Aggiungi carte» dentro il deck (stessa scheda).
- **Limite:** l'immagine della carta è quella di oggi, col testo di oggi stampato sopra.

## 31/12/2026 · 1.0.0 · numeri di versione
- **Perché:** il numero in mezzo saliva a ogni pubblicazione, anche per i ritocchi, ed era arrivato a 111. La regola nuova è in `CLAUDE.md`.
- **Controllato nel codice:** l'app confronta le versioni solo per uguaglianza (`js/sfida.js`, nomi della cache), mai per grandezza: il salto non rompe niente.
- **1.0.0:** pubblicata subito su richiesta dell'utente; cambia solo il numero.
- **Provato:** `npm test`; avvio nel browser automatico con il numero nuovo a schermo e un aggiornamento dalla 0.111.0 già installata. Telefono vero no.

## 31/12/2026 · 0.111.0 · differenze tra Edison e Modern nella scheda della carta
- **Richiesto dall'utente:** toccando una carta come Sangan, vedere come cambia tra Edison e Modern; mostrare sempre il testo originale dei due formati, in inglese se l'italiano non è sicuro.
- **Quali carte (41):** solo quelle che il motore tratta davvero in modo diverso: 20 con la versione originale (`ED_VERSIONI`) e 21 con lo script ritoccato per i ruling (`EDISON_*`). Le differenze in italiano sono in `js/formati.js`: aggiungendo una carta al motore va spiegata anche lì, altrimenti `tests/formati.mjs` fallisce.
- **Testo Edison:** `errata.json` → `edison`: l'ultima versione stampata entro aprile 2010 secondo le pagine «Card Errata» di Yugipedia e le date dei set di YGOPRODeck. Le ristampe tarde dello stesso set si riconoscono dalla scrittura coi due punti (dal 2011) e sono scartate. `modern` è una copia di riserva: se il motore è caricato vale il suo testo, che segue le errata nuove.
- **Errata recente trovata dalle prove:** gli script e i testi si scaricano da ProjectIgnis, che ha aggiornato Dandylion, Level Eater, Fishborg Blaster e Cyber-Stein (e Chaos Ruler, uscito dopo Edison). In Edison ora si usano le versioni originali (`ED_ORIG13`, regole versione 13). Tra i numeri della versione vecchia e nuova ci sono 10 di differenza: `codiciBase` li scambiava per illustrazioni alternative, ora conta solo sotto 10.
- **Fishborg Blaster:** a monte i due script sono invertiti (il limite è in quello vecchio); `fishborg` in `core/motore.js` li raddrizza e non fa più niente quando li correggeranno.
- **Provato:** `formati.mjs`; `formati-3d.cjs` (telefono Edison e PC Modern, editor e duello); `edison.mjs` con 3 situazioni nuove; le stesse con `REG=modern`, dove i limiti di oggi scattano; `npm test`; un duello Edison intero nel browser.
- **Non provato:** telefono vero; il riquadro dentro la schermata del Side (usa la stessa scheda del duello).
- **Limiti:** i replay salvati prima con queste quattro carte possono non tornare, perché lo script a monte è cambiato. Le regole generali (priorità, Union, Terreno unico) non sono di una carta sola e non compaiono.

## 31/12/2026 · 0.110.0 · emote accanto al Deck, spunte di lettura
- **Richiesto dall'utente:** emote di fianco al Deck e non in mezzo; la propria grande come la vede l'altro; spunta di lettura quando si apre la chat.
- **Emote:** `postoDeck()` (`js/vista.js`) dà il rettangolo del Deck sullo schermo; `mostra()` (`js/emote.js`) mette l'emote verso il bordo se c'è posto (PC, telefono orizzontale), altrimenti verso il campo (telefono in piedi).
  Senza tavolo (dadi, caricamento, Side) stanno in un angolo: la sua in alto, la mia in basso.
- **Spunte:** campo `letti` nella propria parte della stanza = numero dell'ultimo messaggio visto. Si scrive solo a chat aperta e pagina visibile. Nessuna regola Firebase nuova. L'avviso in alto non conta come lettura.
- **Ordine dei messaggi:** appena rientrati l'ora della stanza può non essere allineata: il messaggio nuovo prende sempre un numero più alto di quelli già visti (`dopoTutti` in `js/chat.js`).
- **Aperto:** in due giri di prova l'app si è bloccata una volta sulla finestra per accettare (sparita) e una volta sul secondo duello del match (non partito in 60 s). Mai più riprodotto: 37 avvii di sfida e 12 prove complete della chat a posto, anche con tre partite insieme. Causa non trovata; ora la prova scrive «BLOCCO» con cosa c'è sullo schermo.
- **Limiti:** le spunte ✓✓ servono a tutti e due la 0.110.0. La misura dipende dallo schermo: è identica a parità di schermo. L'ENDBOARD, larga, copre per 2-3 secondi qualche zona o i Life Points.
- **Provato (browser automatico, emulatore Firebase):** `sfida-online.cjs` tutte le parti, `formato-sfida.cjs`, `duello-a-due-3d.cjs`, `npm test`; posizione misurata su telefono in piedi, orizzontale e PC. Schermate guardate.
- **Non provato:** Firebase vero, telefoni veri, persone vere.

## 31/12/2026 · 0.109.0 · emote sempre, scelta del formato, musica di ognuno
- **Richiesto dall'utente:** emote in qualsiasi momento e da qualsiasi giocatore; musica scelta da ognuno, non più sincronizzata; «A cosa volete giocare? Edison/Modern» prima del duello, con le regole giuste.
- **Emote e chat:** i tasti stanno in `#duetasti`, fuori dal tavolo e sopra a tutto; si accendono appena ci sono tutti e due (`insieme()` in `sfida.js`), prima dei dadi. La mia e la sua emote hanno posti separati.
  Firestore regge circa una scrittura al secondo per documento: toccandone tante di fila parte l'ultima, una al secondo.
- **Formato:** prima lo decideva il deck. Ora si sceglie il formato e si vedono solo i deck di quel formato; senza deck di quel formato non si parte (prima si poteva entrare con un deck dell'altro).
- **Musica:** tolta tutta la parte «MUSICA INSIEME» della 0.105.0 (`js/audio.js` è tornato a com'era prima).
- **Difetto trovato e corretto:** resa dell'altro mentre l'app aspettava il tocco per pescare: il risultato restava fermo (`waitDrawTap` in `js/vista.js`).
- **Provato (browser automatico, emulatore Firebase):** `sfida-online.cjs` emote, chat, match, inviti, rivincita, rete, partita; `formato-sfida.cjs`; `musica-a-due.cjs`; `duello-a-due-3d.cjs`; `npm test`. Schermate guardate.
- **Non provato:** Firebase vero, telefoni veri, persone vere; emote durante una scena a schermo intero.

## 31/12/2026 · 0.108.0 · chat ed emote nel duello a due
- **Richiesto dall'utente:** mandare messaggi durante il duello.
- **Come (`js/chat.js`):** ognuno tiene i suoi ultimi 40 messaggi nella sua parte della stanza (`chat`), quindi nessuna regola Firebase nuova. L'ordine lo dà l'ora del server. Sostituisce i messaggi rapidi: le frasi pronte sono ora nella chat.
- **Emote (`js/emote.js`):** immagini scelte dall'utente (meme già in giro online), ridotte a 256 punti in WebP. Viaggia solo il nome, mai l'immagine; un nome fuori elenco non mostra niente. Una ogni 3 secondi; chi rientra non rivede quelle di più di 20 secondi prima.
- **Scelte:** 200 lettere a messaggio; al massimo una scrittura al secondo (quelli di fila partono insieme); il testo dell'altro è sempre testo semplice, mai HTML; sul telefono la tastiera si apre solo toccando il campo.
  La chat non finisce nel replay né nel log, e sparisce quando la stanza viene cancellata.
- **Provato (browser automatico, due account, emulatore Firebase):** `sfida-online.cjs` emote (tutte e 10, troppo in fretta, nome sconosciuto, fine partita), chat (ordine, codice HTML innocuo, da leggere, senza rete, Side, app chiusa e riaperta, fine match), match, rivincita, inviti, partita, rete;
  `duello-a-due-3d.cjs`; `musica-insieme.cjs`; `npm test`. Schermate guardate: telefono in verticale e in orizzontale, PC.
- `duello-a-due-3d.cjs`: tre duelli casuali hanno superato gli 8 minuti di limite (i due dispositivi erano pari); limite alzato a circa 21 minuti, poi due duelli su due finiti identici.
- **Non provato:** Firebase vero, telefoni veri, tastiera del telefono, persone vere.
- Con una domanda del gioco aperta 💬 e 😜 si spostano in alto a sinistra, sopra al velo: prima restavano coperti. A fine partita stanno nell'angolo, sopra al risultato (il riquadro copriva 💬: trovato dalla prova `chat`).

## 31/12/2026 · 0.107.0 · match al meglio di 3, Side, dadi, rivincita, messaggi (fase 3)
- **Richiesto dall'utente:** scegliere tra match unico e al meglio di 3, con il Side; più le rifiniture della fase 3.
- **Come:** la stanza resta la stessa per tutto il match e per le rivincite. Le scelte del duello k partono dal numero (k-1)*10000, così non servono regole Firebase nuove.
  Punteggio, deck dopo il Side e scelta di chi inizia stanno nei dati di ciascuno: se uno resta indietro di un duello, al rientro vale l'elenco più lungo.
- **Scelte:** Main ed Extra devono tornare allo stesso numero di carte. Tempo per il Side 3 minuti, poi parte col deck di quel momento o con l'ultimo valido. Pareggio: nessun punto, si rigioca.
  Resa = un duello, «Lascia il match» = tutto. La rivincita usa lo stesso deck salvato e i dadi. Il Side in cima alla schermata, per non scorrere 40 carte.
- **Dadi (richiesta dell'utente):** sempre, a giocatori collegati; chi vince sceglie primo o secondo, l'altro legge «Inizi tu» o «Inizia l'oppo». Niente scelta di chi inizia quando si manda la sfida. Nel match, dal secondo duello sceglie chi ha perso. I numeri li decide chi crea la sfida e viaggiano nella stanza; chi vince sceglie (dopo 30 secondi inizia da solo). Un esperto potrebbe truccarli: tra amici va bene.
- **Provato (browser automatico, due account, emulatore Firebase):** `sfida-online.cjs` match, rivincita, inviti, partita (duello intero dentro un match, con app chiusa e riaperta), rete; `duello-a-due-3d.cjs`; `musica-insieme.cjs`.
  Schermate guardate: telefono in verticale e in orizzontale, PC.
- **Non provato:** Firebase vero, telefoni veri, persone vere; pareggio e tempo del Side scaduto.
- **Difetto trovato e corretto (c'era dalla 0.105.0):** a fine brano, se i due dispositivi finivano quasi insieme, uno saltava due canzoni e restava muto fino a fine brano. Dopo la correzione `musica-insieme.cjs` 4 volte su 4.
- **Non fatto:** tempo per mossa, da decidere con l'utente.

## 31/12/2026 · 0.106.0 · sfida online tra amici (fase 2)
- **Richiesto dall'utente:** duello vero, in diretta, ognuno da casa sua, solo tra amici.
- **Come:** stessa logica della prova a due finestre; cambia la stanza (`js/stanza-online.js`, Firestore completo, stesse funzioni di `stanza-locale.js`).
  Firestore completo (440 KB) si carica solo per chi ha fatto l'accesso e ha almeno un amico.
- **Regole Firebase:** in `firestore.rules` c'è il file di `combo-lab` più il blocco «sfide tra amici». Nella console va aggiunto solo quel blocco, così
  non si toccano le altre app che usano lo stesso progetto. Il nome della stanza contiene i due id: le regole capiscono chi può entrare senza letture in più.
- **Scelte:** una scelta fatta non si può cambiare; mentre una viaggia le altre si raccolgono e partono insieme; battito ogni 25 s con l'ora del server (chi è sparito, orologio comune);
  chi guarda un messaggio per qualche secondo non rischia il duello: l'altro può chiuderlo solo dopo un minuto; stanze cancellate a fine duello, quelle abbandonate dopo 6 ore.
- **Sfide incrociate** nello stesso momento: resta quella di chi ha l'id più basso, all'altro compare l'invito.
- **Consumo:** circa una scrittura per scelta più 5 al minuto di battito. Un duello automatico di 438 scelte sta sotto le 500 scritture (piano gratuito: 20.000 al giorno, anche le cancellazioni hanno lo stesso tetto).
- **Difetti trovati dalle prove e corretti:** chi accettava rileggeva i propri dati prima della risposta del server; una finestra chiusa nell'istante di apertura si riapriva.
- **Provato (browser automatico, due dispositivi separati con due account, emulatore Firebase ufficiale):** `regole-sfide.mjs` 24 casi; `sfida-online.cjs` inviti, partita (438 scelte identiche,
  app chiusa e riaperta a metà), rete (connessione persa per oltre un minuto e tornata), musica; regole nuove mancanti: l'app lo dice. Anche `duello-a-due-3d.cjs`.
- **Non provato:** Firebase vero, telefoni veri, iPhone, persone vere.
- **Limiti:** ogni dispositivo conosce tutto il duello; nessuna notifica ad app chiusa; se finisce la quota giornaliera di Firebase il duello resta fermo.

## 31/12/2026 · 0.105.0 · duello a due: musica insieme
- **Richiesto dall'utente:** nel multiplayer la stessa musica per tutti e due, sincronizzata.
- **Come:** ci si scambia solo ordine dei brani, quale suona e quando è cominciato; ognuno calcola il punto e ogni 4 secondi si corregge se è fuori di oltre 0,12 s.
- **Scelte:** ⏮ ⏭ e genere valgono per tutti e due, altrimenti non sarebbe più la stessa. Accesa/spenta e volume sono personali. Un file che non si carica si ritenta, senza saltare il brano all'altro.
- **Online (fase 2):** `ora()` della stanza dovrà dare l'ora del server, perché due telefoni possono avere orologi diversi.
- **Provato (browser automatico, due finestre):** `node tests/musica-insieme.cjs`: partenza, ⏭, spenta e riaccesa, genere, fine del brano, rientro. Scarto misurato sotto 0,2 s.
- **Non provato:** a orecchio, telefono vero, Safari. Sullo stesso PC le due finestre suonano insieme e può sentirsi un'eco: basta spegnere la musica in una.

## 31/12/2026 · 0.104.0 · duello a due, fase 1
- **Richiesto dall'utente:** sfidare gli amici. Piano in tre fasi: 1) due finestre in locale, 2) online con Firestore, 3) rifiniture. Questa è la 1.
- **Come:** i due motori fanno girare lo stesso duello e si scambiano solo le scelte. In `core/motore.js` c'è la parte «DUELLO A DUE»: `setupRete`, `improntaDati`, `startDuel(cfg, { rete })`, `ricevi`, `resa`.
- **Ordine dei deck:** con `cfg.rete` si caricano sempre giocatore 0 e poi 1. Prima era «il mio, poi l'altro», che sui due dispositivi avrebbe dato duelli diversi. I replay salvano `rete` per lo stesso motivo.
- **Script:** con `cfg.rete` il motore vede solo gli script che servono ai due deck, anche se il dispositivo ne ha altri in memoria da duelli precedenti.
- **Impronta:** ogni scelta porta il riassunto di tutti i messaggi del motore fino a lì. Sono esclusi i messaggi 160 e 165 (scritte su carte e giocatori): il motore può toglierle in ordine diverso senza che il duello cambi.
- **Stanza:** `js/stanza-locale.js` usa localStorage e l'evento «storage». Le funzioni sono già asincrone: online cambierà solo quel file. Le stanze vecchie di 6 ore si cancellano.
- **Uscita:** ✕ vuol dire arrendersi; se l'altro è scollegato si può chiudere senza vincitore.
- **Provato nel motore:** `node tests/duello-a-due.mjs`: oltre 100 duelli tra due motori separati (Edison e Modern, tre deck), rientro, scelta alterata scoperta, resa, replay di chi è secondo. Nessuna divergenza; due duelli non finiti perché il giocatore automatico ripeteva la stessa mossa.
- **Provato nel browser automatico:** `node tests/duello-a-due-3d.cjs`: due finestre, duello intero con ricarica a metà, resa, poi un duello contro la CPU. Anche `npm test` e `tests/edison.mjs`.
- **Provato dall'utente (31/12/2026):** la fase 1 funziona.
- **Non provato:** telefono vero, due dispositivi diversi (in questa fase non è possibile).
- **Limiti:** se una finestra è coperta del tutto il browser la ferma, e l'altra aspetta. Se il browser si chiude di colpo non arriva l'avviso «scollegato». Ogni dispositivo conosce tutto il duello: l'app nasconde le carte segrete, ma chi sa usare gli strumenti del browser può leggerle.

## 30/12/2026 · 0.103.0 · scena finale e finestra di fine duello
- **Richiesto dall'utente:** i raggi dietro VITTORIA erano brutti e su PC sgranavano; interfaccia da sistemare.
- **Causa:** i raggi erano spicchi dal bordo netto in un'immagine di 512 pixel, ingrandita circa 5 volte su PC. La scritta era deformata a colonne di 2 pixel, da qui i bordi a scalini.
- **Raggi:** `luce()` in `js/esito.js` li calcola punto per punto con un profilo morbido, spenti al centro e consumati prima dei bordi. Bastano 640 pixel perché non ci sono bordi netti.
- **Scritta:** disegnata più grande (1,5 o 2 volte) e rimpicciolita. Lettere più distanziate (`SPAZIO`), meno arco e meno allungate sul telefono.
- **Scheda «Negata»:** `#nomineg` si nasconde con `#game.cine`, come il resto dell'interfaccia. Vale per tutte le scene, non solo per la fine.
- **Finestra finale:** `#end` e `.end-box`, colore in `--e` (oro, rosso, neutro). La usa anche la fine del replay.
- **Peso:** nel disegno a processore un fotogramma costa circa il 10-30% in più di prima; la preparazione passa da 85 a circa 250 ms su PC e da 50 a 160 su telefono emulato, una volta sola all'inizio della scena.
- **Provato (browser automatico):** i tre esiti a 1920×1080 e 393×852; finestra finale su PC, telefono dritto e orizzontale; un duello intero a misura di telefono (vittoria, 25 turni) fino alla finestra; uno su PC fino alla scritta SCONFITTA (la prova è scaduta prima della finestra). Nessun errore.
- **Non provato:** telefono vero, scena dei colpi finali e video con la grafica nuova (usano la stessa funzione).

## 30/12/2026 · 0.102.0 · versioni coi kanji (stamp art)
- **Richiesto dall'utente:** poter scegliere le carte coi kanji, come Infinite Impermanence di Rarity Collection 5.
- **Correzione:** negli appunti della 0.101.0 c'è scritto che servirebbe un'altra fonte. La fonte c'era già: Yugipedia, da cui l'automazione prende le extended art. Lì si chiamano «stamp artwork».
- **Quali:** 58 carte, da RA05-EN083 a RA05-EN140, lette dalla pagina del set e non scritte a mano. Scansioni inglesi Ultra Rare, 512 px, circa 3,6 MB in tutto.
- **Attenzione:** Raigeki e Vanquish Soul Razen nel set esistono anche normali; la versione col timbro ha il file che finisce in «-AA».
- **Come:** `stamp()` in `tools/immagini-sito.py` le mette in `img/st/`; nelle impostazioni il valore è `st`, accanto a `ea`. `VERSIONI` in `core/motore.js` è l'elenco delle versioni speciali: per aggiungerne un'altra si parte da lì.
- **Limite:** negli ologrammi e negli effetti che usano solo il disegno resta l'illustrazione normale, come per le extended art.
- **Provato:** automazione eseguita sulla parte nuova (58 su 58, guardate una per una); nel browser automatico scelta con le frecce, dopo la ricarica, copertina dei deck, mano e facce delle carte in duello; `npm test`.
- **Non provato:** telefono vero.

## 30/12/2026 · 0.101.0 · Terreni epici
- **Richiesto dall'utente:** nome nuovo, sette terreni rifatti (Marmo e oro lo era già), più particelle, luce «stile RTX», cristalli e colonne meno semplici, scelta casuale.
- **Come è fatto:** `js/terreni-kit.js` ha le parti in comune (pietre, cristalli, rocce, metalli, particelle, specchio); `js/terreni-scenari.js` gli scenari; foresta e vetta hanno il loro file.
- **«Stile RTX» non è ray tracing:** il browser non lo offre. È una scena specchiata su acqua, lava e marmo, un cielo riflesso da metalli e cristalli, ombre calcolate una volta sola all'apertura del campo, luci colorate.
- **Grafica:** lo specchio c'è solo con Alta e si aggiorna un fotogramma sì e uno no. Con Media si spegne lo specchio, con Bassa tutto l'ambiente. L'automatico scende da solo se il telefono rallenta.
- **Carte leggibili:** le particelle si attenuano in base a dove cadono sullo schermo, non a dove sono nello spazio. Le carte non ricevono ombre.
- **Restano come chiesto in passato:** Forgia, Foresta e Vetta con le caselle lisce; cascate solo in Acciaio e Giada.
- **Colpi finali:** usano gli stessi campi con luci più forti, quindi in `finali/regia.js` pietra e riflessi si abbassano.
- **Casuale:** valore `caso` in `terreno`; la scelta è in `terrACaso()` di `app.js`. Il replay non ricorda il terreno del duello: ne esce un altro.
- **Anteprime:** in `index.html` hanno `?v=2`, perché il service worker tiene per sempre le immagini già viste. Se si rifanno, aumentare il numero.
- **Infinite Impermanence con i kanji:** YGOPRODeck ha una sola illustrazione per questa carta (10045474), quindi l'app non può mostrarne altre. Su 14.764 carte solo 125 ne hanno più di una.
- **Telefoni (lato corto sotto 700 px):** versione più leggera: meno particelle e foglie, pietra letta da un lato solo, onde più semplici, due luci invece di tre, niente ombre portate.
- **Rilievo delle rocce:** calcolato con tre letture lungo la faccia; col metodo più breve (dFdx sull'altezza) la pietra veniva a quadretti di 2×2 pixel.
- **Provato (browser automatico, disegno fatto dal processore):** gli 8 terreni a 1280×720 con Grafica Alta; sei su telefono emulato 390×760 (non Forgia e Marmo); alcuni con Grafica Media, Bassa, regole Edison e ambiente spento. Colpi finali su Forgia, Ghiacciaio, Marmo e Ossidiana in alcuni istanti. Un duello intero di 24 turni con «Casuale» e quattro duelli di fila con terreni diversi, senza errori. Scelta «Casuale» salvata dopo la ricarica.
- **Peso:** nella stessa prova i terreni nuovi costano da 2,5 a 4 volte i vecchi. È una misura del processore, non di una scheda grafica: dice che pesano di più, non quanto.
- **Non provato:** telefono vero, fluidità e batteria; replay e registrazione video coi terreni nuovi.

## 30/12/2026 · 0.100.4 · evocazioni di un effetto non annullabili in Edison
- **Richiesto dall'utente:** Solemn Judgment non deve annullare le evocazioni di Mausoleum of the Emperor, Urgent Tuning e Ultimate Offering.
- **Fonte:** aggiornamento delle regole di edisonformat.com del 17/02/2022, letto dai risultati di ricerca. Un ruling più vecchio (2004) le lasciava annullare se l'effetto era all'anello 1.
- **Come:** `EDISON_LUA12` in `core/motore.js`, regole versione 12. Quando un effetto chiama l'Evocazione Normale o Synchro, il mostro è protetto fino a evocazione riuscita; poi la protezione si toglie.
- **Gemini Summoner e Cry Havoc!:** aggiunte per analogia (stesso tipo di effetto), non da un ruling trovato. Sono le uniche altre due carte dell'elenco Edison di YGOPRODeck con questo tipo di evocazione.
- **Limite:** il motore esegue l'evocazione a fine catena; in Edison avviene mentre l'effetto si risolve. Cambia solo se l'effetto è all'anello 2 o oltre.
- **Provato:** `node tests/edison.mjs` (167), le altre serie di prove, 873 duelli CPU contro CPU con queste carte, un duello intero nel browser con replay identico (con un deck qualsiasi, non con queste carte).
- **Non provato:** telefono vero.

## 30/12/2026 · 0.100.3 · Early Trigger tra giocatori diversi in Edison
- **Deciso dall'utente:** seguire edisonformat.net. È un sito di appassionati, non ufficiale Konami; edisonformat.com dice il contrario.
- **Come:** `earlyTrigger` in `core/motore.js`, regole versione 11. Il motore non ha un interruttore per questo: `EDISON_LUA11` avvisa l'app a ogni effetto obbligatorio controllato, e l'app legge dalla memoria del motore l'elenco degli effetti in attesa e scrive di chi è il turno di scegliere.
- **Attenzione:** le posizioni in memoria (`ET_…`) valgono solo per il motore che sta in `engine/`. Se si aggiorna il motore vanno ricontrollate: le prove «Early Trigger» falliscono se non tornano.
- **Stesso momento:** un solo spostamento lancia più eventi di fila (lascia il Terreno, va nel Cimitero): stessa causa ed entro 8 eventi contano come simultanei. È una stima.
- **Solo effetti obbligatori:** un effetto facoltativo innescato prima resta dopo gli obbligatori.
- **Provato:** `node tests/edison.mjs` (156), le altre serie di prove, circa 3.000 duelli CPU contro CPU nel motore (30 turni al massimo) e un duello intero nel browser con replay identico, senza errori.
- **Non provato:** telefono vero.

## 30/12/2026 · solo prove · regole generali Edison confrontate con un documento dell'utente
- **Richiesto dall'utente:** usare come riferimento un riassunto delle regole tratto da edisonformat.com. App non cambiata.
- **Honest e Kalut:** il documento li esclude dal calcolo dei danni, ma le pagine delle due carte su edisonformat.net ed edisonrul.ing li ammettono: l'app resta com'è.
- **«Chi si innesca prima» tra giocatori diversi (Soul Exchange su Sangan avversario): fonti in disaccordo.** edisonformat.com e timewizardrulings.com: vale solo dentro lo stesso gruppo, Caius anello 1 (come nell'app). edisonformat.net (testo incollato dall'utente) ed edisonrulings.org: passa davanti anche al giocatore di turno, Sangan anello 1. Dalla 0.100.3 l'app segue questa.
- **Trovata una differenza:** Magia Terreno propria sostituita da una distrutta in catena (`da-fare.md`).
- **Provato:** `node tests/edison.mjs`, tutte le situazioni nel motore vero.
- **Non provato:** Union staccata senza zone libere, Skill Drain che lascia il campo con un Gemini già evocato, effetti facoltativi nello scarto di fine turno, cambio di posizione di un mostro preso all'avversario, bersagli con «both / them / it».

## 30/12/2026 · 0.100.2 · Prohibition ed Elemental HERO Prisma in Edison
- **Richiesto dall'utente:** correggere Prohibition (ha incollato l'elenco dei divieti di edisonformat.com) e controllare gli altri dubbi sulle regole Edison.
- **Come:** `EDISON_V10` in `core/motore.js`, regole versione 10; i replay vecchi restano com'erano. Il divieto totale del motore vale solo in mano, Extra Deck e Terreno; altrove si blocca solo l'attivazione degli effetti. `s.libere` ricorda le carte già sul Terreno.
- **Prisma:** trovata controllando le errata. Fonti: edisonrul.ing e TCGplayer, lette dai risultati di ricerca.
- **Prove instabili:** a volte si pescava al primo turno la carta che doveva restare nel Deck. Ora `tests/edison.mjs` mette le carte di `deck` in fondo.
- **Provato:** `node tests/edison.mjs`, 134 situazioni, tre giri completi senza errori; con `RV=9` falliscono quelle nuove su ciò che è cambiato. Passano anche `cpu-edison`, `partite`, `api`, `destiny`.
- **Non provato:** telefono vero e browser, Prohibition con mostri Fusione come materiale, carte bandite rievocate, due Prohibition insieme, Prohibition usata dalla CPU.
- **Differenze trovate e non corrette:** in `da-fare.md`.

## 30/12/2026 · 0.100.0 · terreno «Marmo e oro» rifatto
- **Richiesto dall'utente:** non piacevano texture del terreno e colonne; più dettagli nell'arena.
- **Dove:** tutto in `js/terreno-marmo.js`. In `terreni.js` il tema ha `marmo: true`: `Lastra.tinta` cambia i colori della pietra in pezzi di marmo, `cuoci` crea anche la mappa del metallo (oro = metallo), `crea` aggiunge un terzo gruppo con colonne e arredi.
- **Scelte:** file Mostri chiare e file Magie nere per distinguerle a colpo d'occhio; avorio tenuto più scuro del marmo vero, perché bianco copriva i segnali luminosi. Riflessi da un'immagine disegnata dal codice, nessun file da scaricare.
- **Colonne e arredi fuori dal gruppo `arena`:** nei colpi finali l'arena viene tagliata a pezzi, il tempio deve restare in piedi. Restano anche con Grafica Bassa (si spengono fuochi, sabbia e pavimento a scacchi). Per questo il pavimento di riserva sta a -0,95 e `regia.js` cerca lo zoccolo in tutta la scena, non solo nell'ambiente.
- **Provato (browser automatico):** PC, telefono in verticale, regole Moderne ed Edison, segnali delle caselle, Grafica Bassa, colpo finale a 5 istanti prima e dopo, duello nell'app vera con giocatore automatico: 25 turni senza errori di pagina, fermato dal tempo massimo prima della fine (il browser di prova è lento). Gli altri 7 terreni sono identici al pixel a prima.
- **Non provato:** telefono vero e fluidità. Il terreno è più pesante di prima (circa 160 mila triangoli contro 57 mila; preparazione circa 0,7 secondi più lunga nel browser di prova); in automatico la grafica scende da sola se va piano.

## 30/12/2026 · 0.99.6 · Future Fusion corretta, chiariti Royal Oppression, Gladiator Beast e Icarus Attack
- **Richiesto dall'utente:** chiarire i ruling rimasti in dubbio.
- **Future Fusion:** Royal Oppression si può incatenare all'attivazione, ma non ferma l'arrivo del mostro (era già così). La contraddizione tra le fonti dipende dalla data: il ruling «non evoca all'attivazione» è di luglio 2011, dopo Edison. Corretti due errori con `EDISON_V9`, regole versione 9.
- **Già giusti:** cambi dei Gladiator Beast (catene separate, niente cambio se l'attacco è annullato), Bestiari, Gyzarus, War Chariot nel Damage Step, Icarus Attack, Royal Oppression fuori dal Damage Step.
- **Fonte:** edisonrul.ing ed edisonrulings.org, letti dai risultati di ricerca.
- **Provato:** `node tests/edison.mjs`, 116 situazioni nel motore vero. **Non provato:** Gyzarus evocato all'anello 2, telefono vero.

## 30/12/2026 · 0.99.5 · altri ruling Edison, Necrovalley corretta
- **Richiesto dall'utente:** cercare altre carte con ruling dubbi nei deck più giocati; controllare Magie Terreno (Necrovalley, Geartown), «se» e «quando», Flip (Ryko), Battle Phase.
- **Come:** `EDISON_V8` in `core/motore.js`, regole versione 8 (le partite a versione 7 restano com'erano). Lo script originale di EDOPro annullava qualunque effetto che sposta carte dal Cimitero.
- **Fonte:** edisonrulings.org ed edisonrul.ing, letti solo attraverso i risultati di ricerca (la rete della sessione non li raggiunge).
- **Provato:** `node tests/edison.mjs`, 102 situazioni nel motore vero (anche Stardust Dragon: da vera Synchro torna, da Starlight Road no); con `RV=7` falliscono solo quelle di Necrovalley.
- **Non provato:** Penguin Knight, Question e Agido con Necrovalley (corretti ma senza prova); Six Samurai.
- **Infernity, X-Saber, Quickdraw Synchron (chiesti dopo):** 26 prove, nessun errore, app non cambiata. Per Quickdraw e i mostri Junk/Drill ci sono ruling Edison (edisonrul.ing); per Infernity e X-Saber non ne ho trovati: confrontati solo col testo delle carte. Infernity Launcher, Infernity Barrier, XX-Saber Darksoul e Junk Destroyer non sono nell'elenco Edison di YGOPRODeck.
- **Future Fusion e Royal Oppression:** chiarito nella 0.99.6.

## 30/12/2026 · 0.99.4 · ruling Edison controllati e cinque carte corrette
- **Richiesto dall'utente:** verificare i ruling Edison dell'app; ha incollato quelli di edisonformat.com per le cinque carte, più Sangan e Goyo Guardian (edisonformat.net).
- **Come:** `ED_ORIG7` (versioni originali di EDOPro) ed `EDISON_V7` (ritocchi) in `core/motore.js`, regole versione 7. Gli script di EDOPro da soli non bastavano: Behemoth era facoltativo, Tyranno valeva anche se in Difesa, Swords ignorava i Segna-Mostro.
- **Dal testo originale raccolto da EDOPro, non dai ruling incollati:** Swords copre solo i mostri presenti all'attivazione, l'avversario bersaglia con Gilasaurus.
- **Gilasaurus:** i ruling dicono «cambiare l'Evocazione Normale in Speciale»; nell'app l'Evocazione Normale del turno resta libera, come nello script originale.
- **Già giusti:** Sangan (obbligatorio, più volte per turno, la carta cercata si usa subito), Goyo Guardian (Tuner di qualsiasi Attributo, niente effetto se il mostro non va al Cimitero) e la priorità di Chaos Sorcerer contro Bottomless Trap Hole.
- **Provato:** `node tests/edison.mjs` nel motore vero; con `RV=6` (regole di prima) cinque prove falliscono. **Non provato:** Relinquished, Dimensionhole, Mystik Wok con Cyber Blader, Scapegoat o campo pieno con Behemoth, Cyber Blader con D.D. Survivor.
- **Limiti:** edisonformat.com ha un blocco anti-bot ed edisonformat.net non ammette Claude: i loro ruling vanno incollati dall'utente. Banlist letta ma non confrontata con una fonte ufficiale.

## 30/12/2026 · 0.99.3 · verde del jukebox più caldo e realistico
- **Richiesto dall'utente:** il verde sembrava finto. Era una tinta piatta; ora il tubo ha un materiale «matcap» (`TX.jukVetro`): il colore cambia secondo l'angolo, come un vetro acceso da dentro. I quattro colori sono in `VERDE`.
- **Scartato:** una prima versione più chiara, tendeva al lime da neon.
- **Provato (browser automatico):** a riposo e nel lampo, Grafica Alta e Media, funzioni del jukebox. **Non provato:** telefono vero.

## 30/12/2026 · 0.99.2 · luce del jukebox fissa e lampo più tenue
- **Richiesto dall'utente:** via la luce che scorre, arco tutto verde acceso, lampo sui bassi più leggero. Colore in `VERDE`, forza del bagliore in `lampi` (`js/tempio-jukebox.js`), circa un terzo di prima.
- **Confermato dall'utente sul suo telefono:** con la 0.99.1 la musica del menu parte.
- **Provato (browser automatico):** aspetto a riposo e al massimo del lampo, pausa. **Non provato:** effetto dal vivo su telefono.

## 30/12/2026 · 0.99.1 · musica del menu muta all'ingresso sul telefono
- **Segnalato:** entrando dall'app del telefono la musica del menu non si sente; dopo un duello sì.
- **Causa più probabile:** se il telefono all'inizio dichiara una durata sbagliata del brano, l'app credeva di essere alla fine e portava il volume a zero; solo il ritorno da un duello lo rialzava. Ora si crede alla fine solo oltre metà brano e un falso allarme rialza il volume.
- **Corretti anche:** contesto audio `interrupted` di iPhone (si riaccendeva solo `suspended`); col dito l'avvio si tenta quando si alza e non quando tocca, perché su iPhone il primo non vale come permesso.
- **Provato (browser automatico con l'avvio dell'audio bloccato, come sui telefoni):** primo tocco normale, con rete lenta, con regole tipo iPhone, con durata sbagliata, con audio fermato dal sistema. Prima della correzione gli ultimi due restavano muti.
- **Non provato:** Safari vero su iPhone (qui c'è solo Chromium): la causa è ricostruita, non osservata sul telefono.
- **Per le prossime prove:** non usare `--autoplay-policy=no-user-gesture-required` quando si controlla l'avvio della musica: nasconde questi difetti.

## 30/12/2026 · 0.99.0 · luce del jukebox a ritmo di bassi
- **Come funziona:** `menuBassi(dt)` (`js/audio.js`) legge la banda 45-140 Hz prima del volume; `tempio-jukebox.js` accende arco e bagliore. Colpo = salita di scatto in 0,1 s, riarmo quando la salita finisce, almeno 0,34 s tra due colpi (soglia di sicurezza per chi è sensibile ai lampi).
- **Scartato:** «livello sopra la media»: sulle note di basso lunghe scattava da solo più volte.
- **Corretto prima di pubblicare:** il bagliore allargava la zona toccabile del jukebox fin sopra gli ingranaggi; ora conta solo il mobile, non le luci.
- **Taratura sui due brani:** 0,7-1 colpi al secondo. Dal vivo l'attacco dei bassi nei momenti dei lampi è 2,9 volte (Dunes) e 3,3 volte (Pharaoh) quello di momenti a caso.
- **Attenzione nelle prove:** dopo un salto nel brano `currentTime` dei mp3 può essere sfasato di circa mezzo secondo; per confrontare col file si allineano le curve, non i tempi.
- **Provato (browser automatico):** ritmo a 60 letture al secondo, aspetto acceso e spento, pausa che spegne, funzioni del jukebox.
- **Non provato:** fluidità e sincronia a occhio su un telefono vero (qui il 3D va a 2 fotogrammi al secondo); con cuffie Bluetooth il suono arriva in ritardo e il lampo può anticiparlo.

## 30/12/2026 · 0.98.0 · jukebox della musica del menu
- **Forma scelta dall'utente:** versione C al centro, sotto gli ingranaggi, col papiro lungo; spartito fitto come un manoscritto a penna (canto e pianoforte) al posto del vinile. Le note sono inventate e disegnate dal codice, nessun brano copiato; al posto delle parole ci sono geroglifici.
- **Luce dell'arco:** il tubo azzurro non piaceva. Ora è una luce verde smeraldo che corre lungo l'arco, scelta dall'utente tra brace, smeraldo, ametista e oro. Si cambia con la sola riga `VERDE` in `js/tempio-jukebox.js`.
- **Occhio del Millennio** nella lunetta al posto dello scarabeo: modellato in 3D dal codice (`occhioMillennio`), nessuna immagine esterna nella repo.
- **Ingranaggi:** alzati e rimpiccioliti (0,84) per fare posto. Il tocco sul jukebox si riconosce con un raggio dalle coordinate del tocco; tutto il resto della stanza apre le Impostazioni come prima.
- **Scelta salvata** in `menuBrano` (vuoto = casuale). Se il brano scelto su quel dispositivo non c'è (musica propria aggiunta altrove) si va in casuale senza perdere la scelta.
- **Musiche proprie:** copia del file in IndexedDB `dl3d-musica`, mai caricata online. Pausa = interruttore «Musica del menu» delle Impostazioni.
- **Provato (browser automatico):** tocco ingranaggi e jukebox, scelta, avanti, pausa, file proprio, file non valido, ricarica, fine brano, rimozione, gesto indietro, Esc, cambio scheda; Tempio e Clean; 390, 320, orizzontale e PC; Grafica Bassa; duello senza musica del menu.
- **Non provato:** telefono vero (fluidità, gesto indietro, scelta del file su iPhone e Android), scelta che passa tra due dispositivi con l'account.
- **Limiti:** se il browser cancella i dati del sito le musiche proprie vanno aggiunte di nuovo; a 320 px il pannello copre parte del papiro.

## 30/12/2026 · 0.97.0 · secondo brano del menu
- **Brano:** `music/menu_Menu_of_the_Pharaoh.mp3`, creato dall'utente con Suno. Tolti dal file autore, link e copertina (repo pubblica); l'audio è identico, non ricompresso.
- **Partenza a caso** (`js/audio.js`): prima si partiva sempre dal primo in ordine alfabetico, quindi il brano nuovo si sarebbe sentito solo dopo la fine dell'altro.
- **Jukebox (solo bozze, niente nell'app):** servirà solo per la musica del menu; nei duelli resta il lettore che c'è già.
- **Provato (browser automatico):** i due brani partono nel menu, titoli giusti nelle Impostazioni, il brano nuovo non finisce nei duelli.
- **Non provato:** ascolto a orecchio, telefono vero.

## 30/12/2026 · 0.96.0 · tolto «Deck della sfida in 3D», ultimo accesso acceso di base
- **Deciso dall'utente:** via l'opzione (`duelBox`), le scatole 3D in CSS, la rotazione col dito (`spinBoxes`). Chi l'aveva accesa vede le schede normali.
- **Provato (browser automatico, 390 px):** Clean (scuro e chiaro) e Tempio con l'opzione salvata accesa: schede normali, scelta del deck, scambio, Impostazioni senza la voce.
- **Non provato:** telefono vero.

- **Ultimo accesso (richiesta dell'utente):** in `js/amici.js` vale acceso se `amUltimo` non c'è; `false` (spento di propria scelta) resta spento. Chi non aveva mai toccato
  l'interruttore ora mostra l'orario. Provato con l'emulatore Firebase e le regole vere, due utenti finti; non provato sul Firebase vero.
- **Limite:** su un dispositivo nuovo, finché le impostazioni dell'account non sono arrivate, vale il predefinito (acceso).

## 30/12/2026 · 0.95.0 · due modalità di tema, ⏩ solo su carte e combo
- **Tema:** `index.html` (`#modi`, `#tempiocol`, `#cleancol`) e `applyTheme` in `js/app.js`. In `settings.theme` restano gli stessi valori di prima (compatibile con le
  impostazioni salvate e l'account); `cleanCol` è l'ultimo colore di Clean. Tolti il menu a comparsa e il suo stile.
- **Porta-deck nella scheda Deck:** tolti opzione, scatole e animazione di apertura (`openBox`); lo stile `.bx3` resta per «Deck della sfida in 3D».
- **⏩:** in `js/scena.js` c'è un secondo orologio, `nowAmb`, per terreno, pulviscolo e immagine della Magia Terreno. Rallenta con i fermo immagine ma non accelera mai.
- **«Deck della sfida in 3D» (`duelBox`):** nel Tempio non cambia niente, si vede solo con Clean. L'utente deve decidere se toglierla.
- **Provato (browser automatico, 390 px):** passaggio tra le modalità, tutti i colori di Clean, un colore del Tempio, riapertura, scheda Deck; inizio duello su Ghiacciaio, Forgia di brace e
  tavolo normale: con ⏩ le carte vanno a 2x e l'ambiente a 1x.
- **Non provato:** telefono vero, duello intero, replay veloce.

## 30/12/2026 · tema natalizio: provato e lasciato stare
- **Deciso dall'utente:** le tre bozze (Tempio innevato, Natale classico, Inverno di ghiaccio) non piacciono; per ora niente tema natalizio.
  Il codice delle bozze resta solo nella storia di git (commit «Bozze natalizie in docs»).

## 30/12/2026 · 0.94.0 · ultimo accesso degli amici
- **Dove:** `js/amici.js` (`ultimo`, `mostroUltimo`, `saluta`), interruttori `.tgl` nel pannello, due righe in `css/duello.css`.
- **Scelte:** andando OFF, chi mostra l'ultimo accesso lascia in `presence.seen` l'orario dell'ultima conferma (precisione: un minuto); gli altri lo cancellano come prima.
  Le regole Firestore non cambiano: `seen` è già ammesso anche da OFF. La scelta sta nelle impostazioni (`amUltimo`), perché in `social` le regole non ammettono campi nuovi.
  Spento di base: prima l'orario non si vedeva, ognuno decide se mostrarlo.
- **Provato:** browser automatico (390 e 320 px) con emulatori Firebase, regole vere e due utenti: orario acceso, spento, da nascosto, dopo il ritorno a Visibile, testi da minuti a mesi.
- **Non provato:** Firebase vero, telefono vero.
- **Limiti:** niente orario se l'app si chiude di colpo senza avvisare (non si sa se l'amico vuole mostrarlo) o se l'ultima app usata è Duelist Lab, che lo cancella.

## 30/12/2026 · prove nel browser riparate (nessuna modifica all'app)
- **Riparate:** `tests/partita-3d.cjs` e `tests/mazzi-3d.cjs` seguono il menu di oggi (finestra «Accedi», «Chi inizia?», uscita dal duello) ed escono
  con errore se qualcosa non va. `partita-3d.cjs` sceglie deck (`MIO`, `CPU`), chi inizia, sleeve, e con `REPLAY=1` rivede tutto il duello.
  I deck delle prove stanno in `tests/mazzi-prova.mjs`.
- **Provato (browser automatico, 390 px, animazioni veloci):** duelli interi contro la CPU Difficile: Sacred Beast contro il deck classico; Destiny HERO contro
  Sacred Beast e contro il deck classico; deck classico Edison (26 turni). Al posto dell'utente rispondeva la CPU Normale. Replay interi con sleeve e holo: uguali al duello.
  Deck da Duelist Lab, `.ydk`, password sbagliata, «Prepara offline» e duello senza rete. Motore: `npm test` 12 su 12, `destiny.mjs`, `partite.mjs`.
- **Hamon prima di Released:** la regola c'era già nelle combo. Aggiunte due situazioni a `partite.mjs` (H1 da prima, H2 ribaltando il campo): Ash esce su Hamon e
  la combo arriva in fondo.
- **Fallen Paradise come esca:** scritta, provata e tolta. Nelle mani provate Thunderclap era già stata scartata prima di Martyr. Decisione in `da-fare.md`.
- **Provato dopo, con YGOPRODeck raggiungibile:** «Prepara offline» scarica tutte le immagini; duello senza rete con carte vere e sleeve dei due deck
  (ora lo controlla anche `mazzi-3d.cjs`); duello e replay contro la CPU Sacred Beast con le immagini vere.
- **Non provato:** telefono vero, account vero, registrazione video.
- **Deciso dall'utente:** «Crea account» non torna nell'app; chi riceve un invito deve avere già un account.

## 30/12/2026 · 0.93.0 · sleeve e holo
- **Dove:** `js/sleeve.js` (nuovo: elenco, scelta, salvataggio), `setRetro` e `conHolo` in `js/scena.js`, aggancio in `begin` di `js/vista.js`, immagini in `assets/sleeve/` (512x768).
- **Scelte:** la scelta sta nelle impostazioni (`settings.sleeve[deck]`), come i ruoli di Analisi: vale anche per il deck di prova e quelli di Duelist Lab senza crearne una versione modificata.
  Ogni lato ha una tela sola per il retro: cambiando sleeve si aggiornano tutte le carte. L'holo è nel materiale (dipende dall'angolo di vista); nell'interfaccia HTML è un gradiente fermo.
- **Motore:** `QF` chiede anche `owner` (di chi è la carta): serve solo alla grafica, `confronto.mjs` lo ignora come `status`. I replay salvano `sleeve` e `holo`.
- **Provato (browser automatico, 390 px):** scelta e holo, duello avviato dal menu, campo preparato con coperte di tutti e due, Cambiare Idea su una coperta, colpo finale sul terreno Acciaio, dati nel replay; `api.mjs`, `confronto.mjs` (12 su 12).
- **Non provato:** telefono vero (fluidità dell'holo), account vero, sleeve senza rete, replay riguardato per intero, registrazione video.
- **Limiti:** i replay vecchi hanno il retro classico; nelle scene del colpo finale la sleeve c'è ma senza holo.
  Per cambiare un'immagine serve un nome nuovo: il service worker le tiene per sempre.

## 30/12/2026 · 0.92.0 · la CPU impara dalle quattro partite del 29/12
- **Dove:** `core/combo-libro.js`, `core/motore.js`; correzioni, scelte e limiti in `cpu-istruzioni.md`, «Correzioni sulle partite del 29/12/2026».
- **Prova nuova:** `tests/partite.mjs`, le situazioni delle partite nel motore vero. Con il codice di prima le quattro mani iniziali ripetono gli errori segnalati.
- **Scoperto provando:** due consigli non potevano funzionare in quelle partite (mostro immune per Fallen Paradise, risposte bloccate da Phara).
- **Provato (motore vero, senza grafica):** `partite.mjs`, `destiny.mjs`, `api.mjs`, `confronto.mjs` (12 su 12), mani a caso prima e dopo, 10 duelli interi;
  apertura dell'app nel browser automatico, senza errori di codice.
- **Non provato:** duello intero nel browser, telefono vero, altri deck avversari.

## 29/12/2026 · 0.91.0 · amici
- **Dove:** `js/amici.js` (nuovo), pulsante e pannello in `index.html`, stile in `css/duello.css` dopo `.home-top`; `menu.js` avvisa gli amici prima dell'uscita dall'account.
- **Scelte:** raccolte e regole Firestore sono quelle di Duelist Lab (v143), quindi amicizie, nome, codice e stato nascosto valgono in tutte e due le app.
  Firestore «lite» non ha aggiornamenti in tempo reale: si rilegge ogni 20 s a pannello aperto, ogni 2 min chiuso, mai in duello. Conferma «online» ogni 60 s,
  scade dopo 3 minuti e mezzo; chiudendo o mettendo da parte l'app si scrive OFF subito.
- **Provato:** browser automatico (telefono 390 e 320 px, PC) con emulatori Firebase e due utenti: invito, richiesta, ON/OFF, nascosto, uscita, chiusura, rimozione, letture vietate.
- **Non provato:** Firebase vero, telefono vero, menu di condivisione dell'iPhone.
- **Limiti:** l'app non crea account: chi riceve un invito deve averne già uno. Si vede chi è online, ma non si può ancora duellare insieme.

## 28/12/2026 · 0.90.0 · la CPU gioca il deck Destiny HERO e si difende
- **Dove:** combo in `core/combo-destiny.js` (nuovo, aggiunte in coda a `COMBOS`); `comboParte`, `regoleDH`, `controDH`, `vietatoDH` in
  `core/motore.js`. Nuove opzioni dei passi: `{ ordine, n, nuove }`, `sotto`, `prefMano`; delle combo: `dh`, `due`, `normale`, `droll`, `dopo`, `purulia`.
  Scelte e priorità in `cpu-istruzioni.md`, «Deck Destiny HERO».
- **Skyborne Blue Cularsaw:** i deck .ydk hanno solo numeri; ora `resolveDeck` cerca il numero ufficiale anche in `NOMI_UFFICIALI`.
- **Provato (motore vero, senza grafica):** `tests/destiny.mjs`, 15 mani con e senza Ash, Fuwalos, Purulia; mani a caso, primo turno, avversario
  fermo: 122 su 132 finiscono con almeno una interruzione, 150 su 168 contro Fuwalos (132 volte 1 carta pescata, 18 volte 2);
  le mani senza interruzione non hanno una carta di partenza. Duelli interi contro il deck Sacred Beast guidato dalle stesse regole; `confronto.mjs` e
  `api.mjs`; apertura dell'app nel browser automatico, senza errori di codice.
- **Limite noto:** in quei duelli la CPU Destiny HERO, andando per prima, perde più spesso di quanto vince: il deck Sacred Beast ribalta il campo
  al turno 2. Campione piccolo.
- **Non provato:** telefono vero; duello intero nel browser; contro altri deck. Mancano la combo contro Fuwalos e gli esempi di
  combo bloccata che l'utente porterà.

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

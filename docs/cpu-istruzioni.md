# Istruzioni per la CPU

Indicazioni date dall'utente per "addestrare" la CPU (documento «Prompt», 21/12/2026).
La CPU non ha un prompt: queste istruzioni diventano regole nel codice (`core/motore.js`) e combo nel libro
(`core/combo-libro.js`), solo per la CPU Difficile salvo indicazione diversa.
**Stato:** le istruzioni del 21/12/2026 sono applicate (0.29.9 e 0.31.2); l'aggiornamento del 22/12/2026 (sezione
«Aggiornamento») è applicato dalla 0.54.0, le correzioni sul duello commentato dalla 0.56.0, quelle sulle tre partite
del 23 e 26/12/2026 dalla 0.87.0, quelle sulle quattro partite del 29/12/2026 dalla 0.92.0,
quelle in Edison del 30/12/2026 dalla 0.100.1.

## Nomi usati → carte

| Nome nel documento | Carta | Codice |
|---|---|---|
| Raviel | Infinity of the Sacred Beasts - Raviel, Lord of Phantasms | 96345184 |
| Hamon | Calamity of the Sacred Beasts - Hamon, Lord of Striking Thunder | 50251045 |
| Uria | Inferno of the Sacred Beasts - Uria, Lord of Searing Flames | 23856331 |
| Rilascio / Sacred Beast Released | Sacred Beasts Released | 38776201 |
| Evocatore | Summoner of the Sacred Beasts | 22734799 |
| Martire / Martyr | Martyr of the Sacred Beasts | 59138498 |
| Rombo di tuono / Thunderclap | Sacred Beasts Thunderclap | 1259915 |
| Paradiso / Fallen Paradise | Fallen Paradise of the Sacred Beasts | 65861210 |
| Assalto combinato | Sacred Beasts Combined Assault | 50147815 |
| Gustav Max / Gustav Rocket | Superdreadnought Rail Cannon Gustav Max / Gustav Rocket | 56910167 / 92359409 |
| I:P | I:P Masquerena | 65741786 |
| S:P | S:P Little Knight | 29301450 |
| W:P | W:P Fancy Ball | 4993187 |
| Perfectron | Perfectron Hydradrive Dragon | 13203964 |
| Engraver | Fiendsmith Engraver | 60764609 |
| Tract | Fiendsmith's Tract | 98567237 |
| Lurrie | Fabled Lurrie | 97651498 |
| Requiem | Fiendsmith's Requiem | 2463794 |
| Lacrima | Lacrima the Crimson Tears | 28803166 |
| Fiendsmith's Lacrima | Fiendsmith's Lacrima (Fusione) | 46640168 |
| Sequence | Fiendsmith's Sequence | 49867899 |
| Desirae | Fiendsmith's Desirae | 82135803 |
| Apertura in E4 | Angelechy Opening to e4 | 80565021 |
| Ghost Ogre | Ghost Ogre & Snow Rabbit | 59438930 |
| Fuwalos | Mulcharmy Fuwalos | 42141493 |
| Purulia | Mulcharmy Purulia | 84192580 |
| Phara | Phara the Primordial Goddess | 82344137 |
| Evenly | Evenly Matched | 15693423 |
| The Chaotic Phantasmal | The Chaotic Phantasmal Sacred Beasts | 7894706 |

## Regole generali (tutti i deck)

1. Distruggere una Magia/Trappola **Normale** non ne annulla l'effetto. Distruggere una Magia/Trappola **Continua**
   o una **Magia Terreno** sì, ne interrompe l'effetto.
2. Contro Angelechy: se l'avversario attiva **Apertura in E4** nel turno della CPU e la CPU ha in mano **Ghost Ogre**,
   la usa quando si attiva l'effetto del mostro Synchro piazzato nella zona Magie/Trappole dall'effetto di Apertura in E4.

3bis. **Danni che farebbero perdere** (regola aggiunta il 21/12/2026): se la CPU, attivando una carta o un effetto,
   perderebbe LP per l'effetto di una carta dell'avversario fino ad arrivare a 0 e perdere il duello (esempio:
   Angelechy Destrier, 500 danni ogni volta che l'avversario della Destrier attiva un effetto), allora si ferma:
   non attiva più niente, dichiara la End Phase e, se può, mette in Difesa i mostri che rischiano di morire in battaglia.
   - Prima può ancora attaccare o fare danni senza attivare effetti: se può andare avanti senza perdere, va avanti.
   - Vale anche per i costi: se pagare LP la porterebbe a 0, non lo fa.

## Deck Sacred Beast + Fiendsmith

3. Effetto di **Uria** solo su Magie/Trappole Continue o Magie Terreno (così ne annulla l'effetto), mai su
   Magie/Trappole Normali.
4. **Sacred Beasts Released** non deve essere bloccata: se in mano ci sono **Hamon** e **Released**, prima si attiva
   Hamon (per forzare un'eventuale Ash Blossom dell'avversario). Se l'effetto di Hamon non viene bloccato, Hamon
   aggiunge **Thunderclap**.

(ss = Evocazione Speciale, ns = Evocazione Normale, GY = Cimitero)

### Combo Raviel + 3 carte che non servono
1. Effetto Raviel: prendo Hamon, scarto 1 carta che non serve.
2. Effetto Hamon: prendo Rilascio, scarto 1 carta che non serve.
3. Effetto Rilascio: prendo Uria, Martire ed Evocatore, scarto 1 carta che non serve + Hamon.
4. Effetto Evocatore: scarto Evocatore, ss Raviel dalla mano.
5. Effetto Evocatore dal GY: evoco Hamon.
6. Ns Martire, effetto Martire: piazzo Rombo di tuono.
7. Effetto Rombo di tuono: ne piazzo altri due + rivelo Uria e piazzo Paradiso.
8. Effetto Paradiso per pescare 2 carte.
9. Effetto Uria: prendo Assalto combinato e scarto Uria.
10. Effetto Paradiso per mandare 3 Rombo di tuono al GY: evoco Uria.
11. Posiziono Assalto combinato.
12. Raviel + Hamon: evoco Gustav Max.
13. Effetto Gustav Max staccando Raviel come materiale.
14. Scarto una carta ed evoco Gustav Rocket usando Gustav Max.
15. Effetto Martire: evoco altri due Martire.
16. Con 2 Martire faccio I:P.

### Se in mano hai Raviel / Hamon + Engraver oppure Tract

**Se hai Engraver** (PDF corretto del 21/12/2026):
- Prima attivi Engraver e, se risolve, tieni Tract in mano e parti con la combo di Raviel o Hamon a seconda di chi hai
  (con Hamon: Released prende Raviel, Martyr ed Evocatore; Raviel prende Uria).
- Dopo «Scarto una carta che non serve ed evoco Gustav Rocket usando Gustav Max» e Paradiso → Uria:
  1. Effetto Martyr: evoco altri due Martyr.
  2. Con 2 Martyr evoco Link I:P.
  3. Attivi Tract, prendi Lurrie e lo scarti.
  4. Effetto di Lurrie: si evoca dal GY.
  5. Con Lurrie fai Link-1 Requiem.
  6. Effetto Requiem: evochi Lacrima; effetto Lacrima: mandi al GY Engraver.
  7. Effetto Engraver dal GY: rimetti Lurrie nel Deck ed evochi Engraver.
  8. Lacrima + Engraver: Link Sequence.
  9. Effetto Sequence: evochi Desirae usando come materiali Engraver, Requiem e Lacrima.
  10. Effetto Sequence: si equipaggia a Desirae.
- Interruzioni nel turno dell'avversario:
  - Usa l'effetto di Desirae dopo che l'avversario ha attivato l'effetto di una carta sul terreno, e negalo.
  - Solo dopo aver usato Desirae puoi usare l'effetto di I:P per evocare Link S:P usando come materiali I:P e Desirae.
    Usalo quando l'avversario mette in campo mostri, o Magie/Trappole Continue o Terreno che gli servono: aspetta che
    abbia due o più carte sul terreno, così con l'effetto di S:P ne bandisci una e con l'effetto di Desirae ne fai
    tornare un'altra in mano.
  - Poi con Assalto combinato puoi evocare Raviel, che al momento giusto tributa due Sacred Beast e spacca i mostri
    dell'avversario.

**Se hai Tract** (nuova combo Tract, PDF corretto del 21/12/2026):
1. Prima attivi Tract: prendi Lurrie e lo scarti, poi attivi il suo effetto di evocarsi dal GY.
2. Con Lurrie evochi Link-1 Requiem.
3. Poi parti con la combo di Hamon o Raviel a seconda di chi hai in mano, fino a Gustav Rocket e Paradiso → Uria.
4. Effetto Martyr: evoco altri due Martyr.
5. Con 2 Martyr evoco I:P sotto a Requiem.
6. Effetto Requiem: evoco Lacrima. Effetto Lacrima: mando al GY Engraver.
7. Lacrima + Martyr: Link Sequence.
8. Effetto Sequence: evochi la Fusione Fiendsmith's Lacrima usando come materiali Lacrima e Lurrie.
9. Effetto di Fiendsmith's Lacrima: evoco Engraver.
10. Engraver + Sequence: Link W:P.
- Interruzioni nel turno dell'avversario:
  - Usa Assalto combinato per evocare Hamon o Raviel quando l'avversario attiva un effetto di una carta sul terreno.
  - Poi, al momento del bisogno, I:P con un Sacred Beast per evocare S:P per bandire.
  - Poi puoi usare il secondo effetto di S:P per bandire un mostro avversario e un altro tuo Sacred Beast.
  - Non bandire S:P quando hai W:P: quando l'avversario comincia ad avere almeno un paio di mostri sul terreno, usi
    l'effetto di W:P e con W:P e S:P fai Perfectron, che distrugge tutti i mostri dell'avversario.

## Dubbi chiariti

Elencati nelle conversazioni del 21 e 22/12/2026. Risposte dell'utente:

1. **Normali già attivate:** sì. Di solito non ha senso spaccare una Trappola già attivata: non nega l'attivazione.
   (Spaccarla quando è ancora coperta invece serve.)
2. **Equipaggiamenti:** sì, valgono come Continue e Terreno: spaccate smettono di funzionare.
3. **Ghost Ogre contro Opening to e4:** sulla carta messa nella zona Magie/Trappole, non sul mostro nella zona
   mostri: così la combo si interrompe il prima possibile.
4. **Uria:** sulle Magie/Trappole Continue o Magie Terreno **scoperte**. Le coperte no: nel suo turno l'avversario
   attiva Magie e Trappole per fare la combo e posiziona carte coperte per ultimo.
5. **Hamon e Ash:** se Ash nega Hamon, si attiva lo stesso Released e la combo continua. Se Hamon risolve, prende
   Thunderclap e subito dopo si va avanti con Released e il resto della combo.

6. **Gustav Rocket** (rami Engraver e Tract): si fa, poi si continua con i passi nuovi.
7. **Engraver e Tract entrambi in mano:** si segue il ramo **Tract**.
8. **Engraver bloccato** (es. Ash): solo la combo normale di Raviel/Hamon.
9. **Desirae:** quando va al GY manda al GY un'altra carta del terreno (dell'avversario). Con Sequence
   equipaggiata nega **2** carte: la carta che l'avversario sta attivando e un'altra sua carta scoperta. Mai le
   carte della CPU.
10. **Carte coperte per S:P:** nel Modern l'avversario mette raramente carte coperte → si contano solo le carte
    scoperte (mostri, Magie/Trappole Continue, Equipaggiamenti, Terreno).
11. **Livelli:** tutto vale per la CPU Difficile. Nel menu restano solo «Ferma» e «Difficile» (fatto nella 0.29.8).

12. **Purulia e Fuwalos:** prima Purulia; Fuwalos si attiva in ogni caso, che Purulia sia bloccata o no.
13. **Combo contro Fuwalos con Engraver o Tract in mano:** si salta tutta la parte Fiendsmith.
14. **L'avversario attiva solo Purulia:** combo normale.
15. **Phara + Evenly:** prima non si gioca niente, si va in Battle Phase, Evenly alla fine della Battle Phase, combo in
    Main Phase 2. Se Phara viene negata si prova Evenly lo stesso.
16. **Phara + Released da seconda:** Phara e il mostro rubato diventano S:P Little Knight (servono mostri con effetto).
17. **Released dal Cimitero:** Hamon se manca Thunderclap, altrimenti Raviel. Con Paradise sul terreno si tiene da parte.
18. **Sequence dal secondo turno in poi:** The Chaotic Phantasmal se i tre Sacred Beast sono nel Cimitero, altrimenti Desirae.
19. **The Chaotic Phantasmal con Assalto combinato:** solo dopo gli effetti di Raviel e Uria.

## Differenze rispetto al PDF (come è stato fatto nella 0.29.9)

Provando le combo nel motore alcune cose non tornavano. Ecco cosa è cambiato e perché:

- **Combo corrette (0.31.2):** con il PDF corretto i rami Engraver e Tract seguono il documento passo per passo;
  non servono più gli spostamenti di ordine né la Zona Extra Mostro per Gustav (Requiem sta nella Zona Extra Mostro).
- **Desirae e Assalto combinato** reagiscono solo a carte già sul terreno. Una Magia attivata dalla mano (es. una
  Magia Terreno appena giocata) non conta come «effetto di una carta sul terreno».
- **Danni letali (Destrier):** oltre a non attivare effetti, la CPU non evoca mostri che hanno un effetto
  obbligatorio quando vengono evocati (anche quello conterebbe come effetto attivato).
- **Uria:** al massimo una risposta per ogni carta attivata dall'avversario.

## Aggiornamento del 22/12/2026 (applicato dalla 0.54.0)

Solo le parti nuove del documento «Prompt»; il resto era già annotato qui sopra. Le righe «Dal testo della carta»
sono state controllate su testi e script delle carte. Nel codice: `nuoveRegole`, `tattiche`, `evenlyPiano` e
`interRules` in `core/motore.js`; le combo contro Fuwalos in `core/combo-libro.js`.

### A. Se la CPU parte per seconda: Fuwalos e Purulia (tutti i deck)
- Con Fuwalos o Purulia in mano, si attiva nella **Draw Phase dell'avversario**.
- Con tutte e due: prima **Purulia**; se l'avversario non la blocca, si può valutare di attivare anche **Fuwalos** (deciso: sempre, vedi 12).
- Dal testo della carta: servono zero carte sul terreno; in un turno se ne possono attivare al massimo due.

### B. End Phase dell'avversario (Sacred Beast)
- Se si può, attivare sempre dal Cimitero gli effetti di **Martyr** e **Thunderclap** per riprenderli in mano.
- Dal testo della carta: una copia di ciascuno per turno; per Martyr serve anche un Sacred Beast di Livello 10 nel Cimitero.

### C. Inizio del proprio turno, dal secondo in poi (nel primo si punta alla combo)
1. **Prima, per far uscire le interruzioni:** con Engraver nel Cimitero e un altro mostro Demone LUCE nel Cimitero,
   Engraver si evoca, diventa Requiem, Requiem evoca Lacrima, Lacrima manda al Cimitero un Engraver. Poi si parte con
   le carte Sacred Beast.
2. Se si arriva a **Sequence**, il suo effetto può evocare **The Chaotic Phantasmal**, che è molto forte.
   Dal testo della carta: servono nel Cimitero 3 mostri di Livello 10 non evocabili normalmente (Raviel, Hamon, Uria
   o copie), che tornano nel Deck.
3. Se **Fallen Paradise** è ancora sul terreno va già bene; altrimenti si attiva **Released dal Cimitero** per
   aggiungere Raviel o Hamon. Dal testo della carta: non nel turno in cui Released è andata al Cimitero.
4. Di solito conviene mettere **Thunderclap** e attivarla per piazzarne altre due; se manca Fallen Paradise, la si
   piazza mostrando un Sacred Beast (di Livello 10, in mano). Se Paradise c'è già, non serve.
5. Appena possibile, sempre l'effetto di **Fallen Paradise** per pescare 2 carte.
6. Se l'avversario ha mostri che **non** gli danno vantaggio quando vengono distrutti e mandati al Cimitero (si capisce
   dal loro testo), evocare **Raviel** con Fallen Paradise e distruggerli col suo effetto. Se mancano i 2 Sacred Beast
   da offrire, si evocano i tre Martyr.

### D. Phara
- **Se parte per seconda, Phara + Evenly Matched:** Phara mostra Evenly; se l'avversario non risponde, Evenly alla fine
  della Battle Phase. Dal testo della carta: Evenly si attiva dalla mano solo con zero carte sul terreno, quindi prima
  non si deve giocare niente.
- **Se parte per seconda, Phara + Released:** Phara mostra Released; se l'avversario non risponde, si attiva Released, si
  prende ciò che serve e si scarta Phara. Phara si evoca dal Cimitero e ruba un mostro avversario (quello con più ATK).
  Serve a far uscire le interruzioni.
- **Se parte per prima, Phara + Released:** Phara mostra Released, così nessuno può rispondere e Released si risolve.
- **Se parte per prima e Phara viene scartata da una Magia durante una combo:** non evocarla dal Cimitero, occupa una
  zona che serve per finire la combo.

### E. Combo Sacred Beast se l'avversario ha attivato Fuwalos
Hamon o Raviel + 3 carte da scartare. Scopo: un minimo di interruzioni senza evocare dal Deck o dall'Extra Deck.
Con Hamon (con Raviel si usa la partenza Raviel di sempre):
1. Effetto Hamon: prendo Released, scarto una carta che non serve.
2. Effetto Released: prendo Raviel, Martyr ed Evocatore, scarto una carta che non serve + Hamon.
3. Effetto Raviel: prendo Uria, scarto una carta che non serve.
4. Effetto Evocatore: scarto Evocatore, evoco Raviel dalla mano.
5. Effetto Evocatore dal Cimitero: evoco Hamon.
6. Evocazione Normale di Martyr, effetto: piazzo Thunderclap.
7. Effetto Thunderclap: ne piazzo altre due, rivelo Uria e piazzo Paradise.
8. Effetto Paradise: pesco 2 carte.
9. Effetto Uria: prendo Assalto combinato e scarto Uria.
10. Effetto Paradise: mando 3 Thunderclap al Cimitero ed evoco **Evocatore dalle carte bandite**.
11. Posiziono Assalto combinato.

Interruzioni nel turno dell'avversario:
- Raviel offre Martyr ed Evocatore e distrugge i mostri dell'avversario.
- Assalto combinato evoca Uria, nega una carta scoperta dell'avversario e la distrugge.
- Uria distrugge una Magia/Trappola (valgono le regole di Uria già scritte sopra).
- Con i tre Sacred Beast sul terreno, l'effetto di Assalto combinato dal Cimitero evoca The Chaotic Phantasmal.
  Dal testo della carta: usa Raviel, Hamon e Uria come materiali, quindi va fatto dopo i loro effetti.

### Come è stato fatto (dove il documento lasciava scelta)
- **Ordine dal secondo turno:** Engraver dal Cimitero → Sequence/Chaotic → Released dal Cimitero → pescata di Paradise →
  Raviel che distrugge → combo intera, se c'è posto e nel Deck ci sono i pezzi → altrimenti Thunderclap, e Paradise paga
  3 Magie di troppo per evocare un Sacred Beast. Ogni mossa al massimo una volta per turno.
- **Fuwalos a combo già iniziata:** la CPU passa alla combo contro Fuwalos dallo stesso punto (fino al passo 9). Se Fuwalos
  viene negata, resta quella normale.
- **Raviel nel turno dell'avversario:** si usa con 2 o più mostri avversari, o uno da 2500 ATK in su o dell'Extra Deck.
- **Vantaggio se distrutto:** si legge il testo («If this card is sent to the GY:» e simili). Un effetto solo «distrutto in
  battaglia» non conta, perché Raviel distrugge con un effetto.
- **Niente sprechi, fuori dalle combo:** Paradise non manda al Cimitero mostri; The Chaotic Phantasmal, Gustav Rocket,
  Raviel, Hamon, Uria e Desirae non diventano materiali Link né tributi se gli altri mostri non bastano; Raviel offre solo Martyr
  ed Evocatore.
- **Limite noto:** dopo queste mosse decide l'IA generica, che nei turni lunghi può ancora fare scelte non ideali.

## Correzioni sul duello commentato del 22/12/2026 (applicate dalla 0.56.0)

L'utente ha commentato mossa per mossa un duello perso dalla CPU (App 0.55.0; mano: Ghost Ogre, Raviel, Lacrima, Phara,
Engraver). Principio generale: **ottimizzare le risorse e chiudere il turno con più interruzioni utili possibili**; la
combo Sacred Beast viene prima di Fiendsmith perché ne lascia di più.

| # | Errore | Correzione |
|---|---|---|
| 1 | Released ha scartato Raviel e Hamon | Con Engraver e Lacrima in mano scarta **Lacrima e Tract**; poi Engraver torna dal Cimitero → Requiem → Lacrima |
| 2 | Martyr ha evocato le copie prima di piazzare | Di solito prima l'effetto che piazza Thunderclap, poi quello che evoca le altre due copie |
| 3 | Sequence fatta con Martyr + Lacrima | Prima **Requiem** con Lacrima, poi Sequence con Requiem + Martyr: più risorse nel Cimitero |
| 4 | Paradise pagata con Tract + 2 Thunderclap | Si paga con **3 Thunderclap**; Tract porta Lurrie, e una Thunderclap sul terreno non interrompe niente |
| 5 | Sequence → Fiendsmith's Lacrima senza evocare nulla | **Desirae** (Engraver + Requiem + Lacrima) con Sequence equipaggiata. Fiendsmith's Lacrima solo se poi evoca un Fiendsmith dal Cimitero |
| 6 | A Bao A Qu come chiusura | **W:P** (Sequence + Fiendsmith's Lacrima) e **I:P** (2 Martyr): insieme fanno Perfectron con 2 o più mostri avversari |
| 7 | Effetto di Uria dimenticato (gravissimo) | Sempre: Uria prende **Combined Assault**, la posiziona e Uria va al Cimitero |
| 8 | A Bao A Qu ha distrutto Mind Scan | Si distrugge la **Magia Terreno o Continua che sta attivando l'effetto** (Angelechy Problem): se sparisce, l'effetto non si risolve |
| 9 | Ash non usata su Toon World | Ash quando una Magia Terreno o Continua già sul terreno **cerca una carta dal Deck** |

Turno dell'avversario con Combined Assault posizionata e Uria nel Cimitero: Combined Assault evoca **Uria**, nega e
distrugge una carta → Uria distrugge una Magia/Trappola → Combined Assault dal Cimitero evoca **The Chaotic Phantasmal**.
Con Perfectron già pronto **non si usa l'effetto di Raviel**: i Sacred Beast di Livello 10 servono per la fusione.

### Come è stato fatto
- **Scarti (vale per tutte le combo):** mai l'unica copia di un pezzo che serve ancora. Ordine: carte inutili, copie di
  troppo, Lurrie; se restano solo pezzi unici si rinuncia prima a quelli Fiendsmith (`comboScarto`, `comboTiene`).
  Prova: 200 mani a caso con Raviel o Hamon, senza interruzioni: combo completa 122 volte prima, 193 dopo.
- **Punto 1 e Hamon:** scartando Lacrima e Tract, Hamon resta in mano. Evocatore dal Cimitero riprende quindi Uria
  (scartata dal proprio effetto) e Paradise evoca Hamon. Il campo finale è lo stesso della combo base, più Desirae.
- **Ramo Engraver:** le due zone sotto I:P restano libere, altrimenti Requiem e Sequence non hanno posto.
- **Combo interrotta:** la CPU passa subito a un'altra combo o alle tattiche, invece di fare mosse singole.
- **Partenze aggiunte (non nel documento):** Released senza Raviel né Hamon nel primo turno; Tract senza Engraver.
- **Limite noto:** con Engraver e una mano di soli pezzi unici (es. Combined Assault già pescata) la parte Fiendsmith può
  saltare; il campo Sacred Beast resta.

## Correzioni sulle partite del 23 e 26/12/2026 (applicate dalla 0.87.0)

L'utente ha commentato altre tre partite contro la CPU (App 0.62.0 e 0.75.0). Il resto del documento era già applicato.

| # | Errore | Correzione |
|---|---|---|
| 1 | Prima Fallen Paradise distrutta da Ghost Ogre; la CPU gioca la seconda e si ferma con 3 Thunderclap in campo | Paradise si paga di nuovo (fino a 3 volte per turno): 3 Thunderclap → Raviel o Uria, poi pesca 2 carte |
| 2 | Released attivata prima di Tract: l'avversario le ha fatto Ash | Prima **Tract** (o Engraver), così Ash esce lì; Released dopo. È più importante che si risolva Released |
| 3 | Infinite Impermanence rimasta in mano a fine turno | A fine turno si posizionano tutte le Trappole e le Magie Rapide rimaste in mano |
| 4 | L'utente ha ribaltato il campo della CPU e ha vinto al turno 2 | La CPU impara la stessa linea quando va per seconda (sotto) |

### Ribaltare il campo dell'avversario (la linea dell'utente)
1. Prima le carte che si possono perdere, per far uscire le interruzioni: Engraver, Raviel, Hamon (che scarta), Tract → Lurrie →
   Requiem → Lacrima → Engraver.
2. Solo dopo **Released**.
3. Martyr → Thunderclap → Paradise; Uria → Combined Assault; Evocatore → Raviel; Paradise pesca 2.
4. Martyr evoca le altre due copie, **Raviel** le offre e distrugge tutti i mostri.
5. Evocatore dal Cimitero → Hamon; Paradise manda 3 Thunderclap → Raviel in Attacco.
6. Se i danni non bastano, Paradise manda altre 3 carte dello stesso tipo che non attaccano → un altro attaccante da 4000.

### Come è stato fatto
- **Combo «ribalta»** (`core/combo-libro.js`): solo se l'avversario ha un mostro che si può distruggere. Quasi ogni passo è opzionale:
  se uno viene negato si va avanti col resto. Se l'avversario ha attivato Fuwalos si salta la parte Fiendsmith.
- **In più della linea dell'utente:** se la parte Fiendsmith si risolve, Desirae nega due carte dell'avversario prima di Released.
- **Raviel senza posto per i tre Martyr** (es. Phara e un mostro rubato in campo): offre Martyr e il Sacred Beast appena tornato.
- **Paradise a fine combo senza attacchi e senza Sacred Beast piccoli da offrire:** evoca Uria, che da sola spacca una Magia/Trappola nel
  turno dell'avversario. Uria piccola sta in Difesa.
- **Combo interrotta:** da Requiem rimasto in campo, o con Engraver nel Cimitero e Lacrima in mano, si arriva comunque a Desirae.
- **Scarti:** Impermanence, Ash e le altre interruzioni dopo le copie di troppo; un secondo Paradise si tiene finché il primo non è in campo.
- **Visti negli stessi log:** Desirae non si attiva più nel proprio turno senza motivo né contro effetti dalla mano o dal Cimitero;
  Raviel offre un Sacred Beast grande solo contro un mostro grosso o almeno 3 mostri.
- **Illustrazioni alternative:** nel deck della CPU valgono come la carta base (hanno un codice diverso e le regole non le riconoscevano).
- **Prove:** 60 mani a caso, stesse carte per le due versioni. Andando per seconda contro un campo già pronto, senza risposte: duelli
  chiusi al turno 2 da 12 a 44; con 2–3 interruzioni dell'avversario da 2 a 10. Andando per prima il campo finale non peggiora.
- **Limite noto:** contro Droll & Lock Bird cominciare da Tract o Engraver costa di più che cominciare da Released.

## Correzioni sulle partite del 29/12/2026 (applicate dalla 0.92.0)

Quattro partite commentate dall'utente (App 0.90.0): due vinte da lui al turno 4, due interrotte al turno 2. Il resto del documento era già applicato.

| Partita | Errore della CPU | Correzione |
|---|---|---|
| A | Gustav Max: senza un Sacred Beast di Livello 10 in campo Combined Assault non nega | Niente Gustav Max: Fiendsmith fino a Desirae, Martyr evoca le altre due copie, con due mostri si fa I:P |
| B | Fermata da Ghost Ogre e Ash, non usa Martyr | Martyr evoca le altre due: nel turno avversario Raviel le offre quando ci sono almeno 2 mostri |
| B | Fallen Paradise scartata presto | È l'ultima carta da scartare: fermata Uria si attiva dalla mano e pesca 2 |
| C | Relinquished Anima senza mostri avversari | Non si evoca, e neanche Martyr da solo: si posiziona solo Impermanence |
| C | Impermanence su Raviel in Battle Phase | Va sul mostro che attiva un effetto (Evocatore). Vedi «Da sapere» |
| D | Martyr e Uria in Attacco | I mostri con poco ATK sempre in Difesa |
| D | Combined Assault contro l'effetto di Hamon | Si tiene per negare una carta sul terreno, soprattutto Released. Vedi «Da sapere» |
| D | S:P bandisce due mostri propri | Aspetta un mostro avversario e bandisce S:P + quello |
| D | S:P bersagliata da The Chaotic Phantasmal | Si risponde bandendo The Chaotic Phantasmal + S:P |
| D | Lacrima dal Cimitero riporta Requiem nel turno avversario | Non serve a niente: non si fa più |

**Mosse giuste, confermate:** Ash su Fuwalos; Droll dopo una ricerca; Ghost Ogre sulla Magia Terreno; Gustav Rocket nega Hamon; S:P bandisce Martyr.

### Linee insegnate dall'utente
- **Released con 3 Thunderclap in campo:** Released prende Uria, Evocatore, Martyr e scarta gli ultimi due; Evocatore dal Cimitero → Martyr →
  Fallen Paradise; manda le 3 Thunderclap → Raviel; pesca 2; Martyr evoca le altre due; Uria → Combined Assault; Raviel offre due Martyr,
  distrugge i mostri e attacca; Combined Assault coperta.
- **Engraver contro il mostro più forte:** Fallen Paradise manda Engraver, Fuwalos e Ash; Engraver torna rimettendo Lurrie nel Deck; con Sequence
  fa Agnumday, che lo rievoca; equipaggiato con Requiem, manda al Cimitero Requiem + il mostro più forte. Poi si attacca.
- **Combined Assault nel Cimitero vale di più dal secondo turno:** si scarta con Released, poi offre Raviel, Hamon e Uria → The Chaotic Phantasmal.
- **Relinquished Anima** ruba un mostro (Raviel); poi Anima + un altro mostro → S:P, che bandisce una carta (Gustav Rocket).
- **Ultimi danni:** Fiendsmith's Lacrima usata come materiale toglie 1200 LP, Hamon 1000.
- **Far uscire le interruzioni:** Hamon anche con Released già in mano; Martyr che piazza Fallen Paradise per attirare Uria se in mano ci sono
  Thunderclap e un Livello 10.

### Da sapere (dal testo delle carte)
- **Un mostro evocato da Fallen Paradise è immune** agli effetti delle Magie/Trappole attivate dall'avversario. Nella partita C Evocatore era
  arrivato così: Impermanence non l'avrebbe fermato. La CPU la usa su Evocatore solo se è arrivato in un altro modo.
- **Phara blocca le risposte alla carta rivelata per tutti e due i giocatori**, fino alla fine del turno dopo. Nella partita D aveva rivelato
  Released: nel turno 2 Combined Assault non poteva rispondere alla Released dell'utente. Contro un altro Sacred Beast è un prezzo da pagare.

### Come è stato fatto
- **Combo** (`core/combo-libro.js`): `ROMBI`, `TRACT_DESIRAE` (al posto di Gustav Max), `CODA_FS` (Tract o Engraver pescati durante la combo).
- **Regole** (`core/motore.js`): `vietatoSB`, `evocaInutile`, `deboleInDifesa`, `martiriPerRaviel`, `saltaSB`, `tatticheNuove`, `colpoLacrima`;
  `D.immuni` ricorda i mostri evocati da Fallen Paradise.
- **Scelte mie:** Fallen Paradise non si paga con i mostri della combo se mancano 3 Magie; fuori dalle combo Gustav Max si evoca solo se i 2000
  danni fanno vincere; se c'è W:P, S:P non bandisce sé stessa.
- **Prove:** `tests/partite.mjs`, 14 situazioni nel motore vero con l'avversario che segue un copione. 24 mani a caso, stesse carte per le due versioni: andando
  per prima il campo non peggiora; per seconda contro 3 mostri senza risposte, duelli chiusi al turno 2 da 19 a 21. 10 duelli interi senza errori.
- **Limiti noti:** «far uscire le interruzioni» con Hamon e con Fallen Paradise è annotato ma non ha una regola sua. Gli altri effetti
  che rendono immune un mostro non sono riconosciuti.

## Edison: distruzioni, Enemy Controller e bluff (30/12/2026, applicate dalla 0.100.1)

Richieste dell'utente e correzioni sul log di un duello Edison contro la CPU Difficile. Valgono a tutti i livelli, solo con le regole Edison.

1. **Mai distruggere le proprie carte** (Mystical Space Typhoon e simili), a meno di un vantaggio vero, come Geartown che evoca.
2. **Enemy Controller** non si usa a caso nel proprio turno: si posiziona coperta e si attiva nella Battle Phase dell'avversario, sul mostro che attacca.
   Nel log: turno 5 (in campo solo Treeborn Frog) e turno 9 (nessun mostro) aveva messo in Difesa un mostro che poi non poteva battere.
3. **Heavy Storm sulla Geartown dell'avversario** (turno 11) gli ha regalato un Ancient Gear Gadjiltron Dragon: meglio la difensiva, e posizionarla coperta
   perché sembri una Trappola. «In Edison il bluff può avere senso se contestualizzato giusto.»

### Come è stato fatto
- **Chi colpisce la carta** (`edColpo`) si legge dal testo: una carta sul terreno oppure tutte, Magie/Trappole o mostri. Le carte che dicono «controllate dall'avversario» non c'entrano.
- **Una carta sola:** serve un bersaglio dell'avversario, o una propria carta che distrutta evoca. **Tutte:** solo se l'avversario perde più della CPU
  (Magie/Trappole a numero, mostri a valore). Una Geartown scoperta conta al contrario per chi la controlla, ma non se viene bandita o se la catena le fa perdere il tempismo.
- **Enemy Controller:** sull'attacco si usa se la CPU perderebbe il mostro o subirebbe almeno 1000 danni (o quelli letali). Se la stanno distruggendo, si usa in risposta.
  Nel proprio turno: solo se un mostro della CPU, che prima non batteva quel mostro, dopo lo batte; o per prendere l'unico mostro avversario e vincere.
- **Bluff:** una Magia Normale che distruggerebbe a vuoto si posiziona a fine turno se l'avversario ha mostri e la CPU non ha altre coperte. Non con Treeborn Frog
  già nel Cimitero, che non tornerebbe. La Facile non bluffa.
- **Scelta:** se la CPU vede la tua Geartown scoperta dà per scontato che evocheresti; non guarda il tuo Deck.
- **Prove:** `tests/cpu-edison.mjs`, 23 situazioni a Normale e Difficile (9 a Facile), comprese le tre del log; con il motore di prima 12 su 23 falliscono,
  comprese quelle tre. 50 duelli interi CPU contro CPU a Normale: Mystical Space Typhoon e Breaker hanno distrutto di proprio solo Geartown. Nell'app vera (browser automatico, Edison, Difficile): 5 turni senza errori, non un duello intero; non provato sul telefono. `confronto.mjs` spegne queste regole con `setEd(false)`.
- **Limiti noti:** le carte che fanno tornare in mano o nel Deck (Brionac, Raiza) non seguono la regola 1. Il bluff riguarda solo le Magie che distruggono.

## Deck Destiny HERO (documento «Combo Destiny Hero», 28/12/2026)

Sei duelli giocati dall'utente col deck Destiny HERO contro il deck Sacred Beast + Fiendsmith della CPU, tutti vinti.
**Stato:** applicato nella 0.90.0. Combo in `core/combo-destiny.js`; regole in `core/motore.js`: `regoleDH` (la CPU gioca il deck),
`controDH` e `vietatoDH` (la CPU ce l'ha contro). Prova: `node tests/destiny.mjs`.
**Dall'utente:** si impara dalle sue mosse, non da quelle della CPU nei log, che spesso sono sbagliate.
Le frasi «dall'utente» sono sue indicazioni; il resto è ricavato dai log e dai testi delle carte (YGOPRODeck).

### Nomi usati → carte

| Nome breve | Carta | Codice |
|---|---|---|
| Overlord | Destiny HERO - Doom Overlord | 62542673 |
| Dark City | Dark City at Midnight | 4663194 |
| Malicious | Destiny HERO - Malicious | 9411399 |
| Servant | Destiny HERO - Dreadnought Servant | 98931282 |
| Dreadmaster | Destiny HERO - Dreadmaster | 40591390 |
| Dreadnought | Destiny HERO - Dreadnought Master (Fusione) | 54641720 |
| DPE | Destiny HERO - Destroyer Phoenix Enforcer (Fusione) | 60461804 |
| Dogma | Destiny HERO - Destro-Dogma | 25158975 |
| Dark Angel | Destiny HERO - Dark Angel | 26964762 |
| Denier | Destiny HERO - Denier | 16605586 |
| Crow / Furnace | Masked HERO Dusk Crow / Masked HERO Furnace | 10808715 / 58288218 |
| Dark Law | Masked HERO Dark Law (Fusione) | 58481572 |
| Chaos | Contrast HERO Chaos (Fusione) | 23204029 |
| Crusader | Xtra HERO Cross Crusader (Link-2) | 58004362 |
| Wonder Driver / Decimator | Xtra HERO Wonder Driver (Link-2) / Xtra HERO Dread Decimator (Link-3) | 1948619 / 63813056 |
| Poly / Mask Change / Fusion Destiny | Polymerization / Mask Change / Fusion Destiny | 24094653 / 21143940 / 52947044 |
| ROTA / Terraforming | Reinforcement of the Army / Terraforming | 32807846 / 73628505 |
| Sabatiel | Winged Kuriboh Sabatiel LV10 | 40237839 |
| Cularsaw | Skyborne Blue Cularsaw (Fusione; nel motore 101402087) | 51307986 |

### Il motore del deck
1. Si arriva a **Dark City** (Overlord la cerca; oppure è già in mano) e la si attiva: cerca **Servant**.
2. Si fa **distruggere la propria Dark City** (Servant, che intanto cerca Poly; oppure DPE). Distrutta, evoca **Dreadmaster** dal Deck.
3. Dreadmaster riporta fino a 2 Destiny HERO dal Cimitero, poi si offre come Tributo per **Dreadnought**, che cerca 2 carte.
4. Coi pezzi trovati: Crusader → Crow → Furnace → **Mask Change** o Poly → **Dark Law**, **Chaos**, **DPE**, **Dogma**.

### Combo 1 · solo Overlord
1. Evocazione Normale di Overlord; effetto: mando Malicious al Cimitero, prendo Dark City.
2. Malicious dal Cimitero: evoco l'altro Malicious in Difesa.
3. Attivo Dark City; effetto: prendo Servant.
4. Servant dalla mano: si evoca, distrugge **Overlord**, prende Poly.
5. Poly: Servant + Malicious → DPE.
6. DPE distrugge sé stesso e Dark City. Catena: 1 Dark City, 2 DPE.
7. Dark City evoca Dreadmaster; Dreadmaster riporta DPE e Overlord in Difesa.
8. Tributo di Dreadmaster → Dreadnought; prendo Dogma e Dark Angel.
9. Overlord + Dreadnought → Crusader; effetto: riporto Overlord. Tributo di Overlord: prendo Crow.
10. Crow dalla mano, bandendo Overlord dal Cimitero; effetto: prendo Furnace.
11. Furnace: prendo Mask Change, scarto Dogma.
12. Dark Angel: lo scarto e lo metto **sul campo avversario** (servono 3 Destiny HERO nel Cimitero, quindi **prima** di Dogma).
13. Dogma dal Cimitero, bandendo Dreadnought, Malicious e Servant; effetto: 2000 danni nella prossima Standby Phase.
14. End Phase: Mask Change su Crusader → Dark Law.
- **Campo finale:** DPE, Dogma, Dark Law, Crow in Difesa, Dark Angel dall'avversario. In mano resta Furnace.
- Nella Standby Phase dell'avversario DPE riporta un Destiny HERO: **Dreadmaster** (dall'utente: importante, protegge i
  mostri per quel turno).

### Combo 2 · Dark City + 1 carta da scartare
1. Attivo Dark City: prendo Servant. Servant si evoca, distrugge Dark City, prende Poly.
2. Dark City evoca Dreadmaster; Tributo → Dreadnought; prendo Malicious e Overlord.
3. Poly: Malicious (mano) + Dreadnought → DPE in Difesa. Malicious dal Cimitero: evoco l'altro.
4. Malicious + Servant → Wonder Driver.
5. Evocazione Normale di Overlord **nella zona indicata da Wonder Driver**: Wonder Driver riposiziona Poly dal Cimitero.
6. Overlord: mando Dogma al Cimitero, riprendo Dark City dal Cimitero e la riattivo (la ricerca è già stata usata).
7. Overlord + Wonder Driver → Crusader; riporto Servant, poi lo offro: prendo Crow.
8. Crow, bandendo Wonder Driver: prendo Furnace. Furnace: prendo Mask Change, scarto la carta che non serve.
9. Poly: Furnace + Crow → Chaos. Posiziono Mask Change.
10. Dogma dal Cimitero, bandendo Crow, Furnace e Overlord; effetto dei 2000 danni. Dark City: +300 ATK ai Guerrieri.
11. Turno avversario, prima della Standby Phase: Mask Change su Crusader → Dark Law.
- **Campo finale:** DPE, Dogma, Chaos, Dark Law e Dark City. Qui Dark Angel non c'è.

### Combo 3 · solo Fusion Destiny
1. Fusion Destiny: Overlord + Malicious dal Deck → DPE. Malicious dal Cimitero: evoco l'altro.
2. DPE + Malicious → Crusader; riporto Overlord.
3. Overlord: mando Denier al Cimitero, prendo Dark City. Crusader: Tributo di Overlord, prendo Crow.
4. Attivo Dark City: prendo Servant. Servant si evoca, distrugge Dark City, prende Poly.
5. Dark City evoca Dreadmaster, che distrugge Crusader (non è un Destiny HERO) e riporta Denier e DPE.
6. Denier: rimetto Malicious in cima al Deck. Tributo di Dreadmaster → Dreadnought; prendo Dogma e Dark Angel.
7. Evocazione Normale di Crow: prendo Furnace. Furnace: prendo Mask Change, scarto Dogma.
8. Poly: Furnace + Crow → Chaos.
9. Dark Angel sul campo avversario, poi Dogma bandendo Crow, Furnace e Crusader; effetto dei 2000 danni.
10. End Phase: Mask Change su **Servant** → Dark Law (Servant nel Cimitero serve al turno dopo).
- **Campo finale:** DPE, Dogma, Dreadnought, Denier, Chaos, Dark Law in Difesa, Dark Angel dall'avversario.
- DPE rifatto da Dreadmaster non è più quello di Fusion Destiny: non si distrugge nella End Phase del turno dopo.

### Combo 4 · l'avversario ha attivato Purulia (ROTA + Overlord)
Purulia fa pescare solo per le evocazioni **dalla mano**: qui è una sola, quella di Overlord. Il resto viene da Deck, Extra e Cimitero.
1. ROTA: prendo Servant (non per evocarlo: sarà lo scarto di Furnace).
2. Overlord: mando Malicious, prendo Dark City. Dark City: prendo **Dark Angel** al posto di Servant.
3. Malicious: evoco l'altro. Overlord + Malicious → Crusader; riporto Overlord, lo offro: prendo **Furnace** (salto Crow).
4. Furnace: prendo Mask Change, scarto Servant. Ora i Destiny HERO nel Cimitero sono 3.
5. Dark Angel sul campo avversario. Posiziono le due Infinite Impermanence. End Phase: Mask Change su Crusader → Dark Law.
- **Campo finale:** Dark Law, 2 Impermanence coperte, Dark City, Dark Angel dall'avversario. L'avversario ha pescato 1 carta.
- Turno dopo, chiusura: Dark City nuova → Overlord (bandisce Hamon) → Poly per DPE → DPE su sé stesso e Dark City →
  Dreadmaster → Dreadnought → Crusader → Crow → Decimator, e si attacca con Dreadnought (9200) e Decimator (3400).

### Interruzioni nel turno dell'avversario
- **Dark Angel sul campo avversario:** nega ogni Magia che l'avversario attiva e la distrugge. **Dall'utente:** i miei mostri devono essere tutti in
  **Difesa**, così se l'avversario attacca con Dark Angel per liberarsene, Dark Angel non muore. Farà di tutto per toglierlo
  (nei log lo usa come materiale Link per Relinquished Anima).
- **Dark Law:** alla prima ricerca dal Deck, bandisce 1 carta a caso dalla mano. Tutto ciò che va nel Cimitero avversario viene bandito.
- **Chaos:** sull'effetto che fa partire la combo (nel log, Martyr appena evocato).
- **DPE:** distrugge un mostro avversario insieme a sé stesso, a combo avversaria già ferma (Main o End Phase); nella Standby
  Phase dopo riporta Dreadmaster o sé stesso. Evocando un Livello 8, **Servant** dal Cimitero rimette nel Deck una carta avversaria.
- **Impermanence:** tenuta per S:P Little Knight, in risposta al suo effetto che bandirebbe Dark Law.

### Partendo per seconda: evitare le interruzioni
**Dall'utente:** guardare sempre il campo avversario prima di muoversi. Il campo di fronte era Raviel/Hamon/Uria o Gustav Max, più Assalto combinato coperto.
- **Assalto combinato:** farlo uscire quando non c'è niente da distruggere: **ROTA prima di evocare** (duello delle 11:45). Se
  risponde a Overlord, in catena **Mask Change su Overlord** (11:26): la distruzione prende Dark Law, Overlord risolve lo
  stesso la ricerca e resta nel Cimitero, pronto per Dreadmaster.
- **Uria su Dark City:** va bene così. Distrutta, Dark City evoca comunque Dreadmaster.
- **Raviel che distrugge tutto:** in risposta a Dreadmaster non fa niente, perché dopo la sua evocazione i Destiny HERO non
  possono essere distrutti per quel turno. L'avversario ha solo sprecato due Tributi.
- **Ghost Ogre su Crusader:** Crusader viene distrutto ma il suo effetto si risolve lo stesso.
- **Mostri grossi:** Overlord bandisce Hamon o Raviel quando viene evocato (una volta per turno, spesso conviene tenerlo per la
  seconda evocazione); Servant dal Cimitero rimette Raviel nel Deck quando evoco un Livello 8.
- **Chiusura:** Dreadnought ha come ATK la somma degli ATK originali degli altri Destiny HERO su campo e Cimitero (7700-9200
  nei log): scartare Dogma (3400) con Furnace lo alza. DPE toglie ai mostri avversari 200 ATK per ogni carta HERO nel
  Cimitero (Gustav Max da 3000 a 1800). Si attacca prima il mostro debole in Attacco, o si libera il campo coi piccoli.

### Vincoli da rispettare nel codice (dal testo delle carte)
- Dopo l'effetto di ricerca di Overlord o dopo Fusion Destiny si evocano solo **HERO OSCURITÀ**: niente Furnace (FUOCO) sul campo.
- Dreadmaster evocato da Dark City **distrugge i miei mostri che non sono Destiny HERO** (Crusader, Dark Law): farlo prima di Dark Law.
- Dark City cerca solo nel turno in cui è stata attivata, e ogni suo effetto è una volta per turno.
- Mask Change vuole un HERO dello stesso Attributo: per Dark Law serve un HERO OSCURITÀ.
- Dogma bandisce 3 mostri Guerriero e/o OSCURITÀ dal Cimitero: non togliere Dreadmaster o DPE se servono alla Standby Phase.

### Risposte dell'utente (28/12/2026)
1. **Chi usa il deck:** entrambe le cose, la CPU lo gioca e impara a difendersi.
2. **Fuwalos:** far pescare il minor numero di carte, ma lasciare in campo almeno una interruzione. *L'utente spiegherà una combo apposta.*
3. **Mask Change:** se si parte per primi, nella propria End Phase.
4. **Combo bloccata:** servono in mano carte che consentano di continuare. *L'utente porterà degli esempi.*
5. **«Carta coperta»:** era Skyborne Blue Cularsaw; ora il motore la riconosce.

### Come l'ha imparato la CPU (scelte fatte nel codice)
- **Contro Fuwalos** (in attesa della combo dell'utente), in ordine:
  - 1 carta pescata: Fusion Destiny → DPE; Overlord o Crow con Mask Change o Furnace → Dark Law; ROTA → Crow → Dark Law;
    Dark City o Overlord con Malicious o Dreadmaster in mano → Servant distrugge Dark City senza evocare dal Deck, Poly → DPE.
  - 2 carte pescate: solo Overlord o solo Dark City → Dreadmaster, poi Poly → DPE.
  - Fuwalos a combo iniziata: si passa a una di queste, se si può; altrimenti ci si ferma alla prima interruzione in campo.
- **Overlord fermata** (Ash, Impermanence): Malicious è già nel Cimitero ed evoca l'altra copia; Overlord + Malicious → Crusader →
  Crow → Furnace → Mask Change → Dark Law. Con Fusion Destiny in mano si aggiunge DPE.
- **Dreadmaster pescata:** Dark City non può evocarla, quindi con Poly fa da materiale per DPE insieme a Servant.
- **Dal secondo turno di gioco**, con Overlord: Crusader si fa con Overlord e DPE, così Dreadnought resta in campo e attacca.
  Dark Angel va sul campo avversario nella Main Phase 2, dopo gli attacchi.
- **Turno dell'avversario:** Chaos sul primo effetto dal campo; DPE su un mostro da 2500 o più, su una Continua che attiva il suo effetto,
  o in End Phase; Ash su Released, Martyr e Tract; Ghost Ogre sulle Continue e sui Terreni; Impermanence per S:P Little Knight
  (senza Dark Law né Chaos in campo, anche su Martyr o su un mostro da 2500 o più).
- **Contro il deck:** Ash su Overlord che cerca Dark City, su Fusion Destiny e su Dreadnought (non su ROTA, Terraforming, Crow). Ghost Ogre non si
  usa su Overlord, Crusader, Dark City, Servant, Dreadmaster, Dreadnought, DPE. Uria non spacca Dark City. Raviel non attiva nel turno di
  Dreadmaster se ci sono solo Destiny HERO. Con Dark Angel sul proprio campo la CPU non attiva Magie.
- **Ancora lasciato al calcolo generale:** l'effetto rapido di Dogma (Fusione nel turno avversario), Pot of Prosperity, Dusktopia, Dominance,
  Dystopia, Dragostapelia, Cularsaw.


# Istruzioni per la CPU (da applicare)

Indicazioni date dall'utente per "addestrare" la CPU (documento «Prompt», 21/12/2026).
La CPU non ha un prompt: queste istruzioni diventano regole nel codice (`core/motore.js`) e combo nel libro
(`core/combo-libro.js`), solo per la CPU Difficile salvo indicazione diversa.
**Stato:** annotate, non ancora applicate. In fondo ci sono i dubbi da chiarire prima di scrivere il codice.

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

**Se hai Engraver:**
- Prima attivi Engraver e, se risolve, tieni Tract in mano e parti con la combo di Raviel o Hamon a seconda di chi hai.
- Quando arrivi al passo «Scarto una carta ed evoco Gustav Rocket usando Gustav Max»:
  1. Effetto Martyr: evoco altri due Martyr.
  2. Con 2 Martyr evoco Link I:P.
  3. Attivi Tract, prendi Lurrie e lo scarti.
  4. Effetto di Lurrie: si evoca dal GY.
  5. Con Lurrie fai Link-1 Requiem.
  6. Effetto Requiem: evochi Lacrima; effetto Lacrima: mandi al GY Engraver.
  7. Lacrima + Martyr: Link Sequence.
  8. Effetto Sequence: evochi Desirae usando come materiali Lurrie, Requiem e Lacrima.
  9. Effetto Sequence: si equipaggia a Desirae.
- Interruzioni nel turno dell'avversario:
  - Usa l'effetto di Desirae dopo che l'avversario ha attivato l'effetto di una carta sul terreno, e negalo.
  - Solo dopo aver usato Desirae puoi usare l'effetto di I:P per evocare Link S:P usando come materiali I:P e Desirae.
    Usalo quando l'avversario mette in campo mostri, o Magie/Trappole Continue o Terreno che gli servono: aspetta che
    abbia due o più carte sul terreno, così con l'effetto di S:P ne bandisci una e con l'effetto di Desirae ne fai
    tornare un'altra in mano.

**Se hai Tract:**
1. Prima attivi Tract: prendi Lurrie e lo scarti, poi attivi il suo effetto di evocarsi dal GY.
2. Con Lurrie evochi Link-1 Requiem.
3. Effetto Requiem: evochi Lacrima; effetto Lacrima: mandi al GY Engraver.
4. Poi parti con la combo di Hamon o Raviel a seconda di chi hai in mano.
5. Quando arrivi al passo «Scarto una carta ed evoco Gustav Rocket usando Gustav Max»:
   1. Lacrima + Uria: Link Sequence.
   2. Effetto Sequence: evochi la Fusione Fiendsmith's Lacrima usando come materiali Lacrima e Lurrie.
   3. Effetto di Fiendsmith's Lacrima: evoco Engraver.
   4. Engraver + Sequence: Link W:P.
   5. Effetto Martyr: evoco altri due Martyr.
   6. Con 2 Martyr evoco I:P.
   7. Effetto di Engraver dal GY, rimettendo Requiem nell'Extra Deck, e lo evoco.
   8. Effetto Fallen Paradise: mando al GY Fiendsmith's Lacrima, Engraver e Martyr per evocare Uria.
- Interruzioni nel turno dell'avversario:
  - Usa Assalto combinato per evocare Hamon o Raviel quando l'avversario attiva un effetto di una carta sul terreno.
  - Poi, al momento del bisogno, I:P con un Sacred Beast per evocare S:P per bandire.
  - Poi puoi usare il secondo effetto di S:P per bandire un mostro avversario e un altro tuo Sacred Beast.
  - Non bandire S:P quando hai W:P: quando l'avversario comincia ad avere almeno un paio di mostri sul terreno, usi
    l'effetto di W:P e con W:P e S:P fai Perfectron, che distrugge tutti i mostri dell'avversario.

## Dubbi chiariti

Elencati nella conversazione del 21/12/2026. Risposte dell'utente:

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

## Differenze rispetto al PDF (come è stato fatto nella 0.29.9)

Provando le combo nel motore alcune cose non tornavano. Ecco cosa è cambiato e perché:

- **Ramo Tract, ordine:** Martyr e I:P vengono fatti **prima** di Sequence. L'effetto di Martyr vuole un altro
  Sacred Beast sul terreno: se Uria è già stato usato per Sequence, Martyr non si può attivare.
- **Zone Extra Mostro:** nei rami Tract, Gustav Max e Gustav Rocket vanno nella Zona Extra Mostro. Altrimenti più
  avanti non restano 2 zone mostri libere.
- **Materiali di Desirae:** il motore chiede che tra i materiali ci sia Fiendsmith Engraver. Si usano Engraver,
  Lurrie e Requiem (non Lurrie, Requiem e Lacrima).
- **Desirae e Assalto combinato** reagiscono solo a carte già sul terreno. Una Magia attivata dalla mano (es. una
  Magia Terreno appena giocata) non conta come «effetto di una carta sul terreno».
- **Danni letali (Destrier):** oltre a non attivare effetti, la CPU non evoca mostri che hanno un effetto
  obbligatorio quando vengono evocati (anche quello conterebbe come effetto attivato).
- **Uria:** al massimo una risposta per ogni carta attivata dall'avversario.

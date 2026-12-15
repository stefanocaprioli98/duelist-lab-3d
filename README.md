# Duelist Lab 3D

Progetto parallelo a [Duelist Lab](https://github.com/stefanocaprioli98/combo-lab):
qui si gioca la **Duella in 3D**, con mostri olografici sopra le carte, pensata per iPhone in verticale.
Deck building, combo, Magic e guide restano in Duelist Lab.

App non ufficiale, per uso personale. Dati e immagini delle carte da
[YGOPRODeck](https://ygoprodeck.com/api-guide/).

## Stato

**Fase 1: motore separato.** Le regole, la CPU e i replay di Duelist Lab sono in `core/motore.js`,
senza grafica. La pagina principale è ancora la demo grafica: il collegamento arriva con la fase 2.

| Fase | Cosa | Stato |
|---|---|---|
| 0 | Repo, motore copiato, Three.js locale, demo grafica | fatta |
| 1 | Separare il motore del duello dalla grafica (`duel.js` di Duelist Lab) | fatta |
| 2 | Campo 3D collegato al motore: partite vere | da fare |
| 3 | Giocabile in verticale: menu al tocco, mano a ventaglio, zoom automatici | da fare |
| 4 | Deck dall'account di Duelist Lab (solo lettura) o `.ydk`, modalità offline | da fare |
| 5 | Rifiniture: effetti per tipo di evocazione, qualità grafica, prestazioni | da fare |

## Da dove viene il motore

Copiato da **Duelist Lab v141** (commit `2e3c8c3`, 15/12/2026):

- `engine/`: motore EDOPro per il browser (licenza MIT, vedi `engine/LICENSE.md`)
- `core/motore.js`: la parte di `duel.js` senza grafica (dati delle carte, regole Edison, ciclo del motore,
  CPU Facile/Normale/Difficile, Battle Phase passo per passo, replay). Il codice di regole e CPU è identico all'originale
- `errata.json`: testi e ruling corretti per il formato Edison

Le correzioni fatte dopo in Duelist Lab **non arrivano da sole**: vanno riportate a mano.
Per vedere cosa manca: le voci del `CHANGELOG.md` di Duelist Lab successive alla v141.

## Convivenza con Duelist Lab

Le due app stanno sullo stesso dominio, quindi condividono i dati del browser.
Duelist Lab 3D usa solo nomi che iniziano con `dl3d-` (vedi `config.js`) e non scrive mai nei dati di Duelist Lab.

## File

- `index.html`: per ora la demo grafica
- `core/motore.js`: il motore del duello senza grafica. La vista si collega con `setUI({...})` (ganci: render, ask, toast, showEnd, …),
  legge gli eventi da animare in `getDuel().fx` e risponde con `answer()`
- `core/motore-worker.js`: corsia separata dove la CPU Difficile prova le sue alternative
- `vendor/sqljs/`: sql.js 1.10.3 (licenza MIT), in locale per funzionare offline
- `tests/`: prove automatiche (`npm install && npm test`, servono rete e Node 18+)
  - `confronto.mjs`: il motore estratto gioca esattamente come `duel.js` di Duelist Lab v141 (CPU contro CPU, stesso seme)
  - `api.mjs`: un duello intero passando solo dall'API pubblica, come farà la vista
  - `browser.html`: CPU Difficile con il Worker, da aprire nel browser con un server locale
- `config.js`: nomi per i dati nel browser e versione del motore copiato
- `vendor/three.min.js`: Three.js r149 (licenza MIT, `vendor/three-LICENSE`), in locale per funzionare offline
- `assets/demo/`: immagini delle carte usate dalla demo
- `engine/`, `errata.json`, `icons/`: da Duelist Lab

# Duelist Lab 3D

Progetto parallelo a [Duelist Lab](https://github.com/stefanocaprioli98/combo-lab):
qui si gioca la **Duella in 3D**, con mostri olografici sopra le carte, pensata per iPhone in verticale.
Deck building, combo, Magic e guide restano in Duelist Lab.

App non ufficiale, per uso personale. Dati e immagini delle carte da
[YGOPRODeck](https://ygoprodeck.com/api-guide/).

## Stato

**Fase 0: preparazione.** La pagina principale è la demo grafica (campo 3D a metà partita,
evocazioni, trappola, attacco). Le regole non sono ancora collegate.

| Fase | Cosa | Stato |
|---|---|---|
| 0 | Repo, motore copiato, Three.js locale, demo grafica | fatta |
| 1 | Separare il motore del duello dalla grafica (`duel.js` di Duelist Lab) | da fare |
| 2 | Campo 3D collegato al motore: partite vere | da fare |
| 3 | Giocabile in verticale: menu al tocco, mano a ventaglio, zoom automatici | da fare |
| 4 | Deck dall'account di Duelist Lab (solo lettura) o `.ydk`, modalità offline | da fare |
| 5 | Rifiniture: effetti per tipo di evocazione, qualità grafica, prestazioni | da fare |

## Da dove viene il motore

Copiato da **Duelist Lab v141** (commit `2e3c8c3`, 15/12/2026):

- `engine/`: motore EDOPro per il browser (licenza MIT, vedi `engine/LICENSE.md`)
- `errata.json`: testi e ruling corretti per il formato Edison

Le correzioni fatte dopo in Duelist Lab **non arrivano da sole**: vanno riportate a mano.
Per vedere cosa manca: le voci del `CHANGELOG.md` di Duelist Lab successive alla v141.

## Convivenza con Duelist Lab

Le due app stanno sullo stesso dominio, quindi condividono i dati del browser.
Duelist Lab 3D usa solo nomi che iniziano con `dl3d-` (vedi `config.js`) e non scrive mai nei dati di Duelist Lab.

## File

- `index.html`: per ora la demo grafica
- `config.js`: nomi per i dati nel browser e versione del motore copiato
- `vendor/three.min.js`: Three.js r149 (licenza MIT, `vendor/three-LICENSE`), in locale per funzionare offline
- `assets/demo/`: immagini delle carte usate dalla demo
- `engine/`, `errata.json`, `icons/`: da Duelist Lab

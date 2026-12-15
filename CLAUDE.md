# Duelist Lab 3D: note per lo sviluppo

- Conversazioni, testi dell'app, commenti e messaggi di commit in italiano.
- Progetto separato da Duelist Lab (`stefanocaprioli98/combo-lab`): non modificare quella repo da qui.
- Dati nel browser: solo nomi con prefisso `dl3d-` (vedi `config.js`). Mai scrivere chiavi o cache di Duelist Lab
  (`combolab-*` e le chiavi di localStorage di Duelist Lab): le due app condividono il dominio.
- Il motore del duello viene da Duelist Lab v141: se si riporta una correzione da Duelist Lab, aggiornare `ENGINE_FROM` in `config.js` e il README.
- Librerie in locale (`vendor/`), niente CDN per il codice dell'app: deve funzionare offline.
- Le immagini delle carte di YGOPRODeck non hanno intestazioni CORS: per usarle come texture WebGL vanno servite dallo stesso dominio.
- Dopo ogni modifica dire se è stata provata e come (browser automatico, telefono vero, ecc.).

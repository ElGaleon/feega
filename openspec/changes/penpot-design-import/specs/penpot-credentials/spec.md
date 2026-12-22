## ADDED Requirements

### Requirement: Token e URL dal file .env del progetto

Il sistema SHALL leggere `PENPOT_TOKEN` e `PENPOT_URL` dai file `.env`, `.env.development`,
`.env.local`, `.env.development.local` della radice del progetto, con l'ultimo file che vince.
I valori SHALL essere riletti a ogni apertura del flusso Penpot, così una modifica al `.env`
vale senza riavviare l'editor.

#### Scenario: Token nel .env

- **WHEN** il `.env` contiene `PENPOT_TOKEN=abc` e l'utente apre l'import Penpot
- **THEN** il passo Token non viene mostrato e il flusso parte dal passo URL

#### Scenario: URL nel .env

- **WHEN** il `.env` contiene `PENPOT_URL=https://penpot.example.com/#/workspace?team-id=…&file-id=…`
- **THEN** il passo URL mostra quell'indirizzo già inserito e l'utente può cambiarlo

#### Scenario: .env.local vince su .env

- **WHEN** `.env` e `.env.local` definiscono entrambi `PENPOT_TOKEN` con valori diversi
- **THEN** viene usato il valore di `.env.local`

#### Scenario: Variabile vuota

- **WHEN** il `.env` contiene `PENPOT_TOKEN=` senza valore
- **THEN** il token è considerato assente e il passo Token viene mostrato

### Requirement: Ordine delle sorgenti del token

Per un'istanza Penpot il sistema SHALL scegliere il token in quest'ordine: token digitato
dall'utente in questo flusso, `PENPOT_TOKEN` del `.env`, chiave locale salvata per quell'istanza,
connessione di team (solo in Cloud e solo per istanze pubbliche).

#### Scenario: Token digitato su .env

- **WHEN** il `.env` ha un token e l'utente sceglie "Usa un altro token" e ne digita uno
- **THEN** la lettura usa il token digitato

#### Scenario: Nessuna sorgente

- **WHEN** non c'è token digitato, né `.env`, né chiave locale, né connessione di team
- **THEN** il flusso mostra il passo Token

### Requirement: Il token del .env non viene copiato

Il sistema SHALL NOT scrivere un token letto dal `.env` nel file delle chiavi locali né in
alcun altro file o servizio. Un token rifiutato da Penpot SHALL essere rimosso dalle chiavi
locali solo se veniva da lì.

#### Scenario: Lettura riuscita con token del .env

- **WHEN** la lettura riesce con il token del `.env`
- **THEN** il file delle chiavi locali resta invariato

#### Scenario: Token del .env rifiutato

- **WHEN** Penpot risponde 401 a un token del `.env`
- **THEN** il flusso mostra il passo Token con l'errore e dice che il token viene da `.env`

### Requirement: Token inviato solo all'istanza a cui appartiene

Il sistema SHALL inviare un token solo all'origine dell'istanza Penpot dell'URL in lettura, e
SHALL NOT seguire redirect. Un token del `.env` SHALL essere inviato a qualunque istanza
l'utente indichi, perché il `.env` non lega token e istanza; se `PENPOT_URL` è impostato e
l'URL digitato ha un'altra origine, il sistema SHALL chiedere conferma prima di inviarlo.

#### Scenario: Origine diversa da PENPOT_URL

- **WHEN** `PENPOT_URL` punta a `https://penpot.example.com` e l'utente incolla un URL di `https://design.penpot.app`
- **THEN** il flusso chiede se inviare il token del `.env` a `design.penpot.app` o digitarne un altro

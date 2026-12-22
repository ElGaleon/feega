## ADDED Requirements

### Requirement: Token Penpot di team

Un membro del team SHALL poter salvare un token Penpot per il team, legato a un'istanza. Il
token SHALL essere cifrato a riposo e SHALL NOT tornare mai al client dopo il salvataggio: le
letture dicono solo se esiste, per quale istanza e chi l'ha salvato. Solo i membri del team
SHALL poterlo usare, sostituire o rimuovere.

#### Scenario: Salvataggio

- **WHEN** un membro salva il token per `https://design.penpot.app`
- **THEN** la connessione mostra istanza e autore, mai il token

#### Scenario: Altro team

- **WHEN** un utente di un altro team chiede di leggere un file con quella connessione
- **THEN** la richiesta è rifiutata

#### Scenario: Rimozione

- **WHEN** un membro rimuove la connessione
- **THEN** il token è cancellato e le letture successive chiedono un token

### Requirement: Proxy verso istanze pubbliche

Il server SHALL leggere file e board Penpot per conto del team solo verso istanze pubbliche in
HTTPS. SHALL rifiutare indirizzi che risolvono a reti private, loopback, link-local, CGNAT
(incluso 100.64.0.0/10 di Tailscale) e metadata cloud, controllando l'indirizzo risolto e non
solo il nome. SHALL NOT seguire redirect. SHALL applicare un timeout e un limite di dimensione
della risposta.

#### Scenario: Istanza su tailnet

- **WHEN** il team salva un'istanza che risolve a 100.x.y.z
- **THEN** il salvataggio è rifiutato con il motivo e il suggerimento di usare estensione, `npx` o `.env`

#### Scenario: Rebinding DNS

- **WHEN** un nome pubblico risolve a un indirizzo privato al momento della lettura
- **THEN** la lettura è rifiutata

### Requirement: Uso in Cloud

In Cloud il flusso Penpot SHALL usare la connessione di team quando non c'è un token del
`.env` o digitato, e SHALL passare dal proxy anche per un token digitato, perché il browser non
può chiamare Penpot per CORS. Il token digitato in Cloud SHALL NOT essere salvato sul server
se l'utente non sceglie "Salva per il team".

#### Scenario: Cloud con connessione di team

- **WHEN** l'utente in Cloud apre l'import Penpot e il team ha una connessione
- **THEN** il passo Token è saltato e la lettura passa dal proxy

#### Scenario: Cloud con istanza privata

- **WHEN** l'utente in Cloud incolla l'URL di un'istanza privata
- **THEN** il flusso spiega che serve l'estensione o `npx` e non invia il token

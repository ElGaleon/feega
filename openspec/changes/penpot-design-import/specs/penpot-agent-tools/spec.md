## ADDED Requirements

### Requirement: Famiglia feega_penpot nell'MCP di npx

L'MCP di `npx feega` SHALL offrire una famiglia `feega_penpot` con azioni per: leggere un file
(pagine e board con id e nome), leggere un board (albero delle forme semplificato), leggere i
token del file nello stesso formato della revisione token. Le azioni SHALL solo leggere: nessuna
scrive in Penpot.

#### Scenario: Elenco dei board

- **WHEN** l'agente chiama `feega_penpot` con l'azione `file` e un URL Penpot
- **THEN** riceve le pagine del file e, per ognuna, i board con id e nome

#### Scenario: Albero di un board

- **WHEN** l'agente chiama l'azione `board` con URL e id del board
- **THEN** riceve l'albero delle forme con tipo, nome, layout, dimensioni, colori e testi

### Requirement: Credenziali degli strumenti

Gli strumenti SHALL usare le stesse sorgenti del flusso nell'editor, senza il token digitato:
`PENPOT_TOKEN` del `.env` del progetto, poi la chiave locale per l'istanza dell'URL. Non
SHALL richiedere l'accesso a Feega né l'editor aperto. Il token SHALL NOT comparire nelle
risposte né negli errori.

#### Scenario: Nessun token

- **WHEN** l'agente chiama uno strumento senza `.env` né chiave locale per l'istanza
- **THEN** riceve un errore che dice di impostare `PENPOT_TOKEN` nel `.env` o di aprire l'import Penpot in Feega

#### Scenario: URL assente

- **WHEN** l'agente chiama un'azione senza URL e `PENPOT_URL` è impostato
- **THEN** lo strumento usa `PENPOT_URL`

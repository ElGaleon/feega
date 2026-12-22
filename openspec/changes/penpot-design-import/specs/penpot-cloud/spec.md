## ADDED Requirements

### Requirement: Token di team dalle variabili Cloud del progetto

In Feega Cloud il sistema SHALL leggere `PENPOT_TOKEN` e `PENPOT_URL` dalle variabili Cloud del
progetto, oltre che dai file `.env` del repository; una variabile Cloud SHALL vincere su un file
con lo stesso nome. Le variabili Cloud sono cifrate a riposo e gestite da owner e admin del
team; il sistema SHALL NOT aggiungere un'altra copia del token né restituirlo al browser.

#### Scenario: Variabile Cloud impostata

- **WHEN** il progetto ha la variabile Cloud `PENPOT_TOKEN` e un membro apre l'import Penpot in Cloud
- **THEN** il passo Token è saltato e la lettura usa quel token

#### Scenario: Fuori da Cloud

- **WHEN** l'host non gira in una sandbox Cloud e l'ambiente del processo contiene `PENPOT_TOKEN`
- **THEN** quel valore è ignorato e contano solo i file `.env` e le chiavi locali

### Requirement: Istanze che Cloud non raggiunge

In Cloud il sistema SHALL chiamare Penpot dalla sandbox del progetto. Quando l'istanza non è
raggiungibile, il messaggio SHALL dire che Cloud raggiunge solo indirizzi pubblici e che per
un'istanza sulla propria rete servono l'estensione o `npx feega`.

#### Scenario: Istanza su tailnet

- **WHEN** in Cloud l'utente incolla l'URL di un'istanza raggiungibile solo dalla sua rete
- **THEN** il passo URL spiega che servono l'estensione o `npx feega`, e il token resta dove era

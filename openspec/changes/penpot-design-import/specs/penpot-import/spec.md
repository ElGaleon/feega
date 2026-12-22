## ADDED Requirements

### Requirement: Flusso Token → URL → import

L'import Penpot SHALL avere tre passi in quest'ordine: Token, URL, Revisione. Il passo Token
SHALL dire dove crearlo in Penpot (Your account, Integrations) e a quale istanza verrà inviato.
Un passo già soddisfatto da `.env`, chiave locale o connessione di team SHALL essere saltato ma
restare visibile nell'indicatore dei passi.

#### Scenario: Primo uso senza credenziali

- **WHEN** l'utente apre l'import Penpot senza `.env` né chiavi salvate
- **THEN** vede il passo Token, poi dopo aver inserito il token il passo URL, poi la revisione

#### Scenario: Istanza del token

- **WHEN** l'utente inserisce il token prima dell'URL
- **THEN** il passo Token chiede anche l'indirizzo dell'istanza, precompilato con `https://design.penpot.app`, e la chiave viene salvata per quell'istanza

#### Scenario: Torna al token

- **WHEN** l'utente è al passo URL
- **THEN** può tornare al passo Token per cambiare token o istanza

### Requirement: Cosa importare dall'URL

Al passo URL il sistema SHALL accettare l'URL di un file Penpot (`workspace` o `view`, con
`file-id`). Se l'URL indica un board (`page-id` e board selezionato) il sistema SHALL offrire
"Inserisci il board in codice" oltre a "Importa i token"; senza board SHALL offrire i token e
l'elenco dei board del file da cui sceglierne uno.

#### Scenario: URL di file

- **WHEN** l'utente incolla l'URL di un file senza board
- **THEN** può importare i token o scegliere un board dall'elenco per inserirlo in codice

#### Scenario: URL non Penpot

- **WHEN** l'utente incolla un indirizzo senza `file-id`
- **THEN** il passo URL mostra "That is not a Penpot file link" e non invia nulla

### Requirement: Board Penpot in codice

Il sistema SHALL convertire un board Penpot e i suoi figli in markup inserito dopo l'elemento
selezionato, con le stesse regole di uscita dell'incolla da Figma. Lo stile SHALL seguire
quello del progetto: classi Tailwind se usa Tailwind, altrimenti `<style>` o foglio del
componente. L'inserimento SHALL passare per la stessa conferma e lo stesso annulla di ogni
altra modifica.

#### Scenario: Layout e forme

- **WHEN** il board contiene flex layout, grid layout, figli senza layout, path, testi con stile, fills, strokes, ombre, raggi e opacità
- **THEN** escono rispettivamente flex, grid, posizioni assolute, SVG inline, testi con font/peso/dimensione/interlinea/allineamento e le proprietà CSS corrispondenti

#### Scenario: Componente con flex layout

- **WHEN** l'utente inserisce un board `Instance / Checkbox` con flex orizzontale, gap 8 e un testo
- **THEN** il sorgente riceve un contenitore flex in riga con gap 8px e il testo con il suo stile

#### Scenario: Progetto Tailwind

- **WHEN** il progetto usa Tailwind
- **THEN** il markup usa classi Tailwind e nessun blocco `<style>`

#### Scenario: Forme invisibili

- **WHEN** il board contiene solo forme nascoste
- **THEN** nulla viene scritto e il flusso dice che il board non ha niente di visibile

#### Scenario: Immagini

- **WHEN** il board contiene un fill immagine
- **THEN** l'immagine viene scaricata dall'istanza con lo stesso token e salvata negli asset del progetto, oppure il layer viene saltato e contato nella nota dei saltati

### Requirement: Istanze di componenti

Un'istanza di componente Penpot SHALL essere convertita come il suo albero risolto, con gli
override dell'istanza applicati. Il nome del componente SHALL diventare il nome della classe o
dell'elemento radice.

#### Scenario: Override di testo

- **WHEN** un'istanza di `Checkbox` ha il testo sovrascritto in "Accetto"
- **THEN** il markup contiene "Accetto", non il testo del componente principale

### Requirement: Errori mostrati

Il sistema SHALL tradurre ogni esito di Penpot in un messaggio e in un passo: token rifiutato
→ passo Token; file assente → passo URL; limite di richieste, risposta non Penpot, istanza
irraggiungibile → passo URL con il motivo.

#### Scenario: Istanza irraggiungibile

- **WHEN** l'istanza non risponde entro 60 secondi
- **THEN** il passo URL mostra "Penpot could not be reached" e il token resta salvato

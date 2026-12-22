# Design

## Context

Motivazione in `proposal.md`. Stato di partenza, la patch token Penpot non committata:

- `inspect/src/host/penpot/client.ts`: `penpotLinkOf` (URL → `{ base, fileId }`) e
  `penpotFile` (`POST /api/rpc/command/get-file`, `Authorization: Token …`, niente redirect,
  timeout 60 s, `PenpotFailure` per esito).
- `access-keys.ts`: chiavi per istanza in `~/.config/feega/penpot.json`, permessi 0600.
- `penpot-import.ts`: `penpotHost` con `read(file, key?)` e `apply(keys)`; oggi URL → Token →
  Diff.
- `@feega/live-edit/penpot-tokens`: `tokensOfPenpot(file)` → token e conteggio dei saltati.
- `figma-paste/`: `clipboard.ts` decodifica gli appunti Figma in `FigmaMessage`; `markup.ts`
  (circa 500 righe) fa insieme due cose: traduce `FigmaNode` in dichiarazioni CSS e le emette come
  HTML/JSX con Tailwind o regole. `file-edits.ts` (`figmaPasted`) lo applica come proposta.
- `inspect/src/host/data/env-file.ts`: `fileVars(root)` legge già i quattro file `.env` del
  progetto con precedenza.
- Server: pattern Vault già usato in `20261206150000_cloud_project_env.sql`
  (`vault.create_secret`, lettura da `vault.decrypted_secrets` in funzione `security definer`).
  Figma di team passa da `FigmaPort` + `src/routes/api/v1/figma/*` e da `platform.teams.figma`
  nell'estensione.

## Goals / Non-Goals

**Goals**
- Una sola sorgente di verità per le credenziali Penpot, consultata da editor, MCP e Cloud.
- Un solo emettitore di markup per Figma e Penpot.
- Nessun token che lascia la macchina senza una scelta esplicita ("Salva per il team").

**Non-Goals**
- Scrivere in Penpot (sincronizzazione codice → design).
- Leggere gli appunti di Penpot: l'URL del board basta e non dipende da un formato non documentato.
- Raggiungere istanze private dal server (tunnel, agent di rete).

## Decisions

### 1. Le credenziali sono un modulo, non tre

Nuovo `inspect/src/host/penpot/credentials.ts`: `penpotCredentials({ vars, keys })` espone
`env()`, `keyFor(base, typed?)` → `{ key, from: KeySource } | null` e `settled(base, chosen,
outcome)`. `KeySource` è un enum (`Typed`, `Env`, `Local`) e l'ordine è quello di `keyFor`.
Cosa salvare o cancellare dopo una lettura sta in una sola tabella, `KEEP_AFTER`
(`KeySource` × `Outcome`), non come `if` nel flusso.

`vars` è `() => projectVars(root)`: file `.env` più variabili Cloud, letti a ogni apertura
(niente cache: il `.env` cambia).
L'MCP di `npx` importa lo stesso modulo: `npx` dipende già da `inspect/src/host`.

Alternativa scartata: leggere `process.env`. L'estensione non eredita l'ambiente del progetto e
il `.env` è il posto dove l'utente tiene già le chiavi dell'app.

### 2. Il flusso inverte i passi, il protocollo cambia

`PenpotStep` diventa `Key → File → Choose → Diff/Applied`. Messaggi:

- `PenpotOpen` → l'host risponde con il primo passo non soddisfatto, `instance` e `url` dal `.env`,
  `keyFrom` (per dire "token da .env").
- `PenpotKey { instance, key }` → valida con una `get-profile` leggera e salva come `Local`.
- `PenpotRead { file }` → lettura con la chiave risolta; risposta `Choose` (token o board)
  oppure direttamente `Diff` se l'URL non ha board e l'utente ha scelto i token.
- `PenpotBoard { file, boardId, at }` → conversione e proposta di modifica.

Le tre voci di `ToHost` sostituiscono `PenpotRead` attuale; il vecchio passo `Key` dopo `File`
viene rimosso con il suo test, nessun percorso orfano.

### 3. Albero intermedio comune per il markup

`figma-paste/markup.ts` si spezza in due:

- `design-paste/scene.ts`: tipo `DesignNode` (box/testo/vettore, layout `Root|Free|Flow|Grid`,
  dichiarazioni CSS, figli, nome, asset) — dati semplici, nessun tipo Figma o Penpot.
- `design-paste/emit.ts`: `DesignNode` → `{ markup, sheet? }` con Tailwind o regole; contiene
  `utilityOf`, `KEYWORDS`, `PREFIXES`, `SCALED`, l'escape, i nomi delle classi.
- `figma-paste/figma-scene.ts`: `FigmaMessage` → `DesignNode`.
- `penpot-paste/penpot-scene.ts`: board di `get-file` → `DesignNode`.

Primo commit solo spostamento (test Figma esistenti verdi e invariati, compresi i fixture
`dashboard`/`logo`), secondo commit aggiunta di Grid e del convertitore Penpot. `figmaPasted`
in `file-edits.ts` diventa `designPasted(scene, at, place)`, chiamato da entrambi.

Tabella di mappatura Penpot (una sola, in `penpot-scene.ts`): `type` (`frame`, `group`, `rect`,
`circle`, `text`, `path`, `bool`, `svg-raw`, `image`) → `Shape`; `layout` `flex`/`grid` →
`Flow`/`Grid`; `layout-flex-dir`, `layout-gap`, `layout-padding`, `layout-justify-content`,
`layout-align-items` → dichiarazioni; `fills`, `strokes`, `shadow`, `blur`, `r1..r4`,
`opacity`, `content` (testo a paragrafi). Va confermata sul file reale (task 1).

### 4. Istanze di componenti risolte lato Feega

`get-file` restituisce le istanze con `component-id` / `component-file` e gli override nelle
forme figlie. Il convertitore usa l'albero dell'istanza così com'è nel file (le forme copiate
con gli override già applicati); se il componente vive in una libreria esterna non c'è bisogno
di leggerla. Da verificare sul file reale.

### 5. Cloud: variabili di progetto, niente proxy

In Cloud l'host di Feega gira nella sandbox del progetto (`cloud-sandbox/bootstrap.ts`), non nel
browser. Le variabili Cloud del progetto sono già secret di Vault (`cloud_project_env`, gestite
da owner e admin) e arrivano nel processo dell'host, con i nomi in `FEEGA_APP_ENV_NAMES`.
`projectVars(root)` in `env-file.ts` unisce file `.env` e variabili Cloud, come già fa `envOf`
per i dati; le credenziali Penpot e l'MCP leggono da lì. La sandbox chiama Penpot direttamente.

Alternativa scartata: tabella `penpot_connections` per team con Vault e un proxy server-side
che blocca gli indirizzi privati. Darebbe un token per tutti i progetti del team, ma aggiunge
migration, route, un uso della service role e una superficie SSRF per un problema (CORS dal
browser) che non esiste: la sandbox esegue già codice del progetto con accesso alla rete.

### 6. MCP

`npx/src/mcp/penpot-tools.ts` con `feega_penpot_file`, `feega_penpot_board`,
`feega_penpot_tokens`; una riga in `FAMILIES`. Riusano client, credenziali (senza `Typed`), `tokensOfPenpot` e `penpot-scene` per l'albero semplificato. Il server MCP
ufficiale di Penpot resta un'alternativa documentata, non una dipendenza.

### 7. Formato di `get-file`, confermato col task 1.2

Verificato su un file reale (`Design System`, 1079 forme, fixture ridotto in
`penpot-paste/penpot-checkbox.fixture.json`):

- chiavi camelCase; `data.pages` è la lista degli id, `data.pagesIndex[id].objects` le forme;
  i board di primo livello sono i `frame` figli della radice `00000000-…`;
- coordinate assolute di pagina; le `path` non hanno `x`, `y`, `width`, `height`: la geometria
  sta solo in `selrect`, che altrove coincide con esse;
- `shapes` va dal basso verso l'alto: nei layout flex (e grid) il flusso è l'ordine **inverso**
  (61 contenitori flex su 61); i figli con `layoutItemAbsolute` escono dal flusso;
- `content` dei path è una stringa SVG di soli comandi assoluti `M C L Z` in coordinate di
  pagina: il convertitore la trasla nel box della forma;
- testo: `root` → `paragraph-set` → `paragraph` → foglie senza `type`, con `fontSize` e
  `fontWeight` stringhe e `fills` propri;
- fill solo `fillColor` e `fillOpacity`; nessuna grid, immagine, `bool` o `svg-raw` nel file;
- `tokensLib`: set come chiavi, `$themes`, `$metadata` (`tokenSetOrder`, `activeThemes`
  `gruppo/nome`); i tipi `sizing`, `fontWeights`, `borderWidth` non hanno uno spazio nel tema e
  sono contati come lasciati fuori.
- "Copy link" su un board aggiunge `&board-id=<uuid>` all'hash del workspace, anche per un board
  annidato: il passo Choose lo propone per primo, aggiunto alla lista se non è di primo livello.

## Risks / Trade-offs

- [Il formato di `get-file` cambia tra versioni di Penpot, ed è un'RPC interna] → fixture
  reali per versione nei test, campo `version` letto e un errore chiaro se non supportata.
- [File grandi: `get-file` restituisce tutto il file] → timeout di 60 secondi già presente. Se serve, `get-file-fragment` per pagina.
- [Token del `.env` inviato a un'istanza diversa] → conferma quando l'origine differisce da
  `PENPOT_URL` (spec `penpot-credentials`).
- [Token di team per progetto, non per team] → un team con più progetti imposta la variabile
  in ognuno; se diventa un problema, la tabella per team resta l'alternativa documentata.
- [Refactor di `markup.ts` rompe l'incolla Figma] → commit di solo spostamento separato, suite
  Figma invariata come rete.

## Migration Plan

1. Committare la patch token Penpot su un branch da `origin/dev`.
2. Credenziali + `.env` + inversione del flusso (solo estensione/npx).
3. MCP.
4. Spostamento di `markup.ts`, poi convertitore Penpot e passo `Choose`.
5. `projectVars` nelle credenziali e nell'MCP, messaggio per le istanze che Cloud non raggiunge.

Rollback: ogni fase è una PR verso `dev`. Nessuna migration.

## Open Questions

- Cosa mette Penpot negli appunti (transit o SVG): rilevante solo se in futuro si vuole
  l'incolla diretto, non cambia questo change.
- L'URL del workspace contiene il board selezionato o solo la pagina: se solo la pagina, il passo
  `Choose` elenca sempre i board (già previsto dalla spec).

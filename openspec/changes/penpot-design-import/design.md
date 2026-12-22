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

Nuovo `inspect/src/host/penpot/credentials.ts`: `penpotCredentials({ envOf, keys, team? })`
espone `keyFor(base): { key, from: KeySource } | null` e `defaultUrl(): string | null`.
`KeySource` è un enum (`Typed`, `Env`, `Local`, `Team`) e l'ordine sta in una tabella
`SOURCE_ORDER`. Le regole "salva solo se `Local`", "rimuovi su 401 solo se `Local`" stanno in
una tabella `ON_REFUSED` / `ON_READ` accanto all'enum, non come `if` nel flusso.

`envOf` è `() => fileVars(root)`, letto a ogni apertura (niente cache: il `.env` cambia).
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

### 5. Server: Vault, funzione definer, proxy con IP risolto

- Migration `penpot_connections(org_id, instance, secret_id, connected_by, created_at)`, RLS
  `org_id in auth_org_ids()`; funzioni `penpot_connection_save/remove` e
  `penpot_connection_key(org_id)` `security definer`, l'ultima eseguibile solo dalla service role.
  Stesso modello di `cloud_project_env`.
- `src/lib/server/penpot/port.ts` (`PenpotPort`, come `FigmaPort`) e
  `src/lib/server/penpot/public-fetch.ts`: risolve il nome (`dns.lookup` con `all: true`),
  rifiuta se un indirizzo è in una tabella `BLOCKED_RANGES` (RFC1918, loopback, link-local,
  100.64.0.0/10, ::1, fc00::/7, fe80::/10, 169.254.169.254), poi si connette all'IP risolto
  con `Host` originale, `redirect: 'error'`, timeout e tetto di byte.
- Route: `GET/PUT/DELETE /api/v1/penpot/connection`, `POST /api/v1/penpot/file`,
  `POST /api/v1/penpot/board`. Auth Bearer esistente (`cli-auth.ts`).
- Estensione: `platform.teams.penpot` come `platform.teams.figma`; è la sorgente `Team` del
  modulo credenziali.

Alternativa scartata: inoltrare dal browser in Cloud con CORS. Dipende dalla configurazione di
ogni istanza e non risolve design.penpot.app.

### 6. MCP

`npx/src/mcp/penpot-tools.ts` con `feega_penpot_file`, `feega_penpot_board`,
`feega_penpot_tokens`; una riga in `FAMILIES`. Riusano client, credenziali (senza `Typed` e
senza `Team`), `tokensOfPenpot` e `penpot-scene` per l'albero semplificato. Il server MCP
ufficiale di Penpot resta un'alternativa documentata, non una dipendenza.

### 7. Ipotesi sul formato, da confermare col task 1.2

Il convertitore (`penpot-paste/penpot-scene.ts`) legge le forme così: chiavi camelCase,
coordinate assolute (`x`, `y` del figlio meno quelle del padre), `shapes` dal basso verso l'alto
e nello stesso ordine del flusso flex, il primo fill visibile come colore di sfondo, `content`
dei path come lista di segmenti assoluti oppure come stringa SVG, rotazione attorno al centro.
Le celle della grid non sono lette: i figli si dispongono in automatico. Immagini e `svg-raw`
sono saltati e contati.

## Risks / Trade-offs

- [Il formato di `get-file` cambia tra versioni di Penpot, ed è un'RPC interna] → fixture
  reali per versione nei test, campo `version` letto e un errore chiaro se non supportata.
- [File grandi: `get-file` restituisce tutto il file] → tetto di byte nel proxy; in locale
  timeout già presente. Se serve, `get-file-fragment` per pagina.
- [Token del `.env` inviato a un'istanza diversa] → conferma quando l'origine differisce da
  `PENPOT_URL` (spec `penpot-credentials`).
- [Token di team sul server] → Vault, mai restituito, proxy limitato a istanze pubbliche,
  service role dichiarata in `service-role-uses.ts`, rimozione immediata.
- [Rebinding DNS / SSRF] → controllo sull'IP risolto e connessione a quell'IP.
- [Refactor di `markup.ts` rompe l'incolla Figma] → commit di solo spostamento separato, suite
  Figma invariata come rete.

## Migration Plan

1. Committare la patch token Penpot su un branch da `origin/dev`.
2. Credenziali + `.env` + inversione del flusso (solo estensione/npx).
3. MCP.
4. Spostamento di `markup.ts`, poi convertitore Penpot e passo `Choose`.
5. Migration server, `node scripts/schema-drift-check.mjs`, route, sorgente `Team`.

Rollback: ogni fase è una PR verso `dev`. La migration è additiva; rimuoverla richiede una
nuova migration che cancella i secret Vault (le migration sono immutabili).

## Open Questions

- Cosa mette Penpot negli appunti (transit o SVG): rilevante solo se in futuro si vuole
  l'incolla diretto, non cambia questo change.
- L'URL del workspace contiene il board selezionato o solo la pagina: se solo la pagina, il passo
  `Choose` elenca sempre i board (già previsto dalla spec).

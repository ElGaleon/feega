## 1. Preparazione

- [x] 1.1 Committare la patch token Penpot su un branch da `origin/dev` (identità commit da `CLAUDE.md`)
- [ ] 1.2 (bloccato: serve un token per l'istanza; l'MCP Penpot della sessione non è autenticato) Leggere con `get-file` il file reale con `Instance / Checkbox`; salvare un fixture ridotto in `inspect/src/host/penpot-paste/` e annotare in `design.md` la mappatura confermata
- [ ] 1.3 Verificare se l'URL del workspace identifica il board selezionato

## 2. Credenziali e .env

- [x] 2.1 Test rosso: `penpotCredentials` sceglie Typed > Env (file `.env` o variabili Cloud) > Local e ignora valori vuoti
- [x] 2.2 `inspect/src/host/penpot/credentials.ts` con `KeySource`, `Outcome` e la tabella `KEEP_AFTER`; `vars` da `fileVars(root)`
- [x] 2.3 Test rosso: un token da `.env` non finisce in `penpot.json`, né su successo né su 401
- [x] 2.4 Test rosso: origine diversa da `PENPOT_URL` chiede conferma prima di inviare il token
- [x] 2.5 Collegare `penpotHost` a `penpotCredentials` in `session.ts`

## 3. Flusso Token → URL → import

- [x] 3.1 Test rosso in `session-penpot.test.ts`: apertura senza credenziali mostra Key; con `.env` mostra File con URL precompilato
- [x] 3.2 Nuovi `PenpotStep` e messaggi `PenpotOpen`, `PenpotKey`, `PenpotRead` (con `EnvConsent`) in `messages.ts`; `PenpotBoard` arriva col gruppo 6; rimuovere il vecchio passo Key-dopo-File e i suoi test
- [x] 3.3 `PenpotImport.svelte`: passi Token (con istanza), URL, Scelta, Revisione; "Usa un altro token"; indicazione "token da .env"
- [x] 3.4 `PenpotImport.dom.test.ts` aggiornato al nuovo ordine
- [x] 3.5 Seguire il percorso: clic in `PenpotImport.svelte` → `ToHost.*` in `session.ts` → `penpotHost` → `penpotFile` → vista; scriverlo nel report della PR

## 4. Strumenti MCP

- [x] 4.1 Test rosso: `feega_penpot_file` restituisce pagine e board; errore senza token non contiene il token
- [x] 4.2 `npx/src/mcp/penpot-tools.ts` (file, board, tokens) e `inspect/src/host/penpot/file-outline.ts`, scritto sul formato atteso di `get-file`, da confermare col task 1.2 e riga `feega_penpot` in `families.ts`
- [x] 4.3 Registrazione in `npx/src/mcp/local-tools.ts`, `tools.test.ts` e classe `Network` in `governance/action-class.ts`

## 5. Emettitore comune (solo spostamento)

- [x] 5.1 Estrarre `DesignNode` in `design-paste/scene.ts` ed emissione in `design-paste/emit.ts`; `figma-paste/markup.ts` produce `DesignNode`; il gradiente SVG è un dato (`SvgGradient`), il marker del foglio prende il nome dallo strumento
- [x] 5.2 `figmaPasted` → `designPasted(scene, at, place)` in `file-edits.ts`
- [x] 5.3 Suite Figma (`figma-paste.test.ts`, `vector-network.test.ts`, `file-edits-figma.test.ts`) verde senza modifiche; commit separato

## 6. Board Penpot in codice

- [x] 6.1 Test rossi sul fixture del task 1.2: flex in riga con gap, testo con stile, Tailwind vs `<style>`, solo forme nascoste → nulla
- [x] 6.2 Layout Grid nell'emettitore con test
- [x] 6.3 `penpot-paste/penpot-scene.ts` con una tabella di mappatura per tipo di forma
- [x] 6.4 Istanze: override applicati, nome componente come classe radice; test sull'override di testo
- [x] 6.5 Immagini e `svg-raw`: saltati e contati nella nota; test
- [x] 6.6 Passo Scelta: token o board, elenco board se l'URL non ne indica uno; `PenpotBoard` → `designPasted` con conferma e annulla

## 7. Token di team in Cloud

- [x] 7.1 Test rosso: `projectVars` unisce file `.env` e variabili Cloud, Cloud prima, solo nella sandbox
- [x] 7.2 `projectVars` in `env-file.ts`, usato da `envOf`, dalle credenziali Penpot in `session.ts` e da `npx/src/mcp/local-tools.ts`
- [x] 7.3 Test rosso in `session-penpot.test.ts`: in Cloud token e link vengono dalle variabili del progetto e non finiscono in `penpot.json`
- [x] 7.4 Test rosso: in Cloud un'istanza irraggiungibile dice che servono l'estensione o `npx feega`; `HostPlace` e `UNREACHABLE_TEXT` in `penpot-import.ts`

## 8. Docs e chiusura

- [x] 8.1 `web-docs/`: pagina Penpot (flusso, `PENPOT_TOKEN`/`PENPOT_URL`, MCP, Cloud e limiti tailnet)
- [x] 8.2 Changelog: una voce in `src/lib/content/changelog/`
- [ ] 8.3 `npm run check` e `npm run test:unit`; PR verso `dev`

## 1. Preparazione

- [x] 1.1 Committare la patch token Penpot su un branch da `origin/dev` (identità commit da `CLAUDE.md`)
- [ ] 1.2 (bloccato: serve un token per l'istanza; l'MCP Penpot della sessione non è autenticato) Leggere con `get-file` il file reale con `Instance / Checkbox`; salvare un fixture ridotto in `inspect/src/host/penpot-paste/` e annotare in `design.md` la mappatura confermata
- [ ] 1.3 Verificare se l'URL del workspace identifica il board selezionato

## 2. Credenziali e .env

- [x] 2.1 Test rosso: `penpotCredentials` sceglie Typed > Env > Local (Team arriva col gruppo 7) e ignora valori vuoti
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

## 7. Connessione di team (Cloud)

- [ ] 7.1 Migration `penpot_connections` con `org_id`, RLS `auth_org_ids()`, Vault e funzioni `security definer`; `npm run db:types`; `node scripts/schema-drift-check.mjs`
- [ ] 7.2 Test rosso: `public-fetch` rifiuta RFC1918, loopback, link-local, 100.64.0.0/10, IPv6 privati, metadata, redirect, rebinding
- [ ] 7.3 `src/lib/server/penpot/public-fetch.ts` con `BLOCKED_RANGES`, connessione all'IP risolto, timeout e tetto di byte
- [ ] 7.4 `PenpotPort` e route `/api/v1/penpot/connection|file|board` con auth Bearer; test della route con la funzione server reale
- [ ] 7.5 Dichiarare l'uso della service role in `src/lib/server/db/service-role-uses.ts`
- [ ] 7.6 `platform.teams.penpot` nell'estensione come sorgente `Team`; "Salva per il team" nel passo Token
- [ ] 7.7 Cloud: lettura sempre via proxy; istanza privata → messaggio che rimanda a estensione o `npx`

## 8. Docs e chiusura

- [ ] 8.1 `web-docs/`: pagina Penpot (flusso, `PENPOT_TOKEN`/`PENPOT_URL` e MCP fatti; team e limiti tailnet col gruppo 7)
- [x] 8.2 Changelog: una voce in `src/lib/content/changelog/`
- [ ] 8.3 `npm run check` e `npm run test:unit`; PR verso `dev`

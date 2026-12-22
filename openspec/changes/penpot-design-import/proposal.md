# Proposal

## Why

La patch in corso (non committata, checkout principale su `dev`) importa da Penpot solo i token:
colori, font, misure. Il valore vero è portare in codice i layer, cioè componenti come
`Instance / Checkbox`, e renderli disponibili all'agente e al team anche in Cloud. Oggi il token
si inserisce solo a mano, dopo l'URL: chi ha già `PENPOT_TOKEN` e `PENPOT_URL` nel `.env` del
progetto deve ridigitarli.

## What Changes

- Il flusso Penpot diventa **Token → URL → import**: prima il token, poi l'URL del file o del
  board, poi la revisione e l'applicazione. Vale per token e per layer.
- `PENPOT_TOKEN` e `PENPOT_URL` letti dal `.env` del progetto, con gli stessi file e la stessa
  precedenza dei dati (`.env`, `.env.development`, `.env.local`, `.env.development.local`).
  Un token presente salta il passo Token, un URL presente precompila il passo URL. Nessuno dei
  due viene copiato nel file delle chiavi locali.
- **Layer → codice**: l'utente incolla l'URL di un board. Feega legge l'albero delle forme con
  `get-file` e inserisce il markup nel sorgente accanto all'elemento selezionato, come fa già
  l'incolla da Figma: flex, grid, posizioni assolute, SVG, classi Tailwind o blocco `<style>`.
- L'emissione di markup oggi dentro `figma-paste/markup.ts` diventa comune: Figma e Penpot
  producono lo stesso albero intermedio, un solo emettitore scrive il codice.
- **MCP**: famiglia `feega_penpot` nell'MCP di `npx` per leggere file, board e token Penpot con
  le stesse credenziali (`.env` o chiave locale).
- **Connessione di team in Cloud**: un token Penpot per team, cifrato con Supabase Vault, usato
  da un proxy server-side che raggiunge solo istanze pubbliche. Le istanze private (tailnet,
  rete locale) restano servite da estensione e `npx`.
- Fuori scope: Figma Sites (non si applica a Penpot), incolla dagli appunti di Penpot, OAuth
  (Composio non ha un toolkit Penpot).

## Capabilities

### New Capabilities

- `penpot-credentials`: da dove viene il token Penpot (`.env`, chiave locale, connessione di
  team), in che ordine, dove viene salvato e dove mai.
- `penpot-import`: il flusso Token → URL → import per token e layer, gli errori mostrati, la
  conversione dei layer Penpot in codice.
- `penpot-agent-tools`: gli strumenti MCP con cui l'agente legge Penpot.
- `penpot-team-connection`: il token di team salvato sul server, il proxy e i suoi limiti di rete.

### Modified Capabilities

Nessuna: `openspec/specs/` è vuoto.

## Impact

- `inspect/src/host/penpot/*` (client, access-keys, penpot-import, penpot-view),
  `inspect/src/webview/PenpotImport.svelte`, `inspect/src/messages.ts`, `inspect/src/host/session.ts`.
- `inspect/src/host/figma-paste/markup.ts` spezzato in albero intermedio ed emettitore comune;
  nuovo convertitore Penpot accanto.
- `inspect/src/host/data/env-file.ts` (`fileVars`) riusato, non duplicato.
- `npx/src/mcp/families.ts` e un nuovo `npx/src/mcp/penpot-tools.ts`.
- `supabase/migrations/`: nuova migration (`penpot_connections`, `org_id`, RLS, Vault);
  `src/lib/server/penpot/*`, `src/routes/api/v1/penpot/*`; ogni uso della service role
  dichiarato in `src/lib/server/db/service-role-uses.ts`.
- `web-docs/`: pagina Penpot (flusso, `.env`, MCP, Cloud). Changelog: una voce.
- Dipende dalla patch token Penpot: va committata prima su un branch da `origin/dev`.

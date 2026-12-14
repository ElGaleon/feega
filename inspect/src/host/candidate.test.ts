import { createServer, type Server } from 'node:http';
import { mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Launch } from './dev-server';
import { Verdict, verdictOf } from './candidate';
import { FEEGA_SERVER_HEADER } from './feega-server';
import { n } from './test-paths';

type Reply = { status: number; headers?: Record<string, string>; body?: string };

const servers: Server[] = [];

async function serve(handler: (url: string) => Reply): Promise<string> {
  const server = createServer((req, res) => {
    const reply = handler(req.url ?? '/');
    res.writeHead(reply.status, { 'content-type': 'text/html', ...reply.headers }).end(reply.body ?? '');
  });
  servers.push(server);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  return `http://127.0.0.1:${(server.address() as { port: number }).port}/`;
}

const project = (scripts: Record<string, string> = { dev: 'nuxt dev' }, prefix = 'feega-cand-') => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
  writeFileSync(join(root, 'package.json'), JSON.stringify({ scripts }));
  return root;
};

const NOT_FOUND: Reply = { status: 404, headers: { 'content-type': 'text/plain' }, body: 'not found' };
const PAGE: Reply = { status: 200, body: '<html><body>hi</body></html>' };
const NEXT_PAGE: Reply = { status: 200, headers: { 'x-powered-by': 'Next.js' }, body: '<html><script src="/_next/static/a.js"></script></html>' };
const VITE_COMMAND = 'node /w/app/node_modules/.bin/vite';
const NEXT_COMMAND = 'node /w/app/node_modules/.bin/next dev';
const NUXT_COMMAND = 'node /w/app/node_modules/nuxt/bin/nuxt.mjs dev';

afterEach(() => servers.splice(0).forEach((s) => s.close()));

describe('verdictOf', () => {
  it('rifiuta il server dell editor di Feega', async () => {
    const url = await serve(() => ({ status: 200, headers: { [FEEGA_SERVER_HEADER]: 'editor' } }));
    expect(await verdictOf(url, n('/w/app'), Launch.Vite, VITE_COMMAND)).toBe(Verdict.FeegaServer);
  });

  it('rifiuta il proxy di un altra istanza di Feega', async () => {
    const url = await serve(() => ({ status: 200, headers: { [FEEGA_SERVER_HEADER]: 'proxy' } }));
    expect(await verdictOf(url, n('/w/app'), Launch.Next, NEXT_COMMAND)).toBe(Verdict.FeegaServer);
  });

  it('rifiuta un server Vite che non serve i file di questo progetto', async () => {
    const url = await serve((path) => ({ status: path.startsWith('/@fs/') ? 404 : 200 }));
    expect(await verdictOf(url, n('/w/app'), Launch.Vite, VITE_COMMAND)).toBe(Verdict.OtherProject);
  });

  it('accetta un server Vite che serve il package.json del progetto', async () => {
    const url = await serve(() => ({ status: 200 }));
    expect(await verdictOf(url, n('/w/app'), Launch.Vite, VITE_COMMAND)).toBe(Verdict.Ours);
  });

  it('rifiuta un server che risponde 401 alla pagina', async () => {
    const url = await serve(() => ({ status: 401 }));
    expect(await verdictOf(url, n('/w/app'), Launch.Vite, VITE_COMMAND)).toBe(Verdict.Refusing);
  });

  it('dice che nessuno risponde su una porta chiusa', async () => {
    expect(await verdictOf('http://127.0.0.1:1/', n('/w/app'), Launch.Vite, VITE_COMMAND)).toBe(Verdict.Silent);
  });
});

describe('un processo che risponde 404 not found nella cartella del progetto', () => {
  const KINDS: [Launch, string][] = [
    [Launch.Vite, VITE_COMMAND],
    [Launch.Next, NEXT_COMMAND],
    [Launch.Script, NUXT_COMMAND],
    [Launch.Command, 'node server.js']
  ];

  it.each(KINDS)('non e il server di sviluppo (%s)', async (launch, command) => {
    const url = await serve(() => NOT_FOUND);
    expect(await verdictOf(url, project(), launch, command)).toBe(Verdict.OtherProject);
  });

  it.each(KINDS)('claude resta fuori anche se serve HTML (%s)', async (launch, command) => {
    const url = await serve(() => NEXT_PAGE);
    expect(await verdictOf(url, project(), launch, `claude --resume ${command}`)).toBe(Verdict.Denied);
  });
});

describe('Next', () => {
  it('rifiuta un server che finge di essere Next senza i suoi segni', async () => {
    const url = await serve(() => PAGE);
    expect(await verdictOf(url, project(), Launch.Next, NEXT_COMMAND)).toBe(Verdict.OtherProject);
  });

  it('accetta un server con l header x-powered-by di Next', async () => {
    const url = await serve(() => ({ status: 404, headers: { 'x-powered-by': 'Next.js' } }));
    expect(await verdictOf(url, project(), Launch.Next, NEXT_COMMAND)).toBe(Verdict.Ours);
  });

  it('accetta una pagina che carica gli asset di /_next/', async () => {
    const url = await serve(() => ({ status: 200, body: '<script src="/_next/static/a.js"></script>' }));
    expect(await verdictOf(url, project(), Launch.Next, NEXT_COMMAND)).toBe(Verdict.Ours);
  });
});

describe('script e framework senza prova propria', () => {
  it('accetta il binario di sviluppo del progetto che serve HTML', async () => {
    const url = await serve(() => PAGE);
    expect(await verdictOf(url, project(), Launch.Script, NUXT_COMMAND)).toBe(Verdict.Ours);
  });

  it('accetta il comando dello script dev del package.json', async () => {
    const url = await serve(() => PAGE);
    const root = project({ dev: 'node server.js' });
    expect(await verdictOf(url, root, Launch.Script, 'node server.js')).toBe(Verdict.Ours);
  });

  it('rifiuta un processo che non e il comando di sviluppo del progetto', async () => {
    const url = await serve(() => PAGE);
    expect(await verdictOf(url, project(), Launch.Script, 'node /usr/lib/some-helper.js')).toBe(Verdict.OtherProject);
  });

  it('rifiuta il comando giusto se non serve HTML', async () => {
    const url = await serve(() => ({ status: 200, headers: { 'content-type': 'application/json' }, body: '{}' }));
    expect(await verdictOf(url, project(), Launch.Script, NUXT_COMMAND)).toBe(Verdict.OtherProject);
  });

  it('rifiuta il comando giusto se la pagina risponde 404', async () => {
    const url = await serve(() => ({ status: 404, body: '<html>nope</html>' }));
    expect(await verdictOf(url, project(), Launch.Script, NUXT_COMMAND)).toBe(Verdict.OtherProject);
  });
});

describe('lista dei processi che non sono mai il server di sviluppo', () => {
  const DENIED: [string, string][] = [
    ['Claude Code', '/Users/me/.local/bin/claude --resume'],
    ['Claude Code via npm', 'node /usr/lib/node_modules/@anthropic-ai/claude-code/cli.js'],
    ['Feega da npx', 'node /Users/me/.npm/_npx/ab12/node_modules/.bin/feega'],
    ['MCP di Feega', 'node /x/feega-mcp/dist/index.js'],
    ['estensione VS Code', '/Applications/Visual Studio Code.app/Contents/Frameworks/Code Helper (Plugin).app/Contents/MacOS/Code Helper (Plugin) --type=utility'],
    ['Electron', '/x/Electron.app/Contents/MacOS/Electron Helper --type=renderer'],
    ['language server', 'node /x/node_modules/typescript/lib/tsserver.js'],
    ['svelte language server', 'node /x/node_modules/svelte-language-server/bin/server.js --stdio'],
    ['vitest', 'node /w/app/node_modules/.bin/vitest --ui'],
    ['jest', 'node /w/app/node_modules/jest/bin/jest.js --watch'],
    ['playwright', 'node /w/app/node_modules/playwright/cli.js run-server'],
    ['postgres', 'postgres -D /var/lib/postgres'],
    ['redis', 'redis-server *:6379'],
    ['storybook', 'node /w/app/node_modules/.bin/storybook dev'],
    ['MCP server', 'node /w/app/node_modules/@modelcontextprotocol/server/dist/index.js']
  ];

  it.each(DENIED)('rifiuta %s anche se serve HTML', async (_name, command) => {
    const url = await serve(() => NEXT_PAGE);
    expect(await verdictOf(url, project(), Launch.Script, command)).toBe(Verdict.Denied);
  });

  it('non guarda il nome della cartella del progetto', async () => {
    const url = await serve(() => PAGE);
    const root = project({ dev: 'nuxt dev' }, 'claude-site-');
    expect(await verdictOf(url, root, Launch.Script, `node ${root}/node_modules/nuxt/bin/nuxt.mjs dev`)).toBe(Verdict.Ours);
  });

  it('lascia passare il launcher Vite di Feega', async () => {
    const url = await serve(() => ({ status: 200 }));
    expect(await verdictOf(url, n('/w/app'), Launch.Vite, 'node /w/app/node_modules/.feega-inspect/launch.mjs 5173 localhost')).toBe(Verdict.Ours);
  });
});

import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToHost, ToView, type HostMessage, type ViewMessage } from '../messages';
import { SettingKey } from '../settings';
import { memoryAccountStore } from './account';
import { memoryOnboardingStore } from './onboarding';
import { accessKeysPath } from './penpot/access-keys';
import { KeySource } from './penpot/credentials';
import { EnvConsent, PenpotStep, type PenpotView } from './penpot/penpot-view';
import type { Platform } from './platform';
import { inspectSession } from './session';

const FILE = '22222222-2222-4222-8222-222222222222';
const KEY = 'good-key';
const CSS = '@theme {\n  --color-primary: #3b82f6;\n}\n\n.dark {\n  --color-primary: #1d4ed8;\n}\n';

const color = ($value: string) => ({ $type: 'color', $value });
const theme = (name: string) => ({ name, group: 'Mode', selectedTokenSets: { core: 'enabled', [name]: 'enabled' } });

const DESIGN = {
  id: FILE,
  data: {
    tokensLib: {
      $themes: [theme('Light'), theme('Dark')],
      $metadata: { tokenSetOrder: ['core', 'Light', 'Dark'], activeThemes: ['Mode/Light'], activeSets: ['core', 'Light'] },
      core: { radius: { md: { $type: 'borderRadius', $value: '4 * 2' } }, fade: { $type: 'opacity', $value: '0.5' } },
      Light: { color: { primary: color('#ff0000') } },
      Dark: { color: { primary: color('#aa0000') } }
    }
  }
};

type Asked = { path?: string; authorization?: string; accept?: string; body: string };
type Reply = { status: number; type?: string; body?: string };

let server: Server;
let base: string;
let asked: Asked[];
let forced: Reply | null;
let home: string;

const bodyOf = async (request: IncomingMessage) => Buffer.concat(await request.toArray()).toString('utf8');

beforeEach(async () => {
  asked = [];
  forced = null;
  home = mkdtempSync(join(tmpdir(), 'feega-home-'));
  vi.stubEnv('HOME', home);
  vi.stubEnv('USERPROFILE', home);
  server = createServer(async (request, response) => {
    const { authorization, accept } = request.headers;
    asked.push({ path: request.url, authorization, accept, body: await bodyOf(request) });
    const reply: Reply = forced ?? (authorization === `Token ${KEY}` ? { status: 200, body: JSON.stringify(DESIGN) } : { status: 401, body: '{"type":"authentication"}' });
    response.writeHead(reply.status, { 'content-type': reply.type ?? 'application/json' }).end(reply.body ?? '{}');
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await new Promise((done) => server.close(done));
});

function setup(env?: string) {
  const root = mkdtempSync(join(tmpdir(), 'feega-penpot-'));
  mkdirSync(join(root, 'src'));
  if (env !== undefined) {
    writeFileSync(join(root, '.env'), env);
  }
  writeFileSync(join(root, 'package.json'), JSON.stringify({ devDependencies: { tailwindcss: '^4.0.0' } }));
  writeFileSync(join(root, 'src/app.css'), CSS);
  const sent: ViewMessage[] = [];
  let deliver: (m: HostMessage) => unknown = () => undefined;
  const platform = {
    version: '1',
    launcher: '',
    send: (m: ViewMessage) => void sent.push(m),
    receive: (cb: (m: HostMessage) => unknown) => (deliver = cb),
    settings: () => ({ [SettingKey.PreviewUnknown]: false }),
    stored: () => undefined,
    store: async () => undefined,
    log: () => undefined,
    account: memoryAccountStore(),
    onboarding: memoryOnboardingStore(),
    openExternal: () => undefined,
    watchFiles: () => ({ dispose: () => undefined })
  } as unknown as Platform;
  inspectSession(platform, root);

  const last = (): PenpotView => sent.filter((m): m is Extract<ViewMessage, { kind: ToView.Penpot }> => m.kind === ToView.Penpot).at(-1)!.view;

  return { css: () => readFileSync(join(root, 'src/app.css'), 'utf8'), last, send: (m: HostMessage) => deliver(m) };
}

const DEFAULT_INSTANCE = 'https://design.penpot.app';
const link = () => `${base}/workspace?file-id=${FILE}`;
const open: HostMessage = { kind: ToHost.PenpotOpen };
const typed = (key: string, instance = base): HostMessage => ({ kind: ToHost.PenpotKey, instance, key });
const read = (consent?: EnvConsent): HostMessage => ({ kind: ToHost.PenpotRead, file: link(), consent });
const savedKeys = () => (existsSync(accessKeysPath(home)) ? readFileSync(accessKeysPath(home), 'utf8') : '');

describe('Penpot import through the session', () => {
  it('goes from the token to the link to the written themes as one undoable change, signed out of Feega', async () => {
    const { css, last, send } = setup();

    await send(open);
    expect(last()).toEqual({ step: PenpotStep.Key, instance: DEFAULT_INSTANCE });

    await send(typed(KEY));
    expect(last()).toEqual({ step: PenpotStep.File, instance: base, keyFrom: KeySource.Typed });
    expect(asked).toEqual([]);

    await send(read());
    expect(asked).toEqual([{ path: '/api/rpc/command/get-file', authorization: `Token ${KEY}`, accept: 'application/json', body: JSON.stringify({ id: FILE }) }]);
    expect(last().rows?.map((r) => [r.name, r.mode, r.action])).toEqual([
      ['--radius-md', undefined, 'add'],
      ['--color-primary', undefined, 'update'],
      ['--color-primary', 'Dark', 'update']
    ]);
    expect(last().note).toContain('1 left out');

    await send({ kind: ToHost.PenpotApply, keys: ['--radius-md|', '--color-primary|', '--color-primary|Dark'] });
    expect(css()).toBe('@theme {\n  --color-primary: #ff0000;\n  --radius-md: 8px;\n}\n\n.dark {\n  --color-primary: #aa0000;\n}\n');
    expect(last()).toMatchObject({ step: PenpotStep.Applied, applied: { count: 3 } });

    await send({ kind: ToHost.Undo });
    expect(css()).toBe(CSS);
  });

  it('remembers a working token for its own instance, in a file only the user can read', async () => {
    const first = setup();
    await first.send(typed(KEY));
    await first.send(read());

    const { last, send } = setup();
    await send(read());
    expect(last().step).toBe(PenpotStep.Diff);
    if (process.platform !== 'win32') {
      expect(statSync(accessKeysPath(home)).mode & 0o777).toBe(0o600);
    }

    const before = asked.length;
    await send({ kind: ToHost.PenpotRead, file: `http://localhost:1/workspace?file-id=${FILE}` });
    expect(last()).toEqual({ step: PenpotStep.Key, instance: 'http://localhost:1' });
    expect(asked).toHaveLength(before);
  });

  it('skips to the link when a token is saved for the instance', async () => {
    const first = setup();
    await first.send(typed(KEY));
    await first.send(read());

    const { last, send } = setup(`PENPOT_URL=${base}`);
    await send(open);

    expect(last()).toEqual({ step: PenpotStep.File, instance: base, keyFrom: KeySource.Local });
  });

  it('reads the link after the token when the token was typed for another instance', async () => {
    const { last, send } = setup();
    await send(typed(KEY, DEFAULT_INSTANCE));

    await send(read());
    expect(last()).toEqual({ step: PenpotStep.Key, instance: base });
    expect(asked).toEqual([]);

    await send(typed(KEY));
    expect(last().step).toBe(PenpotStep.Diff);
  });

  it('takes the token and the link from .env, and never copies the token', async () => {
    const { last, send } = setup(`PENPOT_TOKEN=${KEY}\nPENPOT_URL=${link()}\n`);

    await send(open);
    expect(last()).toEqual({ step: PenpotStep.File, instance: base, url: link(), keyFrom: KeySource.Env });

    await send(read());
    expect(last().step).toBe(PenpotStep.Diff);
    expect(savedKeys()).not.toContain(KEY);
  });

  it('says a refused token came from .env and keeps it out of the saved keys', async () => {
    const { last, send } = setup('PENPOT_TOKEN=bad-key\n');

    await send(read());

    expect(last()).toMatchObject({ step: PenpotStep.Key, instance: base, keyFrom: KeySource.Env, error: expect.stringContaining('refused') });
    expect(savedKeys()).not.toContain('bad-key');
  });

  it('asks before sending the .env token to another instance than PENPOT_URL', async () => {
    const { last, send } = setup(`PENPOT_TOKEN=${KEY}\nPENPOT_URL=https://penpot.elsewhere.test\n`);

    await send(read());
    expect(last()).toEqual({ step: PenpotStep.File, instance: base, keyFrom: KeySource.Env, envFor: 'https://penpot.elsewhere.test' });
    expect(asked).toEqual([]);

    await send(read(EnvConsent.Granted));
    expect(last().step).toBe(PenpotStep.Diff);
  });

  it('never stores a refused token, and forgets one that stops working', async () => {
    const { last, send } = setup();

    await send(typed('bad-key'));
    await send(read());
    expect(last()).toMatchObject({ step: PenpotStep.Key, error: expect.stringContaining('refused') });
    expect(savedKeys()).not.toContain('bad-key');

    await send(typed(KEY));
    await send(read());
    const fresh = setup();
    forced = { status: 401 };
    await fresh.send(read());
    expect(fresh.last().step).toBe(PenpotStep.Key);
    expect(savedKeys()).not.toContain(KEY);
  });

  it('refuses an instance that is not a web address', async () => {
    const { last, send } = setup();

    await send(typed(KEY, 'nope'));

    expect(last()).toMatchObject({ step: PenpotStep.Key, error: expect.stringContaining('not a Penpot address') });
  });

  for (const [what, reply, text] of [
    ['a missing file', { status: 404 }, 'no such file'],
    ['a rate limit', { status: 429 }, 'limiting requests'],
    ['a bot check', { status: 403, type: 'text/html', body: '<html>' }, 'did not answer like Penpot'],
    ['a redirect', { status: 302 }, 'did not answer like Penpot|could not be reached'],
    ['a broken server', { status: 500 }, 'could not be reached'],
    ['broken JSON', { status: 200, body: '{' }, 'could not be reached']
  ] as [string, Reply, string][]) {
    it(`explains ${what} and keeps the saved token`, async () => {
      const { last, send } = setup();
      await send(typed(KEY));
      await send(read());
      forced = reply;

      await send(read());

      expect(last().step).toBe(PenpotStep.File);
      expect(last().error).toMatch(new RegExp(text));
      expect(savedKeys()).toContain(KEY);
    });
  }

  it('says a link is not a Penpot file', async () => {
    const { last, send } = setup();

    await send({ kind: ToHost.PenpotRead, file: 'https://www.figma.com/design/AbC123xyz/x' });

    expect(last()).toMatchObject({ step: PenpotStep.File, error: expect.stringContaining('not a Penpot file link') });
  });
});

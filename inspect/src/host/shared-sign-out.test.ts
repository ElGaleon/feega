import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AccountState, ToHost, ToView, type HostMessage, type ViewMessage } from '../messages';
import { accountMenuText } from '../../../desktop/src/renderer/account-label';
import { accountStore } from '../../../desktop/src/main/account';
import { AppCategory, AppsStep, type AppsView } from './apps-view';
import { cliSessionPath, extensionAccount, fileAccountStore, liveAccount, readAccountFile, type Account, type SecretRead } from './account';
import { memoryOnboardingStore } from './onboarding';
import type { Platform } from './platform';
import { inspectSession } from './session';

const openExternal = vi.hoisted(() => vi.fn());

vi.mock('electron', () => ({
  safeStorage: {
    decryptString: (value: Buffer) => Buffer.from(value).toString('utf8'),
    isEncryptionAvailable: () => true,
    encryptString: (value: string) => Buffer.from(value)
  },
  shell: { openExternal }
}));

const jwt = (claims: object) => `h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.s`;
const FUTURE = () => Math.floor(Date.now() / 1000) + 3600;
const freshDir = () => mkdtempSync(join(tmpdir(), 'feega-sync-'));
const signedIn = (refresh = 'r', expiresAt = FUTURE()): Account => ({
  access_token: jwt({ sub: 'u1', email: 'ada@feega.app' }),
  refresh_token: refresh,
  expires_at: expiresAt,
  user: { id: 'u1', email: 'ada@feega.app' }
});

const SLACK = { slug: 'slack', name: 'Slack', description: 'Chat', logo: null, category: AppCategory.Communication, recommended: false, connected: true };

const accountMessages = (sent: ViewMessage[]) => sent.filter((m): m is Extract<ViewMessage, { kind: ToView.Account }> => m.kind === ToView.Account);
const appViews = (sent: ViewMessage[]) => sent.filter((m): m is Extract<ViewMessage, { kind: ToView.ConnectedApps }> => m.kind === ToView.ConnectedApps).map((m) => m.view);

const secretBag = (): SecretRead => {
  const held = new Map<string, string>();

  return {
    get: async (key) => held.get(key),
    delete: async (key) => {
      held.delete(key);
    }
  };
};

function editorOf(account: ReturnType<typeof liveAccount>) {
  const sent: ViewMessage[] = [];
  let handle: (m: HostMessage) => unknown = () => undefined;
  const platform = {
    version: '1',
    launcher: '',
    send: (m: ViewMessage) => void sent.push(m),
    receive: (next: typeof handle) => void (handle = next),
    settings: () => ({}),
    stored: () => undefined,
    store: async () => undefined,
    log: () => undefined,
    openExternal: () => undefined,
    notify: () => undefined,
    warn: async () => false,
    account,
    onboarding: memoryOnboardingStore(),
    teams: {
      teamUrl: 'https://oh.test/app/team',
      teams: async () => [],
      chooseTeam: async () => undefined,
      apps: { list: async () => ({ team: 'Acme', canManage: true, toolkits: [SLACK] }), connect: async () => ({ redirectUrl: 'https://connect.test' }), disconnect: async () => undefined }
    },
    watchFiles: () => ({ dispose: () => undefined })
  } as unknown as Platform;
  const session = inspectSession(platform, freshDir());

  return { sent, session, send: (m: HostMessage) => handle(m) };
}

const menuShowsSignedOut = (state: AccountState | undefined) => state === AccountState.SignedOut;
const appsShowSignedOut = (view: AppsView | undefined) => view?.step === AppsStep.SignedOut;

describe('one sign-in across the desktop app and the editor', () => {
  afterEach(() => {
    openExternal.mockReset();
    vi.unstubAllGlobals();
  });

  it('signing out on the desktop signs the editor host and its menu out', async () => {
    const home = freshDir();
    const path = cliSessionPath(home);
    await fileAccountStore(path).write(signedIn());
    const editorAccount = liveAccount({}, path);
    const editor = editorOf(editorAccount);
    const shell = accountStore(freshDir(), home);

    editor.send({ kind: ToHost.Ready });
    await vi.waitFor(() => expect(accountMessages(editor.sent).at(-1)?.state).toBe(AccountState.SignedIn));
    await editor.send({ kind: ToHost.AppsList, filter: { search: '', category: AppCategory.All } });
    await vi.waitFor(() => expect(appViews(editor.sent).at(-1)?.step).toBe(AppsStep.Ready));

    shell.clear();

    await vi.waitFor(() => expect(menuShowsSignedOut(accountMessages(editor.sent).at(-1)?.state)).toBe(true));
    await vi.waitFor(() => expect(appsShowSignedOut(appViews(editor.sent).at(-1))).toBe(true));
    expect(await editorAccount.read()).toBeNull();
    expect(accountMenuText(shell.email())).toBe('guest · not signed in');
    expect(accountMessages(editor.sent).at(-1)).toMatchObject({ state: AccountState.SignedOut });
    expect(appViews(editor.sent).at(-1)?.toolkits).toEqual([]);
    await editor.session.stop();
  });

  it('signing out on the extension signs the desktop and the editor out', async () => {
    const home = freshDir();
    const path = cliSessionPath(home);
    const extension = extensionAccount(secretBag(), {}, path);
    await extension.write(signedIn());
    const editorAccount = liveAccount({}, path);
    const editor = editorOf(editorAccount);
    const shell = accountStore(freshDir(), home);
    const menu: string[] = [];
    shell.follow(() => menu.push(accountMenuText(shell.email())));

    editor.send({ kind: ToHost.Ready });
    await vi.waitFor(() => expect(accountMessages(editor.sent).at(-1)?.email).toBe('ada@feega.app'));
    await editor.send({ kind: ToHost.AppsList, filter: { search: '', category: AppCategory.All } });
    await vi.waitFor(() => expect(appViews(editor.sent).at(-1)?.step).toBe(AppsStep.Ready));

    await extension.clear();

    await vi.waitFor(() => expect(menu.at(-1)).toBe('guest · not signed in'));
    await vi.waitFor(() => expect(accountMessages(editor.sent).at(-1)?.state).toBe(AccountState.SignedOut));
    await vi.waitFor(() => expect(appViews(editor.sent).at(-1)?.step).toBe(AppsStep.SignedOut));
    expect(shell.email()).toBeNull();
    expect(await editorAccount.read()).toBeNull();
    await editor.session.stop();
  });

  it('a refresh racing with sign-out does not restore the session', async () => {
    const home = freshDir();
    const path = cliSessionPath(home);
    await fileAccountStore(path).write(signedIn('r1', 1));
    let calls = 0;
    let release = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    vi.stubGlobal('fetch', async () => {
      calls += 1;
      await gate;

      return Response.json({ access_token: jwt({ sub: 'u1', email: 'ada@feega.app' }), refresh_token: 'r2', expires_at: FUTURE() });
    });
    const editor = editorOf(liveAccount({}, path));
    editor.send({ kind: ToHost.Ready });
    await vi.waitFor(() => expect(calls).toBe(1));
    const shell = accountStore(freshDir(), home);

    shell.clear();
    release();
    await vi.waitFor(() => expect(accountMessages(editor.sent).length).toBeGreaterThan(0));
    await new Promise((resolve) => setTimeout(resolve, 40));

    expect(accountMessages(editor.sent).at(-1)?.state).toBe(AccountState.SignedOut);
    expect(readAccountFile(path)).toBeNull();
    expect(accountMenuText(shell.email())).toBe('guest · not signed in');
    expect(calls).toBe(1);
    await editor.session.stop();
  });
});

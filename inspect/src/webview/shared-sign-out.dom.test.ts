import { flushSync, mount, unmount } from 'svelte';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AccountState, ToHost, ToView, type HostMessage, type ViewMessage } from '../messages';
import { AppCategory, AppsStep, type AppsView } from '../host/apps-view';
import { cliSessionPath, fileAccountStore, liveAccount, type Account } from '../host/account';
import { memoryOnboardingStore } from '../host/onboarding';
import type { Platform } from '../host/platform';
import { inspectSession } from '../host/session';
import type { AccountView } from './visitor-account';
import ConnectorsDialog from './ConnectorsDialog.svelte';
import FeegaMenu from './FeegaMenu.svelte';

const jwt = (claims: object) => `h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.s`;
const FUTURE = () => Math.floor(Date.now() / 1000) + 3600;
const freshDir = () => mkdtempSync(join(tmpdir(), 'feega-sync-ui-'));
const signedIn = (): Account => ({
  access_token: jwt({ sub: 'u1', email: 'ada@feega.app' }),
  refresh_token: 'r',
  expires_at: FUTURE(),
  user: { id: 'u1', email: 'ada@feega.app' }
});

const SLACK = { slug: 'slack', name: 'Slack', description: 'Chat', logo: null, category: AppCategory.Communication, recommended: false, connected: true };

const mounted: ReturnType<typeof mount>[] = [];

afterEach(() => {
  for (const component of mounted) {
    unmount(component);
  }
  mounted.length = 0;
  document.body.innerHTML = '';
});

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

const accountOf = (sent: ViewMessage[]): AccountView => {
  const message = sent.filter((m): m is Extract<ViewMessage, { kind: ToView.Account }> => m.kind === ToView.Account).at(-1);

  return { state: message?.state ?? AccountState.SignedOut, email: message?.email };
};

const appsOf = (sent: ViewMessage[]): AppsView | null => sent.filter((m): m is Extract<ViewMessage, { kind: ToView.ConnectedApps }> => m.kind === ToView.ConnectedApps).at(-1)?.view ?? null;

function show(account: AccountView, view: AppsView | null) {
  const holder = document.createElement('div');
  document.body.append(holder);
  mounted.push(mount(FeegaMenu, {
    target: holder,
    props: { account, values: null, facts: null, onaccount: () => undefined, onsetting: () => undefined, onlink: () => undefined }
  }));
  mounted.push(mount(ConnectorsDialog, { target: holder, props: { view, onsignin: () => undefined, onlist: () => undefined, onconnect: () => undefined, ondisconnect: () => undefined, onclose: () => undefined } }));
  flushSync();
  holder.querySelector<HTMLButtonElement>('[data-testid="feega-menu"]')?.click();
  flushSync();
}

describe('the editor menu after a desktop sign-out', () => {
  it('shows signed out in the account menu and in Connect apps', async () => {
    const home = freshDir();
    const path = cliSessionPath(home);
    await fileAccountStore(path).write(signedIn());
    const shell = liveAccount({}, path);
    const editor = editorOf(liveAccount({}, path));
    editor.send({ kind: ToHost.Ready });
    await vi.waitFor(() => expect(accountOf(editor.sent).email).toBe('ada@feega.app'));
    await editor.send({ kind: ToHost.AppsList, filter: { search: '', category: AppCategory.All } });
    await vi.waitFor(() => expect(appsOf(editor.sent)?.step).toBe(AppsStep.Ready));

    try {
      await shell.clear();

      await vi.waitFor(() => expect(accountOf(editor.sent).state).toBe(AccountState.SignedOut));
      await vi.waitFor(() => expect(appsOf(editor.sent)?.step).toBe(AppsStep.SignedOut));
      show(accountOf(editor.sent), appsOf(editor.sent));

      expect(document.querySelector('[data-testid="account-email"]')).toBeNull();
      expect(document.querySelector('[data-testid="sign-in"]')).not.toBeNull();
      expect(document.body.textContent).toContain('Sign in to Feega');
      expect(document.body.textContent).not.toContain('Slack');
    } finally {
      await editor.session.stop();
    }
  });
});

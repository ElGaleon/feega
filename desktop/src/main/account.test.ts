import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EXTENSION_ACCOUNT_KEY, cliSessionPath, extensionAccount, fileAccountStore, type Account, type SecretRead } from '../../../inspect/src/host/account';
import { accountMenuText } from '../renderer/account-label';
import { accountStore } from './account';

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
const freshDir = () => mkdtempSync(join(tmpdir(), 'feega-desk-'));
const signedIn = (refresh = 'r'): Account => ({
  access_token: jwt({ sub: 'u1', email: 'ada@feega.app' }),
  refresh_token: refresh,
  expires_at: FUTURE(),
  user: { id: 'u1', email: 'ada@feega.app' }
});

describe('desktop account', () => {
  afterEach(() => {
    openExternal.mockReset();
    vi.unstubAllGlobals();
  });

  it('moves the old desktop file into the shared session once, then deletes it', () => {
    const home = freshDir();
    const userData = freshDir();
    const legacy = join(userData, 'account.bin');
    writeFileSync(legacy, JSON.stringify(signedIn('desktop')));

    const shell = accountStore(userData, home);

    expect(shell.email()).toBe('ada@feega.app');
    expect(existsSync(legacy)).toBe(false);
    expect(existsSync(cliSessionPath(home))).toBe(true);
  });

  it('keeps an existing shared session and still deletes the old desktop file', async () => {
    const home = freshDir();
    const userData = freshDir();
    const legacy = join(userData, 'account.bin');
    writeFileSync(legacy, JSON.stringify(signedIn('desktop')));
    await fileAccountStore(cliSessionPath(home)).write(signedIn('shared'));

    const shell = accountStore(userData, home);

    expect(shell.email()).toBe('ada@feega.app');
    expect((await fileAccountStore(cliSessionPath(home)).read())?.refresh_token).toBe('shared');
    expect(existsSync(legacy)).toBe(false);
  });

  it('signing in on the shell is the session the editor reads, and signing out clears it', async () => {
    const home = freshDir();
    const shell = accountStore(freshDir(), home);
    const editor = fileAccountStore(cliSessionPath(home));
    const done = shell.start(() => undefined);
    await vi.waitFor(() => expect(openExternal).toHaveBeenCalled());
    const url = new URL(openExternal.mock.calls[0][0] as string);
    const posted = await fetch(`http://127.0.0.1:${url.searchParams.get('cli_port')}/session`, {
      method: 'POST',
      body: JSON.stringify({ access_token: signedIn().access_token, refresh_token: 'r', expires_at: FUTURE(), state: url.searchParams.get('cli_state') })
    });

    expect(posted.status).toBe(200);
    expect(await done).toBe(true);
    expect(shell.email()).toBe('ada@feega.app');
    expect((await editor.read())?.user.email).toBe('ada@feega.app');

    shell.clear();
    expect(shell.email()).toBeNull();
    expect(await editor.read()).toBeNull();
  });

  it('shows an editor sign-in and sign-out without a restart', async () => {
    const home = freshDir();
    const shell = accountStore(freshDir(), home);
    const editor = fileAccountStore(cliSessionPath(home));

    expect(shell.email()).toBeNull();
    await editor.write(signedIn());
    await vi.waitFor(() => expect(shell.email()).toBe('ada@feega.app'));
    await editor.clear();
    await vi.waitFor(() => expect(shell.email()).toBeNull());
  });

  it('refreshes an expired token through the shared session', async () => {
    const home = freshDir();
    const expired: Account = { ...signedIn('r1'), expires_at: 1 };
    await fileAccountStore(cliSessionPath(home)).write(expired);
    const freshJwt = jwt({ sub: 'u1', email: 'ada@feega.app' });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ access_token: freshJwt, refresh_token: 'r2', expires_at: FUTURE() }))
    );

    const shell = accountStore(freshDir(), home);

    expect(await shell.token()).toBe(freshJwt);
    expect((await fileAccountStore(cliSessionPath(home)).read())?.refresh_token).toBe('r2');
    expect(shell.email()).toBe('ada@feega.app');
  });
});

const secretBag = (raw?: string): SecretRead => {
  const held = new Map<string, string>();
  if (raw !== undefined) {
    held.set(EXTENSION_ACCOUNT_KEY, raw);
  }

  return {
    get: async (key) => held.get(key),
    delete: async (key) => {
      held.delete(key);
    }
  };
};

const menuOf = (shell: ReturnType<typeof accountStore>) => {
  const shown: string[] = [];
  shell.follow(() => shown.push(accountMenuText(shell.email())));

  return shown;
};

describe('the extension and the desktop share one sign-in', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('signing in on the extension shows that account in the desktop menu', async () => {
    const home = freshDir();
    const shell = accountStore(freshDir(), home);
    const menu = menuOf(shell);
    const extension = extensionAccount(secretBag(), {}, cliSessionPath(home));

    expect(accountMenuText(shell.email())).toBe('guest · not signed in');
    await extension.write(signedIn());

    await vi.waitFor(() => expect(menu.at(-1)).toBe('ada@feega.app'));
    expect(shell.email()).toBe('ada@feega.app');
  });

  it('signing out on the desktop signs the extension out and clears the menu', async () => {
    const home = freshDir();
    const path = cliSessionPath(home);
    const extension = extensionAccount(secretBag(), {}, path);
    await extension.write(signedIn());
    const shell = accountStore(freshDir(), home);
    const menu = menuOf(shell);
    let email: string | null = 'ada@feega.app';
    const stop = extension.subscribe?.(() => {
      void extension.read().then((account) => {
        email = account?.user.email ?? null;
      });
    });

    shell.clear();

    await vi.waitFor(() => expect(email).toBeNull());
    await vi.waitFor(() => expect(menu.at(-1)).toBe('guest · not signed in'));
    expect(await extension.read()).toBeNull();
    stop?.();
  });

  it('signing out on the extension clears the desktop menu', async () => {
    const home = freshDir();
    const extension = extensionAccount(secretBag(), {}, cliSessionPath(home));
    await extension.write(signedIn());
    const shell = accountStore(freshDir(), home);
    const menu = menuOf(shell);

    await extension.clear();

    await vi.waitFor(() => expect(menu.at(-1)).toBe('guest · not signed in'));
    expect(shell.email()).toBeNull();
  });

  it('copies a VS Code secret into the shared session once, then deletes it', async () => {
    const home = freshDir();
    const shell = accountStore(freshDir(), home);
    const menu = menuOf(shell);
    const secrets = secretBag(JSON.stringify(signedIn('secret')));
    const extension = extensionAccount(secrets, {}, cliSessionPath(home));

    expect((await extension.read())?.refresh_token).toBe('secret');
    await vi.waitFor(() => expect(menu.at(-1)).toBe('ada@feega.app'));
    expect(await secrets.get(EXTENSION_ACCOUNT_KEY)).toBeUndefined();
    expect(shell.email()).toBe('ada@feega.app');
  });

  it('keeps the shared session and still deletes the VS Code secret', async () => {
    const home = freshDir();
    const path = cliSessionPath(home);
    await fileAccountStore(path).write(signedIn('shared'));
    const secrets = secretBag(JSON.stringify(signedIn('secret')));
    const extension = extensionAccount(secrets, {}, path);

    expect((await extension.read())?.refresh_token).toBe('shared');
    expect(await secrets.get(EXTENSION_ACCOUNT_KEY)).toBeUndefined();
    expect(accountStore(freshDir(), home).email()).toBe('ada@feega.app');
  });

  it('deletes a VS Code secret that is not an account', async () => {
    const secrets = secretBag('{nope');
    const extension = extensionAccount(secrets, {}, cliSessionPath(freshDir()));

    expect(await extension.read()).toBeNull();
    expect(await secrets.get(EXTENSION_ACCOUNT_KEY)).toBeUndefined();
  });
});

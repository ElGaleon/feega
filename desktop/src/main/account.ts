import { safeStorage, shell } from 'electron';
import { readFileSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { accountToken, adoptLegacyAccount, cliSessionPath, liveAccount, readAccountFile, type Account } from '../../../inspect/src/host/account';
import type { SignInProvider } from '../../../inspect/src/messages';
import { SignInClient, SignInEnd, signIn } from '../../../inspect/src/host/sign-in';

const LEGACY_FILE = 'account.bin';

const readLegacy = (path: string): Account | null => {
  try {
    const account = JSON.parse(safeStorage.decryptString(readFileSync(path))) as Account;

    return account?.refresh_token && account.user?.email ? account : null;
  } catch {
    return null;
  }
};

export function accountStore(userData: string, home: string = homedir()) {
  const legacyPath = join(userData, LEGACY_FILE);
  const sessionPath = cliSessionPath(home);
  adoptLegacyAccount(readLegacy(legacyPath), sessionPath, () => rmSync(legacyPath, { force: true }));

  const shared = liveAccount(process.env, sessionPath);
  let held = readAccountFile(sessionPath);
  let signing: AbortController | null = null;
  let waiting = false;
  let notify = () => {};

  shared.subscribe?.(() => {
    held = readAccountFile(sessionPath);
    notify();
  });

  return {
    email: () => held?.user.email ?? null,
    token: () => accountToken(shared),
    waiting: () => waiting,
    cancel: () => signing?.abort(),
    follow: (fn: () => void) => {
      notify = fn;
    },
    start: async (changed: () => void, provider?: SignInProvider): Promise<boolean> => {
      signing?.abort();
      const mine = (signing = new AbortController());
      waiting = true;
      changed();
      const outcome = await signIn({ client: SignInClient.Desktop, openBrowser: (url) => shell.openExternal(url), signal: mine.signal, provider });
      if (signing === mine) {
        waiting = false;
      }
      if (outcome.end !== SignInEnd.Done) {
        return false;
      }
      held = outcome.account;
      await shared.write(held);
      return true;
    },
    clear: () => {
      signing?.abort();
      waiting = false;
      held = null;
      void shared.clear();
    }
  };
}

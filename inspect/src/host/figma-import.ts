import type { ImportToken } from '@feega/live-edit/import-kinds';
import { FigmaStep, keyOf, type FigmaView } from './figma-view';
import { tokenReview, type ReviewDeps } from './token-review';

export { FigmaStep, keyOf, type FigmaView };

export type FigmaStatus = { team: string; connected: boolean; connectedBy: string | null; canManage: boolean };

export type ImportedTokens = { tokens: ImportToken[]; outcome: string; note?: string };

export type FigmaApi = {
  status: () => Promise<FigmaStatus>;
  connect: () => Promise<{ redirectUrl: string }>;
  tokens: (file: string) => Promise<ImportedTokens>;
};

enum Failure {
  NotConnected = 'not_connected',
  BadFile = 'bad_file_link',
  RateLimited = 'figma_rate_limited'
}

const UNAVAILABLE_TEXT = 'Figma could not be reached. Try again in a minute.';

const TEXT_OF_FAILURE: Record<string, string> = {
  [Failure.BadFile]: 'That is not a Figma file link.',
  [Failure.RateLimited]: 'Figma is limiting file reads for this account. Try again later.'
};


export type FigmaHostDeps = ReviewDeps & {
  api: FigmaApi | undefined;
  signedIn: () => Promise<boolean>;
  shown: (view: FigmaView) => unknown;
  openExternal: (url: string) => unknown;
};

const SIGNED_OUT: FigmaView = { step: FigmaStep.SignedOut, team: null, connectedBy: null, canManage: false };

export function figmaHost({ api, signedIn, shown, openExternal, scan, write }: FigmaHostDeps) {
  const review = tokenReview({ scan, write });
  let last: FigmaStatus | null = null;

  const base = (): Pick<FigmaView, 'team' | 'connectedBy' | 'canManage'> => ({ team: last?.team ?? null, connectedBy: last?.connectedBy ?? null, canManage: last?.canManage ?? false });

  async function status(): Promise<void> {
    if (!api || !(await signedIn())) {
      await shown(SIGNED_OUT);
      return;
    }
    try {
      last = await api.status();
      await shown({ ...base(), step: last.connected ? FigmaStep.Connected : FigmaStep.Disconnected });
    } catch {
      await shown({ ...SIGNED_OUT, step: FigmaStep.Disconnected, error: UNAVAILABLE_TEXT });
    }
  }

  async function connect(): Promise<void> {
    if (!api) {
      return;
    }
    try {
      openExternal((await api.connect()).redirectUrl);
    } catch {
      await shown({ ...base(), step: FigmaStep.Disconnected, error: UNAVAILABLE_TEXT });
    }
  }

  async function diff(file: string): Promise<void> {
    if (!api) {
      return;
    }
    try {
      const imported = await api.tokens(file);
      const rows = await review.offer(imported.tokens);
      await shown({ ...base(), step: FigmaStep.Diff, rows, note: imported.note });
    } catch (error) {
      const message = (error as Error).message;
      if (message === Failure.NotConnected) {
        await shown({ ...base(), step: FigmaStep.Disconnected });
        return;
      }
      await shown({ ...base(), step: FigmaStep.Connected, error: TEXT_OF_FAILURE[message] ?? UNAVAILABLE_TEXT });
    }
  }

  async function apply(keys: string[]): Promise<void> {
    const out = await review.apply(keys);
    if (out) {
      await shown({ ...base(), step: 'applied' in out ? FigmaStep.Applied : FigmaStep.Diff, ...out });
    }
  }

  return { status, connect, diff, apply };
}

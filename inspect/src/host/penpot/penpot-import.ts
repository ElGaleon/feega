import { tokensOfPenpot } from '@feega/live-edit/penpot-tokens';
import { tokenReview, type ReviewDeps } from '../token-review';
import { PenpotError, PenpotFailure, penpotFile, penpotInstanceOf, penpotLinkOf, type PenpotLink } from './client';
import { KeySource, Outcome, type ChosenKey, type PenpotCredentials, type TypedKey } from './credentials';
import { EnvConsent, PenpotStep, type PenpotView } from './penpot-view';

export const DEFAULT_INSTANCE = 'https://design.penpot.app';

const BAD_LINK_TEXT = 'That is not a Penpot file link. Open the file in Penpot and copy the address.';
const BAD_INSTANCE_TEXT = 'That is not a Penpot address. Use the address you open Penpot at, like https://design.penpot.app.';

export const TEXT_OF_FAILURE: Record<PenpotFailure, string> = {
  [PenpotFailure.Refused]: 'Penpot refused that access token. It may have expired.',
  [PenpotFailure.NotFound]: 'Penpot has no such file, or this access token cannot open it.',
  [PenpotFailure.RateLimited]: 'Penpot is limiting requests for this account. Try again later.',
  [PenpotFailure.NotPenpot]: 'That address did not answer like Penpot. A login page or a bot check may be in the way.',
  [PenpotFailure.Unreachable]: 'Penpot could not be reached. Check the address and try again.'
};

const STEP_OF_FAILURE: Record<PenpotFailure, PenpotStep> = {
  [PenpotFailure.Refused]: PenpotStep.Key,
  [PenpotFailure.NotFound]: PenpotStep.File,
  [PenpotFailure.RateLimited]: PenpotStep.File,
  [PenpotFailure.NotPenpot]: PenpotStep.File,
  [PenpotFailure.Unreachable]: PenpotStep.File
};

const leftOutNote = (count: number) => (count ? `${count} left out: not a colour, font, size, radius, spacing or shadow, or a value Feega cannot work out.` : undefined);

export type PenpotHostDeps = ReviewDeps & { credentials: PenpotCredentials; shown: (view: PenpotView) => unknown };

export function penpotHost({ credentials, shown, scan, write }: PenpotHostDeps) {
  const review = tokenReview({ scan, write });
  let typed: TypedKey | null = null;
  let pending: string | null = null;

  async function open(): Promise<void> {
    const env = await credentials.env();
    const instance = env.base ?? DEFAULT_INSTANCE;
    const chosen = await credentials.keyFor(instance, typed);
    const url = env.file ?? undefined;

    await shown(chosen ? { step: PenpotStep.File, instance, url, keyFrom: chosen.from } : { step: PenpotStep.Key, instance, url });
  }

  async function key(instance: string, text: string): Promise<void> {
    const base = penpotInstanceOf(instance);
    if (!base || !text.trim()) {
      await shown({ step: PenpotStep.Key, instance, error: BAD_INSTANCE_TEXT });
      return;
    }

    typed = { instance: base, key: text.trim() };
    if (pending) {
      await read(pending);
      return;
    }

    await shown({ step: PenpotStep.File, instance: base, keyFrom: KeySource.Typed });
  }

  async function read(file: string, consent?: EnvConsent): Promise<void> {
    const link = penpotLinkOf(file);
    if (!link) {
      await shown({ step: PenpotStep.File, error: BAD_LINK_TEXT });
      return;
    }

    const chosen = await credentials.keyFor(link.base, typed);
    if (!chosen) {
      pending = file;
      await shown({ step: PenpotStep.Key, instance: link.base });
      return;
    }

    pending = null;
    const { base: envBase } = await credentials.env();
    if (chosen.from === KeySource.Env && envBase && envBase !== link.base && consent !== EnvConsent.Granted) {
      await shown({ step: PenpotStep.File, instance: link.base, keyFrom: chosen.from, envFor: envBase });
      return;
    }

    await tokensOf(link, chosen);
  }

  async function tokensOf(link: PenpotLink, chosen: ChosenKey): Promise<void> {
    try {
      const { tokens, leftOut } = tokensOfPenpot(await penpotFile(link, chosen.key));
      credentials.settled(link.base, chosen, Outcome.Read);
      await shown({ step: PenpotStep.Diff, rows: await review.offer(tokens), note: leftOutNote(leftOut) });
    } catch (error) {
      const failure = error instanceof PenpotError ? error.failure : PenpotFailure.Unreachable;
      if (failure === PenpotFailure.Refused) {
        credentials.settled(link.base, chosen, Outcome.Refused);
        typed = null;
      }
      await shown({ step: STEP_OF_FAILURE[failure], instance: link.base, keyFrom: chosen.from, error: TEXT_OF_FAILURE[failure] });
    }
  }

  async function apply(keysOfRows: string[]): Promise<void> {
    const out = await review.apply(keysOfRows);
    if (out) {
      await shown({ step: 'applied' in out ? PenpotStep.Applied : PenpotStep.Diff, ...out });
    }
  }

  return { open, key, read, apply };
}

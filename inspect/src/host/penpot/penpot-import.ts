import { tokensOfPenpot } from '@feega/live-edit/penpot-tokens';
import { tokenReview, type ReviewDeps } from '../token-review';
import type { AccessKeys } from './access-keys';
import { PenpotError, PenpotFailure, penpotFile, penpotLinkOf } from './client';
import { PenpotStep, type PenpotView } from './penpot-view';

const BAD_LINK_TEXT = 'That is not a Penpot file link. Open the file in Penpot and copy the address.';

const TEXT_OF_FAILURE: Record<PenpotFailure, string> = {
  [PenpotFailure.Refused]: 'Penpot refused that access token. It may have expired.',
  [PenpotFailure.NotFound]: 'Penpot has no such file, or this access token cannot open it.',
  [PenpotFailure.RateLimited]: 'Penpot is limiting requests for this account. Try again later.',
  [PenpotFailure.NotPenpot]: 'That address did not answer like Penpot. A login page or a bot check may be in the way.',
  [PenpotFailure.Unreachable]: 'Penpot could not be reached. Check the address and try again.'
};

const leftOutNote = (count: number) => (count ? `${count} left out: not a colour, font, size, radius, spacing or shadow, or a value Feega cannot work out.` : undefined);

export type PenpotHostDeps = ReviewDeps & { keys: AccessKeys; shown: (view: PenpotView) => unknown };

export function penpotHost({ keys, shown, scan, write }: PenpotHostDeps) {
  const review = tokenReview({ scan, write });

  async function read(file: string, typedKey?: string): Promise<void> {
    const link = penpotLinkOf(file);
    if (!link) {
      await shown({ step: PenpotStep.File, error: BAD_LINK_TEXT });
      return;
    }
    const key = typedKey?.trim() || keys.get(link.base);
    if (!key) {
      await shown({ step: PenpotStep.Key, instance: link.base });
      return;
    }

    try {
      const { tokens, leftOut } = tokensOfPenpot(await penpotFile(link, key));
      keys.set(link.base, key);
      await shown({ step: PenpotStep.Diff, rows: await review.offer(tokens), note: leftOutNote(leftOut) });
    } catch (error) {
      const failure = error instanceof PenpotError ? error.failure : PenpotFailure.Unreachable;
      if (failure === PenpotFailure.Refused) {
        keys.drop(link.base);
      }
      const step = failure === PenpotFailure.Refused || typedKey ? PenpotStep.Key : PenpotStep.File;
      await shown({ step, instance: link.base, error: TEXT_OF_FAILURE[failure] });
    }
  }

  async function apply(keysOfRows: string[]): Promise<void> {
    const out = await review.apply(keysOfRows);
    if (out) {
      await shown({ step: 'applied' in out ? PenpotStep.Applied : PenpotStep.Diff, ...out });
    }
  }

  return { read, apply };
}

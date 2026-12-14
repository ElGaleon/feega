import { ReviewState, type ChangeRow, type ReviewRow } from '../../messages';
import type { Picture } from '../ai/agent-session';
import type { Shot } from './capture-registry';
import { parseVerdict, reviewPrompt } from './verdict';

export type Reply = { reply: string } | { error: string };

type Deps = {
  row: (id: number) => ChangeRow | undefined;
  shot: (id: number) => Promise<Shot | null>;
  ask: (prompt: string, images: Picture[]) => Promise<Reply>;
  changed: () => void;
};

const PNG = 'image/png';

const picturesOf = (shot: Shot | null): Picture[] => [shot?.before, shot?.after].flatMap((data) => (data ? [{ mimeType: PNG, data }] : []));

export function reviewHost({ row, shot, ask, changed }: Deps) {
  const reviews = new Map<number, ReviewRow>();

  const set = (id: number, review: ReviewRow) => {
    reviews.set(id, review);
    changed();
  };

  return {
    of: (id: number): ReviewRow | undefined => reviews.get(id),
    forget: (id: number) => void reviews.delete(id),
    run: async (id: number) => {
      const change = row(id);
      if (!change || reviews.get(id)?.state === ReviewState.Running) {
        return;
      }
      set(id, { state: ReviewState.Running });
      const images = picturesOf(await shot(id));
      const prompt = reviewPrompt({ prop: change.prop, value: change.value, summary: change.summary ?? `${change.prop} → ${change.value}`, diffs: change.diffs ?? [], blast: change.blast, images: images.length });
      const answer = await ask(prompt, images);

      set(id, 'error' in answer ? { state: ReviewState.Failed, reason: answer.error } : { state: ReviewState.Done, verdict: parseVerdict(answer.reply) });
    }
  };
}

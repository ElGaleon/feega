import { afterEach, describe, expect, it, vi } from 'vitest';
import { EditConfirm } from './destination';
import { userAsk } from './user-ask';

afterEach(() => vi.useRealTimers());

describe('asking the user on behalf of an agent', () => {
  it('posts the question and resolves with the answer', async () => {
    const posted: [number, EditConfirm][] = [];
    const box = userAsk({ post: (id, confirm) => void posted.push([id, confirm]) });

    const pending = box.ask(EditConfirm.Merge);
    box.answer(posted[0][0], true);

    expect(posted).toEqual([[1, EditConfirm.Merge]]);
    expect(await pending).toBe(true);
  });

  it('keeps questions apart and ignores an answer to an unknown one', async () => {
    const ids: number[] = [];
    const box = userAsk({ post: (id) => void ids.push(id) });

    const first = box.ask(EditConfirm.Merge);
    const second = box.ask(EditConfirm.DiscardAll);
    box.answer(99, true);
    box.answer(ids[1], false);
    box.answer(ids[0], true);

    expect([await first, await second]).toEqual([true, false]);
  });

  it('counts an unanswered question as no', async () => {
    vi.useFakeTimers();
    const box = userAsk({ post: () => undefined, timeoutMs: 1000 });

    const pending = box.ask(EditConfirm.DiscardTree);
    vi.advanceTimersByTime(1000);

    expect(await pending).toBe(false);
  });
});

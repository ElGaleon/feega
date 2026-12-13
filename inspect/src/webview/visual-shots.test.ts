import { describe, expect, it } from 'vitest';
import { visualShots } from './visual-shots';

type Kept = { change: number; before: string | null; after: string | null };

function setup(options: { shots?: (string | null)[]; found?: () => Promise<boolean> } = {}) {
  let key: string | null = 'src/Hero.svelte:4:2#0';
  const queue = [...(options.shots ?? ['pic-1', 'pic-2', 'pic-3'])];
  const kept: Kept[] = [];
  const log: string[] = [];
  const shots = visualShots({
    key: () => key,
    shoot: async () => (log.push('shoot'), queue.shift() ?? null),
    found: options.found ?? (async () => (log.push('found'), true)),
    wait: async () => undefined,
    keep: (change, before, after) => void kept.push({ change, before, after })
  });

  return { shots, kept, log, select: (next: string | null) => void (key = next) };
}

describe('visualShots', () => {
  it('pairs the picture taken at selection with the one taken after the edit settled', async () => {
    const { shots, kept } = setup();

    await shots.baseline();
    await shots.edited(7);

    expect(kept).toEqual([{ change: 7, before: 'pic-1', after: 'pic-2' }]);
  });

  it('looks for the element again before taking the after picture', async () => {
    const { shots, log } = setup();

    await shots.baseline();
    await shots.edited(7);

    expect(log).toEqual(['shoot', 'found', 'shoot']);
  });

  it('uses the last after picture as the before picture of the next edit', async () => {
    const { shots, kept } = setup();

    await shots.baseline();
    await shots.edited(7);
    await shots.edited(8);

    expect(kept.map((k) => [k.change, k.before, k.after])).toEqual([[7, 'pic-1', 'pic-2'], [8, 'pic-2', 'pic-3']]);
  });

  it('takes the edits one after the other when they arrive together', async () => {
    const { shots, kept } = setup();

    await shots.baseline();
    await Promise.all([shots.edited(7), shots.edited(8)]);

    expect(kept.map((k) => [k.change, k.before, k.after])).toEqual([[7, 'pic-1', 'pic-2'], [8, 'pic-2', 'pic-3']]);
  });

  it('keeps the edit with no before picture when the selection picture failed', async () => {
    const { shots, kept } = setup({ shots: [null, 'pic-2'] });

    await shots.baseline();
    await shots.edited(7);

    expect(kept).toEqual([{ change: 7, before: null, after: 'pic-2' }]);
  });

  it('keeps the edit with no after picture when the page never gave the element back', async () => {
    const { shots, kept } = setup({ found: () => new Promise(() => undefined) });

    await shots.baseline();
    await shots.edited(7);

    expect(kept).toEqual([{ change: 7, before: 'pic-1', after: null }]);
  });

  it('keeps the old before picture for the next edit when the after capture failed', async () => {
    const { shots, kept } = setup({ shots: ['pic-1', null, 'pic-3'] });

    await shots.baseline();
    await shots.edited(7);
    await shots.edited(8);

    expect(kept.map((k) => [k.change, k.before, k.after])).toEqual([[7, 'pic-1', null], [8, 'pic-1', 'pic-3']]);
  });

  it('does not use a picture of another element as the before picture', async () => {
    const { shots, kept, select } = setup();

    await shots.baseline();
    select('src/Nav.svelte:2:1#0');
    await shots.edited(7);

    expect(kept).toEqual([{ change: 7, before: null, after: 'pic-2' }]);
  });

  it('takes no picture when nothing is selected, and forgets the old one', async () => {
    const { shots, kept, select, log } = setup();

    await shots.baseline();
    select(null);
    await shots.baseline();
    await shots.edited(7);

    expect(log).toEqual(['shoot']);
    expect(kept).toEqual([{ change: 7, before: null, after: null }]);
  });

  it('does not shoot again for an element it already has a picture of', async () => {
    const { shots, log } = setup();

    await shots.baseline();
    await shots.baseline();

    expect(log).toEqual(['shoot']);
  });

  it('survives a shoot that throws', async () => {
    const kept: Kept[] = [];
    const shots = visualShots({
      key: () => 'a#0',
      shoot: async () => {
        throw new Error('page gone');
      },
      found: async () => true,
      wait: async () => undefined,
      keep: (change, before, after) => void kept.push({ change, before, after })
    });

    await shots.baseline();
    await shots.edited(1);

    expect(kept).toEqual([{ change: 1, before: null, after: null }]);
  });
});

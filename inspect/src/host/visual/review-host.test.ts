import { describe, expect, it } from 'vitest';
import { DiffLineKind, ReviewState, VerdictKind, type ChangeRow } from '../../messages';
import type { Shot } from './capture-registry';
import { reviewHost, type Reply } from './review-host';

const ROW: ChangeRow = {
  id: 4,
  at: 'src/Hero.svelte:4:2',
  prop: 'padding',
  value: '32px',
  scope: '',
  files: ['src/Hero.svelte'],
  time: 0,
  summary: 'padding 12px → 32px',
  diffs: [{ path: 'src/Hero.svelte', added: 1, removed: 1, hunks: [{ lines: [{ kind: DiffLineKind.Removed, old: 4, now: null, text: 'padding: 12px;' }, { kind: DiffLineKind.Added, old: null, now: 4, text: 'padding: 32px;' }] }] }]
};

function setup(reply: Reply, shot: Shot | null = { before: 'QQ==', after: 'Qg==' }, row: ChangeRow | null = ROW) {
  const asked: { prompt: string; images: { mimeType: string; data: string }[] }[] = [];
  let changed = 0;
  const host = reviewHost({
    row: () => row ?? undefined,
    shot: async () => shot,
    ask: async (prompt, images) => (asked.push({ prompt, images }), reply),
    changed: () => void changed++
  });

  return { host, asked, changes: () => changed };
}

describe('reviewHost', () => {
  it('sends the diff, summary and both pictures to the agent and keeps a good verdict', async () => {
    const { host, asked } = setup({ reply: '{"verdict":"ok"}' });

    await host.run(4);

    expect(asked).toHaveLength(1);
    expect(asked[0].prompt).toContain('padding 12px → 32px');
    expect(asked[0].prompt).toContain('+padding: 32px;');
    expect(asked[0].images.map((i) => i.data)).toEqual(['QQ==', 'Qg==']);
    expect(host.of(4)).toEqual({ state: ReviewState.Done, verdict: { kind: VerdictKind.Good } });
  });

  it('keeps an issue with its reason and suggestion', async () => {
    const { host } = setup({ reply: '{"verdict":"issue","reason":"Hardcoded","suggestion":"Use the token"}' });

    await host.run(4);

    expect(host.of(4)).toEqual({ state: ReviewState.Done, verdict: { kind: VerdictKind.Issue, reason: 'Hardcoded', suggestion: 'Use the token' } });
  });

  it('shows the row as running while the agent thinks and announces every change', async () => {
    let release: (reply: Reply) => void = () => undefined;
    const states: unknown[] = [];
    const host = reviewHost({ row: () => ROW, shot: async () => null, ask: () => new Promise<Reply>((resolve) => (release = resolve)), changed: () => states.push(host.of(4)) });

    const running = host.run(4);
    await Promise.resolve();
    await Promise.resolve();
    release({ reply: '{"verdict":"ok"}' });
    await running;

    expect(states).toEqual([{ state: ReviewState.Running }, { state: ReviewState.Done, verdict: { kind: VerdictKind.Good } }]);
  });

  it('sends no pictures when none were captured', async () => {
    const { host, asked } = setup({ reply: '{"verdict":"ok"}' }, null);

    await host.run(4);

    expect(asked[0].images).toEqual([]);
    expect(asked[0].prompt).toContain('No screenshots');
  });

  it('skips a side that failed to capture', async () => {
    const { host, asked } = setup({ reply: '{"verdict":"ok"}' }, { before: null, after: 'Qg==' });

    await host.run(4);

    expect(asked[0].images.map((i) => i.data)).toEqual(['Qg==']);
  });

  it('reports the agent error on the row', async () => {
    const { host } = setup({ error: 'start an agent first' });

    await host.run(4);

    expect(host.of(4)).toEqual({ state: ReviewState.Failed, reason: 'start an agent first' });
  });

  it('keeps an unreadable answer as unclear instead of guessing', async () => {
    const { host } = setup({ reply: 'Looks fine to me' });

    await host.run(4);

    expect(host.of(4)).toEqual({ state: ReviewState.Done, verdict: { kind: VerdictKind.Unclear } });
  });

  it('does nothing for a change that is gone', async () => {
    const { host, asked } = setup({ reply: '{"verdict":"ok"}' }, null, null);

    await host.run(99);

    expect(asked).toEqual([]);
    expect(host.of(99)).toBeUndefined();
  });

  it('ignores a second request while one is running', async () => {
    let calls = 0;
    let release: (reply: Reply) => void = () => undefined;
    const host = reviewHost({ row: () => ROW, shot: async () => null, ask: () => (calls++, new Promise<Reply>((resolve) => (release = resolve))), changed: () => undefined });

    const first = host.run(4);
    await Promise.resolve();
    await Promise.resolve();
    await host.run(4);
    release({ reply: '{"verdict":"ok"}' });
    await first;

    expect(calls).toBe(1);
  });

  it('forgets a verdict when the change is forgotten', async () => {
    const { host } = setup({ reply: '{"verdict":"ok"}' });
    await host.run(4);

    host.forget(4);

    expect(host.of(4)).toBeUndefined();
  });
});

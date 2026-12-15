import { describe, expect, it } from 'vitest';
import { agentEntry, type Entered } from './entry';

function setup(found: Record<string, { dir: string; agent: string; working: boolean }> = { abc12345: { dir: '/tree/abc12345', agent: 'Claude Code', working: false } }) {
  const roots: (string | null)[] = [];
  const posts: (Entered | null)[] = [];
  let workspace = '/site';
  const entry = agentEntry({
    find: (id) => found[id] ?? null,
    where: () => workspace,
    useRoot: async (dir) => void (roots.push(dir), (workspace = dir ?? '/site')),
    post: (entered) => void posts.push(entered)
  });

  return { entry, roots, posts };
}

describe('entering an agent worktree', () => {
  it('moves the editor to the worktree and names the agent and a short id', async () => {
    const t = setup();

    await t.entry.enter('abc12345');

    expect(t.roots).toEqual(['/tree/abc12345']);
    expect(t.posts.at(-1)).toEqual({ run: 'abc12345', agent: 'Claude Code', label: 'abc1', following: false });
  });

  it('goes back to where it came from', async () => {
    const t = setup();
    await t.entry.enter('abc12345');

    await t.entry.leave();

    expect(t.roots).toEqual(['/tree/abc12345', '/site']);
    expect(t.posts.at(-1)).toBeNull();
  });

  it('remembers the first place when it moves between two worktrees', async () => {
    const t = setup({ one: { dir: '/tree/one', agent: 'A', working: false }, two: { dir: '/tree/two', agent: 'B', working: false } });
    await t.entry.enter('one');
    await t.entry.enter('two');

    await t.entry.leave();

    expect(t.roots.at(-1)).toBe('/site');
  });

  it('ignores a run that has no worktree and a leave when not inside', async () => {
    const t = setup();

    await t.entry.enter('nope');
    await t.entry.leave();

    expect(t.roots).toEqual([]);
    expect(t.posts).toEqual([]);
  });

  it('leaves when the run it is inside disappears', async () => {
    const t = setup();
    await t.entry.enter('abc12345');

    await t.entry.listed([{ id: 'other', working: true }]);

    expect(t.roots.at(-1)).toBe('/site');
  });

  it('stays while the run is still listed', async () => {
    const t = setup();
    await t.entry.enter('abc12345');

    await t.entry.listed([{ id: 'abc12345', working: false }]);

    expect(t.roots).toEqual(['/tree/abc12345']);
  });

  it('follows a working run and stops when it stops working', async () => {
    const t = setup({ run1: { dir: '/tree/run1', agent: 'A', working: true } });
    await t.entry.enter('run1');

    expect(t.posts.at(-1)).toMatchObject({ following: true });

    await t.entry.listed([{ id: 'run1', working: true }]);
    expect(t.roots).toEqual(['/tree/run1']);

    await t.entry.listed([{ id: 'run1', working: false }]);
    expect(t.roots.at(-1)).toBe('/site');
  });

  it('stays in a worktree opened after the run finished', async () => {
    const t = setup();
    await t.entry.enter('abc12345');

    await t.entry.listed([{ id: 'abc12345', working: false }]);

    expect(t.roots).toEqual(['/tree/abc12345']);
  });
});

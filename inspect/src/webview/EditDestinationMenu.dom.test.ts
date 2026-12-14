import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EditDestination, EditEnding, type EditView } from '../host/edit-destination/destination';
import EditDestinationMenu from './EditDestinationMenu.svelte';

let mounted: ReturnType<typeof mount> | null = null;

afterEach(() => {
  mounted && unmount(mounted);
  mounted = null;
  document.body.innerHTML = '';
});

const OPTIONS = [
  { destination: EditDestination.CurrentBranch, label: 'Current branch', reason: null },
  { destination: EditDestination.Worktree, label: 'Separate worktree', reason: null }
];
const ON_BRANCH: EditView = { choice: EditDestination.CurrentBranch, where: 'main', options: OPTIONS, tree: null, warning: null };
const IN_TREE: EditView = { choice: EditDestination.Worktree, where: 'worktree feega/edit-ab12', options: OPTIONS, tree: { branch: 'feega/edit-ab12', base: 'main', pr: null }, warning: null };

const q = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);

async function show(view: EditView, pending = 2) {
  const calls = { choose: vi.fn(), end: vi.fn() };
  mounted = mount(EditDestinationMenu, { target: document.body, props: { view, pending, onchoose: calls.choose, onend: calls.end } });
  flushSync();
  q('edit-destination-trigger')!.click();
  await vi.waitFor(() => expect(q('edit-destination-menu')).not.toBeNull());

  return calls;
}

describe('the edit destination menu in the top bar', () => {
  it('shows the branch the edits go to on the trigger', async () => {
    await show(ON_BRANCH);

    expect(q('edit-where')?.textContent).toBe('main');
  });

  it('shows the worktree branch on the trigger in worktree mode', async () => {
    await show(IN_TREE);

    expect(q('edit-where')?.textContent).toBe('feega/edit-ab12');
  });

  it('lists the destinations, marks the current one and reports the pending changes', async () => {
    await show(ON_BRANCH, 3);

    const rows = [...document.querySelectorAll<HTMLButtonElement>('[data-testid="edit-option"]')];
    expect(rows.map((r) => r.disabled)).toEqual([true, false]);
    expect(q('edit-pending')?.textContent).toBe('3 pending changes in main');
    expect(q('edit-end-merge')).toBeNull();
  });

  it('asks the host to switch', async () => {
    const calls = await show(ON_BRANCH);

    document.querySelector<HTMLButtonElement>(`[data-destination="${EditDestination.Worktree}"]`)!.click();

    expect(calls.choose).toHaveBeenCalledWith(EditDestination.Worktree);
  });

  it('offers Open pull request first, then Merge and Discard, in worktree mode', async () => {
    const calls = await show(IN_TREE);

    const ends = ['edit-end-pr', 'edit-end-merge', 'edit-end-discard'];
    const order = [...document.querySelectorAll('[data-testid^="edit-end-"]')].map((e) => e.getAttribute('data-testid'));
    expect(order).toEqual(ends);
    q('edit-end-pr')!.click();

    expect(calls.end).toHaveBeenCalledWith(EditEnding.PullRequest);
  });

  it('keeps the endings of a pending worktree while edits go to the current branch', async () => {
    await show({ ...IN_TREE, choice: EditDestination.CurrentBranch, where: 'main' });

    expect(q('edit-where')?.textContent).toBe('main');
    expect(q('edit-end-merge')).not.toBeNull();
  });

  it('links to the pull request once opened', async () => {
    await show({ ...IN_TREE, tree: { branch: 'feega/edit-ab12', base: 'main', pr: 'https://github.com/o/r/pull/3' } });

    expect(q('edit-end-pr')).toBeNull();
    expect(q('edit-pr-link')?.getAttribute('href')).toBe('https://github.com/o/r/pull/3');
  });

  it('disables the worktree option with the reason when it is not possible', async () => {
    await show({ ...ON_BRANCH, options: [OPTIONS[0], { ...OPTIONS[1], reason: 'This folder is not a git repository, so edits cannot go to a worktree.' }] });

    expect(document.querySelector<HTMLButtonElement>(`[data-destination="${EditDestination.Worktree}"]`)!.disabled).toBe(true);
    expect(q('edit-reason')?.textContent).toContain('not a git repository');
  });

  it('shows the dirty working tree warning', async () => {
    await show({ ...IN_TREE, warning: 'Your uncommitted changes are not in the worktree: it starts from the last commit.' });

    expect(q('edit-warning')?.textContent).toContain('not in the worktree');
  });
});

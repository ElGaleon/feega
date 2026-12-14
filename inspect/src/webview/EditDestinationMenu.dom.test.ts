import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EditDestination, EditEnding, type EditView } from '../host/edit-destination/destination';
import { SessionState, type SessionView } from '../host/git-session/view';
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

const ACTIVE: SessionView = { state: SessionState.Active, label: 'On Feega session', branch: 'main', changes: 3, files: 2, dirty: [], canApply: true, canDiscard: true };

const q = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);

async function show(view: EditView, session: SessionView | null = ACTIVE) {
  const calls = { choose: vi.fn(), end: vi.fn(), apply: vi.fn(), discard: vi.fn(), changes: vi.fn() };
  mounted = mount(EditDestinationMenu, { target: document.body, props: { view, session, onchoose: calls.choose, onend: calls.end, onapply: calls.apply, ondiscard: calls.discard, onchanges: calls.changes } });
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

  it('lists the destinations and marks the current one', async () => {
    await show(ON_BRANCH);

    const rows = [...document.querySelectorAll<HTMLButtonElement>('[data-testid="edit-option"]')];
    expect(rows.map((r) => r.getAttribute('aria-checked'))).toEqual(['true', 'false']);
    expect(rows.map((r) => r.disabled)).toEqual([false, false]);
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

  it('focuses the checked option when the menu opens, not the first one', async () => {
    await show(IN_TREE);

    await vi.waitFor(() => expect(document.activeElement?.getAttribute('data-destination')).toBe(EditDestination.Worktree));
  });

  it('does nothing when the current option is clicked', async () => {
    const calls = await show(ON_BRANCH);

    document.querySelector<HTMLButtonElement>(`[data-destination="${EditDestination.CurrentBranch}"]`)!.click();

    expect(calls.choose).not.toHaveBeenCalled();
  });

  it('cuts a long branch name in the middle on the trigger and keeps the full name in the tooltip', async () => {
    const long = 'feat/very-long-branch-name-for-the-hero-section-end';
    await show({ ...ON_BRANCH, where: long });

    expect(q('edit-where')?.textContent).toBe('feat/very-lo…section-end');
    expect(q('edit-where')?.getAttribute('title')).toBe(long);
  });

  describe('the session', () => {
    it('shows a badge with the pending changes on the trigger, and none without', async () => {
      await show(ON_BRANCH);
      expect(q('edit-badge')?.textContent).toBe('3');

      unmount(mounted!);
      document.body.innerHTML = '';
      await show(ON_BRANCH, { ...ACTIVE, changes: 0, files: 0 });
      expect(q('edit-badge')).toBeNull();
    });

    it('hides the badge once the session is applied or its files are all restored', async () => {
      await show(ON_BRANCH, { ...ACTIVE, state: SessionState.Applied, changes: 3, files: 2 });
      expect(q('edit-badge')).toBeNull();

      unmount(mounted!);
      document.body.innerHTML = '';
      await show(ON_BRANCH, { ...ACTIVE, changes: 2, files: 0 });
      expect(q('edit-badge')).toBeNull();
    });

    it('shows the counts and the state first in the menu', async () => {
      await show(ON_BRANCH);

      expect(q('session-count')?.textContent).toBe('3 changes · 2 files');
      expect(q('session-state')?.textContent).toBe('On Feega session');
      const order = [...document.querySelectorAll('h4')].map((h) => h.textContent);
      expect(order[0]).toBe('This session');
      expect(order[1]).toBe('Where my edits go');
    });

    it('sends Apply, Discard all and Changes', async () => {
      const calls = await show(ON_BRANCH);

      q('session-apply')!.click();
      q('edit-destination-trigger')!.click();
      await vi.waitFor(() => expect(q('session-discard')).not.toBeNull());
      q('session-discard')!.click();
      q('edit-destination-trigger')!.click();
      await vi.waitFor(() => expect(q('session-changes')).not.toBeNull());
      q('session-changes')!.click();

      expect(calls.apply).toHaveBeenCalledOnce();
      expect(calls.discard).toHaveBeenCalledOnce();
      expect(calls.changes).toHaveBeenCalledOnce();
    });

    it('disables Apply and Discard all when there is nothing to apply', async () => {
      await show(ON_BRANCH, { ...ACTIVE, state: SessionState.Applied, label: 'Applied', canApply: false, canDiscard: false });

      expect((q('session-apply') as HTMLButtonElement).disabled).toBe(true);
      expect(q('session-state')?.textContent).toBe('Applied');
    });

    it('warns about files that hold the work of the user', async () => {
      await show(ON_BRANCH, { ...ACTIVE, dirty: ['src/a.svelte'] });

      expect(q('session-dirty')?.textContent).toBe('1 file with your own changes');
    });

    it('offers only Changes outside a git repository', async () => {
      await show(ON_BRANCH, { state: SessionState.Off, label: 'No git', branch: null, changes: 0, files: 0, dirty: [], canApply: false, canDiscard: false });

      expect(q('session-apply')).toBeNull();
      expect(q('session-changes')).not.toBeNull();
      expect(q('session-count')).toBeNull();
      expect(q('session-state')?.textContent).toBe('No git');
    });
  });
});

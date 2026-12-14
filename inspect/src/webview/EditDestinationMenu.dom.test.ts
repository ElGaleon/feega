import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EditBusy, EditConfirm, EditDestination, EditEnding, type EditView } from '../host/edit-destination/destination';
import { SessionState, type SessionView } from '../host/git-session/view';
import EditDestinationMenu from './EditDestinationMenu.svelte';

let mounted: ReturnType<typeof mount> | null = null;

afterEach(() => {
  mounted && unmount(mounted);
  mounted = null;
  document.body.innerHTML = '';
});

const OPTIONS = [
  { destination: EditDestination.CurrentBranch, label: 'Current branch', description: 'Edits are written straight into your checkout.', reason: null },
  { destination: EditDestination.Worktree, label: 'Separate worktree', description: 'Edits go to a copy on its own branch.', reason: null }
];
const ON_BRANCH: EditView = { choice: EditDestination.CurrentBranch, where: 'main', options: OPTIONS, tree: null, warning: null, busy: null, error: null };
const IN_TREE: EditView = { choice: EditDestination.Worktree, where: 'worktree feega/edit-ab12', options: OPTIONS, tree: { branch: 'feega/edit-ab12', base: 'main', pr: null }, warning: null, busy: null, error: null };

const ACTIVE: SessionView = { state: SessionState.Active, label: 'On Feega session', branch: 'main', changes: 3, files: 2, dirty: [], canApply: true, canDiscard: true };

const confirmed = async () => {
  await vi.waitFor(() => expect(q('edit-confirm')).not.toBeNull());
  q('edit-confirm-yes')!.click();
  flushSync();
};

const q = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);

async function show(view: EditView, session: SessionView | null = ACTIVE, ask: { id: number; confirm: EditConfirm } | null = null) {
  const calls = { choose: vi.fn(), end: vi.fn(), apply: vi.fn(), discard: vi.fn(), changes: vi.fn(), answer: vi.fn() };
  mounted = mount(EditDestinationMenu, { target: document.body, props: { view, session, ask, onanswer: calls.answer, onchoose: calls.choose, onend: calls.end, onapply: calls.apply, ondiscard: calls.discard, onchanges: calls.changes } });
  flushSync();
  ask || q('edit-destination-trigger')!.click();
  await vi.waitFor(() => expect(q('edit-destination-menu')).not.toBeNull());

  return calls;
}

const ROWS = ['edit-option', 'edit-end-pr', 'edit-end-merge', 'edit-end-discard', 'session-apply', 'session-discard'];
const disabledRows = () => ROWS.flatMap((id) => [...document.querySelectorAll<HTMLButtonElement>(`[data-testid="${id}"]`)]).map((b) => b.disabled);

describe('danger actions ask inline first', () => {
  it.each([
    ['edit-end-merge', 'Merge into main? This changes your branch.', EditEnding.Merge],
    ['edit-end-discard', 'Discard feega/edit-ab12? Its edits are deleted. Your branch is not touched.', EditEnding.Discard]
  ])('%s sends nothing until confirmed, and nothing when cancelled', async (id, question, ending) => {
    const calls = await show(IN_TREE);

    q(id)!.click();
    await vi.waitFor(() => expect(q('edit-confirm')).not.toBeNull());
    expect(q('edit-confirm')!.textContent).toContain(question);
    expect(calls.end).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(q('edit-confirm-cancel'));

    q('edit-confirm-cancel')!.click();
    flushSync();
    expect(q('edit-confirm')).toBeNull();
    expect(calls.end).not.toHaveBeenCalled();

    q(id)!.click();
    await confirmed();
    expect(calls.end).toHaveBeenCalledTimes(1);
    expect(calls.end).toHaveBeenCalledWith(ending);
  });

  it('asks before Discard all and names the count', async () => {
    const calls = await show(ON_BRANCH);

    q('session-discard')!.click();
    await vi.waitFor(() => expect(q('edit-confirm')).not.toBeNull());

    expect(q('edit-confirm')!.textContent).toContain("Discard 3 changes? This can't be undone.");
    expect(calls.discard).not.toHaveBeenCalled();
    await confirmed();
    expect(calls.discard).toHaveBeenCalledOnce();
  });

  it('cancels on Escape without closing the menu', async () => {
    const calls = await show(IN_TREE);
    q('edit-end-merge')!.click();
    await vi.waitFor(() => expect(q('edit-confirm')).not.toBeNull());

    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    flushSync();

    await vi.waitFor(() => expect(q('edit-confirm')).toBeNull());
    expect(q('edit-destination-menu')).not.toBeNull();
    expect(calls.end).not.toHaveBeenCalled();
  });
});

describe('when an agent asks for a danger action', () => {
  it('opens the menu by itself and says who wants what', async () => {
    await show(IN_TREE, ACTIVE, { id: 7, confirm: EditConfirm.Merge });

    await vi.waitFor(() => expect(q('edit-confirm')).not.toBeNull());
    expect(q('edit-confirm-by')?.textContent).toBe('Agent wants to merge the worktree into your branch.');
    expect(document.activeElement).toBe(q('edit-confirm-cancel'));
  });

  it('answers yes without running the action itself: the host does', async () => {
    const calls = await show(IN_TREE, ACTIVE, { id: 7, confirm: EditConfirm.Merge });
    await vi.waitFor(() => expect(q('edit-confirm')).not.toBeNull());

    q('edit-confirm-yes')!.click();
    flushSync();

    expect(calls.answer).toHaveBeenCalledWith(7, true);
    expect(calls.answer).toHaveBeenCalledTimes(1);
    expect(calls.end).not.toHaveBeenCalled();
  });

  it('answers no on Cancel, once', async () => {
    const calls = await show(ON_BRANCH, ACTIVE, { id: 8, confirm: EditConfirm.DiscardAll });
    await vi.waitFor(() => expect(q('edit-confirm')).not.toBeNull());

    q('edit-confirm-cancel')!.click();
    flushSync();

    await vi.waitFor(() => expect(calls.answer).toHaveBeenCalledWith(8, false));
    expect(calls.answer).toHaveBeenCalledTimes(1);
    expect(calls.discard).not.toHaveBeenCalled();
  });
});

describe('while an action runs', () => {
  it('shows a spinner on the clicked option and disables every row', async () => {
    await show({ ...ON_BRANCH, busy: { kind: EditBusy.ToWorktree, label: 'Creating worktree…' } });

    const row = document.querySelector(`[data-destination="${EditDestination.Worktree}"]`)!;
    expect(row.querySelector('[data-testid="edit-option-spinner"]')).not.toBeNull();
    expect(row.textContent).toContain('Creating worktree…');
    expect(q('edit-trigger-spinner')).not.toBeNull();
    expect(disabledRows().every(Boolean)).toBe(true);
  });

  it('sends one request when the option is clicked twice', async () => {
    const calls = await show(ON_BRANCH);
    const row = document.querySelector<HTMLButtonElement>(`[data-destination="${EditDestination.Worktree}"]`)!;

    row.click();
    row.click();
    flushSync();

    expect(calls.choose).toHaveBeenCalledOnce();
    expect(q('edit-trigger-spinner')).not.toBeNull();
  });

  it('labels the ending that runs', async () => {
    await show({ ...IN_TREE, busy: { kind: EditBusy.Merge, label: 'Merging…' } });

    expect(q('edit-end-merge')!.textContent).toContain('Merging…');
    expect((q('edit-end-pr') as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows a failure inline in the menu', async () => {
    await show({ ...ON_BRANCH, error: 'Could not create the worktree: disk full' });

    expect(q('edit-error')?.textContent).toBe('Could not create the worktree: disk full');
  });
});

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
    await confirmed();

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
      await confirmed();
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

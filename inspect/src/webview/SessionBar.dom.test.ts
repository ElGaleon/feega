import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionState, type SessionView } from '../host/git-session/view';
import { EditDestination, EditEnding, type EditView } from '../host/edit-destination/destination';
import SessionBar from './SessionBar.svelte';

let mounted: ReturnType<typeof mount> | null = null;

afterEach(() => {
  mounted && unmount(mounted);
  mounted = null;
  document.body.innerHTML = '';
});

const ACTIVE: SessionView = { state: SessionState.Active, label: 'On Feega session', branch: 'main', changes: 3, files: 2, dirty: [], canApply: true, canDiscard: true };

function show(view: SessionView | null, destination: EditView | null = null) {
  const calls = { apply: vi.fn(), discard: vi.fn(), changes: vi.fn(), choose: vi.fn(), end: vi.fn() };
  mounted = mount(SessionBar, { target: document.body, props: { view, destination, onapply: calls.apply, ondiscard: calls.discard, onchanges: calls.changes, onchoose: calls.choose, onend: calls.end } });
  flushSync();

  return calls;
}

const text = (id: string) => document.querySelector(`[data-testid="${id}"]`)?.textContent?.trim();
const button = (id: string) => document.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`)!;

describe('the session bar', () => {
  it('shows the branch, the counts and the state', () => {
    show(ACTIVE);

    expect(text('session-branch')).toBe('main');
    expect(text('session-count')).toBe('3 changes · 2 files');
    expect(text('session-state')).toBe('On Feega session');
  });

  it('says Applied once applied', () => {
    show({ ...ACTIVE, state: SessionState.Applied, label: 'Applied', canApply: false, canDiscard: false });

    expect(text('session-state')).toBe('Applied');
    expect(button('session-apply').disabled).toBe(true);
  });

  it('sends Apply, Discard all and Changes', () => {
    const calls = show(ACTIVE);

    button('session-apply').click();
    button('session-discard').click();
    button('session-changes').click();

    expect(calls.apply).toHaveBeenCalledOnce();
    expect(calls.discard).toHaveBeenCalledOnce();
    expect(calls.changes).toHaveBeenCalledOnce();
  });

  it('uses the singular for one change in one file', () => {
    show({ ...ACTIVE, changes: 1, files: 1 });

    expect(text('session-count')).toBe('1 change · 1 file');
  });

  it('warns about files that hold the work of the user', () => {
    show({ ...ACTIVE, dirty: ['src/a.svelte'] });

    expect(text('session-dirty')).toBe('1 file with your own changes');
  });

  it('offers only Changes outside a git repository', () => {
    show({ state: SessionState.Off, label: 'No git', branch: null, changes: 0, files: 0, dirty: [], canApply: false, canDiscard: false });

    expect(document.querySelector('[data-testid="session-apply"]')).toBeNull();
    expect(button('session-changes')).toBeTruthy();
    expect(text('session-state')).toBe('No git');
  });

  it('renders nothing before the host answers', () => {
    show(null);

    expect(document.querySelector('[data-testid="session-bar"]')).toBeNull();
  });

  describe('where edits go', () => {
    const OPTIONS = [
      { destination: EditDestination.CurrentBranch, label: 'Current branch', reason: null },
      { destination: EditDestination.Worktree, label: 'Separate worktree', reason: null }
    ];
    const ON_BRANCH: EditView = { choice: EditDestination.CurrentBranch, where: 'main', options: OPTIONS, tree: null, warning: null };
    const IN_TREE: EditView = { choice: EditDestination.Worktree, where: 'worktree feega/edit-ab12', options: OPTIONS, tree: { branch: 'feega/edit-ab12', base: 'main', pr: null }, warning: null };
    const select = () => document.querySelector<HTMLSelectElement>('[data-testid="edit-destination"]')!;

    it('shows the branch the edits go to and no endings', () => {
      show(ACTIVE, ON_BRANCH);

      expect(text('edit-where')).toBe('main');
      expect(select().value).toBe(EditDestination.CurrentBranch);
      expect(document.querySelector('[data-testid="edit-finish"]')).toBeNull();
    });

    it('shows the worktree branch and offers Merge, Open pull request and Discard worktree in one Finish menu', () => {
      const calls = show(ACTIVE, IN_TREE);

      expect(text('edit-where')).toBe('worktree feega/edit-ab12');
      const finish = document.querySelector<HTMLSelectElement>('[data-testid="edit-finish"]')!;
      for (const ending of [EditEnding.Merge, EditEnding.PullRequest, EditEnding.Discard]) {
        finish.value = ending;
        finish.dispatchEvent(new Event('change', { bubbles: true }));
      }

      expect(calls.end.mock.calls).toEqual([[EditEnding.Merge], [EditEnding.PullRequest], [EditEnding.Discard]]);
    });

    it('keeps the endings of a pending worktree while edits go to the current branch', () => {
      show(ACTIVE, { ...IN_TREE, choice: EditDestination.CurrentBranch, where: 'main' });

      expect(text('edit-where')).toBe('main');
      expect(document.querySelector('[data-testid="edit-finish"]')?.textContent).toContain('Finish');
    });

    it('links to the pull request once opened', () => {
      show(ACTIVE, { ...IN_TREE, tree: { branch: 'feega/edit-ab12', base: 'main', pr: 'https://github.com/o/r/pull/3' } });

      expect(document.querySelector('[data-testid="edit-finish"]')?.textContent).not.toContain('Open pull request');
      expect(document.querySelector<HTMLAnchorElement>('[data-testid="edit-pr-link"]')?.href).toBe('https://github.com/o/r/pull/3');
    });

    it('asks the host to switch when the selection changes', () => {
      const calls = show(ACTIVE, ON_BRANCH);

      select().value = EditDestination.Worktree;
      select().dispatchEvent(new Event('change', { bubbles: true }));

      expect(calls.choose).toHaveBeenCalledWith(EditDestination.Worktree);
      expect(select().value).toBe(EditDestination.CurrentBranch);
    });

    it('disables the worktree option with the reason when it is not possible', () => {
      show(ACTIVE, { ...ON_BRANCH, options: [OPTIONS[0], { ...OPTIONS[1], reason: 'This folder is not a git repository.' }] });

      const option = select().querySelector<HTMLOptionElement>(`option[value="${EditDestination.Worktree}"]`)!;
      expect(option.disabled).toBe(true);
      expect(option.textContent).toContain('not a git repository');
    });

    it('warns that uncommitted changes are not in the worktree', () => {
      show(ACTIVE, { ...IN_TREE, warning: 'Your uncommitted changes are not in the worktree: it starts from the last commit.' });

      expect(text('edit-warning')).toContain('not in the worktree');
    });
  });
});

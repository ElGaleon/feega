export enum EditDestination {
  CurrentBranch = 'current-branch',
  Worktree = 'worktree'
}

export enum EditEnding {
  Merge = 'merge',
  PullRequest = 'pull-request',
  Discard = 'discard'
}

export const DEFAULT_DESTINATION = EditDestination.CurrentBranch;

export const EDIT_DESTINATIONS: Record<EditDestination, { label: string; description: string }> = {
  [EditDestination.CurrentBranch]: { label: 'Current branch', description: 'Edits are written straight into your checkout.' },
  [EditDestination.Worktree]: { label: 'Separate worktree', description: 'Edits go to a copy on its own branch. Merge it or open a pull request when done.' }
};

export enum EditBusy {
  ToWorktree = 'to-worktree',
  ToBranch = 'to-branch',
  Merge = 'merge',
  PullRequest = 'pull-request',
  DiscardTree = 'discard-tree'
}

export const BUSY_LABEL: Record<EditBusy, string> = {
  [EditBusy.ToWorktree]: 'Creating worktree…',
  [EditBusy.ToBranch]: 'Switching…',
  [EditBusy.Merge]: 'Merging…',
  [EditBusy.PullRequest]: 'Opening pull request…',
  [EditBusy.DiscardTree]: 'Discarding worktree…'
};

export const BUSY_OF_ENDING: Record<EditEnding, EditBusy> = {
  [EditEnding.Merge]: EditBusy.Merge,
  [EditEnding.PullRequest]: EditBusy.PullRequest,
  [EditEnding.Discard]: EditBusy.DiscardTree
};

export enum EditConfirm {
  DiscardAll = 'discard-all',
  Merge = 'merge',
  DiscardTree = 'discard-tree',
  PullRequest = 'pull-request'
}

export enum EditOutcome {
  Done = 'done',
  Cancelled = 'cancelled',
  Busy = 'busy',
  Failed = 'failed'
}

export type EditReply = { outcome: EditOutcome; text: string };

export type ConfirmFacts = { changes: number; into: string; branch: string };

export const CONFIRMS: Record<EditConfirm, { ask: (facts: ConfirmFacts) => string; agent: string; yes: string; danger: boolean }> = {
  [EditConfirm.DiscardAll]: { ask: ({ changes }) => `Discard ${changes} change${changes === 1 ? '' : 's'}? This can't be undone.`, agent: 'discard all changes of this session', yes: 'Discard', danger: true },
  [EditConfirm.Merge]: { ask: ({ into }) => `Merge into ${into}? This changes your branch.`, agent: 'merge the worktree into your branch', yes: 'Merge', danger: true },
  [EditConfirm.DiscardTree]: { ask: ({ branch }) => `Discard ${branch}? Its edits are deleted. Your branch is not touched.`, agent: 'discard the worktree and its edits', yes: 'Discard', danger: true },
  [EditConfirm.PullRequest]: { ask: ({ branch, into }) => `Push ${branch} to origin and open a pull request into ${into}?`, agent: 'push the worktree and open a pull request', yes: 'Open pull request', danger: false }
};

export const CONFIRM_OF_ENDING: Record<EditEnding, EditConfirm> = {
  [EditEnding.Merge]: EditConfirm.Merge,
  [EditEnding.PullRequest]: EditConfirm.PullRequest,
  [EditEnding.Discard]: EditConfirm.DiscardTree
};

export type EditOption = { destination: EditDestination; label: string; description: string; reason: string | null };

export type EditTreeView = { branch: string; base: string; pr: string | null };

export type EditView = { choice: EditDestination; where: string; options: EditOption[]; tree: EditTreeView | null; warning: string | null; busy: { kind: EditBusy; label: string } | null; error: string | null };

export const isDestination = (value: unknown): value is EditDestination => Object.values(EditDestination).includes(value as EditDestination);

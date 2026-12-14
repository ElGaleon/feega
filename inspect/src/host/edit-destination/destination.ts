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

export const EDIT_DESTINATIONS: Record<EditDestination, { label: string }> = {
  [EditDestination.CurrentBranch]: { label: 'Current branch' },
  [EditDestination.Worktree]: { label: 'Separate worktree' }
};

export type EditOption = { destination: EditDestination; label: string; reason: string | null };

export type EditTreeView = { branch: string; base: string; pr: string | null };

export type EditView = { choice: EditDestination; where: string; options: EditOption[]; tree: EditTreeView | null; warning: string | null };

export const isDestination = (value: unknown): value is EditDestination => Object.values(EditDestination).includes(value as EditDestination);

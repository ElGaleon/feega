export enum ChangeAction {
  Review = 'review',
  Open = 'open',
  Diff = 'diff',
  Revert = 'revert'
}

export const ACTION_LABEL: Record<ChangeAction, string> = {
  [ChangeAction.Review]: 'Ask agent to review',
  [ChangeAction.Open]: 'Open',
  [ChangeAction.Diff]: 'Diff',
  [ChangeAction.Revert]: 'Revert'
};

const REVIEW_AGAIN = 'Review again';

export type ChangeRoles = { primary: ChangeAction; primaryLabel: string; secondary: ChangeAction[]; tertiary: ChangeAction };

export const rolesOf = ({ reviewed }: { reviewed: boolean }): ChangeRoles => ({
  primary: ChangeAction.Review,
  primaryLabel: reviewed ? REVIEW_AGAIN : ACTION_LABEL[ChangeAction.Review],
  secondary: [ChangeAction.Open, ChangeAction.Diff],
  tertiary: ChangeAction.Revert
});

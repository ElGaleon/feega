import type { SessionView } from '../git-session/view';
import { CONFIRM_OF_ENDING, EditConfirm, EditDestination, EditEnding, EditOutcome, type EditReply, type EditView } from './destination';

export type EditState = {
  branch: string;
  destination: EditDestination;
  worktree: string | null;
  base: string | null;
  pullRequest: string | null;
  changes: number;
  files: number;
  sessionState: string | null;
  busy: string | null;
  error: string | null;
};

export type AgentEditDeps = {
  view: () => Promise<EditView>;
  session: () => Promise<SessionView | null>;
  choose: (destination: EditDestination) => Promise<EditReply>;
  end: (ending: EditEnding) => Promise<EditReply>;
  apply: () => Promise<EditReply>;
  discard: () => Promise<EditReply>;
  ask: (confirm: EditConfirm) => Promise<boolean>;
};

const CANCELLED: EditReply = { outcome: EditOutcome.Cancelled, text: 'The user declined.' };
const NO_TREE: EditReply = { outcome: EditOutcome.Failed, text: 'There is no edit worktree to finish.' };
const NOTHING: EditReply = { outcome: EditOutcome.Failed, text: 'There are no changes to discard.' };

export function agentEdit(deps: AgentEditDeps) {
  async function state(): Promise<EditState> {
    const [view, session] = await Promise.all([deps.view(), deps.session()]);

    return {
      branch: view.tree && view.choice === EditDestination.Worktree ? view.tree.branch : view.where,
      destination: view.choice,
      worktree: view.tree?.branch ?? null,
      base: view.tree?.base ?? null,
      pullRequest: view.tree?.pr ?? null,
      changes: session?.changes ?? 0,
      files: session?.files ?? 0,
      sessionState: session?.state ?? null,
      busy: view.busy?.label ?? null,
      error: view.error
    };
  }

  const confirmed = async (confirm: EditConfirm, work: () => Promise<EditReply>): Promise<EditReply> => ((await deps.ask(confirm)) ? work() : CANCELLED);

  const finishing = async (ending: EditEnding): Promise<EditReply> => ((await deps.view()).tree ? confirmed(CONFIRM_OF_ENDING[ending], () => deps.end(ending)) : NO_TREE);

  const discardingAll = async (): Promise<EditReply> => ((await deps.session())?.canDiscard ? confirmed(EditConfirm.DiscardAll, deps.discard) : NOTHING);

  return {
    state,
    choose: (destination: EditDestination) => deps.choose(destination),
    apply: () => deps.apply(),
    discardAll: discardingAll,
    pullRequest: () => finishing(EditEnding.PullRequest),
    merge: () => finishing(EditEnding.Merge),
    discardWorktree: () => finishing(EditEnding.Discard)
  };
}

export type AgentEdit = ReturnType<typeof agentEdit>;

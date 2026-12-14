import { describe, expect, it } from 'vitest';
import { SessionState, type SessionView } from '../git-session/view';
import { agentEdit } from './agent-edit';
import { EditConfirm, EditDestination, EditEnding, EditOutcome, type EditReply, type EditView } from './destination';

const DONE: EditReply = { outcome: EditOutcome.Done, text: 'Done.' };
const VIEW: EditView = { choice: EditDestination.Worktree, where: 'worktree feega/edit-ab12', options: [], tree: { branch: 'feega/edit-ab12', base: 'main', pr: null }, warning: null, busy: null, error: null };
const SESSION: SessionView = { state: SessionState.Active, label: 'On Feega session', branch: 'feega/edit-ab12', changes: 3, files: 2, dirty: [], canApply: true, canDiscard: true };

function rig(answer: boolean) {
  const calls: string[] = [];
  const asked: EditConfirm[] = [];
  const agent = agentEdit({
    view: async () => VIEW,
    session: async () => SESSION,
    choose: async (destination) => (calls.push(`choose ${destination}`), DONE),
    end: async (ending) => (calls.push(`end ${ending}`), DONE),
    apply: async () => (calls.push('apply'), DONE),
    discard: async () => (calls.push('discard'), DONE),
    ask: async (confirm) => (asked.push(confirm), answer)
  });

  return { agent, calls, asked };
}

describe('what an agent can do with the edit destination', () => {
  it('reads the branch, destination, worktree, pending work and pull request', async () => {
    const { agent } = rig(true);

    expect(await agent.state()).toEqual({ branch: 'feega/edit-ab12', destination: EditDestination.Worktree, worktree: 'feega/edit-ab12', base: 'main', pullRequest: null, changes: 3, files: 2, sessionState: SessionState.Active, busy: null, error: null });
  });

  it('sets the destination and applies through the same controller, without asking', async () => {
    const { agent, calls, asked } = rig(true);

    await agent.choose(EditDestination.CurrentBranch);
    await agent.apply();

    expect(calls).toEqual([`choose ${EditDestination.CurrentBranch}`, 'apply']);
    expect(asked).toEqual([]);
  });

  it.each([
    ['discardAll', EditConfirm.DiscardAll, 'discard'],
    ['merge', EditConfirm.Merge, `end ${EditEnding.Merge}`],
    ['discardWorktree', EditConfirm.DiscardTree, `end ${EditEnding.Discard}`],
    ['pullRequest', EditConfirm.PullRequest, `end ${EditEnding.PullRequest}`]
  ] as const)('%s waits for the user and runs once approved', async (name, confirm, call) => {
    const { agent, calls, asked } = rig(true);

    const reply = await agent[name]();

    expect(asked).toEqual([confirm]);
    expect(calls).toEqual([call]);
    expect(reply.outcome).toBe(EditOutcome.Done);
  });

  it.each(['discardAll', 'merge', 'discardWorktree', 'pullRequest'] as const)('%s does nothing and says cancelled when the user declines', async (name) => {
    const { agent, calls } = rig(false);

    const reply = await agent[name]();

    expect(calls).toEqual([]);
    expect(reply.outcome).toBe(EditOutcome.Cancelled);
  });

  it('refuses to ask about finishing a worktree that does not exist, or discarding nothing', async () => {
    const calls: string[] = [];
    const agent = agentEdit({
      view: async () => ({ ...VIEW, tree: null }),
      session: async () => ({ ...SESSION, canDiscard: false }),
      choose: async () => DONE,
      end: async () => DONE,
      apply: async () => DONE,
      discard: async () => DONE,
      ask: async (confirm) => (calls.push(confirm), true)
    });

    expect((await agent.merge()).outcome).toBe(EditOutcome.Failed);
    expect((await agent.discardWorktree()).outcome).toBe(EditOutcome.Failed);
    expect((await agent.discardAll()).outcome).toBe(EditOutcome.Failed);
    expect(calls).toEqual([]);
  });
});

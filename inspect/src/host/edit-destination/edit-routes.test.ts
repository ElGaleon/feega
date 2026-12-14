import { describe, expect, it } from 'vitest';
import type { AgentEdit } from './agent-edit';
import { EditDestination, EditOutcome } from './destination';
import { editRoutes } from './edit-routes';

const DONE = { outcome: EditOutcome.Done, text: 'ok' };

function rig() {
  const calls: string[] = [];
  const agent = {
    state: async () => ({ branch: 'main' }),
    choose: async (d: EditDestination) => (calls.push(`choose ${d}`), DONE),
    apply: async () => (calls.push('apply'), DONE),
    discardAll: async () => (calls.push('discardAll'), DONE),
    pullRequest: async () => (calls.push('pr'), DONE),
    merge: async () => (calls.push('merge'), DONE),
    discardWorktree: async () => (calls.push('discardWorktree'), DONE)
  } as unknown as AgentEdit;

  return { routes: editRoutes(agent), calls };
}

const NONE = new URLSearchParams();

describe('the edit routes of the local bridge', () => {
  it.each([
    ['/edit/apply', 'apply'],
    ['/edit/discard', 'discardAll'],
    ['/edit/pr', 'pr'],
    ['/edit/merge', 'merge'],
    ['/edit/discard-worktree', 'discardWorktree']
  ])('%s reaches the agent edit handler', async (path, call) => {
    const { routes, calls } = rig();

    await routes[path](NONE, null);

    expect(calls).toEqual([call]);
  });

  it('sets the destination only to a known one', async () => {
    const { routes, calls } = rig();

    expect(await routes['/edit/destination'](NONE, { destination: 'moon' })).toMatchObject({ outcome: EditOutcome.Failed });
    await routes['/edit/destination'](NONE, { destination: EditDestination.Worktree });

    expect(calls).toEqual([`choose ${EditDestination.Worktree}`]);
  });

  it('reads the state', async () => {
    expect(await rig().routes['/edit/state'](NONE, null)).toEqual({ branch: 'main' });
  });
});

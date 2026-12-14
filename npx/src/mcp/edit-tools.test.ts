import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { editTools } from './edit-tools';

type Call = { path: string; project?: string; body?: unknown };

function rig(answer: Record<string, unknown>) {
  const calls: Call[] = [];
  const tools = editTools(async (path, project, body) => (calls.push({ path, project, body }), answer));

  return { tools, calls };
}

const NAMES = ['feega_edit_discard_worktree', 'feega_edit_merge', 'feega_edit_open_pr', 'feega_edit_set_destination', 'feega_edit_state', 'feega_session_apply', 'feega_session_discard'];

describe('the edit destination tools', () => {
  it('declares the seven tools of the branch menu', () => {
    expect(Object.keys(editTools(async () => ({}))).sort()).toEqual(NAMES);
  });

  it('reads the state from the editor of the project', async () => {
    const { tools, calls } = rig({ branch: 'main' });

    expect(await tools.feega_edit_state.run({ project: '/work/app' })).toEqual({ branch: 'main' });
    expect(calls).toEqual([{ path: '/edit/state', project: '/work/app', body: undefined }]);
  });

  it('sets the destination, and the schema accepts only the two destinations', async () => {
    const { tools, calls } = rig({ outcome: 'done', text: 'Done.' });
    const schema = z.object(tools.feega_edit_set_destination.input);

    await tools.feega_edit_set_destination.run({ destination: 'worktree' });

    expect(calls[0]).toEqual({ path: '/edit/destination', project: undefined, body: { destination: 'worktree' } });
    expect(schema.safeParse({ destination: 'worktree' }).success).toBe(true);
    expect(schema.safeParse({ destination: 'moon' }).success).toBe(false);
  });

  it.each([
    ['feega_session_apply', '/edit/apply'],
    ['feega_session_discard', '/edit/discard'],
    ['feega_edit_open_pr', '/edit/pr'],
    ['feega_edit_merge', '/edit/merge'],
    ['feega_edit_discard_worktree', '/edit/discard-worktree']
  ])('%s posts to %s and returns a cancelled outcome as an answer, not an error', async (name, path) => {
    const { tools, calls } = rig({ outcome: 'cancelled', text: 'The user declined.' });

    expect(await tools[name].run({})).toEqual({ outcome: 'cancelled', text: 'The user declined.' });
    expect(calls[0].path).toBe(path);
  });

  it.each(['failed', 'busy'])('throws the reason when the outcome is %s', async (outcome) => {
    const { tools } = rig({ outcome, text: 'Merge conflict in a.css.' });

    await expect(tools.feega_edit_merge.run({})).rejects.toThrow('Merge conflict in a.css.');
  });

  it('says in every danger tool that the user confirms in the menu', () => {
    const tools = editTools(async () => ({}));

    for (const name of ['feega_session_discard', 'feega_edit_open_pr', 'feega_edit_merge', 'feega_edit_discard_worktree']) {
      expect(tools[name].description).toContain('must confirm there');
    }
  });
});

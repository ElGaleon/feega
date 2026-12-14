import { z } from 'zod';
import { EditDestination, EditOutcome } from '../../../inspect/src/host/edit-destination/destination';
import type { Tool } from './tools';

type Ask = (path: string, project?: string, body?: unknown) => Promise<Record<string, unknown>>;

type Input = { project?: string };

const PROJECT = z.string().optional().describe('Project folder of the Feega editor to ask; defaults to the editor of the current folder');
const CONFIRMS = 'The user is asked in the Feega branch menu ("Agent wants to ...") and must confirm there; the call waits up to five minutes and returns outcome cancelled if they decline or do not answer.';

const read = (ask: Ask, path: string) => async ({ project }: Input) => ask(path, project);

const act = (ask: Ask, path: string, body?: (input: never) => unknown) => async (input: Input) => {
  const reply = await ask(path, input.project, body?.(input as never));
  if (reply.outcome === EditOutcome.Failed || reply.outcome === EditOutcome.Busy) {
    throw new Error(String(reply.text));
  }

  return reply;
};

export function editTools(ask: Ask): Record<string, Tool> {
  return {
    feega_edit_state: {
      description: 'Where the user\'s hand edits go in the running Feega editor, like the branch menu in the top bar: the branch, the destination (current-branch or worktree), the worktree branch and its base, the pull request URL once opened, pending changes and files of the session, the session state, an action in progress and the last error. Needs Feega open in this project.',
      input: { project: PROJECT },
      run: read(ask, '/edit/state')
    },
    feega_edit_set_destination: {
      description: 'Choose where the user\'s hand edits go from now on: current-branch (their checkout) or worktree (a separate git worktree on a new feega/edit-<id> branch; the preview restarts from it). Moves nothing already edited. Same as the radio choice in the branch menu; fails when it is already switching, the folder is not git, or HEAD is detached.',
      input: { destination: z.nativeEnum(EditDestination).describe('current-branch or worktree'), project: PROJECT },
      run: act(ask, '/edit/destination', ({ destination }: { destination: EditDestination }) => ({ destination }))
    },
    feega_session_apply: {
      description: 'Apply the Feega session: commit the session\'s changes onto the user\'s branch as one commit, like Apply in the branch menu. Fails when there is nothing to apply or files changed since.',
      input: { project: PROJECT },
      run: act(ask, '/edit/apply')
    },
    feega_session_discard: {
      description: `Discard every change of the Feega session and restore the files to how they were, like Discard all in the branch menu. ${CONFIRMS}`,
      input: { project: PROJECT },
      run: act(ask, '/edit/discard')
    },
    feega_edit_open_pr: {
      description: `Push the edit worktree branch to origin and open a pull request into its base, like Open pull request in the branch menu. Needs the GitHub CLI signed in and an origin; the worktree stays. Only with destination worktree. ${CONFIRMS}`,
      input: { project: PROJECT },
      run: act(ask, '/edit/pr')
    },
    feega_edit_merge: {
      description: `Merge the edit worktree into the branch it started from, then remove the worktree, like Merge in the branch menu. On a conflict nothing changes and the reason is returned. ${CONFIRMS}`,
      input: { project: PROJECT },
      run: act(ask, '/edit/merge')
    },
    feega_edit_discard_worktree: {
      description: `Delete the edit worktree and its branch with every edit in it; the user's branch is not touched. Like Discard worktree in the branch menu. ${CONFIRMS}`,
      input: { project: PROJECT },
      run: act(ask, '/edit/discard-worktree')
    }
  };
}

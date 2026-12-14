import { EditDestination, EditOutcome, isDestination, type EditReply } from './destination';
import type { AgentEdit } from './agent-edit';

type Route = (query: URLSearchParams, body: unknown) => Promise<unknown>;

const BAD_DESTINATION: EditReply = { outcome: EditOutcome.Failed, text: `Send destination: ${Object.values(EditDestination).join(' or ')}.` };

const destinationOf = (body: unknown) => (body as Record<string, unknown> | null)?.destination;

export const editRoutes = (agent: AgentEdit): Record<string, Route> => ({
  '/edit/state': () => agent.state(),
  '/edit/destination': async (_query, body) => {
    const next = destinationOf(body);

    return isDestination(next) ? agent.choose(next) : BAD_DESTINATION;
  },
  '/edit/apply': () => agent.apply(),
  '/edit/discard': () => agent.discardAll(),
  '/edit/pr': () => agent.pullRequest(),
  '/edit/merge': () => agent.merge(),
  '/edit/discard-worktree': () => agent.discardWorktree()
});

import { describe, expect, it } from 'vitest';
import { POLL_MS, teamTools } from './team-tools';

const TEN_MINUTES_MS = 10 * 60 * 1000;

type Call = { path: string; body?: unknown };

function rig(answers: Record<string, unknown[]>, chat: string | null = 'chat-1') {
  const calls: Call[] = [];
  const queue = Object.fromEntries(Object.entries(answers).map(([path, list]) => [path, [...list]]));
  const tools = teamTools(async (path, _project, body) => {
    calls.push({ path, body });

    return queue[path.split('?')[0]].shift() as Record<string, unknown>;
  }, chat ?? undefined);

  return { calls, tools };
}

describe('feega_team', () => {
  it('lists the agents of the project', async () => {
    const team = [{ slug: 'copy-editor', name: 'Copy Editor', role: 'Tightens words', provider: 'claude' }];
    const { tools } = rig({ '/team': [{ team }] });

    expect(await tools.feega_team.run({})).toEqual({ team });
  });
});

describe('waiting for a slow teammate', () => {
  it('asks the host to hold each poll, so the reply arrives instead of a give-up', async () => {
    let settlesAt = 0;
    const polls: string[] = [];
    const tools = teamTools(async (path) => {
      if (path === '/team/message') {
        settlesAt = Date.now() + 300;

        return { ok: true, handle: 'h1' };
      }
      polls.push(path);
      const held = Number(new URL(`http://x${path}`).searchParams.get('waitMs')) || 0;
      if (held === 0) {
        return { pending: true };
      }
      await new Promise((resolve) => setTimeout(resolve, Math.max(settlesAt - Date.now(), 0)));

      return { reply: 'Shorter.' };
    }, 'chat-1');

    expect(await tools.feega_message_agent.run({ to: 'copy-editor', message: 'hi', wait: true })).toEqual({ reply: 'Shorter.' });
    expect(polls[0]).toContain('waitMs=');
  });

  it('keeps polling for about ten minutes before giving up', async () => {
    let rounds = 0;
    const tools = teamTools(async (path) => (path === '/team/message' ? { ok: true, handle: 'h1' } : (rounds++, { pending: true })), 'chat-1');

    await expect(tools.feega_message_agent.run({ to: 'copy-editor', message: 'hi', wait: true })).rejects.toThrow('still working');
    expect(rounds * POLL_MS).toBeGreaterThanOrEqual(TEN_MINUTES_MS);
  });
});

describe('feega_message_agent', () => {
  it('returns the reply of the teammate when asked to wait', async () => {
    const { tools, calls } = rig({ '/team/message': [{ ok: true, handle: 'h1' }], '/team/reply': [{ pending: true }, { pending: true }, { reply: 'Shorter.' }] });

    const result = await tools.feega_message_agent.run({ to: 'copy-editor', message: 'Tighten the hero', wait: true });

    expect(result).toEqual({ reply: 'Shorter.' });
    expect(calls[0]).toEqual({ path: '/team/message', body: { from: 'chat-1', to: 'copy-editor', text: 'Tighten the hero', wait: true } });
    expect(calls.slice(1).map((call) => call.path)).toEqual(['/team/reply?handle=h1', '/team/reply?handle=h1', '/team/reply?handle=h1']);
  });

  it('returns a handle without waiting and says the reply comes later', async () => {
    const { tools, calls } = rig({ '/team/message': [{ ok: true, handle: 'h2' }] });

    const result = (await tools.feega_message_agent.run({ to: 'copy-editor', message: 'Tighten the hero' })) as { handle: string; note: string };

    expect(result.handle).toBe('h2');
    expect(result.note).toContain('Reply from');
    expect(calls).toHaveLength(1);
    expect(calls[0].body).toMatchObject({ wait: false });
  });

  it('passes the refusal of the host to the agent as an error', async () => {
    const { tools } = rig({ '/team/message': [{ ok: false, error: 'You cannot message yourself.' }] });

    await expect(tools.feega_message_agent.run({ to: 'me', message: 'hi' })).rejects.toThrow('You cannot message yourself.');
  });

  it('passes the failure of the teammate to the agent as an error', async () => {
    const { tools } = rig({ '/team/message': [{ ok: true, handle: 'h1' }], '/team/reply': [{ error: 'The user stopped this conversation.' }] });

    await expect(tools.feega_message_agent.run({ to: 'copy-editor', message: 'hi', wait: true })).rejects.toThrow('stopped');
  });

  it('works only inside a Feega agent chat', async () => {
    const { tools, calls } = rig({}, null);

    await expect(tools.feega_message_agent.run({ to: 'copy-editor', message: 'hi' })).rejects.toThrow('inside a Feega agent chat');
    expect(calls).toEqual([]);
  });
});

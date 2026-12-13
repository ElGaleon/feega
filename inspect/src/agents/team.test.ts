import { describe, expect, it } from 'vitest';
import { DEFAULT_AGENTS, rolePrompt } from './agent-def';
import { Refusal, TEAM_LIMITS, vet, type Run } from './team';

const polisher = DEFAULT_AGENTS.find((agent) => agent.slug === 'ui-polisher')!;
const run = (messages = 0): Run => ({ messages, stopped: false });

describe('the team in the role prompt', () => {
  it('lists every other agent with name, slug, role and provider', () => {
    const prompt = rolePrompt(polisher, DEFAULT_AGENTS);

    expect(prompt).toContain('Your team');
    expect(prompt).toContain('Copy Editor (copy-editor, claude): Tightens the words on the page');
    expect(prompt).toContain('UX Reviewer (ux-reviewer, claude)');
  });

  it('leaves the agent itself out of the list', () => {
    expect(rolePrompt(polisher, DEFAULT_AGENTS)).not.toContain('(ui-polisher, claude)');
  });

  it('says how to reach a teammate', () => {
    expect(rolePrompt(polisher, DEFAULT_AGENTS)).toContain('feega_message_agent');
  });

  it('says nothing about a team when the agent works alone', () => {
    expect(rolePrompt(polisher, [polisher])).toBe(rolePrompt(polisher));
    expect(rolePrompt(polisher)).not.toContain('Your team');
  });
});

describe('who may message whom', () => {
  it('lets a first message through', () => {
    expect(vet({ chain: ['ui-polisher'], to: 'copy-editor', run: run(), blocked: false })).toBeNull();
  });

  it('refuses an agent messaging itself', () => {
    expect(vet({ chain: ['ui-polisher'], to: 'ui-polisher', run: run(), blocked: false })).toBe(Refusal.Self);
  });

  it('refuses a message back along the chain', () => {
    expect(vet({ chain: ['ui-polisher', 'copy-editor'], to: 'ui-polisher', run: run(), blocked: false })).toBe(Refusal.Cycle);
  });

  it('refuses a hop past the depth limit', () => {
    const chain = Array.from({ length: TEAM_LIMITS.maxDepth + 1 }, (_, at) => `agent-${at}`);

    expect(vet({ chain, to: 'someone-new', run: run(), blocked: false })).toBe(Refusal.Depth);
    expect(vet({ chain: chain.slice(1), to: 'someone-new', run: run(), blocked: false })).toBeNull();
  });

  it('refuses a message past the per-turn limit', () => {
    expect(vet({ chain: ['a'], to: 'b', run: run(TEAM_LIMITS.maxMessages - 1), blocked: false })).toBeNull();
    expect(vet({ chain: ['a'], to: 'b', run: run(TEAM_LIMITS.maxMessages), blocked: false })).toBe(Refusal.Budget);
  });

  it('refuses once the user stopped the chain', () => {
    expect(vet({ chain: ['a'], to: 'b', run: { ...run(), stopped: true }, blocked: false })).toBe(Refusal.Stopped);
  });

  it('refuses a wait that would block on itself', () => {
    expect(vet({ chain: ['a'], to: 'b', run: run(), blocked: true })).toBe(Refusal.Deadlock);
  });
});

vi.hoisted(() => {
  globalThis.WebSocket = class {
    close() {}
    send() {}
    addEventListener() {}
  } as never;
});

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AiState, ToHost } from '../messages';
import AiPanel from './AiPanel.svelte';
import { ai, chatState, type ChatState } from './ai-state.svelte';

let mounted: ReturnType<typeof mount> | null = null;

afterEach(() => {
  mounted && unmount(mounted);
  mounted = null;
  document.body.innerHTML = '';
  ai.agent = null;
  ai.agents = [];
  ai.chats = [];
  ai.listed = false;
  ai.items = [];
  ai.state = AiState.Idle;
});

const agent = (id: string, label: string, installed = true) => ({ id, label, installed, install: 'npm i -g x' }) as never;

const panel = (onconnect = vi.fn(), extra: { tohost?: ReturnType<typeof vi.fn>; store?: ChatState; slug?: string } = {}) => {
  const tohost = extra.tohost ?? vi.fn();
  mounted = mount(AiPanel, { target: document.body, props: { context: null, tohost, capture: async () => null, onconnect, store: extra.store, slug: extra.slug } });
  flushSync();

  return { onconnect, tohost };
};

const press = (el: Element) => {
  (el as HTMLElement).click();
  flushSync();
};

describe('Agents mode without an agent', () => {
  it('explains what to do instead of only saying Choose an agent', () => {
    panel();

    expect(document.querySelector('[data-testid="ai-no-agent"]')).not.toBeNull();
    expect(document.querySelector('[data-testid="ai-empty"]')).toBeNull();
  });

  it('offers to install or connect an agent when none is on the machine', () => {
    const { onconnect } = panel();

    (document.querySelector('[data-testid="ai-install-agent"]') as HTMLButtonElement).click();

    expect(onconnect).toHaveBeenCalledOnce();
  });

  it('starts the first detected agent instead of asking to choose', () => {
    Object.assign(ai, { listed: true, agents: [agent('gemini', 'Gemini'), agent('codex', 'Codex'), agent('claude', 'Claude Code', false)] });
    const { tohost } = panel();

    expect(tohost).toHaveBeenCalledWith(expect.objectContaining({ kind: ToHost.AiStart, agent: 'codex' }));
    expect(document.querySelector('[data-testid="ai-no-agent"]')).toBeNull();
    expect(document.querySelector('[data-testid="overlay-name"]')?.textContent).toBe('Codex');
  });

  it('starts the first detected agent for a role chat that has its own store', () => {
    Object.assign(ai, { listed: true, agents: [agent('codex', 'Codex'), agent('claude', 'Claude Code')] });
    const store = chatState();
    const { tohost } = panel(vi.fn(), { store, slug: 'ux-reviewer' });

    expect(document.querySelector('[data-testid="ai-no-agent"]')).toBeNull();
    expect(store.agent).toBe('claude');
    expect(tohost).toHaveBeenCalledWith(expect.objectContaining({ kind: ToHost.AiStart, agent: 'claude', slug: 'ux-reviewer' }));
  });

  it('selects the agent clicked in the menu while none is selected', () => {
    Object.assign(ai, { agents: [agent('claude', 'Claude Code'), agent('codex', 'Codex')] });
    const { tohost } = panel();

    press(document.querySelector('[data-testid="ai-pick-agent"]')!);
    const option = document.querySelector('[data-agent="codex"]');
    expect(option).not.toBeNull();
    press(option!);

    expect(tohost).toHaveBeenCalledWith(expect.objectContaining({ kind: ToHost.AiStart, agent: 'codex' }));
    expect(document.querySelector('[data-testid="ai-no-agent"]')).toBeNull();
    expect(document.querySelector('[data-testid="overlay-name"]')?.textContent).toBe('Codex');
  });
});

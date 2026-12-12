vi.hoisted(() => {
  globalThis.WebSocket = class {
    close() {}
    send() {}
    addEventListener() {}
  } as never;
});

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AiState } from '../messages';
import { ItemKind, PeerKind } from '../host/ai/transcript';
import AiPanel from './AiPanel.svelte';
import { ai } from './ai-state.svelte';

let mounted: ReturnType<typeof mount> | null = null;

afterEach(() => {
  mounted && unmount(mounted);
  mounted = null;
  document.body.innerHTML = '';
  ai.items = [];
  ai.state = AiState.Idle;
});

const panelWith = (peer: PeerKind, text: string) => {
  ai.items = [{ kind: ItemKind.Peer, from: { slug: 'ui-polisher', name: 'UI Polisher', provider: 'claude' }, peer, text }];
  mounted = mount(AiPanel, { target: document.body, props: { context: null, tohost: vi.fn(), capture: async () => null } });
  flushSync();

  return document.querySelector('[data-testid="ai-peer"]') as HTMLElement;
};

describe('a message from another agent', () => {
  it('shows who sent it, with their avatar, and what they said', () => {
    const bubble = panelWith(PeerKind.Message, 'Please tighten the hero copy');

    expect(bubble.textContent).toContain('From UI Polisher');
    expect(bubble.textContent).toContain('Please tighten the hero copy');
    expect(bubble.querySelector('[data-testid="agent-avatar"]')).not.toBeNull();
  });

  it('says reply when it answers a message of this agent', () => {
    const bubble = panelWith(PeerKind.Reply, 'Done, two lines shorter');

    expect(bubble.textContent).toContain('Reply from UI Polisher');
  });

  it('is not drawn as something the user typed', () => {
    panelWith(PeerKind.Message, 'hello');

    expect(document.querySelector('.user')).toBeNull();
  });
});

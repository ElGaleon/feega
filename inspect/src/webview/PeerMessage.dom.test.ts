import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { PeerKind } from '../host/ai/transcript';
import PeerMessage from './PeerMessage.svelte';

let mounted: ReturnType<typeof mount> | null = null;

afterEach(() => {
  mounted && unmount(mounted);
  mounted = null;
  document.body.innerHTML = '';
});

const panelWith = (peer: PeerKind, text: string) => {
  mounted = mount(PeerMessage, { target: document.body, props: { from: { slug: 'ui-polisher', name: 'UI Polisher', provider: 'claude' }, peer, text } });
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

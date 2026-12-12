import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChatDetail } from '../chat-detail';
import { DEFAULT_AGENTS } from '../agents/agent-def';
import AgentSettings from './AgentSettings.svelte';
import { chatDetail, chooseDetail, saveDetailWith } from './chat-detail.svelte';

let mounted: ReturnType<typeof mount> | null = null;

afterEach(() => {
  mounted && unmount(mounted);
  mounted = null;
  document.body.innerHTML = '';
  chatDetail.level = ChatDetail.Conversation;
  saveDetailWith(() => undefined);
});

describe('the Chat detail setting', () => {
  it('is saved through the editor settings when chosen in the agent settings card', () => {
    const save = vi.fn();
    saveDetailWith(save);
    mounted = mount(AgentSettings, { target: document.body, props: { def: DEFAULT_AGENTS[1], onsave: vi.fn(), onremove: vi.fn() } });
    flushSync();

    (document.querySelector('[data-testid="chat-detail-steps"]') as HTMLButtonElement).click();
    flushSync();

    expect(save).toHaveBeenCalledWith(ChatDetail.Steps);
    expect(chatDetail.level).toBe(ChatDetail.Steps);
    expect(document.querySelector('[data-testid="chat-detail-steps"]')?.getAttribute('aria-checked')).toBe('true');
  });

  it('keeps the level the editor settings hand back', () => {
    chooseDetail(ChatDetail.Full);

    expect(chatDetail.level).toBe(ChatDetail.Full);
  });
});

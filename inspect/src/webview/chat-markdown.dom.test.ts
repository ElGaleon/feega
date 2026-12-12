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
import { ItemKind } from '../host/ai/transcript';
import AiPanel from './AiPanel.svelte';
import { ai } from './ai-state.svelte';

let mounted: ReturnType<typeof mount> | null = null;

const say = (text: string) => {
  ai.agents = [{ id: 'claude', label: 'Claude Code', installed: true } as never];
  ai.agent = 'claude';
  ai.state = AiState.Ready;
  ai.items = [{ kind: ItemKind.Agent, text }];
  mounted = mount(AiPanel, { target: document.body, props: { context: null, tohost: vi.fn(), capture: async () => null } });
  flushSync();

  return document.querySelector('.agent') as HTMLElement;
};

afterEach(() => {
  mounted && unmount(mounted);
  mounted = null;
  document.body.innerHTML = '';
  ai.items = [];
  ai.agent = null;
  ai.agents = [];
  ai.state = AiState.Idle;
});

describe('an agent message', () => {
  it('has no provider logo beside it', () => {
    say('hello');

    expect(document.querySelector('.reply-mark')).toBeNull();
    expect(document.querySelector('.reply .glyph')).toBeNull();
  });

  it('shows a table as a real table, not raw pipes', () => {
    const message = say('| Persona | Goal |\n| --- | --- |\n| Ana | Buy |\n| Bo | Browse |\n| Cy | Compare |\n| Di | Leave |');

    expect(message.querySelector('table')).not.toBeNull();
    expect(message.querySelectorAll('tbody tr')).toHaveLength(4);
    expect(message.textContent).not.toContain('|');
  });

  it('shows code blocks and inline code', () => {
    const message = say('Run `npm i`\n\n```sh\nnpm test\n```');

    expect(message.querySelector('p code')?.textContent).toBe('npm i');
    expect(message.querySelector('pre code')?.textContent).toBe('npm test');
    expect(message.querySelector('[data-copy]')).not.toBeNull();
  });

  it('copies a code block from its button', () => {
    const writeText = vi.fn();
    Object.assign(navigator, { clipboard: { writeText } });
    const message = say('```\nnpm test\n```');

    (message.querySelector('[data-copy]') as HTMLButtonElement).click();

    expect(writeText).toHaveBeenCalledWith('npm test');
  });

  it('escapes raw html instead of running it', () => {
    const message = say('<img src=x onerror=alert(1)> and <script>bad()</script>');

    expect(message.querySelector('img')).toBeNull();
    expect(message.querySelector('script')).toBeNull();
    expect(message.textContent).toContain('<script>bad()</script>');
  });
});

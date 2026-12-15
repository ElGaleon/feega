vi.hoisted(() => {
  globalThis.WebSocket = class {
    close() {}
    send() {}
    addEventListener() {}
  } as never;
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChatDetail } from '../chat-detail';
import { AiState } from '../messages';
import { ItemKind, PeerKind } from '../host/ai/transcript';
import AiPanel from './AiPanel.svelte';
import { ai } from './ai-state.svelte';
import { chatDetail } from './chat-detail.svelte';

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

const MESSAGE_PX = 16;
const LEADING = 1.6;

const specified = (el: Element, prop: string) => getComputedStyle(el).getPropertyValue(prop).trim();

const varOf = (el: Element, name: string) => {
  let node: Element | null = el;

  while (node) {
    const value = getComputedStyle(node).getPropertyValue(name).trim();

    if (value) {
      return value;
    }

    node = node.parentElement;
  }

  return '';
};

const argsOf = (list: string) => {
  const out: string[] = [];
  let depth = 0;
  let start = 0;

  for (let i = 0; i < list.length; i++) {
    const char = list[i];

    if (char === '(') {
      depth++;
    } else if (char === ')') {
      depth--;
    } else if (char === ',' && depth === 0) {
      out.push(list.slice(start, i).trim());
      start = i + 1;
    }
  }

  out.push(list.slice(start).trim());

  return out;
};

const lengthOf = (raw: string, el: Element, emBase: number): number => {
  const text = raw.trim();

  if (!text) {
    return NaN;
  }

  if (text.endsWith('px')) {
    return parseFloat(text);
  }

  if (text.endsWith('em')) {
    return parseFloat(text) * emBase;
  }

  if (text.startsWith('var(')) {
    const match = text.match(/^var\((--[\w-]+)(?:,\s*(.+))?\)$/);

    if (!match) {
      return NaN;
    }

    return lengthOf(varOf(el, match[1]) || match[2] || '', el, emBase);
  }

  if (text.startsWith('max(') && text.endsWith(')')) {
    return Math.max(...argsOf(text.slice(4, -1)).map((part) => lengthOf(part, el, emBase)));
  }

  const unitless = parseFloat(text);

  return text === String(unitless) ? unitless : NaN;
};

const fontPx = (el: Element): number => {
  const own = specified(el, 'font-size');

  if (!own) {
    return el.parentElement ? fontPx(el.parentElement) : NaN;
  }

  const parent = el.parentElement ? fontPx(el.parentElement) : MESSAGE_PX;

  return lengthOf(own, el, Number.isNaN(parent) ? MESSAGE_PX : parent);
};

const pxOf = (el: Element, prop: string) => (prop === 'font-size' ? fontPx(el) : lengthOf(specified(el, prop), el, fontPx(el)));

const leadingOf = (el: Element) => {
  const raw = specified(el, 'line-height');
  const value = lengthOf(raw, el, fontPx(el));

  if (raw.endsWith('px') || raw.endsWith('em')) {
    return value / fontPx(el);
  }

  return value;
};

const styleOf = (name: string) => {
  const source = readFileSync(join(process.cwd(), 'inspect/src/webview', name), 'utf8');
  const css = source.slice(source.lastIndexOf('<style>') + '<style>'.length, source.lastIndexOf('</style>'));

  return css.replace(/:global\(([^)]*)\)/g, '$1');
};

const paint = () => {
  for (const name of ['PeerMessage.svelte', 'AiPanel.svelte']) {
    const style = document.createElement('style');
    style.dataset.chat = name;
    style.textContent = styleOf(name);
    document.head.appendChild(style);
  }
};

const openThread = () => {
  document.documentElement.style.setProperty('--ui-text-xs', '11px');
  document.documentElement.style.setProperty('--ui-text-sm', '12px');
  document.documentElement.style.setProperty('--ui-text-md', '13px');
  chatDetail.level = ChatDetail.Full;
  paint();
  ai.agents = [{ id: 'claude', label: 'Claude Code', installed: true } as never];
  ai.agent = 'claude';
  ai.state = AiState.Ready;
  ai.items = [
    { kind: ItemKind.User, text: 'Which page loses visitors?', context: null },
    { kind: ItemKind.Agent, text: 'I checked.\n\nFeega is closed.\n\n- tighter copy\n- `npx feega`\n\n# Next' },
    { kind: ItemKind.Peer, from: { slug: 'seo', name: 'SEO', provider: 'codex' }, peer: PeerKind.Message, text: 'I checked the landing page.' },
    { kind: ItemKind.Note, text: 'Switched to Codex' }
  ];
  mounted = mount(AiPanel, { target: document.body, props: { context: null, tohost: vi.fn(), capture: async () => null } });
  flushSync();
};

afterEach(() => {
  mounted && unmount(mounted);
  mounted = null;
  document.body.innerHTML = '';
  document.head.querySelectorAll('[data-chat]').forEach((style) => style.remove());
  document.documentElement.style.removeProperty('--vscode-editor-font-size');
  document.documentElement.style.removeProperty('--ui-text-xs');
  document.documentElement.style.removeProperty('--ui-text-sm');
  document.documentElement.style.removeProperty('--ui-text-md');
  ai.items = [];
  ai.agent = null;
  ai.agents = [];
  ai.state = AiState.Idle;
  chatDetail.level = ChatDetail.Conversation;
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

describe('chat message text', () => {
  it('keeps agent, user and peer text readable, with room between paragraphs and list items', () => {
    openThread();
    const agent = document.querySelector('.agent') as HTMLElement;
    const user = document.querySelector('.user') as HTMLElement;
    const peer = document.querySelector('.peer p') as HTMLElement;
    const font = pxOf(agent, 'font-size');

    expect(font).toBeGreaterThanOrEqual(MESSAGE_PX);
    expect(pxOf(user, 'font-size')).toBeGreaterThanOrEqual(MESSAGE_PX);
    expect(pxOf(peer, 'font-size')).toBeGreaterThanOrEqual(MESSAGE_PX);
    expect(leadingOf(agent)).toBeGreaterThanOrEqual(LEADING);
    expect(pxOf(agent.querySelector('p') as HTMLElement, 'margin-bottom')).toBeGreaterThanOrEqual(12);
    expect(pxOf(agent.querySelectorAll('li')[1], 'margin-top')).toBeGreaterThanOrEqual(6);
    expect(pxOf(agent.querySelector('h3') as HTMLElement, 'font-size')).toBeGreaterThanOrEqual(font);
    expect(pxOf(agent.querySelector('code') as HTMLElement, 'font-size')).toBeGreaterThanOrEqual(font * 0.9);
    expect(getComputedStyle(agent).overflowWrap).toBe('anywhere');
    expect(getComputedStyle(user).overflowWrap).toBe('anywhere');
  });

  it('stays readable when the editor font is tiny, and follows it when it is larger', () => {
    document.documentElement.style.setProperty('--vscode-editor-font-size', '10px');
    openThread();

    expect(pxOf(document.querySelector('.agent') as HTMLElement, 'font-size')).toBeGreaterThanOrEqual(MESSAGE_PX);

    mounted && unmount(mounted);
    mounted = null;
    document.body.innerHTML = '';
    document.documentElement.style.setProperty('--vscode-editor-font-size', '20px');
    openThread();

    expect(pxOf(document.querySelector('.agent') as HTMLElement, 'font-size')).toBeGreaterThanOrEqual(20);
  });

  it('leaves notes, the composer and peer labels at the panel size', () => {
    openThread();
    const message = pxOf(document.querySelector('.agent') as HTMLElement, 'font-size');

    const composer = specified(document.querySelector('textarea') as HTMLElement, 'font-size') || specified(document.querySelector('.ai') as HTMLElement, 'font-size');

    const note = document.querySelector('.note') as HTMLElement;

    expect(pxOf(note, 'font-size')).toBeLessThan(message);
    expect(pxOf(document.querySelector('.who') as HTMLElement, 'font-size')).toBeLessThan(14);
    expect(lengthOf(composer, document.querySelector('.ai') as HTMLElement, message)).toBeLessThan(message);
  });
});

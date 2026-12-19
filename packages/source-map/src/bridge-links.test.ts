import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { installBridge } from './bridge.js';

function card(mode: string) {
  const win = new JSDOM('<body><a href="/elsewhere" data-feega-src="Card.svelte:1:1"><div data-feega-src="Card.svelte:2:3"><h2 data-feega-src="Card.svelte:3:5">Ibiza</h2></div></a></body>', { url: 'http://localhost/' }).window;
  installBridge(win as unknown as Window);
  const parent = { postMessage: () => undefined };
  win.dispatchEvent(new win.MessageEvent('message', { data: { type: 'feega:mode', mode }, source: parent as unknown as Window }));

  return { win, title: win.document.querySelector('h2')! };
}

const clicked = (win: Window, element: Element) => {
  const click = new win.MouseEvent('click', { bubbles: true, cancelable: true });
  element.dispatchEvent(click);

  return click.defaultPrevented;
};

describe('a card that is one big link', () => {
  it('does not open the link when its text is clicked in design mode', () => {
    const { win, title } = card('design');

    expect(clicked(win as unknown as Window, title)).toBe(true);
  });

  it('opens the link in navigate mode', () => {
    const { win, title } = card('navigate');

    expect(clicked(win as unknown as Window, title)).toBe(false);
  });
});

describe('external links in navigate mode', () => {
  it('prevents navigation and notifies the parent', () => {
    const posted: unknown[] = [];
    const win = new JSDOM('<body><a href="https://example.com/docs">Docs</a></body>', { url: 'http://localhost/' }).window;
    installBridge(win as unknown as Window, { emit: (message: unknown) => posted.push(message) });
    const parent = { postMessage: () => undefined };
    win.dispatchEvent(new win.MessageEvent('message', { data: { type: 'feega:mode', mode: 'navigate' }, source: parent as unknown as Window }));

    const prevented = clicked(win as unknown as Window, win.document.querySelector('a')!);

    expect(prevented).toBe(true);
    expect(posted).toContainEqual({ type: 'feega:external-link', url: 'https://example.com/docs' });
  });

  it('allows same-origin links without posting external-link', () => {
    const posted: unknown[] = [];
    const win = new JSDOM('<body><a href="http://localhost/pricing">Pricing</a></body>', { url: 'http://localhost/' }).window;
    installBridge(win as unknown as Window, { emit: (message: unknown) => posted.push(message) });
    const parent = { postMessage: () => undefined };
    win.dispatchEvent(new win.MessageEvent('message', { data: { type: 'feega:mode', mode: 'navigate' }, source: parent as unknown as Window }));

    const prevented = clicked(win as unknown as Window, win.document.querySelector('a')!);

    expect(prevented).toBe(false);
    expect(posted.some((m) => (m as { type?: string }).type === 'feega:external-link')).toBe(false);
  });
});

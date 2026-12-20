import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { KEEP_TEXT_SCRIPT, KEEP_TEXT_TAG, withKeepText } from './keep-text';

const SETTLE_MS = 700;
const AFTER_LOAD_MS = 60000;
const PHONE = '<div data-breakpoint-id="phone"><h1 data-feega-src="index.astro:1:10">Hello phone</h1><p data-feega-src="index.astro:1:50">Body</p></div>';
const DESKTOP = '<div data-breakpoint-id="desktop"><h1 data-feega-src="index.astro:1:90">Hello desktop</h1><p data-feega-src="index.astro:1:130">Body</p></div>';
const DRAWN_PHONE = '<div data-breakpoint-id="phone"><h1>Sarah</h1><p>Body</p></div>';
const DRAWN_DESKTOP = '<div data-breakpoint-id="desktop"><h1>Sarah</h1><p>Body</p></div>';

const pageOf = (copies: string) => {
  const dom = new JSDOM(`<body><div id="container">${copies}</div></body>`, { runScripts: 'outside-only', pretendToBeVisual: true });
  dom.window.eval(KEEP_TEXT_SCRIPT);

  return dom;
};

const draw = (dom: JSDOM, html: string) => setTimeout(() => (dom.window.document.getElementById('container')!.innerHTML = html), 50);

const settle = () => new Promise((resolve) => setTimeout(resolve, SETTLE_MS));

const heading = (dom: JSDOM) => dom.window.document.querySelector('h1')!;

describe('keep source', () => {
  it('puts the edited text of the breakpoint the runtime draws back', async () => {
    const dom = pageOf(PHONE + DESKTOP);

    draw(dom, DRAWN_DESKTOP);
    await settle();

    expect(heading(dom).textContent).toBe('Hello desktop');
  });

  it('puts the source location back on what the runtime drew', async () => {
    const dom = pageOf(PHONE + DESKTOP);

    draw(dom, DRAWN_DESKTOP);
    await settle();

    expect(heading(dom).getAttribute('data-feega-src')).toBe('index.astro:1:90');
  });

  it('does it again when the viewport switches to another breakpoint', async () => {
    const dom = pageOf(PHONE + DESKTOP);
    draw(dom, DRAWN_DESKTOP);
    await settle();

    draw(dom, DRAWN_PHONE);
    await settle();

    expect([heading(dom).textContent, heading(dom).getAttribute('data-feega-src')]).toEqual(['Hello phone', 'index.astro:1:10']);
  });

  it('leaves the text the runtime changes after it drew the page', async () => {
    const dom = pageOf(PHONE + DESKTOP);
    draw(dom, DRAWN_DESKTOP);
    await settle();

    const now = Date.now();
    dom.window.Date.now = () => now + AFTER_LOAD_MS;
    heading(dom).textContent = 'Typed by the runtime';
    await settle();

    expect(heading(dom).textContent).toBe('Typed by the runtime');
  });

  it('leaves a breakpoint it has no copy of', async () => {
    const dom = pageOf(DESKTOP);

    draw(dom, DRAWN_PHONE);
    await settle();

    expect(heading(dom).textContent).toBe('Sarah');
  });

  it('adds the script to a page the runtime draws and to none other', () => {
    expect(withKeepText('<body><div id="container"><div data-breakpoint-id="a">a</div></div></body>')).toContain(KEEP_TEXT_TAG);
    expect(withKeepText('<body><p>a</p></body>')).toBe('<body><p>a</p></body>');
  });
});

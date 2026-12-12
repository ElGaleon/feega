import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { Kind } from '@feega/live-edit/design-kind';
import type { DesignEdit } from '@feega/live-edit/design-system';
import type { DesignItem, Palette } from '../messages';
import DesignPanel from './DesignPanel.svelte';

let mounted: ReturnType<typeof mount> | null = null;

afterEach(() => {
  mounted && unmount(mounted);
  mounted = null;
  document.body.innerHTML = '';
});

const use = { file: 'src/lib/Card.svelte', line: 18, col: 3, text: 'color: var(--brand)', part: '' };
const brand: DesignItem = { id: '--brand', kind: Kind.Colour, token: '--brand', value: '#ff6a1a', modes: { Light: '#ff6a1a', Dark: '#ff8a4a' }, count: 1, uses: [use] };
const note: DesignItem = { id: '--note', kind: Kind.Other, token: '--note', value: 'dashed', count: 0, uses: [] };
const heading: DesignItem = { id: 'h1', kind: Kind.TextStyle, value: '48px / 600', parts: { size: '48px', weight: '600' }, count: 1, uses: [{ ...use, part: 'size' }] };
const palette: Palette = { document: [], tokens: [], fonts: [], missing: [] };

function show(items: DesignItem[]) {
  const edits: DesignEdit[] = [];
  const opened: string[] = [];
  mounted = mount(DesignPanel, { target: document.body, props: { items, palette, theme: 'light', onedit: (edit: DesignEdit) => edits.push(edit), onopen: (at: string) => opened.push(at), onpreview: () => undefined, onsettle: () => undefined, onfigma: () => undefined } });
  flushSync();

  return { edits, opened };
}

const one = (testid: string) => document.querySelector(`[data-testid="${testid}"]`) as HTMLElement;
const card = (id: string) => document.querySelector(`[data-testid="design-card"][data-id="${id}"]`) as HTMLElement;

const click = (el: Element) => {
  (el as HTMLElement).click();
  flushSync();
};

describe('design system page', () => {
  it('has no bar of its own and no editor until a style is chosen', () => {
    show([brand]);

    expect(one('design-panel')).not.toBeNull();
    expect(document.querySelector('header')).toBeNull();
    expect(one('design-editor')).toBeNull();
  });

  it('opens the sidebar with the name, the light and dark values and the places', () => {
    show([brand]);

    click(card('--brand'));

    expect(one('design-editor-name').textContent).toBe('--brand');
    expect(document.querySelectorAll('[data-testid=design-mode-value]')).toHaveLength(2);
    expect(one('design-editor').textContent).toContain('src/lib/Card.svelte');
  });

  it('shows the chosen style as selected', () => {
    show([brand, note]);

    click(card('--brand'));

    expect(card('--brand').getAttribute('aria-pressed')).toBe('true');
    expect(card('--note').getAttribute('aria-pressed')).toBe('false');
  });

  it('sends the token save message when a value is committed', () => {
    const { edits } = show([note]);
    click(card('--note'));

    const input = document.querySelector('[data-testid=design-editor] input[data-field=value]') as HTMLInputElement;
    input.value = 'solid';
    input.dispatchEvent(new Event('change', { bubbles: true }));

    expect(edits).toEqual([{ id: '--note', mode: 'Light', value: 'solid' }]);
  });

  it('replaces a text style everywhere after confirming', () => {
    const { edits } = show([heading]);
    click(card('h1'));

    const size = document.querySelector('[data-testid=design-editor] input[data-field=size]') as HTMLInputElement;
    size.value = '40px';
    size.dispatchEvent(new Event('input', { bubbles: true }));
    click(one('design-apply'));
    click(one('design-confirm'));

    expect(edits).toEqual([{ id: 'h1', parts: { size: '40px' } }]);
  });

  it('closes on Escape and on the close button', () => {
    show([brand]);
    click(card('--brand'));

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    flushSync();
    expect(one('design-editor')).toBeNull();

    click(card('--brand'));
    click(one('design-close'));
    expect(one('design-editor')).toBeNull();
  });

  it('opens a place in the editor', () => {
    const { opened } = show([brand]);
    click(card('--brand'));

    click(document.querySelector('[data-testid=design-use] button')!);

    expect(opened).toEqual(['src/lib/Card.svelte:18:3']);
  });

  it('paints every swatch of a project-sized colour list', () => {
    const values = ['#ffffff', '#ff5100', '#00000000', 'rgb(255 81 0 / 0.08)', '#ffffff1a', '#fff'];
    const many = Array.from({ length: 78 }, (_, at): DesignItem => ({ id: `c${at}`, kind: Kind.Colour, token: at % 2 ? `--c${at}` : undefined, value: values[at % values.length], count: at, uses: [] }));
    show(many);

    const swatches = [...document.querySelectorAll('[data-testid=design-card] [data-testid=design-sample]')] as HTMLElement[];

    expect(swatches).toHaveLength(78);
    expect(swatches.every((swatch) => swatch.style.height === '72px')).toBe(true);
    expect(document.querySelectorAll('[data-testid=design-group]')).toHaveLength(2);
  });
});

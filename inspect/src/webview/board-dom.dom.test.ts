import { describe, expect, it } from 'vitest';
import { boardPage } from './board-page';
import { editText, mark, place, rawPick } from './board-dom';
import { BOARDS } from './boards-mock';

const board = BOARDS[0];

const docOf = (): Document => new DOMParser().parseFromString(boardPage(board), 'text/html');

describe('board dom', () => {
  it('ships no script, since the panel CSP blocks inline scripts in the board frame', () => {
    expect(boardPage(board)).not.toMatch(/<script/i);
  });

  it('places an item at a new box', () => {
    const doc = docOf();
    place(doc, 'cta-note', { x: 10, y: 20, w: 300, h: 120 });

    const el = doc.querySelector<HTMLElement>('[data-id="cta-note"]')!;
    expect([el.style.left, el.style.top, el.style.width, el.style.height]).toEqual(['10px', '20px', '300px', '120px']);
  });

  it('marks one element at a time', () => {
    const doc = docOf();
    mark(doc, doc.querySelector('[data-id="cta-note"] h2'));
    mark(doc, doc.querySelector('[data-id="sticky"] p'));

    expect([...doc.querySelectorAll('.sel')].map((el) => el.tagName)).toEqual(['P']);
    mark(doc, null);
    expect(doc.querySelectorAll('.sel')).toHaveLength(0);
  });

  it('reads the pick of an item from its data', () => {
    document.documentElement.innerHTML = docOf().documentElement.innerHTML;
    const pick = rawPick(document.querySelector('[data-id="cta-note"]')!);

    expect(pick).toMatchObject({ tag: 'div', name: 'Note', line: 24, component: 'Note', file: '.feega/boards/pricing-redesign/Board.tsx' });
  });

  it('edits text in place and reports when it ends', () => {
    const doc = docOf();
    const text = doc.querySelector<HTMLElement>('[data-id="cta-note"] p')!;
    let ended = 0;

    expect(editText(text, () => ended++)).toBe(true);
    expect(text.contentEditable).toBe('true');
    text.dispatchEvent(new Event('blur'));
    expect([text.hasAttribute('contenteditable'), ended]).toEqual([false, 1]);
    expect(editText(doc.querySelector<HTMLElement>('[data-id="cta-note"] .card')!, () => ended++)).toBe(false);
  });
});

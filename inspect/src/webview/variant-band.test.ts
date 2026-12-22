import { describe, expect, it } from 'vitest';
import type { VariantRow } from '../host/page-variants';
import { BAND_GAP, BESIDE_GAP, bandOf, besideOf } from './variant-band';

const variant = (id: string, routes: string[]): VariantRow => ({ id, name: `Variant ${id}`, routes, files: 0, url: `http://p/${id}/`, shared: false });

const pages = [
  { route: '/', target: '/' },
  { route: '/blog/[slug]', target: null },
  { route: '/about', target: '/about' }
];

const urlOf = (target: string, base: string) => `${base}${target.replace(/^\//, '')}`;

describe('the design variants band of the canvas', () => {
  it('is empty when no page has a variant', () => {
    expect(bandOf(pages, [], 'http://base/', urlOf, { x: 0, y: 0 }).cards).toEqual([]);
  });

  it('puts the base first and its variants beside it, each with its own address', () => {
    const { cards } = bandOf(pages, [variant('a', ['/']), variant('b', ['/'])], 'http://base/', urlOf, { x: 100, y: 500 });

    expect(cards.map((c) => [c.id, c.label, c.url])).toEqual([
      [null, 'Base', 'http://base/'],
      ['a', 'Variant a', 'http://p/a/'],
      ['b', 'Variant b', 'http://p/b/']
    ]);
    expect(cards[1].x).toBe(cards[0].x + cards[0].width + BAND_GAP);
    expect(new Set(cards.map((c) => c.y)).size).toBe(1);
  });

  it('gives each page with variants its own row, below the other', () => {
    const { cards } = bandOf(pages, [variant('a', ['/']), variant('c', ['/about'])], 'http://base/', urlOf, { x: 0, y: 0 });
    const bases = cards.filter((c) => c.id === null);

    expect(bases.map((c) => c.route)).toEqual(['/', '/about']);
    expect(bases[1].y).toBeGreaterThan(bases[0].y + bases[0].height);
  });

  it('skips a variant whose page cannot be opened without a value', () => {
    expect(bandOf(pages, [variant('a', ['/blog/[slug]'])], 'http://base/', urlOf, { x: 0, y: 0 }).cards).toEqual([]);
  });

  it('reports bounds that cover every card', () => {
    const { cards, bounds } = bandOf(pages, [variant('a', ['/'])], 'http://base/', urlOf, { x: 10, y: 20 });

    expect(bounds.x).toBe(10);
    expect(bounds.width).toBeGreaterThanOrEqual(cards.at(-1)!.x + cards.at(-1)!.width - 10);
    expect(bounds.height).toBeGreaterThanOrEqual(cards[0].height);
  });
});

describe('the versions beside the page in the page editor', () => {
  const frame = { route: '/', target: '/', x: 100, y: 200, width: 1440, height: 900 };
  const group = { x: 100, y: 200, width: 2000, height: 900 };

  it('stand to the right of the page at the same size, in the order they were made', () => {
    const { cards, bounds } = besideOf(frame, group, [{ ...variant('a', ['/']), files: 1 }, { ...variant('b', ['/']), files: 2 }], urlOf);

    expect(cards.map((c) => [c.id, c.x, c.y, c.width, c.height])).toEqual([
      ['a', 2100 + BESIDE_GAP, 200, 1440, 900],
      ['b', 2100 + BESIDE_GAP + 1440 + BAND_GAP, 200, 1440, 900]
    ]);
    expect(bounds.x).toBe(2100 + BESIDE_GAP);
  });

  it('show a version still being made as a placeholder, and a written one as live', () => {
    const { cards } = besideOf(frame, group, [variant('a', ['/']), { ...variant('b', ['/']), files: 1 }], urlOf);

    expect(cards.map((c) => c.making)).toEqual([true, false]);
  });

  it('skip versions of other pages and stay empty without any', () => {
    expect(besideOf(frame, group, [variant('a', ['/about'])], urlOf).cards).toEqual([]);
    expect(besideOf(undefined, group, [variant('a', ['/'])], urlOf).cards).toEqual([]);
  });
});

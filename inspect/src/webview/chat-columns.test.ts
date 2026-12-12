import { describe, expect, it } from 'vitest';
import { MAX_COLUMNS, MIN_COLUMN_PX, MIN_CONTENT_PX, closeColumn, columnsFit, openColumn } from './chat-columns';

describe('chat columns', () => {
  it('opens a column for an agent', () => {
    expect(openColumn([], 'ui-polisher')).toEqual({ slugs: ['ui-polisher'], focus: 'ui-polisher' });
  });

  it('focuses the column that is already open instead of duplicating it', () => {
    expect(openColumn(['ui-polisher', 'copy-editor'], 'ui-polisher')).toEqual({ slugs: ['ui-polisher', 'copy-editor'], focus: 'ui-polisher' });
  });

  it('keeps at most the cap, dropping the oldest', () => {
    const next = openColumn(['a', 'b', 'c'], 'd');

    expect(MAX_COLUMNS).toBe(3);
    expect(next.slugs).toEqual(['b', 'c', 'd']);
  });

  it('closes one column', () => {
    expect(closeColumn(['a', 'b'], 'a')).toEqual(['b']);
  });

  describe('columnsFit', () => {
    const space = { viewport: 1440, rail: 48, panels: 300 + 320, width: 400 };

    it('keeps the width when everything fits', () => {
      expect(columnsFit({ ...space, viewport: 2400 })).toEqual({ count: 3, width: 400 });
    });

    it('shrinks the columns toward the minimum before dropping one', () => {
      expect(columnsFit({ ...space, viewport: 1800 })).toEqual({ count: 2, width: 326 });
    });

    it('drops the oldest column when even the minimum width does not fit', () => {
      expect(columnsFit({ ...space, viewport: 1440 }).count).toBe(1);
    });

    it('leaves the canvas its minimum width whenever more than one column is shown', () => {
      [1500, 1700, 1900, 2200].forEach((viewport) => {
        const { count, width } = columnsFit({ ...space, viewport });

        expect(viewport - space.rail - space.panels - count * width).toBeGreaterThanOrEqual(MIN_CONTENT_PX);
      });
    });

    it('never shows fewer than one column or narrower than the minimum', () => {
      expect(columnsFit({ ...space, viewport: 600 })).toEqual({ count: 1, width: MIN_COLUMN_PX });
    });
  });

  it('drops the oldest columns that no longer fit', () => {
    expect(openColumn(['a', 'b'], 'c', 2).slugs).toEqual(['b', 'c']);
  });
});

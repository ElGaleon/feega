import { describe, expect, it } from 'vitest';
import { ItemKind, type Item } from '../../../packages/boards/src/model';
import { cascade, diffItems, inside, rectOf, snapshots } from './board-edit';

const item = (id: string, over: Partial<Item> = {}): Item => ({ id, kind: ItemKind.Text, x: 0, y: 0, w: 100, h: 50, author: null, source: `${id}.txt`, content: id, ...over });

describe('diffItems', () => {
  it('turns an undo into the asks that restore the files', () => {
    const before = [item('a'), item('b')];
    const after = [item('a', { x: 5 }), item('c'), item('b', { content: 'edited' })];
    const asks = diffItems('bd', after, before);

    expect(asks.map((ask) => ask.op)).toEqual(['remove', 'place', 'update']);
    expect(diffItems('bd', before, after).map((ask) => ask.op)).toEqual(['add', 'place', 'update', 'order']);
  });

  it('is empty when nothing changed', () => {
    expect(diffItems('bd', [item('a')], [item('a')])).toEqual([]);
  });
});

describe('marquee', () => {
  it('picks items the rectangle touches, in any direction, negative coordinates included', () => {
    const items = [item('a', { x: -300, y: -300 }), item('b', { x: 500, y: 500 })];

    expect(inside(items, rectOf({ x: 10, y: 10 }, { x: -250, y: -280 }))).toEqual(['a']);
    expect(inside(items, rectOf({ x: -400, y: -400 }, { x: 700, y: 700 }))).toEqual(['a', 'b']);
  });
});

describe('snapshots', () => {
  it('walks back and forward, and a new edit drops the redo stack', () => {
    const history = snapshots();
    history.push([item('a')]);
    expect(history.undo([item('a'), item('b')])).toEqual([item('a')]);
    expect(history.redo([item('a')])).toEqual([item('a'), item('b')]);
    history.push([item('a')]);
    expect(history.redo([])).toBeNull();
  });
});

describe('cascade', () => {
  const size = { w: 100, h: 50 };

  it('keeps a free spot where it is', () => {
    expect(cascade([item('a')], { x: 500, y: 500 }, size)).toEqual({ x: 500, y: 500 });
  });

  it('moves a new item right of the one it would cover', () => {
    expect(cascade([item('a')], { x: 0, y: 0 }, size)).toEqual({ x: 140, y: 0 });
  });

  it('does not cover a large item that starts far from the spot', () => {
    const doc = item('doc', { x: -200, y: -200, w: 400, h: 400 });

    expect(cascade([doc], { x: 50, y: 50 }, size)).toEqual({ x: 240, y: 50 });
  });

  it('keeps going until the row is free', () => {
    expect(cascade([item('a'), item('b', { x: 140 })], { x: 0, y: 0 }, size)).toEqual({ x: 280, y: 0 });
  });
});

import { describe, expect, it } from 'vitest';
import { PILL, PILL_GAP, PillSide, pillPlace } from './pill-place';

const canvas = { w: 1000, h: 800 };
const BAR = 18;
const barAbove = (y: number) => ({ top: y - BAR, height: BAR });

describe('pillPlace', () => {
  it('centres the pill on the box and sits 8px below its bottom edge', () => {
    const at = pillPlace({ x: 300, y: 100, width: 200, height: 120 }, canvas);

    expect(at.side).toBe(PillSide.Below);
    expect(at.left + PILL.w / 2).toBe(400);
    expect(at.top).toBe(100 + 120 + PILL_GAP);
  });

  it('flips above the name bar when the bottom edge is too close to the canvas bottom', () => {
    const box = { x: 300, y: 600, width: 200, height: 195 };
    const bar = barAbove(box.y);
    const at = pillPlace(box, canvas, bar);

    expect(at.side).toBe(PillSide.Above);
    expect(at.top + PILL.h).toBe(bar.top - PILL_GAP);
  });

  it('clamps inside the canvas horizontally', () => {
    expect(pillPlace({ x: 0, y: 100, width: 20, height: 50 }, canvas).left).toBe(0);
    expect(pillPlace({ x: 980, y: 100, width: 20, height: 50 }, canvas).left).toBe(canvas.w - PILL.w);
  });

  it('stays inside a canvas narrower than the pill', () => {
    expect(pillPlace({ x: 10, y: 10, width: 20, height: 20 }, { w: 50, h: 800 }).left).toBe(0);
  });

  it('stays below when neither side fits, so it is never off the top', () => {
    const at = pillPlace({ x: 0, y: 0, width: 1000, height: 800 }, canvas);

    expect(at.top).toBeGreaterThanOrEqual(0);
  });

  const visible = (at: { top: number }) => {
    expect(at.top).toBeGreaterThanOrEqual(0);
    expect(at.top + PILL.h).toBeLessThanOrEqual(canvas.h);
  };

  it('keeps a footer flush with the canvas bottom above its name bar and fully visible', () => {
    const box = { x: 0, y: 700, width: 1000, height: 100 };
    const bar = barAbove(box.y);
    const at = pillPlace(box, canvas, bar);

    expect(at.side).toBe(PillSide.Above);
    expect(at.top + PILL.h).toBe(bar.top - PILL_GAP);
    visible(at);
  });

  it('stays clear of the name bar when neither side has room', () => {
    const tight = { w: 1000, h: 40 };
    const box = { x: 0, y: 18, width: 200, height: 12 };
    const bar = { top: 0, height: BAR };
    const at = pillPlace(box, tight, bar);

    expect(at.top).toBeGreaterThanOrEqual(bar.top + bar.height);
  });

  it('stays fully visible for a tiny element flush with the canvas bottom', () => {
    const at = pillPlace({ x: 500, y: 790, width: 10, height: 10 }, canvas);

    expect(at.side).toBe(PillSide.Above);
    visible(at);
  });

  it('stays fully visible for a tiny element at the very top', () => {
    const at = pillPlace({ x: 500, y: 0, width: 10, height: 10 }, canvas);

    expect(at.side).toBe(PillSide.Below);
    visible(at);
  });

  it('stays inside the box bottom when the box fills the canvas', () => {
    const at = pillPlace({ x: 0, y: 0, width: 1000, height: 800 }, canvas);

    expect(at.top).toBe(canvas.h - PILL.h);
    visible(at);
  });

  it('keeps clear of the canvas bottom edge by the margin', () => {
    const at = pillPlace({ x: 300, y: 100, width: 200, height: 690 }, canvas);

    expect(at.side).toBe(PillSide.Above);
  });
});


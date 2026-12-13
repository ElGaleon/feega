import { describe, expect, it } from 'vitest';
import { PILL, PillSide, pillPlace } from './pill-place';

const canvas = { w: 1000, h: 800 };

describe('pillPlace', () => {
  it('centres the pill on the box and straddles its bottom edge by half its height', () => {
    const at = pillPlace({ x: 300, y: 100, width: 200, height: 120 }, canvas);

    expect(at.side).toBe(PillSide.Below);
    expect(at.left + PILL.w / 2).toBe(400);
    expect(at.top).toBe(100 + 120 - PILL.h / 2);
  });

  it('flips above the top edge when the bottom edge is too close to the canvas bottom', () => {
    const at = pillPlace({ x: 300, y: 600, width: 200, height: 195 }, canvas);

    expect(at.side).toBe(PillSide.Above);
    expect(at.top).toBe(600 - PILL.h / 2);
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

  it('keeps a footer flush with the canvas bottom above its top edge and fully visible', () => {
    const at = pillPlace({ x: 0, y: 700, width: 1000, height: 100 }, canvas);

    expect(at.side).toBe(PillSide.Above);
    expect(at.top).toBe(700 - PILL.h / 2);
    visible(at);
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


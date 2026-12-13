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
});

import { describe, expect, it } from 'vitest';
import { THUMB_WIDTH, thumbSize } from './thumbnail';

describe('thumbSize', () => {
  it('scales a wide page down to the thumbnail width keeping the ratio', () => {
    expect(thumbSize(1600, 1000)).toEqual({ width: THUMB_WIDTH, height: 250 });
  });

  it('never enlarges a small picture', () => {
    expect(thumbSize(200, 100)).toEqual({ width: 200, height: 100 });
  });

  it('keeps at least one pixel of height', () => {
    expect(thumbSize(4000, 1).height).toBe(1);
  });
});

import { describe, expect, it } from 'vitest';
import { clampSpan } from './overview-widgets';

describe('clampSpan', () => {
  it('defaults to 1 when undefined or non-finite', () => {
    expect(clampSpan(undefined, 3)).toBe(1);
    expect(clampSpan(Number.NaN, 3)).toBe(1);
    expect(clampSpan(Number.POSITIVE_INFINITY, 2)).toBe(1);
  });

  it('clamps values to 1..max', () => {
    expect(clampSpan(0, 3)).toBe(1);
    expect(clampSpan(-2, 2)).toBe(1);
    expect(clampSpan(2, 3)).toBe(2);
    expect(clampSpan(4, 3)).toBe(3);
    expect(clampSpan(3, 2)).toBe(2);
    expect(clampSpan(2, 1)).toBe(1);
  });

  it('truncates fractional values within bounds', () => {
    expect(clampSpan(2.9, 3)).toBe(2);
    expect(clampSpan(0.8, 3)).toBe(1);
  });
});

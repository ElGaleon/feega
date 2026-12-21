import { describe, expect, it } from 'vitest';
import { Verdict } from '../transport/types';
import { DRAG_COMMIT_PX, verdictOfDrag } from './swipe';

describe('verdictOfDrag', () => {
  it('ignores short drags', () => {
    expect(verdictOfDrag(DRAG_COMMIT_PX - 1, 0)).toBeNull();
  });

  it('accepts on the right and discards on the left', () => {
    expect(verdictOfDrag(DRAG_COMMIT_PX, 10)).toBe(Verdict.Accept);
    expect(verdictOfDrag(-DRAG_COMMIT_PX, 10)).toBe(Verdict.Discard);
  });

  it('asks for another version on up', () => {
    expect(verdictOfDrag(5, -DRAG_COMMIT_PX)).toBe(Verdict.Redo);
  });

  it('does nothing on down', () => {
    expect(verdictOfDrag(5, DRAG_COMMIT_PX)).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { TASTE_BUDGET, Verdict, tasteBlock, tasteLine } from './taste-text';

const entry = { date: '2026-12-22', page: '/', idea: 'Centered hero', verdict: Verdict.Chosen, edited: ['shorter headline'] };

describe('the taste file', () => {
  it('writes a chosen version with what was changed by hand', () => {
    expect(tasteLine(entry)).toBe('- 2026-12-22 · / · Centered hero · chosen · changed by hand: shorter headline');
  });

  it('says plainly when a chosen version was kept as it was', () => {
    expect(tasteLine({ ...entry, edited: [] })).toBe('- 2026-12-22 · / · Centered hero · chosen · no hand edits');
  });

  it('writes a version that was left or asked for again in one short line', () => {
    expect(tasteLine({ ...entry, verdict: Verdict.Left })).toBe('- 2026-12-22 · / · Centered hero · left');
    expect(tasteLine({ ...entry, verdict: Verdict.AskedAgain })).toBe('- 2026-12-22 · / · Centered hero · asked again');
  });

  it('gives the agent nothing when there is no taste yet', () => {
    expect(tasteBlock('  \n')).toBeNull();
  });

  it('tells the agent to lean towards what was chosen and always keep one surprise', () => {
    const block = tasteBlock(tasteLine(entry))!;

    expect(block).toContain('Centered hero · chosen');
    expect(block).toMatch(/stay away from the ones marked left/);
    expect(block).toMatch(/one of every five versions a surprise/);
  });

  it('keeps the newest lines inside the budget', () => {
    const lines = Array.from({ length: 200 }, (_, i) => tasteLine({ ...entry, idea: `Idea number ${i}` }));
    const block = tasteBlock(lines.join('\n'))!;

    expect(block).toContain('Idea number 199');
    expect(block).not.toContain('Idea number 0 ');
    expect(block.length).toBeLessThan(TASTE_BUDGET + 600);
  });
});

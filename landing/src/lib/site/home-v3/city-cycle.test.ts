import { describe, expect, it } from 'vitest';
import { buildSkyline, cityCycleCell } from './city-cycle';

const bandLuma = (phase: number, yStart: number, yEnd: number): number => {
  const skyline = buildSkyline({ cols: 90, rows: 60 });
  const cell = cityCycleCell(skyline, phase);
  let sum = 0;
  let count = 0;

  for (let y = yStart; y < yEnd; y++) {
    for (let x = 0; x < 90; x++) {
      const [r, g, b] = cell(x, y);
      sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
      count += 1;
    }
  }

  return sum / count;
};

describe('cityCycleCell day-night loop', () => {
  it('transitions smoothly across midnight, dawn, noon, and sunset', () => {
    const night = bandLuma(0.0, 14, 38);
    const dawn = bandLuma(0.26, 14, 38);
    const noon = bandLuma(0.5, 14, 38);
    const sunset = bandLuma(0.72, 14, 38);

    expect(noon).toBeGreaterThan(night * 2.5);
    expect(dawn).toBeGreaterThan(night);
    expect(sunset).toBeGreaterThan(night);
    expect(noon).toBeGreaterThan(sunset);
  });

  it('keeps the upper sky faded into black at every hour', () => {
    for (const phase of [0.0, 0.26, 0.5, 0.72]) {
      expect(bandLuma(phase, 0, 4)).toBeLessThan(6);
    }
  });
});

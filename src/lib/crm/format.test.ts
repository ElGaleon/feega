import { describe, expect, it } from 'vitest';
import { euro, shortDay } from './format';

describe('shortDay', () => {
  it('writes a date or timestamp as month and day', () => {
    expect(shortDay('2026-12-15')).toBe('Dec 15');
    expect(shortDay('2026-01-03T09:00:00Z')).toBe('Jan 3');
  });

  it('writes euro without cents', () => {
    expect(euro(1500)).toBe('€1,500');
    expect(euro(0)).toBe('€0');
  });

  it('writes a dash for nothing', () => {
    expect(shortDay(null)).toBe('—');
  });
});

import { describe, expect, it } from 'vitest';
import { NAME_MAX_CHARS, shortName } from './short-name';

describe('shortName', () => {
  it('keeps a short name as it is', () => {
    expect(shortName('main')).toBe('main');
  });

  it('keeps a name of exactly the cap', () => {
    const exact = 'a'.repeat(NAME_MAX_CHARS);

    expect(shortName(exact)).toBe(exact);
  });

  it('cuts a long name in the middle, keeping its start and its end, to the cap', () => {
    const out = shortName('feat/very-long-branch-name-for-the-hero-section-end');

    expect(out).toHaveLength(NAME_MAX_CHARS);
    expect(out).toBe('feat/very-lo…section-end');
    expect(out.startsWith('feat/')).toBe(true);
    expect(out.endsWith('-end')).toBe(true);
  });

  it('honours another cap', () => {
    expect(shortName('abcdefghij', 5)).toBe('ab…ij');
  });
});

import { describe, expect, it } from 'vitest';
import { ANNUAL_SAVING_PERCENT, isCloudInterval } from './cloud-pricing';

describe('Cloud display prices', () => {
  it('derives the annual saving from the table', () => {
    expect(ANNUAL_SAVING_PERCENT).toBe(20);
  });

  it('recognises only the two intervals', () => {
    expect(isCloudInterval('annual')).toBe(true);
    expect(isCloudInterval('weekly')).toBe(false);
  });
});

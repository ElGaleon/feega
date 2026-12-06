import { describe, expect, it } from 'vitest';
import { Basis, buildSteps, overallRate, rate } from './conversion';

const COUNTS = { visitors: 3394, clickedAny: 120, clickedDirect: 68, installs: 40, opened: 30, firstEdit: 12 };

describe('rate', () => {
  it('gives a percentage with one decimal', () => {
    expect(rate(120, 3394)).toBe(3.5);
  });

  it('has no rate over nothing', () => {
    expect(rate(5, 0)).toBeNull();
  });
});

describe('buildSteps', () => {
  const steps = buildSteps(COUNTS);

  it('lists the funnel from visitors to first edit in order', () => {
    expect(steps.map((step) => step.id)).toEqual(['visitors', 'clickedAny', 'clickedDirect', 'installs', 'opened', 'firstEdit']);
  });

  it('gives each step its share of the previous one and of the visitors', () => {
    expect(steps[2]).toMatchObject({ count: 68, ofPrevious: 56.7, ofVisitors: 2 });
    expect(steps[5]).toMatchObject({ count: 12, ofPrevious: 40, ofVisitors: 0.4 });
  });

  it('starts at the visitors with no previous step', () => {
    expect(steps[0]).toMatchObject({ ofPrevious: null, ofVisitors: 100 });
  });

  it('says where each count comes from', () => {
    expect(steps.map((step) => step.basis)).toEqual([Basis.Landing, Basis.Landing, Basis.Landing, Basis.Usage, Basis.Usage, Basis.Usage]);
  });

  it('flags a step bigger than the one before it', () => {
    const wider = buildSteps({ ...COUNTS, installs: 90 });

    expect(wider[3]).toMatchObject({ ofPrevious: 132.4, exceedsPrevious: true });
    expect(steps[3].exceedsPrevious).toBe(false);
  });

  it('has no shares when nobody visited', () => {
    expect(buildSteps({ ...COUNTS, visitors: 0 }).every((step) => step.ofVisitors === null)).toBe(true);
  });
});

describe('overallRate', () => {
  it('is installs over visitors', () => {
    expect(overallRate(COUNTS)).toBe(1.2);
  });
});

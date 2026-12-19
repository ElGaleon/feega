import { describe, expect, it } from 'vitest';
import { NO_CREDITS, SIMULATOR_PRESETS, bandLines, clampEditors, creditValueOf, editorsMonthly, editorsPerMonth, quoteOf } from './plans';
import { CloudInterval } from './prices';

describe('the editor bands', () => {
  it('prices one to three editors at 15 each', () => {
    expect(editorsMonthly(1)).toBe(15);
    expect(editorsMonthly(3)).toBe(45);
  });

  it('prices each band at its own price', () => {
    expect(editorsMonthly(5)).toBe(71);
    expect(editorsMonthly(10)).toBe(136);
    expect(editorsMonthly(25)).toBe(301);
    expect(editorsMonthly(26)).toBe(310);
  });

  it('takes 20% off the total billed annually', () => {
    expect(editorsPerMonth(5, CloudInterval.Annual)).toBe(57);
    expect(editorsPerMonth(5, CloudInterval.Monthly)).toBe(71);
  });

  it('lists only the bands an editor count reaches', () => {
    expect(bandLines(5).map((line) => [line.count, line.perMonth, line.subtotal])).toEqual([[3, 15, 45], [2, 13, 26]]);
  });

  it('keeps the editor count between one and fifty', () => {
    expect(clampEditors(0)).toBe(1);
    expect(clampEditors(Number.NaN)).toBe(1);
    expect(clampEditors(900)).toBe(50);
  });
});

describe('the simulator quote', () => {
  const base = { editors: 5, computeTier: 'Included', creditTier: NO_CREDITS, interval: CloudInterval.Monthly };

  it('five editors pay 71 a month, 14.2 each, saving 4 against 15 each', () => {
    const quote = quoteOf(base);

    expect(quote.total).toBe(71);
    expect(quote.perEditor).toBeCloseTo(14.2);
    expect(quote.saving).toBe(4);
  });

  it('adds compute and credits to the editors', () => {
    const quote = quoteOf({ ...base, computeTier: 'Standard', creditTier: 'Starter' });

    expect(quote.total).toBe(71 + 25 + 20);
    expect(quote.machineHours).toBe(100);
  });

  it('takes 20% off editors and compute on the annual plan, never off credits', () => {
    const quote = quoteOf({ ...base, computeTier: 'Standard', creditTier: 'Starter', interval: CloudInterval.Annual });

    expect(quote.total).toBe(57 + 20 + 20);
    expect(quote.saving).toBe(75 + 25 + 20 - 97);
  });

  it('counts the included hours per editor and none for scale', () => {
    expect(quoteOf(base).machineHours).toBe(100);
    expect(quoteOf({ ...base, computeTier: 'Scale' }).machineHours).toBeNull();
  });

  it('values credits net of the 12% markup', () => {
    expect(creditValueOf(112)).toBe(100);
    expect(quoteOf({ ...base, creditTier: 'Creator' }).creditValue).toBe(45);
  });

  it('prices every preset', () => {
    const totals = SIMULATOR_PRESETS.map((preset) => quoteOf({ ...base, editors: preset.editors, computeTier: preset.computeTier }).total);

    expect(totals).toEqual([15, 30, 96, 208]);
  });
});

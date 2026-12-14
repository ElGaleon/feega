import { describe, expect, it } from 'vitest';
import { Currency } from './currency';
import { CloudInterval, ANNUAL_SAVING_PERCENT, PRICES, formatMoney, priceCopy, priceCopyAny, priceOf } from './prices';

describe('the price table', () => {
  it('sells an editor at 15 a month or 12 a month billed yearly, in each currency', () => {
    [Currency.Eur, Currency.Usd].forEach((currency) => {
      expect(priceOf(currency, CloudInterval.Monthly)).toEqual({ perMonth: 15, perYear: 180 });
      expect(priceOf(currency, CloudInterval.Annual)).toEqual({ perMonth: 12, perYear: 144 });
    });
  });

  it('has a row for every currency', () => {
    expect(Object.keys(PRICES).sort()).toEqual([Currency.Eur, Currency.Usd].sort());
  });

  it('derives the annual saving from the table', () => {
    expect(ANNUAL_SAVING_PERCENT).toBe(20);
  });
});

describe('formatMoney', () => {
  it('writes the symbol in front, the same way for every visitor', () => {
    expect(formatMoney(15, Currency.Eur)).toBe('€15');
    expect(formatMoney(15, Currency.Usd)).toBe('$15');
    expect(formatMoney(0, Currency.Usd)).toBe('$0');
    expect(formatMoney(144, Currency.Eur)).toBe('€144');
  });
});

describe('the price copy', () => {
  it('writes the three amounts in one currency', () => {
    expect(priceCopy(Currency.Usd)).toEqual({ monthly: '$15', annual: '$12', yearly: '$144' });
    expect(priceCopy(Currency.Eur)).toEqual({ monthly: '€15', annual: '€12', yearly: '€144' });
  });

  it('names each currency for text that cannot know the visitor', () => {
    expect(priceCopyAny()).toEqual({ monthly: '€15 or $15', annual: '€12 or $12', yearly: '€144 or $144' });
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ env: {} as Record<string, string | undefined> }));

vi.mock('$env/dynamic/private', () => ({ env: mocks.env }));

import { Currency } from '../../../packages/pricing/src/currency';
import { CloudInterval } from '../../../packages/pricing/src/prices';
import { allCloudPriceIds, cloudPriceFor, sellableCurrencies } from './cloud-price-env';

beforeEach(() => {
  Object.keys(mocks.env).forEach((key) => delete mocks.env[key]);
  mocks.env.STRIPE_PRICE_CLOUD_MONTHLY = 'price_m';
  mocks.env.STRIPE_PRICE_CLOUD_ANNUAL = 'price_a';
});

describe('the Cloud price ids', () => {
  it('reads the euro price of each interval', () => {
    expect(cloudPriceFor(Currency.Eur, CloudInterval.Monthly)).toBe('price_m');
    expect(cloudPriceFor(Currency.Eur, CloudInterval.Annual)).toBe('price_a');
  });

  it('has no dollar price until the dollar ids are set', () => {
    expect(cloudPriceFor(Currency.Usd, CloudInterval.Monthly)).toBeUndefined();
  });

  it('reads the dollar price of each interval', () => {
    mocks.env.STRIPE_PRICE_CLOUD_MONTHLY_USD = 'price_m_usd';
    mocks.env.STRIPE_PRICE_CLOUD_ANNUAL_USD = 'price_a_usd';

    expect(cloudPriceFor(Currency.Usd, CloudInterval.Monthly)).toBe('price_m_usd');
    expect(cloudPriceFor(Currency.Usd, CloudInterval.Annual)).toBe('price_a_usd');
  });

  it('counts the dollar prices as Cloud prices, so a dollar subscriber gets seats', () => {
    mocks.env.STRIPE_PRICE_CLOUD_MONTHLY_USD = 'price_m_usd';
    mocks.env.STRIPE_PRICE_CLOUD_ANNUAL_USD = 'price_a_usd';

    expect(allCloudPriceIds()).toEqual(['price_m', 'price_a', 'price_m_usd', 'price_a_usd']);
  });
});

describe('the currencies we can charge in', () => {
  it('is euros only while the dollar prices are missing', () => {
    expect(sellableCurrencies()).toEqual([Currency.Eur]);
  });

  it('is euros only when just one dollar price is set', () => {
    mocks.env.STRIPE_PRICE_CLOUD_MONTHLY_USD = 'price_m_usd';

    expect(sellableCurrencies()).toEqual([Currency.Eur]);
  });

  it('adds dollars once both dollar prices are set', () => {
    mocks.env.STRIPE_PRICE_CLOUD_MONTHLY_USD = 'price_m_usd';
    mocks.env.STRIPE_PRICE_CLOUD_ANNUAL_USD = 'price_a_usd';

    expect(sellableCurrencies()).toEqual([Currency.Eur, Currency.Usd]);
  });
});

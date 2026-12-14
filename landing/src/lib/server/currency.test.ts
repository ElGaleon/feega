import { describe, expect, it } from 'vitest';
import { Currency } from '../../../../packages/pricing/src/currency';
import { currencyOfRequest, visitorCurrencyLoad } from './currency';

const request = (headers: Record<string, string>) => new Request('https://www.feega.app/pricing', { headers });

describe('the visitor currency', () => {
  it('follows the country Vercel reports', () => {
    expect(currencyOfRequest(request({ 'x-vercel-ip-country': 'US' }))).toBe(Currency.Usd);
    expect(currencyOfRequest(request({ 'x-vercel-ip-country': 'IT' }))).toBe(Currency.Eur);
  });

  it('follows the choice the visitor made over the country', () => {
    expect(currencyOfRequest(request({ 'x-vercel-ip-country': 'US', cookie: 'feega_currency=EUR' }))).toBe(Currency.Eur);
  });

  it('falls back to the browser language without a country', () => {
    expect(currencyOfRequest(request({ 'accept-language': 'de-DE,de;q=0.9' }))).toBe(Currency.Eur);
  });

  it('is dollars when nothing is known', () => {
    expect(currencyOfRequest(request({}))).toBe(Currency.Usd);
  });
});

describe('a page that depends on the visitor currency', () => {
  const headersSet: Record<string, string> = {};
  const run = (headers: Record<string, string>) => visitorCurrencyLoad({ request: request(headers), setHeaders: (h: Record<string, string>) => Object.assign(headersSet, h) } as never);

  it('hands the currency to the page', () => {
    expect(run({ 'x-vercel-ip-country': 'US' })).toEqual({ currency: Currency.Usd });
    expect(run({ 'x-vercel-ip-country': 'FR' })).toEqual({ currency: Currency.Eur });
  });

  it('is never cached for another visitor', () => {
    run({});

    expect(headersSet['cache-control']).toBe('private, no-store');
  });
});

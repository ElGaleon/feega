import { describe, expect, it } from 'vitest';
import { Currency } from './currency';
import { resolveCurrency, signalsOfHeaders } from './resolve';

const BOTH = [Currency.Eur, Currency.Usd] as const;

describe('resolveCurrency', () => {
  it('uses the currency the team is billed in over everything else', () => {
    expect(resolveCurrency({ billed: 'EUR', explicit: 'USD', country: 'US' })).toBe(Currency.Eur);
    expect(resolveCurrency({ billed: 'USD', explicit: 'EUR', country: 'DE' })).toBe(Currency.Usd);
  });

  it('keeps the billed currency even when it is not on sale any more', () => {
    expect(resolveCurrency({ billed: 'USD', available: [Currency.Eur] })).toBe(Currency.Usd);
  });

  it('uses the explicit choice over geography', () => {
    expect(resolveCurrency({ explicit: 'EUR', country: 'US' })).toBe(Currency.Eur);
    expect(resolveCurrency({ explicit: 'USD', country: 'FR' })).toBe(Currency.Usd);
  });

  it('ignores a choice that is not a currency we sell in', () => {
    expect(resolveCurrency({ explicit: 'GBP', country: 'FR' })).toBe(Currency.Eur);
    expect(resolveCurrency({ explicit: '', country: 'US' })).toBe(Currency.Usd);
  });

  it('does not show a currency that cannot be charged', () => {
    expect(resolveCurrency({ explicit: 'USD', country: 'US', available: [Currency.Eur] })).toBe(Currency.Eur);
    expect(resolveCurrency({ country: 'US', available: BOTH })).toBe(Currency.Usd);
  });

  it.each([
    ['US', Currency.Usd],
    ['PR', Currency.Usd],
    ['EC', Currency.Usd],
    ['DE', Currency.Eur],
    ['IT', Currency.Eur],
    ['HR', Currency.Eur],
    ['BG', Currency.Eur],
    ['MC', Currency.Eur],
    ['PL', Currency.Eur],
    ['SE', Currency.Eur],
    ['CH', Currency.Eur],
    ['NO', Currency.Eur],
    ['GB', Currency.Usd],
    ['IN', Currency.Usd],
    ['CA', Currency.Usd],
    ['BR', Currency.Usd],
    ['JP', Currency.Usd]
  ])('maps the country %s to %s', (country, expected) => {
    expect(resolveCurrency({ country })).toBe(expected);
  });

  it('reads the country in any case', () => {
    expect(resolveCurrency({ country: 'fr' })).toBe(Currency.Eur);
  });

  it('falls back to the browser locale region when there is no country', () => {
    expect(resolveCurrency({ locale: 'de-DE' })).toBe(Currency.Eur);
    expect(resolveCurrency({ locale: 'en-US' })).toBe(Currency.Usd);
    expect(resolveCurrency({ locale: 'fr-CA,fr;q=0.9' })).toBe(Currency.Usd);
  });

  it('falls back to the time zone when the locale has no region', () => {
    expect(resolveCurrency({ locale: 'en', timeZone: 'Europe/Rome' })).toBe(Currency.Eur);
    expect(resolveCurrency({ locale: 'en', timeZone: 'America/New_York' })).toBe(Currency.Usd);
  });

  it('prefers the country over the locale and the time zone', () => {
    expect(resolveCurrency({ country: 'US', locale: 'de-DE', timeZone: 'Europe/Berlin' })).toBe(Currency.Usd);
  });

  it('defaults to US dollars for the rest of the world', () => {
    expect(resolveCurrency({})).toBe(Currency.Usd);
    expect(resolveCurrency({ country: 'XX' })).toBe(Currency.Usd);
  });
});

describe('signalsOfHeaders', () => {
  it('reads the Vercel country and the first language', () => {
    const headers = new Headers({ 'x-vercel-ip-country': 'DE', 'accept-language': 'it-IT,it;q=0.9,en;q=0.8' });

    expect(signalsOfHeaders(headers)).toEqual({ explicit: null, country: 'DE', locale: 'it-IT' });
  });

  it('reads the explicit choice from the cookie', () => {
    const headers = new Headers({ cookie: 'a=1; feega_currency=USD; b=2' });

    expect(signalsOfHeaders(headers).explicit).toBe('USD');
  });

  it('reports nothing when the headers are absent', () => {
    expect(signalsOfHeaders(new Headers())).toEqual({ explicit: null, country: null, locale: null });
  });
});

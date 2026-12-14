import { describe, expect, it } from 'vitest';
import { Currency } from './currency';
import { CURRENCY_COOKIE, cookieDomainFor, currencyCookie } from './cookie';

describe('the currency cookie', () => {
  it('is shared across every feega.app host', () => {
    expect(cookieDomainFor('www.feega.app')).toBe('.feega.app');
    expect(cookieDomainFor('oh.feega.app')).toBe('.feega.app');
    expect(cookieDomainFor('feega.app')).toBe('.feega.app');
  });

  it('stays on the host elsewhere', () => {
    expect(cookieDomainFor('localhost')).toBeNull();
    expect(cookieDomainFor('feega.app.evil.com')).toBeNull();
  });

  it('serialises a choice for document.cookie', () => {
    const text = currencyCookie(Currency.Usd, 'www.feega.app');

    expect(text).toContain(`${CURRENCY_COOKIE}=USD`);
    expect(text).toContain('Domain=.feega.app');
    expect(text).toContain('Path=/');
    expect(text).toContain('SameSite=Lax');
  });
});

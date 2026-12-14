import type { Currency } from './currency';

export const CURRENCY_COOKIE = 'feega_currency';

export const CURRENCY_COOKIE_MAX_AGE_S = 60 * 60 * 24 * 365;

const SHARED_DOMAIN = 'feega.app';

export function cookieDomainFor(hostname: string): string | null {
  return hostname === SHARED_DOMAIN || hostname.endsWith(`.${SHARED_DOMAIN}`) ? `.${SHARED_DOMAIN}` : null;
}

export function currencyCookie(currency: Currency, hostname: string): string {
  const domain = cookieDomainFor(hostname);
  const parts = [`${CURRENCY_COOKIE}=${currency}`, 'Path=/', `Max-Age=${CURRENCY_COOKIE_MAX_AGE_S}`, 'SameSite=Lax'];

  return (domain ? [...parts, `Domain=${domain}`] : parts).join('; ');
}

export function readCurrencyCookie(cookieHeader: string | null): string | null {
  const pairs = (cookieHeader ?? '').split(';').map((part) => part.trim().split('='));

  return pairs.find(([name]) => name === CURRENCY_COOKIE)?.[1] ?? null;
}

export enum Currency {
  Eur = 'EUR',
  Usd = 'USD'
}

export const DEFAULT_CURRENCY = Currency.Usd;

export const FALLBACK_CURRENCY = Currency.Eur;

const CURRENCIES: readonly string[] = Object.values(Currency);

export function isCurrency(value: unknown): value is Currency {
  return typeof value === 'string' && CURRENCIES.includes(value);
}

export function currencyOf(value: unknown): Currency | null {
  const upper = typeof value === 'string' ? value.trim().toUpperCase() : '';

  return isCurrency(upper) ? upper : null;
}

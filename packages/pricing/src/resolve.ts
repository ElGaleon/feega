import { readCurrencyCookie } from './cookie';
import { Currency, DEFAULT_CURRENCY, FALLBACK_CURRENCY, currencyOf } from './currency';

const COUNTRIES_BY_CURRENCY: Record<Currency, readonly string[]> = {
  [Currency.Eur]: [
    'AT', 'BE', 'BG', 'HR', 'CY', 'EE', 'FI', 'FR', 'DE', 'GR', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PT', 'SK', 'SI', 'ES',
    'AD', 'MC', 'SM', 'VA', 'ME', 'XK', 'AX', 'GF', 'GP', 'MQ', 'RE', 'YT', 'BL', 'MF', 'PM',
    'PL', 'SE', 'DK', 'CZ', 'HU', 'RO', 'NO', 'IS', 'LI', 'CH'
  ],
  [Currency.Usd]: ['US', 'PR', 'GU', 'VI', 'AS', 'MP', 'UM', 'EC', 'SV', 'PA', 'TL', 'FM', 'MH', 'PW']
};

const EUR_TIME_ZONES: readonly string[] = [
  'Europe/Vienna', 'Europe/Brussels', 'Europe/Sofia', 'Europe/Zagreb', 'Asia/Nicosia', 'Europe/Tallinn', 'Europe/Helsinki', 'Europe/Paris',
  'Europe/Berlin', 'Europe/Athens', 'Europe/Dublin', 'Europe/Rome', 'Europe/Riga', 'Europe/Vilnius', 'Europe/Luxembourg', 'Europe/Malta',
  'Europe/Amsterdam', 'Europe/Lisbon', 'Atlantic/Azores', 'Europe/Bratislava', 'Europe/Ljubljana', 'Europe/Madrid', 'Europe/Monaco',
  'Europe/San_Marino', 'Europe/Vatican', 'Europe/Andorra', 'Europe/Podgorica', 'Europe/Warsaw', 'Europe/Stockholm', 'Europe/Copenhagen',
  'Europe/Prague', 'Europe/Budapest', 'Europe/Bucharest', 'Europe/Oslo', 'Atlantic/Reykjavik', 'Europe/Vaduz', 'Europe/Zurich'
];

const CURRENCY_OF_COUNTRY: ReadonlyMap<string, Currency> = new Map(
  Object.entries(COUNTRIES_BY_CURRENCY).flatMap(([currency, countries]) => countries.map((country) => [country, currency as Currency] as const))
);

const LOCALE_REGION = /^[a-z]{2,3}[-_]([a-z]{2})\b/i;

export type CurrencySignals = {
  billed?: string | null;
  explicit?: string | null;
  country?: string | null;
  locale?: string | null;
  timeZone?: string | null;
  available?: readonly Currency[];
};

const countryCurrency = (country: string | null | undefined): Currency | null => CURRENCY_OF_COUNTRY.get((country ?? '').trim().toUpperCase()) ?? null;

function localeCurrency(locale: string | null | undefined): Currency | null {
  const first = (locale ?? '').split(',')[0].trim();

  return countryCurrency(LOCALE_REGION.exec(first)?.[1]);
}

function timeZoneCurrency(timeZone: string | null | undefined): Currency | null {
  if (!timeZone) {
    return null;
  }

  return EUR_TIME_ZONES.includes(timeZone) ? Currency.Eur : Currency.Usd;
}

function sellable(candidate: Currency | null, available: readonly Currency[] | undefined): Currency | null {
  if (!candidate) {
    return null;
  }

  return !available || available.includes(candidate) ? candidate : null;
}

export function resolveCurrency(signals: CurrencySignals): Currency {
  const billed = currencyOf(signals.billed);
  if (billed) {
    return billed;
  }

  const guesses = [
    currencyOf(signals.explicit),
    countryCurrency(signals.country),
    localeCurrency(signals.locale),
    timeZoneCurrency(signals.timeZone),
    DEFAULT_CURRENCY
  ];

  return guesses.map((guess) => sellable(guess, signals.available)).find((guess) => guess !== null) ?? FALLBACK_CURRENCY;
}

export type RequestSignals = { explicit: string | null; country: string | null; locale: string | null };

export function signalsOfHeaders(headers: Headers): RequestSignals {
  const language = headers.get('accept-language')?.split(',')[0]?.split(';')[0]?.trim();

  return { explicit: readCurrencyCookie(headers.get('cookie')), country: headers.get('x-vercel-ip-country'), locale: language || null };
}

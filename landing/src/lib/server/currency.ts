import type { RequestEvent } from '@sveltejs/kit';
import type { Currency } from '../../../../packages/pricing/src/currency';
import { resolveCurrency, signalsOfHeaders } from '../../../../packages/pricing/src/resolve';

const PRIVATE_PAGE = 'private, no-store';

export const currencyOfRequest = (request: Request): Currency => resolveCurrency(signalsOfHeaders(request.headers));

export function visitorCurrencyLoad({ request, setHeaders }: Pick<RequestEvent, 'request' | 'setHeaders'>): { currency: Currency } {
  setHeaders({ 'cache-control': PRIVATE_PAGE });

  return { currency: currencyOfRequest(request) };
}

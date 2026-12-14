import type { Currency } from '../../../packages/pricing/src/currency';
import { resolveCurrency, signalsOfHeaders } from '../../../packages/pricing/src/resolve';
import { sellableCurrencies } from './cloud-price-env';

export function currencyOfRequest(request: Request, billed: Currency | null = null): Currency {
  return resolveCurrency({ ...signalsOfHeaders(request.headers), billed, available: sellableCurrencies() });
}

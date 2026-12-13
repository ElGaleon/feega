import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import '$lib/i18n';
import { BillingPlan } from '$lib/billing-plan';
import { CheckoutOutcome } from '$lib/billing-path';
import { CloudInterval } from '$lib/cloud-pricing';
import { Currency } from '../../../../../packages/pricing/src/currency';
import BillingPage from './BillingPage.svelte';

type Data = Parameters<typeof BillingPage>[1]['data'];

const FREE: Data = { plan: BillingPlan.Free, canManage: true, editors: 2, seatsPaid: 0, renewsAt: null, endsAt: null, pastDue: false, interval: null, currency: Currency.Eur, currencies: [Currency.Eur], billedCurrency: null };
const CLOUD: Data = { plan: BillingPlan.Cloud, canManage: true, editors: 3, seatsPaid: 3, renewsAt: '2026-12-21T00:00:00.000Z', endsAt: null, pastDue: false, interval: CloudInterval.Annual, currency: Currency.Eur, currencies: [Currency.Eur, Currency.Usd], billedCurrency: Currency.Eur };

const html = (data: Data, outcome = CheckoutOutcome.None) => render(BillingPage, { props: { data, outcome } }).body;

describe('billing page, Free editor', () => {
  it('names the plan, offers the upgrade and the annual price with its saving', () => {
    const body = html(FREE);

    expect(body).toContain('Free editor');
    expect(body).toContain('data-testid="billing-upgrade-button"');
    expect(body).not.toContain('data-testid="billing-manage"');
    expect(body).toContain('€12');
    expect(body).toContain('save 20%');
    expect(body).toContain('billed €144 per editor, yearly');
  });

  it('lists what Cloud includes and the FAQ', () => {
    const body = html(FREE);

    expect(body).toContain('Shared sessions, one link to review live');
    expect(body).toContain('Comments on elements, from your phone');
    expect(body).toContain('MCP for agents');
    expect(body).toContain('Unlimited viewers, free');
    expect(body).toContain('Who pays?');
    expect(body).toContain('Editors. Every owner, admin and member takes a seat.');
    expect(body).toContain('Yes. Invite as many viewers as you want');
  });
});

describe('billing page, Cloud', () => {
  it('leads with the current plan: seats, price per editor, interval and renewal', () => {
    const body = html(CLOUD);

    expect(body).toContain('data-testid="billing-current"');
    expect(body).toContain('Feega Cloud');
    expect(body).toContain('current plan');
    expect(body).toContain('3 / 3');
    expect(body).toContain('€12');
    expect(body).toContain('billed yearly');
    expect(body).toContain('21 December 2026');
    expect(body).toContain('data-testid="billing-manage"');
  });

  it('prices a monthly plan at the monthly rate', () => {
    const body = html({ ...CLOUD, interval: CloudInterval.Monthly });

    expect(body).toContain('€15');
    expect(body).toContain('billed monthly');
  });

  it('hides the pricing toggle, the upgrade and the plan cards', () => {
    const body = html(CLOUD);

    expect(body).not.toContain('data-testid="interval-annual"');
    expect(body).not.toContain('data-testid="billing-upgrade-button"');
    expect(body).not.toContain('data-testid="billing-upgrade"');
    expect(body).not.toContain('Free editor');
  });

  it('offers a small downgrade to free through the portal', () => {
    const body = html(CLOUD);

    expect(body).toContain('data-testid="billing-downgrade"');
    expect(body).toContain('downgrade to free');
  });

  it('warns about a failed payment', () => {
    const body = html({ ...CLOUD, pastDue: true });

    expect(body).toContain('Your last payment failed');
    expect(body).toContain('payment failed');
  });

  it('shows the end date of a canceled plan instead of a renewal', () => {
    const body = html({ ...CLOUD, endsAt: '2027-01-01T00:00:00.000Z' });

    expect(body).toContain('1 January 2027');
    expect(body).toContain('Cloud is canceled');
    expect(body).not.toContain('21 December 2026');
  });
});

describe('billing page, read only', () => {
  it('disables the free upgrade and says who can change billing', () => {
    const free = html({ ...FREE, canManage: false });

    expect(free).toContain('Only the workspace owner can change billing');
    expect(free).toMatch(/data-testid="billing-upgrade-button"[^>]*disabled|disabled[^>]*data-testid="billing-upgrade-button"/);
  });

  it('shows the current plan without actions to a non-owner', () => {
    const body = html({ ...CLOUD, canManage: false });

    expect(body).toContain('data-testid="billing-current"');
    expect(body).toContain('ask the owner to manage billing');
    expect(body).not.toContain('data-testid="billing-manage"');
    expect(body).not.toContain('data-testid="billing-downgrade"');
  });
});

describe('billing page, back from Stripe', () => {
  it('confirms a payment and a canceled checkout', () => {
    expect(html(FREE, CheckoutOutcome.Paid)).toContain('Payment received');
    expect(html(FREE, CheckoutOutcome.Canceled)).toContain('Checkout canceled');
  });
});

describe('billing page, currency', () => {
  const USD_FREE: Data = { ...FREE, currency: Currency.Usd, currencies: [Currency.Eur, Currency.Usd] };

  it('prices the plan in dollars for a dollar visitor, and says what it bills in', () => {
    const body = html(USD_FREE);

    expect(body).toContain('$12');
    expect(body).toContain('billed $144 per editor, yearly');
    expect(body).toContain('Billed in USD');
    expect(body).not.toContain('€');
  });

  it('says it bills in euros to a euro visitor', () => {
    expect(html(FREE)).toContain('Billed in EUR');
  });

  it('offers the switch only where both currencies can be charged', () => {
    expect(html(USD_FREE)).toContain('data-testid="currency-USD"');
    expect(html(FREE)).not.toContain('data-testid="currency-USD"');
  });

  it('shows no switch to a team that already pays, and prices it in its billing currency', () => {
    const body = html({ ...CLOUD, currency: Currency.Usd, billedCurrency: Currency.Usd });

    expect(body).not.toContain('data-testid="currency-USD"');
    expect(body).toContain('$12');
  });
});

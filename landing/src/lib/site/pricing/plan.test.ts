import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PLAN, FREE_LINES, freeAnswer, priceLabel, teamLines, pricingFaqFor, COMPARE_ROWS } from './plan';
import { Currency } from '../../../../../packages/pricing/src/currency';
import { priceCopy, priceCopyAny } from '../../../../../packages/pricing/src/prices';
import { faqFor } from '../home';
import { pricingMeta } from '../seo';
import { homeJsonLd } from '../structured-data';
import { TEAM_URL } from '../links';

describe('the Pro price', () => {
  it('is 15 per editor a month, in the currency of the visitor', () => {
    expect(PLAN.name).toBe('Pro');
    expect(priceLabel(Currency.Eur)).toBe('€15');
    expect(priceLabel(Currency.Usd)).toBe('$15');
    expect(PLAN.per).toBe('editor');
  });

  it('says the price in one currency only, never both, once the visitor is known', () => {
    const usd = [freeAnswer(priceCopy(Currency.Usd)), ...faqFor(priceCopy(Currency.Usd)).map((f) => f.a), pricingMeta(priceCopy(Currency.Usd)).description, pricingMeta(priceCopy(Currency.Usd)).title].join(' ');

    expect(usd).toContain('$15');
    expect(usd).not.toContain('€');
    expect(freeAnswer(priceCopy(Currency.Eur))).toContain('€15');
    expect(freeAnswer(priceCopy(Currency.Eur))).not.toContain('$');
  });

  it('names both currencies where the visitor cannot be known', () => {
    expect(freeAnswer(priceCopyAny())).toContain('€15 or $15');
    expect(pricingMeta(priceCopyAny()).description).toContain('€15 or $15 per editor a month, or €12 or $12 billed annually');
  });

  it('puts the price of the visitor currency in the structured data offers', () => {
    const offers = (currency: Currency) => {
      const blocks = [...homeJsonLd(currency).matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));

      return blocks.find((b) => b['@type'] === 'SoftwareApplication').offers;
    };

    expect(offers(Currency.Usd)).toEqual(expect.arrayContaining([expect.objectContaining({ price: 15, priceCurrency: 'USD' })]));
    expect(offers(Currency.Eur)).toEqual(expect.arrayContaining([expect.objectContaining({ price: 15, priceCurrency: 'EUR' })]));
  });



  it('starts a team in the app', () => {
    expect(TEAM_URL).toBe('https://oh.feega.app/app/team');
  });
});

describe('the plans', () => {
  it('free is solo and local with the full editor', () => {
    expect(FREE_LINES.join(' ')).toMatch(/full editor/);
    expect(FREE_LINES).toContain('Read-only share links');
    expect(FREE_LINES).toContain('Flows');
    expect(FREE_LINES.join(' ')).not.toMatch(/realtime/);
  });

  it('pro lists what it unlocks and marks the cloud machine as coming soon', () => {
    const lines = teamLines(Currency.Eur);

    expect(lines).toContain('Editing together in realtime');
    expect(lines).toContain('Studio for clients');
    expect(lines).toContain('Team workspace: synced projects and roles');
    expect(lines).toContain('Cloud machine (coming soon)');
    expect(lines).toContain('€5 of compute included per editor (coming soon)');
    expect(lines).toContain('7-day free trial');
  });

  it('the free answer says what Pro costs and that clients are free', () => {
    expect(freeAnswer(priceCopyAny())).toMatch(/€15 or \$15 per editor a month/);
    expect(freeAnswer(priceCopyAny())).toMatch(/Clients and viewers are free/);
  });

  it('compares free and pro row by row, with the cloud machine marked coming soon', () => {
    expect(COMPARE_ROWS.map((row) => row[0])).toContain('Clients and viewers');
    expect(COMPARE_ROWS.find((row) => row[0] === 'Cloud machine')).toEqual(['Cloud machine', 'No', 'Yes (coming soon)']);
  });

  it('the pricing faq has five questions: editors, local and cloud, compute hours, credits and trial', () => {
    const questions = pricingFaqFor(Currency.Eur).map((item) => item.q);

    expect(questions).toEqual(['Who counts as an editor?', 'What is the difference between local and cloud?', 'What are compute hours?', 'Do I need AI credits?', 'Is there a trial?']);
    expect(pricingFaqFor(Currency.Eur).map((item) => item.a).join(' ')).not.toContain(';');
  });

  it('shows no notes under the price cards', () => {
    const grid = readFileSync('src/lib/site/pricing/PriceGrid.svelte', 'utf8');
    expect(grid).not.toContain('class="start"');
  });
});

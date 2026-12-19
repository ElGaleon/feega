import type { Currency } from '../../../../../packages/pricing/src/currency';
import { ANNUAL_SAVING_PERCENT, formatMoney, priceCopy, type PriceCopy } from '../../../../../packages/pricing/src/prices';
import {
  AI_CREDIT_MARKUP_PERCENT,
  AI_CREDIT_TIERS,
  COMPUTE_TIERS,
  INCLUDED_COMPUTE_PER_EDITOR,
  PRO_TRIAL_DAYS
} from '../../../../../packages/pricing/src/plans';

export type CloudPlan = {
  name: string;
  per: string;
};

export const PLAN: CloudPlan = {
  name: 'Pro',
  per: 'editor'
};

export const COMING_SOON = 'coming soon';

export const PAY_LINE = 'Free when you work alone. Pay when you work together.';

export const priceLabel = (currency: Currency): string => priceCopy(currency).monthly;

export const priceUnit = (plan: CloudPlan): string => `/ ${plan.per} / month`;

export const FREE_FOR = 'Solo and local. The full editor, free.';

export const FREE_LINES = [
  'The full editor',
  'Agents with your own Claude or ChatGPT subscription',
  'Flows',
  'Local use: VS Code extension, npx feega and the desktop app',
  'Read-only share links',
  'Open source, Apache-2.0'
] as const;

export const TEAM_FOR = 'For people who work together.';

export const teamLines = (currency: Currency): string[] => [
  'Everything in Free',
  'Editing together in realtime',
  'Studio for clients',
  'Team workspace: synced projects and roles',
  `Cloud machine (${COMING_SOON})`,
  `${formatMoney(INCLUDED_COMPUTE_PER_EDITOR, currency)} of compute included per editor (${COMING_SOON})`,
  `${PRO_TRIAL_DAYS}-day free trial`
];

export const BANDS_NOTE = `Each band is priced on its own. Annual billing takes ${ANNUAL_SAVING_PERCENT}% off editors and compute.`;

export const COMPARE_HEAD = ['', 'Free', 'Pro'] as const;

export const COMPARE_ROWS: readonly (readonly [string, string, string])[] = [
  ['The full editor and Flows', 'Yes', 'Yes'],
  ['Your own Claude or ChatGPT agent', 'Yes', 'Yes'],
  ['Editing together in realtime', 'No', 'Yes'],
  ['Studio for clients', 'No', 'Yes'],
  ['Team workspace and roles', 'No', 'Yes'],
  ['Cloud machine', 'No', `Yes (${COMING_SOON})`],
  ['Clients and viewers', 'Free', 'Free']
];

export const freeAnswer = (price: PriceCopy): string =>
  `Yes. The editor is free: the VS Code extension, npx feega and the desktop app, with Flows and read-only share links. Bring your own agent with your Claude or ChatGPT subscription, no credits needed. Free is solo and local. Editing together in realtime, Studio for clients, the team workspace and a cloud machine (${COMING_SOON}) are Pro, ${price.monthly} per editor a month or ${price.annual} billed annually, with a ${PRO_TRIAL_DAYS}-day trial, and cheaper per editor as the team grows. Clients and viewers are free.`;

export const pricingFaqFor = (currency: Currency) => {
  const price = priceCopy(currency);
  const money = (amount: number) => formatMoney(amount, currency);
  const [standard, advanced, scale] = COMPUTE_TIERS.slice(1);

  return [
    {
      q: 'Who counts as an editor?',
      a: `Anyone who edits the code in your workspace, designers and developers alike. Pro starts at ${price.monthly} per editor a month and gets cheaper per editor as the team grows. Clients who edit content in Studio and viewers are free and never count.`
    },
    {
      q: 'What is the difference between local and cloud?',
      a: `Local runs on your own machine and is free. A cloud machine is one we run for your workspace, so your team shares the same running app and agents. It is ${COMING_SOON}, and Pro includes ${money(INCLUDED_COMPUTE_PER_EDITOR)} of compute per editor.`
    },
    {
      q: 'What are compute hours?',
      a: `The time your cloud machine runs. Pro includes about 20 hours of a 2 vCPU and 4 GB machine per editor. Upgrades add hours, machines at once and memory: ${standard.name} +${money(standard.extraPerMonth ?? 0)}, ${advanced.name} +${money(advanced.extraPerMonth ?? 0)}, ${scale.name} +${money(scale.extraPerMonth ?? 0)} a month. They are ${COMING_SOON}.`
    },
    {
      q: 'Do I need AI credits?',
      a: `No. Feega has no model of its own, and agents run on your own Claude or ChatGPT subscription on every plan. Credits are an optional second subscription for when you want Feega to run the model for you: ${AI_CREDIT_TIERS.map((tier) => `${tier.name} ${money(tier.perMonth)}`).join(', ')} a month, with a ${AI_CREDIT_MARKUP_PERCENT}% markup over the provider price. They are ${COMING_SOON}.`
    },
    {
      q: 'Is there a trial?',
      a: `Pro has a ${PRO_TRIAL_DAYS}-day free trial. Annual billing takes ${ANNUAL_SAVING_PERCENT}% off.`
    }
  ];
};

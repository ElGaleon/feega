export const AGENCIES_PATH = '/agencies';

export const AGENCIES_EMAIL = 'hi@feega.app';

export const AGENCIES_META = {
  title: 'Let clients edit their site, keep the code yours | Feega',
  description: 'Clients edit the live site visually, you approve, the change is a commit. No CMS, no VPS, no lock-in. Works with Vercel, Cloudflare and Netlify from a GitHub repo. Early access.'
} as const;

export const AGENCIES_HERO = {
  title: 'let clients edit their site. keep the code yours.',
  lead: 'No CMS to set up, no VPS to run, no lock-in. Your client clicks the live site and edits it. You approve. The code stays in your repo.',
  hosts: 'Works with sites on Vercel, Cloudflare and Netlify, from a GitHub repo.'
} as const;

export const AGENCIES_STEPS = [
  { title: 'you mark what is editable', copy: 'Pick the text and images a client may change. Everything else stays locked.' },
  { title: 'your client clicks and edits', copy: 'They open the real site, click a heading or a photo, and change it. No code, no dashboard.' },
  { title: 'you approve, it ships', copy: 'The edit arrives as a commit in your repo. Merge it and your host redeploys.' }
] as const;

export const AGENCIES_COMPARE = [
  { name: 'a headless CMS', cost: 'An extra service to pay for and keep running, plus schema work for every site.' },
  { name: 'Webflow or Framer', cost: 'Lock-in, and the site has to be rebuilt there first.' },
  { name: 'changes by email', cost: 'You stay the bottleneck for every typo and every price.' }
] as const;

export const AGENCIES_TODAY = [
  'Click-to-edit on the real running site',
  'Every change committed to your GitHub repo, so Vercel or Cloudflare redeploys',
  'Feega Cloud: open a repo in the browser, nothing to install',
  'Live share links, comments and cursors'
] as const;

export const AGENCIES_SOON =
  'Coming soon: the client role and the approval flow. Early access is how we decide what to build first.';

export const AGENCIES_PRICING = 'Planned pricing: per agency, unlimited clients.';

export const AGENCY_SIZES = ['Just me', '2 to 5 people', '6 to 20 people', 'More than 20'] as const;

export const AGENCIES_CTA = {
  early: 'Get early access',
  call: 'Book a 15-min call'
} as const;

export const HOME_AGENCIES = {
  eyebrow: 'for agencies',
  title: 'let clients edit their site. keep the code yours.',
  steps: ['you mark what is editable', 'your client edits the live site', 'you approve, it is a commit'],
  link: 'learn more'
} as const;

export type LeadForm = { email: string; size: string; sites: string };

export const leadMailto = (form: LeadForm): string => {
  const subject = 'Feega for agencies: early access';
  const body = [`Email: ${form.email}`, `Agency size: ${form.size}`, `Client sites: ${form.sites}`].join('\n');

  return `mailto:${AGENCIES_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};

export const CALL_MAILTO = `mailto:${AGENCIES_EMAIL}?subject=${encodeURIComponent('Feega for agencies: 15-min call')}`;

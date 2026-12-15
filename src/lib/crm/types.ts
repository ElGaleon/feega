import type { Stage } from './stages';

export enum PartyKind {
  Person = 'person',
  Company = 'company'
}

export enum Channel {
  Email = 'email',
  Linkedin = 'linkedin',
  X = 'x',
  ContactForm = 'contact_form'
}

export enum EventKind {
  EmailSent = 'email_sent',
  FollowUp = 'follow_up',
  Reply = 'reply',
  Call = 'call',
  Note = 'note',
  StageChange = 'stage_change'
}

type Entry<Id> = { id: Id; label: string };

export const PARTIES: readonly Entry<PartyKind>[] = [
  { id: PartyKind.Person, label: 'Person' },
  { id: PartyKind.Company, label: 'Company' }
];

export const CHANNELS: readonly Entry<Channel>[] = [
  { id: Channel.Email, label: 'Email' },
  { id: Channel.Linkedin, label: 'LinkedIn' },
  { id: Channel.X, label: 'X' },
  { id: Channel.ContactForm, label: 'Contact form' }
];

const CHANNEL_ALIASES: Record<string, Channel> = {
  email: Channel.Email,
  linkedin: Channel.Linkedin,
  x: Channel.X,
  twitter: Channel.X,
  contact_form: Channel.ContactForm,
  form: Channel.ContactForm
};

const labelIn = <Id extends string>(entries: readonly Entry<Id>[], id: Id) => entries.find((entry) => entry.id === id)?.label ?? id;

export const partyLabel = (kind: PartyKind) => labelIn(PARTIES, kind);

export const channelLabel = (channel: Channel) => labelIn(CHANNELS, channel);

export const isPartyKind = (value: string): value is PartyKind => PARTIES.some((entry) => entry.id === value);

export const isChannel = (value: string): value is Channel => CHANNELS.some((entry) => entry.id === value);

export function channelOf(value: string): Channel | null {
  const key = value.trim().toLowerCase();
  const named = CHANNEL_ALIASES[key];

  if (named) {
    return named;
  }

  if (key.includes('linkedin.com')) {
    return Channel.Linkedin;
  }

  if (key.includes('twitter.com') || key.includes('x.com/')) {
    return Channel.X;
  }

  if (/^https?:\/\//.test(key) && key.includes('contact')) {
    return Channel.ContactForm;
  }

  return null;
}

export type Contact = {
  id: string;
  name: string;
  kind: PartyKind;
  company: string | null;
  role: string | null;
  email: string | null;
  website: string | null;
  sourceUrl: string | null;
  profileUrl: string | null;
  contactFormUrl: string | null;
  country: string | null;
  channel: Channel | null;
  stack: string | null;
  hook: string | null;
  hookSource: string | null;
  hookAt: string | null;
  fitReason: string | null;
  tags: string[];
  stage: Stage;
  nextAction: string | null;
  nextActionAt: string | null;
  score: number | null;
  dealValueEur: number | null;
  lostReason: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
  lastContactedAt: string | null;
};

export type ContactDraft = Pick<
  Contact,
  | 'name'
  | 'kind'
  | 'company'
  | 'role'
  | 'email'
  | 'website'
  | 'sourceUrl'
  | 'profileUrl'
  | 'contactFormUrl'
  | 'country'
  | 'channel'
  | 'stack'
  | 'hook'
  | 'hookSource'
  | 'hookAt'
  | 'fitReason'
  | 'tags'
  | 'nextAction'
  | 'nextActionAt'
  | 'score'
  | 'dealValueEur'
  | 'lostReason'
  | 'notes'
> & { stage?: Stage };

export type ContactPatch = Partial<ContactDraft> & { lastContactedAt?: string };

export type CrmEvent = {
  id: string;
  contactId: string;
  kind: EventKind;
  body: string;
  channel: Channel | null;
  templateId: string | null;
  at: string;
};

export type NewEvent = Omit<CrmEvent, 'id' | 'channel' | 'templateId'> & Partial<Pick<CrmEvent, 'channel' | 'templateId'>>;

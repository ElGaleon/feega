import { createServiceRoleDb } from '$lib/server/db/client';
import { SERVICE_ROLE_USES } from '$lib/server/db/service-role-uses';
import type { EmailTemplate, EmailTemplateDraft, TemplateAudience } from '$lib/crm/email-templates';
import type { CostStatus, Influencer, InfluencerDraft, InfluencerEvent, InfluencerEventKind, InfluencerPatch, InfluencerStage, NewInfluencerEvent, Platform } from '$lib/crm/influencers';
import { PartyKind, isChannel, type Contact, type ContactDraft, type ContactPatch, type CrmEvent, type NewEvent } from '$lib/crm/types';
import { Stage } from '$lib/crm/stages';
import { CONTACT_OUTREACH_COLUMNS, EVENT_OUTREACH_COLUMNS, INFLUENCER_HANDLE_COLUMN, dropColumns, eventBeforeOutreachColumns, isCheckViolation, isMissingColumn } from './optional-columns';
import type { CrmRepository } from './port';

const USE = SERVICE_ROLE_USES.find((use) => use.path.startsWith('src/lib/server/crm/supabase-repo.ts'));

const CONTACTS = 'crm_contacts';
const EVENTS = 'crm_events';
const INFLUENCERS = 'crm_influencers';
const INFLUENCER_EVENTS = 'crm_influencer_events';
const TEMPLATES = 'crm_email_templates';
const MEMBERS = 'orgs_members';
const NO_ORG = 'The admin has no organization.';

type ContactRow = {
  id: string;
  name: string;
  kind?: string;
  company: string | null;
  role: string | null;
  email: string | null;
  website: string | null;
  source_url: string | null;
  profile_url: string | null;
  contact_form_url?: string | null;
  country: string | null;
  channel?: string | null;
  stack?: string | null;
  hook?: string | null;
  hook_source?: string | null;
  hook_at?: string | null;
  fit_reason?: string | null;
  tags: string[];
  stage: string;
  next_action: string | null;
  next_action_at: string | null;
  score: number | null;
  deal_value_eur?: number | string | null;
  lost_reason?: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
  last_contacted_at: string | null;
};

type InfluencerRow = {
  id: string;
  name: string;
  platform: string;
  handle?: string | null;
  url: string | null;
  audience: string | null;
  topic: string | null;
  cost_eur: number | string | null;
  cost_note: string | null;
  cost_status: string;
  cost_source_url: string | null;
  contact_email: string | null;
  contact_url: string | null;
  country: string | null;
  fit_score: number | null;
  avg_views: number | null;
  reach: number | null;
  avg_comments: number | null;
  engagement_rate: number | string | null;
  metrics_source_url: string | null;
  metrics_note: string | null;
  why: string;
  notes: string;
  stage: string;
  created_at: string;
  updated_at: string;
  last_contacted_at: string | null;
};

type TemplateRow = { id: string; name: string; audience: string; subject: string; body: string; created_at: string; updated_at: string };
type InfluencerEventRow = { id: string; influencer_id: string; kind: string; body: string; at: string };
type EventRow = { id: string; contact_id: string; kind: string; body: string; channel?: string | null; template_id?: string | null; at: string };
type Answer<T> = PromiseLike<{ data: T | null; error: unknown }>;
type Query<T> = Answer<T> & {
  eq: (column: string, value: string) => Query<T>;
  delete: () => Query<T>;
  order: (column: string, options?: { ascending: boolean }) => Query<T>;
  limit: (count: number) => Query<T>;
  select: () => Query<T>;
  maybeSingle: () => Answer<T extends (infer Row)[] ? Row : T>;
};
type Table<Row> = {
  select: (columns?: string) => Query<Row[]>;
  insert: (rows: object | object[]) => Query<Row[]>;
  update: (patch: object) => Query<Row[]>;
  delete: () => Query<Row[]>;
};

const table = <Row>(name: string) => {
  if (!USE) {
    throw new Error('crm service role use not declared');
  }

  return (createServiceRoleDb(USE) as unknown as { from: (name: string) => Table<Row> }).from(name);
};

async function settled<T>(answer: Answer<T>): Promise<T> {
  const { data, error } = await answer;
  if (error) {
    throw error;
  }

  return data as T;
}

const moneyOf = (value: number | string | null | undefined) => (value == null || value === '' ? null : Number(value));

const contactOf = (row: ContactRow): Contact => ({
  id: row.id,
  name: row.name,
  kind: row.kind === PartyKind.Company ? PartyKind.Company : PartyKind.Person,
  company: row.company,
  role: row.role,
  email: row.email,
  website: row.website,
  sourceUrl: row.source_url,
  profileUrl: row.profile_url,
  contactFormUrl: row.contact_form_url ?? null,
  country: row.country,
  channel: row.channel && isChannel(row.channel) ? row.channel : null,
  stack: row.stack ?? null,
  hook: row.hook ?? null,
  hookSource: row.hook_source ?? null,
  hookAt: row.hook_at ?? null,
  fitReason: row.fit_reason ?? null,
  tags: row.tags,
  stage: row.stage as Stage,
  nextAction: row.next_action,
  nextActionAt: row.next_action_at,
  score: row.score,
  dealValueEur: moneyOf(row.deal_value_eur),
  lostReason: row.lost_reason ?? null,
  notes: row.notes,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  lastContactedAt: row.last_contacted_at
});

const eventOf = (row: EventRow): CrmEvent => ({
  id: row.id,
  contactId: row.contact_id,
  kind: row.kind as CrmEvent['kind'],
  body: row.body,
  channel: row.channel && isChannel(row.channel) ? row.channel : null,
  templateId: row.template_id ?? null,
  at: row.at
});

const influencerOf = (row: InfluencerRow): Influencer => ({
  id: row.id,
  name: row.name,
  platform: row.platform as Platform,
  handle: row.handle ?? null,
  url: row.url,
  audience: row.audience,
  topic: row.topic,
  costEur: row.cost_eur === null ? null : Number(row.cost_eur),
  costNote: row.cost_note,
  costStatus: row.cost_status as CostStatus,
  costSourceUrl: row.cost_source_url,
  contactEmail: row.contact_email,
  contactUrl: row.contact_url,
  country: row.country,
  fitScore: row.fit_score,
  avgViews: row.avg_views,
  reach: row.reach,
  avgComments: row.avg_comments,
  engagementRate: row.engagement_rate === null ? null : Number(row.engagement_rate),
  metricsSourceUrl: row.metrics_source_url,
  metricsNote: row.metrics_note,
  why: row.why,
  notes: row.notes,
  stage: row.stage as InfluencerStage,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  lastContactedAt: row.last_contacted_at
});

const influencerEventOf = (row: InfluencerEventRow): InfluencerEvent => ({ id: row.id, influencerId: row.influencer_id, kind: row.kind as InfluencerEventKind, body: row.body, at: row.at });

const templateOf = (row: TemplateRow): EmailTemplate => ({ id: row.id, name: row.name, audience: row.audience as TemplateAudience, subject: row.subject, body: row.body, createdAt: row.created_at, updatedAt: row.updated_at });

const COLUMNS: Record<keyof ContactPatch, string> = {
  name: 'name',
  kind: 'kind',
  company: 'company',
  role: 'role',
  email: 'email',
  website: 'website',
  sourceUrl: 'source_url',
  profileUrl: 'profile_url',
  contactFormUrl: 'contact_form_url',
  country: 'country',
  channel: 'channel',
  stack: 'stack',
  hook: 'hook',
  hookSource: 'hook_source',
  hookAt: 'hook_at',
  fitReason: 'fit_reason',
  tags: 'tags',
  nextAction: 'next_action',
  nextActionAt: 'next_action_at',
  score: 'score',
  dealValueEur: 'deal_value_eur',
  lostReason: 'lost_reason',
  notes: 'notes',
  stage: 'stage',
  lastContactedAt: 'last_contacted_at'
};

const INFLUENCER_COLUMNS: Record<keyof InfluencerPatch, string> = {
  name: 'name',
  platform: 'platform',
  handle: 'handle',
  url: 'url',
  audience: 'audience',
  topic: 'topic',
  costEur: 'cost_eur',
  costNote: 'cost_note',
  costStatus: 'cost_status',
  costSourceUrl: 'cost_source_url',
  contactEmail: 'contact_email',
  contactUrl: 'contact_url',
  country: 'country',
  fitScore: 'fit_score',
  avgViews: 'avg_views',
  reach: 'reach',
  avgComments: 'avg_comments',
  engagementRate: 'engagement_rate',
  metricsSourceUrl: 'metrics_source_url',
  metricsNote: 'metrics_note',
  why: 'why',
  notes: 'notes',
  stage: 'stage',
  lastContactedAt: 'last_contacted_at'
};

const influencerRowOf = (values: InfluencerPatch) =>
  Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined).map(([key, value]) => [INFLUENCER_COLUMNS[key as keyof InfluencerPatch], value]));

const insertInfluencerRow = (orgId: string, draft: InfluencerDraft) => ({ org_id: orgId, ...influencerRowOf(draft) });

const rowOf = (values: ContactPatch) => Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined).map(([key, value]) => [COLUMNS[key as keyof ContactPatch], value]));

const insertRow = (orgId: string, draft: ContactDraft) => ({ org_id: orgId, ...rowOf(draft) });

async function onceMore<T>(run: () => Promise<T>, again: () => Promise<T>, againWhen: (error: unknown) => boolean): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (!againWhen(error)) {
      throw error;
    }

    return again();
  }
}

export const crmRepo: CrmRepository = {
  orgIdOf: async (userId) => {
    const rows = await settled(table<{ org_id: string }>(MEMBERS).select('org_id').eq('user_id', userId).order('created_at').limit(1));
    if (!rows?.[0]) {
      throw new Error(NO_ORG);
    }

    return rows[0].org_id;
  },

  listContacts: async (orgId) => (await settled(table<ContactRow>(CONTACTS).select().eq('org_id', orgId))).map(contactOf),

  getContact: async (orgId, id) => {
    const row = await settled(table<ContactRow>(CONTACTS).select().eq('org_id', orgId).eq('id', id).maybeSingle());

    return row ? contactOf(row) : null;
  },

  insertContacts: async (orgId, drafts) => {
    const rows = drafts.map((draft) => insertRow(orgId, draft));
    const saved = await onceMore(
      () => settled(table<ContactRow>(CONTACTS).insert(rows).select()),
      () => settled(table<ContactRow>(CONTACTS).insert(rows.map((row) => dropColumns(row, CONTACT_OUTREACH_COLUMNS))).select()),
      isMissingColumn
    );

    return saved.map(contactOf);
  },

  updateContact: async (orgId, id, patch) => {
    const row = { ...rowOf(patch), updated_at: new Date().toISOString() };
    const write = (values: Record<string, unknown>) =>
      settled(table<ContactRow>(CONTACTS).update(values).eq('org_id', orgId).eq('id', id).select().maybeSingle());
    const saved = await onceMore(() => write(row), () => write(dropColumns(row, CONTACT_OUTREACH_COLUMNS)), isMissingColumn);

    return saved ? contactOf(saved) : null;
  },

  listEvents: async (orgId, contactId) => {
    const query = table<EventRow>(EVENTS).select().eq('org_id', orgId);

    return (await settled(contactId ? query.eq('contact_id', contactId) : query)).map(eventOf);
  },

  addEvent: async (orgId, event: NewEvent) => {
    const row = { org_id: orgId, contact_id: event.contactId, kind: event.kind, body: event.body, at: event.at, channel: event.channel ?? null, template_id: event.templateId ?? null };

    await onceMore(
      () => settled(table<EventRow>(EVENTS).insert(row)),
      () => settled(table<EventRow>(EVENTS).insert(eventBeforeOutreachColumns(row))),
      (error) => isMissingColumn(error) || isCheckViolation(error)
    );
  },

  listInfluencers: async (orgId) => (await settled(table<InfluencerRow>(INFLUENCERS).select().eq('org_id', orgId))).map(influencerOf),

  getInfluencer: async (orgId, id) => {
    const row = await settled(table<InfluencerRow>(INFLUENCERS).select().eq('org_id', orgId).eq('id', id).maybeSingle());

    return row ? influencerOf(row) : null;
  },

  insertInfluencers: async (orgId, drafts) => {
    const rows = drafts.map((draft) => insertInfluencerRow(orgId, draft));
    const saved = await onceMore(
      () => settled(table<InfluencerRow>(INFLUENCERS).insert(rows).select()),
      () => settled(table<InfluencerRow>(INFLUENCERS).insert(rows.map((row) => dropColumns(row, INFLUENCER_HANDLE_COLUMN))).select()),
      isMissingColumn
    );

    return saved.map(influencerOf);
  },

  updateInfluencer: async (orgId, id, patch) => {
    const row = { ...influencerRowOf(patch), updated_at: new Date().toISOString() };
    const write = (values: Record<string, unknown>) =>
      settled(table<InfluencerRow>(INFLUENCERS).update(values).eq('org_id', orgId).eq('id', id).select().maybeSingle());
    const saved = await onceMore(() => write(row), () => write(dropColumns(row, INFLUENCER_HANDLE_COLUMN)), isMissingColumn);

    return saved ? influencerOf(saved) : null;
  },

  listInfluencerEvents: async (orgId, influencerId) =>
    (await settled(table<InfluencerEventRow>(INFLUENCER_EVENTS).select().eq('org_id', orgId).eq('influencer_id', influencerId))).map(influencerEventOf),

  addInfluencerEvent: async (orgId, event: NewInfluencerEvent) => {
    await settled(table<InfluencerEventRow>(INFLUENCER_EVENTS).insert({ org_id: orgId, influencer_id: event.influencerId, kind: event.kind, body: event.body, at: event.at }));
  },

  listTemplates: async (orgId) => (await settled(table<TemplateRow>(TEMPLATES).select().eq('org_id', orgId))).map(templateOf),

  getTemplate: async (orgId, id) => {
    const row = await settled(table<TemplateRow>(TEMPLATES).select().eq('org_id', orgId).eq('id', id).maybeSingle());

    return row ? templateOf(row) : null;
  },

  insertTemplates: async (orgId, drafts) =>
    (await settled(table<TemplateRow>(TEMPLATES).insert(drafts.map((draft) => ({ org_id: orgId, ...draft }))).select())).map(templateOf),

  updateTemplate: async (orgId, id, draft: EmailTemplateDraft) => {
    const row = await settled(table<TemplateRow>(TEMPLATES).update({ ...draft, updated_at: new Date().toISOString() }).eq('org_id', orgId).eq('id', id).select().maybeSingle());

    return row ? templateOf(row) : null;
  },

  deleteTemplate: async (orgId, id) => (await settled(table<TemplateRow>(TEMPLATES).delete().eq('org_id', orgId).eq('id', id).select())).length > 0
};

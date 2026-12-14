import type { Filters } from './board';
import { Stage, isStage } from './stages';
import { Channel, EventKind, PartyKind, channelOf, isChannel, isPartyKind, type ContactDraft } from './types';

type Failure = { ok: false; error: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MIN_SCORE = 1;
const MAX_SCORE = 5;
const LOGGABLE: readonly string[] = [EventKind.EmailSent, EventKind.FollowUp, EventKind.Reply, EventKind.Call, EventKind.Note];

const text = (form: URLSearchParams, name: string) => form.get(name)?.trim() || null;

const scoreIn = (value: string | null) => {
  const score = Number(value);

  return Number.isInteger(score) && score >= MIN_SCORE && score <= MAX_SCORE ? score : null;
};

function moneyIn(value: string | null): { ok: true; value: number | null } | Failure {
  if (!value) {
    return { ok: true, value: null };
  }

  const amount = Number(value);

  return Number.isFinite(amount) && amount >= 0 ? { ok: true, value: amount } : { ok: false, error: 'Deal value is a number in euro.' };
}

export function parseContactForm(form: URLSearchParams): { ok: true; draft: ContactDraft } | Failure {
  const name = text(form, 'name');
  const email = text(form, 'email');
  const day = text(form, 'next_action_at');
  const hookAt = text(form, 'hook_at');
  const score = text(form, 'score');
  const kind = text(form, 'kind');
  const channel = text(form, 'channel');
  const deal = moneyIn(text(form, 'deal_value_eur'));

  if (!name) {
    return { ok: false, error: 'Name is required.' };
  }
  if (email && !EMAIL.test(email)) {
    return { ok: false, error: 'Email is not valid.' };
  }
  if ((day && !DAY.test(day)) || (hookAt && !DAY.test(hookAt))) {
    return { ok: false, error: 'Date must be YYYY-MM-DD.' };
  }
  if (score && scoreIn(score) === null) {
    return { ok: false, error: 'Score is 1 to 5.' };
  }
  if (kind && !isPartyKind(kind)) {
    return { ok: false, error: 'Unknown kind.' };
  }
  if (channel && !isChannel(channel)) {
    return { ok: false, error: 'Unknown channel.' };
  }
  if (!deal.ok) {
    return deal;
  }

  return {
    ok: true,
    draft: {
      name,
      kind: kind && isPartyKind(kind) ? kind : PartyKind.Person,
      company: text(form, 'company'),
      role: text(form, 'role'),
      email,
      website: text(form, 'website'),
      sourceUrl: text(form, 'source_url'),
      profileUrl: text(form, 'profile_url'),
      contactFormUrl: text(form, 'contact_form_url'),
      country: text(form, 'country'),
      channel: channel && isChannel(channel) ? channel : null,
      stack: text(form, 'stack'),
      hook: text(form, 'hook'),
      hookSource: text(form, 'hook_source'),
      hookAt,
      fitReason: text(form, 'fit_reason'),
      tags: (form.get('tags') ?? '').split(',').map((tag) => tag.trim()).filter(Boolean),
      nextAction: text(form, 'next_action'),
      nextActionAt: day,
      score: scoreIn(score),
      dealValueEur: deal.value,
      lostReason: text(form, 'lost_reason'),
      notes: form.get('notes')?.trim() ?? ''
    }
  };
}

export function parseEventForm(form: URLSearchParams): { ok: true; kind: EventKind; body: string; channel: Channel | null; templateId: string | null } | Failure {
  const kind = form.get('kind') ?? '';
  const channel = text(form, 'channel');
  const templateId = text(form, 'template_id');

  if (!LOGGABLE.includes(kind)) {
    return { ok: false, error: 'Unknown event.' };
  }
  if (channel && !isChannel(channel) && !channelOf(channel)) {
    return { ok: false, error: 'Unknown channel.' };
  }
  if (templateId && !UUID.test(templateId)) {
    return { ok: false, error: 'Unknown template.' };
  }

  const resolved = channel ? (isChannel(channel) ? channel : channelOf(channel)) : null;

  return { ok: true, kind: kind as EventKind, body: form.get('body')?.trim() ?? '', channel: resolved, templateId };
}

export function parseStageForm(form: URLSearchParams): { ok: true; stage: Stage } | Failure {
  const stage = form.get('stage') ?? '';

  return isStage(stage) ? { ok: true, stage } : { ok: false, error: 'Unknown stage.' };
}

export function parseFilters(params: URLSearchParams): Filters {
  const stage = params.get('stage') ?? '';
  const tag = params.get('tag')?.trim();
  const minScore = scoreIn(params.get('score'));
  const search = params.get('q')?.trim();

  return {
    ...(isStage(stage) ? { stage } : {}),
    ...(tag ? { tag } : {}),
    ...(minScore ? { minScore } : {}),
    ...(search ? { search } : {})
  };
}

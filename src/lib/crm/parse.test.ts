import { describe, expect, it } from 'vitest';
import { Stage } from './stages';
import { Channel, EventKind, PartyKind } from './types';
import { parseContactForm, parseEventForm, parseFilters, parseStageForm } from './parse';

const form = (entries: Record<string, string>) => new URLSearchParams(entries);

describe('parseContactForm', () => {
  it('reads every field, trimming and turning blanks into null', () => {
    const parsed = parseContactForm(form({
      name: ' Marta ',
      kind: 'company',
      company: 'Studio',
      role: '',
      email: 'marta@studio.test',
      channel: 'linkedin',
      stack: 'Next.js',
      hook: ' Saw the rebuild ',
      hook_source: 'https://x.test/post',
      hook_at: '2026-12-01',
      fit_reason: 'ships client sites',
      contact_form_url: 'https://studio.test/contact',
      deal_value_eur: '1500',
      lost_reason: '',
      tags: 'agency, it ,',
      score: '4',
      next_action: 'Follow up',
      next_action_at: '2026-12-15',
      notes: 'met online'
    }));

    expect(parsed).toEqual({
      ok: true,
      draft: {
        name: 'Marta',
        kind: PartyKind.Company,
        company: 'Studio',
        role: null,
        email: 'marta@studio.test',
        website: null,
        sourceUrl: null,
        profileUrl: null,
        contactFormUrl: 'https://studio.test/contact',
        country: null,
        channel: Channel.Linkedin,
        stack: 'Next.js',
        hook: 'Saw the rebuild',
        hookSource: 'https://x.test/post',
        hookAt: '2026-12-01',
        fitReason: 'ships client sites',
        tags: ['agency', 'it'],
        nextAction: 'Follow up',
        nextActionAt: '2026-12-15',
        score: 4,
        dealValueEur: 1500,
        lostReason: null,
        notes: 'met online'
      }
    });
  });

  it('refuses a missing name, a bad email, a bad date and a score outside 1 to 5', () => {
    expect(parseContactForm(form({ name: '' }))).toMatchObject({ ok: false, error: 'Name is required.' });
    expect(parseContactForm(form({ name: 'A', email: 'nope' }))).toMatchObject({ ok: false, error: 'Email is not valid.' });
    expect(parseContactForm(form({ name: 'A', next_action_at: '15/12' }))).toMatchObject({ ok: false, error: 'Date must be YYYY-MM-DD.' });
    expect(parseContactForm(form({ name: 'A', score: '6' }))).toMatchObject({ ok: false, error: 'Score is 1 to 5.' });
    expect(parseContactForm(form({ name: 'A', channel: 'sms' }))).toMatchObject({ ok: false, error: 'Unknown channel.' });
    expect(parseContactForm(form({ name: 'A', deal_value_eur: '-1' }))).toMatchObject({ ok: false, error: 'Deal value is a number in euro.' });
    expect(parseContactForm(form({ name: 'A', kind: 'team' }))).toMatchObject({ ok: false, error: 'Unknown kind.' });
  });
});

describe('parseEventForm', () => {
  it('accepts the loggable kinds and keeps the body', () => {
    expect(parseEventForm(form({ kind: 'reply', body: ' said yes ' }))).toEqual({ ok: true, kind: EventKind.Reply, body: 'said yes', channel: null, templateId: null });
    expect(parseEventForm(form({ kind: 'follow_up', channel: 'email', template_id: '3d0c99ab-fb98-44ea-88ec-2173ecef5c3b' }))).toMatchObject({ ok: true, kind: EventKind.FollowUp, channel: Channel.Email, templateId: '3d0c99ab-fb98-44ea-88ec-2173ecef5c3b' });
  });

  it('never lets a stage change be logged by hand', () => {
    expect(parseEventForm(form({ kind: 'stage_change' }))).toMatchObject({ ok: false });
    expect(parseEventForm(form({ kind: 'nope' }))).toMatchObject({ ok: false });
    expect(parseEventForm(form({ kind: 'note', template_id: 'nope' }))).toMatchObject({ ok: false, error: 'Unknown template.' });
  });
});

describe('parseStageForm', () => {
  it('accepts a stage and refuses anything else', () => {
    expect(parseStageForm(form({ stage: 'trial' }))).toEqual({ ok: true, stage: Stage.Trial });
    expect(parseStageForm(form({ stage: 'won' }))).toMatchObject({ ok: false });
  });
});

describe('parseFilters', () => {
  it('reads stage, tag, score and search from the url, ignoring bad values', () => {
    expect(parseFilters(new URLSearchParams('stage=replied&tag=agency&score=3&q=%20nove%20'))).toEqual({ stage: Stage.Replied, tag: 'agency', minScore: 3, search: 'nove' });
    expect(parseFilters(new URLSearchParams('stage=zzz&score=9'))).toEqual({});
  });
});

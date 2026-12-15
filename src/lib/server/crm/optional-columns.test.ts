import { describe, expect, it } from 'vitest';
import { dropColumns, eventBeforeOutreachColumns } from './optional-columns';

describe('eventBeforeOutreachColumns', () => {
  it('drops the outreach columns and keeps an email as an email', () => {
    expect(eventBeforeOutreachColumns({ kind: 'email_sent', body: 'intro', channel: 'email', template_id: 't1', at: 'now' })).toEqual({ kind: 'email_sent', body: 'intro', at: 'now' });
  });

  it('records a follow-up as an email when the new kind is not in the database yet', () => {
    expect(eventBeforeOutreachColumns({ kind: 'follow_up', body: ' bump ', channel: 'linkedin', template_id: null })).toEqual({ kind: 'email_sent', body: 'Follow-up. bump' });
  });
});

describe('dropColumns', () => {
  it('removes only the columns the current database does not have', () => {
    expect(dropColumns({ name: 'Ana', hook: 'Saw the post', notes: 'keep' }, ['hook'])).toEqual({ name: 'Ana', notes: 'keep' });
  });
});

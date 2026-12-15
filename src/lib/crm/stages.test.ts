import { describe, expect, it } from 'vitest';
import { EventKind } from './types';
import { STAGES, Stage, isStage, stageLabel } from './stages';
import { stageAfter } from './advance';

describe('stages', () => {
  it('runs from lead to lost in the order the founder works them', () => {
    expect(STAGES.map((stage) => stage.id)).toEqual(['lead', 'contacted', 'replied', 'call_booked', 'call_done', 'trial', 'paying', 'lost']);
  });

  it('keeps lost out of the funnel', () => {
    expect(STAGES.filter((stage) => !stage.inFunnel).map((stage) => stage.id)).toEqual([Stage.Lost]);
  });

  it('labels the stages in the words the outreach uses', () => {
    expect(stageLabel(Stage.CallBooked)).toBe('Demo');
    expect(stageLabel(Stage.CallDone)).toBe('Demo done');
    expect(stageLabel(Stage.Trial)).toBe('Pilot');
    expect(stageLabel(Stage.Paying)).toBe('Won');
    expect(isStage('trial')).toBe(true);
    expect(isStage('won')).toBe(false);
  });

  it('moves a lead to contacted when an email or a follow-up goes out', () => {
    expect(stageAfter(EventKind.EmailSent, Stage.Lead)).toBe(Stage.Contacted);
    expect(stageAfter(EventKind.FollowUp, Stage.Lead)).toBe(Stage.Contacted);
    expect(stageAfter(EventKind.FollowUp, Stage.Contacted)).toBeNull();
  });

  it('moves a lead or contacted contact to replied on a reply', () => {
    expect(stageAfter(EventKind.Reply, Stage.Lead)).toBe(Stage.Replied);
    expect(stageAfter(EventKind.Reply, Stage.Contacted)).toBe(Stage.Replied);
  });

  it('never moves a contact backwards or out of lost', () => {
    expect(stageAfter(EventKind.EmailSent, Stage.Trial)).toBeNull();
    expect(stageAfter(EventKind.Reply, Stage.Lost)).toBeNull();
    expect(stageAfter(EventKind.Note, Stage.Lead)).toBeNull();
  });
});

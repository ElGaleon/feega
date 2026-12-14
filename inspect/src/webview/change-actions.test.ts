import { describe, expect, it } from 'vitest';
import { ChangeAction, ACTION_LABEL, rolesOf } from './change-actions';

describe('rolesOf', () => {
  it('has one primary action, the review', () => {
    expect(rolesOf({ reviewed: false }).primary).toBe(ChangeAction.Review);
  });

  it('keeps Open and Diff as the ghost secondaries, in that order', () => {
    expect(rolesOf({ reviewed: false }).secondary).toEqual([ChangeAction.Open, ChangeAction.Diff]);
  });

  it('keeps revert apart, as the tertiary', () => {
    const roles = rolesOf({ reviewed: false });

    expect(roles.tertiary).toBe(ChangeAction.Revert);
    expect([roles.primary, ...roles.secondary]).not.toContain(ChangeAction.Revert);
  });

  it('never gives one action two roles', () => {
    const roles = rolesOf({ reviewed: true });
    const all = [roles.primary, ...roles.secondary, roles.tertiary];

    expect(new Set(all).size).toBe(all.length);
  });

  it('names the review button after what it will do next', () => {
    expect(ACTION_LABEL[ChangeAction.Review]).toBe('Ask agent to review');
    expect(rolesOf({ reviewed: true }).primaryLabel).toBe('Review again');
    expect(rolesOf({ reviewed: false }).primaryLabel).toBe('Ask agent to review');
  });
});

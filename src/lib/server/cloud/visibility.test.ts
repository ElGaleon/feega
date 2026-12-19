import { describe, expect, it } from 'vitest';
import { isVisibility, mayVisit, needsCloud, Visibility } from './visibility';

describe('visibility rules', () => {
  it('anyone with the link needs no Cloud plan and lets every signed-in user in', () => {
    expect(needsCloud(Visibility.Link)).toBe(false);
    expect(mayVisit(Visibility.Link, { inHostOrg: false })).toBe(true);
    expect(mayVisit(Visibility.Link, { inHostOrg: true })).toBe(true);
  });

  it('collaborators only needs a Cloud plan and lets in the host org alone', () => {
    expect(needsCloud(Visibility.Org)).toBe(true);
    expect(mayVisit(Visibility.Org, { inHostOrg: true })).toBe(true);
    expect(mayVisit(Visibility.Org, { inHostOrg: false })).toBe(false);
  });

  it('recognises only declared visibilities', () => {
    expect(isVisibility('link')).toBe(true);
    expect(isVisibility('org')).toBe(true);
    expect(isVisibility('public')).toBe(false);
    expect(isVisibility(undefined)).toBe(false);
  });
});

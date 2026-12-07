import { describe, expect, it } from 'vitest';
import { CardAction, actionsOf } from './card-actions';

describe('actionsOf', () => {
  it('leads with the browser when there is a repo, and keeps desktop in the overflow', () => {
    expect(actionsOf({ repo: 'ada/site', liveLinkId: null, device: null })).toEqual({ primary: CardAction.OpenBrowser, overflow: [CardAction.OpenDesktop] });
  });

  it('leads with desktop when there is no repo', () => {
    expect(actionsOf({ repo: null, liveLinkId: null, device: null })).toEqual({ primary: CardAction.OpenDesktop, overflow: [] });
  });

  it('puts copy live link in the overflow only when a live link exists', () => {
    expect(actionsOf({ repo: 'ada/site', liveLinkId: 'l1', device: null }).overflow).toEqual([CardAction.OpenDesktop, CardAction.CopyLive]);
    expect(actionsOf({ repo: null, liveLinkId: 'l1', device: null }).overflow).toEqual([CardAction.CopyLive]);
  });

  it('leads with the own device when one can host the project, keeping the browser as the fallback', () => {
    const device = { id: 'd1', name: 'MacBook' };

    expect(actionsOf({ repo: 'ada/site', liveLinkId: null, device })).toEqual({ primary: CardAction.OpenDevice, overflow: [CardAction.OpenBrowser, CardAction.OpenDesktop] });
    expect(actionsOf({ repo: null, liveLinkId: 'l1', device })).toEqual({ primary: CardAction.OpenDevice, overflow: [CardAction.OpenDesktop, CardAction.CopyLive] });
  });
});

import { describe, expect, it } from 'vitest';
import { ONLINE_WINDOW_MS, Platform, type Device } from './device';
import { Refusal, isOnline, refusalOf } from './openable';
import { DeviceState } from './pairing';

const NOW = Date.parse('2026-12-07T10:00:00Z');
const seen = (agoMs: number) => new Date(NOW - agoMs).toISOString();

const mac = (over: Partial<Device> = {}): Device => ({ id: 'd1', name: 'MacBook', platform: Platform.Mac, state: DeviceState.Approved, lastSeenAt: seen(1000), known: ['p1'], ...over });

describe('refusalOf', () => {
  it('lets an online approved device open a project it already knows', () => {
    expect(refusalOf(mac(), 'p1', NOW)).toBeNull();
  });

  it('refuses a project the device never opened, so the web cannot name arbitrary projects', () => {
    expect(refusalOf(mac(), 'p2', NOW)).toBe(Refusal.UnknownProject);
  });

  it('refuses a device that was not approved on the device itself', () => {
    expect(refusalOf(mac({ state: DeviceState.Pending }), 'p1', NOW)).toBe(Refusal.NotApproved);
  });

  it('refuses a revoked device before anything else', () => {
    expect(refusalOf(mac({ state: DeviceState.Revoked, known: [] }), 'p1', NOW)).toBe(Refusal.NotApproved);
  });

  it('refuses a device that stopped reporting', () => {
    expect(refusalOf(mac({ lastSeenAt: seen(ONLINE_WINDOW_MS + 1) }), 'p1', NOW)).toBe(Refusal.Offline);
    expect(refusalOf(mac({ lastSeenAt: null }), 'p1', NOW)).toBe(Refusal.Offline);
  });
});

describe('isOnline', () => {
  it('is true inside the window only', () => {
    expect(isOnline(mac({ lastSeenAt: seen(ONLINE_WINDOW_MS) }), NOW)).toBe(true);
    expect(isOnline(mac({ lastSeenAt: seen(ONLINE_WINDOW_MS + 1) }), NOW)).toBe(false);
  });
});

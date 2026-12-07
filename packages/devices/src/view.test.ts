import { describe, expect, it } from 'vitest';
import { Platform, type Device } from './device';
import { DeviceState } from './pairing';
import { viewOf } from './view';

const NOW = Date.parse('2026-12-07T10:00:00Z');
const device: Device = { id: 'd1', name: 'MacBook', platform: Platform.Mac, state: DeviceState.Approved, lastSeenAt: new Date(NOW - 1000).toISOString(), known: ['p1', 'p2'] };

describe('viewOf', () => {
  it('hides what the device knows and says whether it is online', () => {
    expect(viewOf(device, NOW)).toEqual({ id: 'd1', name: 'MacBook', platform: Platform.Mac, state: DeviceState.Approved, online: true, lastSeenAt: device.lastSeenAt });
  });

  it('is offline when it stopped reporting, and never online while pending', () => {
    expect(viewOf({ ...device, lastSeenAt: new Date(NOW - 5 * 60_000).toISOString() }, NOW).online).toBe(false);
    expect(viewOf({ ...device, state: DeviceState.Pending }, NOW).online).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { Platform, type Device } from './device';
import { DeviceState } from './pairing';
import { Runtime, chooseRuntime } from './runtime';

const NOW = Date.parse('2026-12-07T10:00:00Z');
const seen = (agoMs: number) => new Date(NOW - agoMs).toISOString();

const device = (id: string, over: Partial<Device> = {}): Device => ({ id, name: id, platform: Platform.Mac, state: DeviceState.Approved, lastSeenAt: seen(1000), known: ['p1'], ...over });

describe('chooseRuntime', () => {
  it('uses the own device when one is online and knows the project', () => {
    expect(chooseRuntime({ projectId: 'p1', devices: [device('mac')], nowMs: NOW })).toEqual({ kind: Runtime.Device, deviceId: 'mac' });
  });

  it('falls back to the cloud sandbox when no device qualifies', () => {
    expect(chooseRuntime({ projectId: 'p1', devices: [device('mac', { lastSeenAt: seen(120_000) })], nowMs: NOW })).toEqual({ kind: Runtime.Sandbox });
    expect(chooseRuntime({ projectId: 'p2', devices: [device('mac')], nowMs: NOW })).toEqual({ kind: Runtime.Sandbox });
    expect(chooseRuntime({ projectId: 'p1', devices: [], nowMs: NOW })).toEqual({ kind: Runtime.Sandbox });
  });

  it('takes the most recently seen of several devices', () => {
    const devices = [device('old', { lastSeenAt: seen(20_000) }), device('fresh', { lastSeenAt: seen(500) })];

    expect(chooseRuntime({ projectId: 'p1', devices, nowMs: NOW })).toEqual({ kind: Runtime.Device, deviceId: 'fresh' });
  });

  it('honours a device the user picked, and does not silently swap it for another', () => {
    const devices = [device('mac'), device('desk', { lastSeenAt: seen(60_000) })];

    expect(chooseRuntime({ projectId: 'p1', devices, nowMs: NOW, preferred: 'desk' })).toEqual({ kind: Runtime.Sandbox });
    expect(chooseRuntime({ projectId: 'p1', devices, nowMs: NOW, preferred: 'mac' })).toEqual({ kind: Runtime.Device, deviceId: 'mac' });
  });

  it('never picks a revoked device', () => {
    expect(chooseRuntime({ projectId: 'p1', devices: [device('mac', { state: DeviceState.Revoked })], nowMs: NOW })).toEqual({ kind: Runtime.Sandbox });
  });
});

import { describe, expect, it } from 'vitest';
import { DeviceEvent, DeviceState, canLink, step } from './pairing';

describe('pairing', () => {
  it('a new device waits for approval on the device itself', () => {
    expect(step(DeviceState.Pending, DeviceEvent.Approve)).toBe(DeviceState.Approved);
  });

  it('an approved device can be revoked, and so can one still waiting', () => {
    expect(step(DeviceState.Approved, DeviceEvent.Revoke)).toBe(DeviceState.Revoked);
    expect(step(DeviceState.Pending, DeviceEvent.Revoke)).toBe(DeviceState.Revoked);
  });

  it('a revoked device never comes back', () => {
    expect(step(DeviceState.Revoked, DeviceEvent.Approve)).toBeNull();
    expect(step(DeviceState.Revoked, DeviceEvent.Revoke)).toBeNull();
  });

  it('approving twice is refused', () => {
    expect(step(DeviceState.Approved, DeviceEvent.Approve)).toBeNull();
  });

  it('only a pending or approved device may keep a link open', () => {
    expect(canLink(DeviceState.Pending)).toBe(true);
    expect(canLink(DeviceState.Approved)).toBe(true);
    expect(canLink(DeviceState.Revoked)).toBe(false);
  });
});

import type { Device, Platform } from './device';
import { isOnline } from './openable';
import { DeviceState } from './pairing';

export type DeviceView = { id: string; name: string; platform: Platform; state: DeviceState; online: boolean; lastSeenAt: string | null };

export const viewOf = (device: Device, nowMs: number): DeviceView => ({
  id: device.id,
  name: device.name,
  platform: device.platform,
  state: device.state,
  online: device.state === DeviceState.Approved && isOnline(device, nowMs),
  lastSeenAt: device.lastSeenAt
});

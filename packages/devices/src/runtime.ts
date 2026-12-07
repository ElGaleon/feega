import type { Device } from './device';
import { refusalOf } from './openable';

export enum Runtime {
  Device = 'device',
  Sandbox = 'sandbox'
}

export type Chosen = { kind: Runtime.Device; deviceId: string } | { kind: Runtime.Sandbox };

type Ask = { projectId: string; devices: Device[]; nowMs: number; preferred?: string };

const freshest = (a: Device, b: Device) => Date.parse(b.lastSeenAt ?? '') - Date.parse(a.lastSeenAt ?? '');

export function chooseRuntime({ projectId, devices, nowMs, preferred }: Ask): Chosen {
  const pool = preferred ? devices.filter((device) => device.id === preferred) : devices;
  const usable = pool.filter((device) => refusalOf(device, projectId, nowMs) === null).sort(freshest);
  const best = usable[0];

  return best ? { kind: Runtime.Device, deviceId: best.id } : { kind: Runtime.Sandbox };
}

import { ONLINE_WINDOW_MS, type Device } from './device';
import { DeviceState } from './pairing';

export enum Refusal {
  NotApproved = 'not_approved',
  Offline = 'offline',
  UnknownProject = 'unknown_project'
}

type Check = { refusal: Refusal; fails: (device: Device, projectId: string, nowMs: number) => boolean };

export const isOnline = (device: Device, nowMs: number): boolean => device.lastSeenAt !== null && nowMs - Date.parse(device.lastSeenAt) <= ONLINE_WINDOW_MS;

const CHECKS: Check[] = [
  { refusal: Refusal.NotApproved, fails: (device) => device.state !== DeviceState.Approved },
  { refusal: Refusal.Offline, fails: (device, _project, nowMs) => !isOnline(device, nowMs) },
  { refusal: Refusal.UnknownProject, fails: (device, projectId) => !device.known.includes(projectId) }
];

export function refusalOf(device: Device, projectId: string, nowMs: number): Refusal | null {
  return CHECKS.find((check) => check.fails(device, projectId, nowMs))?.refusal ?? null;
}

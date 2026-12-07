import type { DeviceState } from './pairing';

export enum Platform {
  Mac = 'mac',
  Windows = 'windows',
  Linux = 'linux'
}

export type Device = {
  id: string;
  name: string;
  platform: Platform;
  state: DeviceState;
  lastSeenAt: string | null;
  known: string[];
};

export const ONLINE_WINDOW_MS = 45_000;
export const MAX_KNOWN_PROJECTS = 200;

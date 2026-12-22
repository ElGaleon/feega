import type { DiffRow, Skipped } from '@feega/live-edit/import-kinds';
import type { KeySource } from './credentials';

export enum PenpotStep {
  Key = 'key',
  File = 'file',
  Diff = 'diff',
  Applied = 'applied'
}

export enum EnvConsent {
  Granted = 'granted'
}

export type PenpotView = {
  step: PenpotStep;
  instance?: string;
  url?: string;
  keyFrom?: KeySource;
  envFor?: string;
  rows?: DiffRow[];
  note?: string;
  error?: string;
  applied?: { count: number; skipped: Skipped[] };
};

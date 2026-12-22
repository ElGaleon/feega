import type { DiffRow, Skipped } from '@feega/live-edit/import-kinds';

export enum PenpotStep {
  File = 'file',
  Key = 'key',
  Diff = 'diff',
  Applied = 'applied'
}

export type PenpotView = {
  step: PenpotStep;
  instance?: string;
  rows?: DiffRow[];
  note?: string;
  error?: string;
  applied?: { count: number; skipped: Skipped[] };
};

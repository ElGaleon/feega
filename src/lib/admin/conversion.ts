export enum Basis {
  Landing = 'landing',
  Usage = 'usage'
}

export type FunnelCounts = { visitors: number; clickedAny: number; clickedDirect: number; installs: number; opened: number; firstEdit: number };

type StepId = keyof FunnelCounts;

export type ConversionStep = { id: StepId; label: string; basis: Basis; count: number; ofPrevious: number | null; ofVisitors: number | null; exceedsPrevious: boolean };

const PERCENT = 100;
const PRECISION = 10;

const STEP_TABLE: readonly { id: StepId; label: string; basis: Basis }[] = [
  { id: 'visitors', label: 'Landing visitors', basis: Basis.Landing },
  { id: 'clickedAny', label: 'Clicked a download or install link', basis: Basis.Landing },
  { id: 'clickedDirect', label: 'Clicked a file or a command', basis: Basis.Landing },
  { id: 'installs', label: 'New installs', basis: Basis.Usage },
  { id: 'opened', label: 'Opened Feega', basis: Basis.Usage },
  { id: 'firstEdit', label: 'Made a first edit', basis: Basis.Usage }
];

export const rate = (part: number, whole: number): number | null => (whole === 0 ? null : Math.round((part / whole) * PERCENT * PRECISION) / PRECISION);

export function buildSteps(counts: FunnelCounts): ConversionStep[] {
  return STEP_TABLE.map((step, index) => {
    const count = counts[step.id];
    const previous = index === 0 ? null : counts[STEP_TABLE[index - 1].id];

    return {
      ...step,
      count,
      ofPrevious: previous === null ? null : rate(count, previous),
      ofVisitors: rate(count, counts.visitors),
      exceedsPrevious: previous !== null && count > previous
    };
  });
}

export const overallRate = (counts: FunnelCounts) => rate(counts.installs, counts.visitors);

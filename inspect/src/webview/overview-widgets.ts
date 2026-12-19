export type OverviewWidget = {
  id: string;
  title: string;
  body: string;
  colSpan?: 1 | 2 | 3;
  rowSpan?: 1 | 2;
  badge?: string;
  agent?: string;
};

const MIN_SPAN = 1;

export function clampSpan(span: number | undefined, max: 1 | 2 | 3): number {
  if (span === undefined || !Number.isFinite(span)) {
    return MIN_SPAN;
  }

  return Math.min(max, Math.max(MIN_SPAN, Math.trunc(span)));
}

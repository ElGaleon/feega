export const MAX_COLUMNS = 3;

export type Columns = { slugs: string[]; focus: string };

export const MIN_CONTENT_PX = 480;
export const MIN_COLUMN_PX = 320;

export type DockSpace = { viewport: number; rail: number; panels: number; width: number };
export type Fit = { count: number; width: number };

export function columnsFit({ viewport, rail, panels, width }: DockSpace): Fit {
  const room = viewport - rail - panels - MIN_CONTENT_PX;
  const count = Math.min(MAX_COLUMNS, Math.max(1, Math.floor(room / MIN_COLUMN_PX)));
  const fitted = Math.floor(room / count);

  return { count, width: Math.max(MIN_COLUMN_PX, Math.min(width, fitted)) };
}

export function openColumn(slugs: string[], slug: string, cap = MAX_COLUMNS): Columns {
  if (slugs.includes(slug)) {
    return { slugs, focus: slug };
  }

  return { slugs: [...slugs, slug].slice(-cap), focus: slug };
}

export const closeColumn = (slugs: string[], slug: string): string[] => slugs.filter((one) => one !== slug);

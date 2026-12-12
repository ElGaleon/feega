export const MAX_COLUMNS = 3;

export type Columns = { slugs: string[]; focus: string };

export const MIN_CONTENT_PX = 480;

export const columnsFit = (viewport: number, rail: number, width: number): number => Math.min(MAX_COLUMNS, Math.max(1, Math.floor((viewport - rail - MIN_CONTENT_PX) / width)));

export function openColumn(slugs: string[], slug: string, cap = MAX_COLUMNS): Columns {
  if (slugs.includes(slug)) {
    return { slugs, focus: slug };
  }

  return { slugs: [...slugs, slug].slice(-cap), focus: slug };
}

export const closeColumn = (slugs: string[], slug: string): string[] => slugs.filter((one) => one !== slug);

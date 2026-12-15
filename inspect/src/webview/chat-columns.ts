export const MAX_COLUMNS = 3;

export type Columns = { slugs: string[]; focus: string };

export const MIN_CONTENT_PX = 480;
export const MIN_COLUMN_PX = 320;
export const DEFAULT_CHAT_PX = 640;
export const WIDEST_CHAT_PX = 720;
export const CHAT_CHROME_PX = 56;

export type DockSpace = { viewport: number; rail: number; panels: number; width: number; open?: number };
export type Fit = { count: number; width: number };

export function columnsFit({ viewport, rail, panels, width, open }: DockSpace): Fit {
  const room = viewport - rail - panels - MIN_CONTENT_PX;
  const count = Math.min(MAX_COLUMNS, Math.max(1, Math.floor(room / MIN_COLUMN_PX)));
  const shown = Math.min(count, Math.max(1, open ?? count));
  const fitted = Math.floor(room / shown);

  return { count, width: Math.max(MIN_COLUMN_PX, Math.min(width, fitted)) };
}

export const chatWidth = (wanted: number, viewport: number): number => {
  const room = Math.max(0, viewport - CHAT_CHROME_PX);
  const cap = Math.min(WIDEST_CHAT_PX, room);
  const floor = Math.min(MIN_COLUMN_PX, cap);

  return Math.round(Math.min(cap, Math.max(floor, wanted)));
};

export function openColumn(slugs: string[], slug: string, cap = MAX_COLUMNS): Columns {
  if (slugs.includes(slug)) {
    return { slugs, focus: slug };
  }

  return { slugs: [...slugs, slug].slice(-cap), focus: slug };
}

export const closeColumn = (slugs: string[], slug: string): string[] => slugs.filter((one) => one !== slug);

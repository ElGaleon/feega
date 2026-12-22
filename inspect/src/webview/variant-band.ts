import type { VariantRow } from '../host/page-variants';
import type { Bounds } from './canvas-layout';
import { SIZES, Size } from './sizes';

export const BAND_GAP = 160;
export const BAND_ROW_HEAD = 140;
export const BAND_ROW_GAP = 220;

export type BandCard = { key: string; id: string | null; label: string; route: string; x: number; y: number; width: number; height: number; url: string; shared: boolean; making?: boolean };

type Page = { route: string; target: string | null };

const EMPTY: Bounds = { x: 0, y: 0, width: 0, height: 0 };

export function bandOf(pages: Page[], variants: VariantRow[], baseUrl: string, urlOf: (target: string, base: string) => string, origin: { x: number; y: number }): { cards: BandCard[]; bounds: Bounds } {
  const width = SIZES[Size.Desktop].width ?? 0;
  const height = SIZES[Size.Desktop].height ?? 0;
  const cards: BandCard[] = [];
  let y = origin.y;

  for (const page of pages) {
    const own = variants.filter((v) => v.url && v.routes.includes(page.route));
    if (!page.target || !own.length) {
      continue;
    }
    const top = y + BAND_ROW_HEAD;
    const entries = [{ id: null, label: 'Base', url: urlOf(page.target, baseUrl), shared: false }, ...own.map((v) => ({ id: v.id, label: v.name, url: urlOf(page.target!, v.url!), shared: v.shared }))];
    entries.forEach((entry, i) => cards.push({ key: `variant:${page.route}:${entry.id ?? 'base'}`, ...entry, route: page.route, x: origin.x + i * (width + BAND_GAP), y: top, width, height }));
    y = top + height + BAND_ROW_GAP;
  }

  if (!cards.length) {
    return { cards, bounds: EMPTY };
  }

  return { cards, bounds: { x: origin.x, y: origin.y, width: Math.max(...cards.map((c) => c.x + c.width)) - origin.x, height: y - BAND_ROW_GAP - origin.y } };
}

export const BESIDE_GAP = 300;

type Frame = { route: string; target: string | null; x: number; y: number; width: number; height: number };

export function besideOf(frame: Frame | undefined, group: Bounds, variants: VariantRow[], urlOf: (target: string, base: string) => string): { cards: BandCard[]; bounds: Bounds } {
  const own = frame ? variants.filter((v) => v.url && v.routes.includes(frame.route)) : [];
  if (!frame || !frame.target || !own.length) {
    return { cards: [], bounds: EMPTY };
  }
  const left = group.x + group.width + BESIDE_GAP;
  const cards = own.map((v, i) => ({ key: `variant:${frame.route}:${v.id}`, id: v.id, label: v.name, route: frame.route, x: left + i * (frame.width + BAND_GAP), y: frame.y, width: frame.width, height: frame.height, url: urlOf(frame.target!, v.url!), shared: v.shared, making: v.files === 0 }));

  return { cards, bounds: { x: left, y: frame.y, width: cards.length * (frame.width + BAND_GAP) - BAND_GAP, height: frame.height } };
}

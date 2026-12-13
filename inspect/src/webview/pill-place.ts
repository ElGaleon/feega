export enum PillSide {
  Below = 'below',
  Above = 'above'
}

export const PILL = { w: 112, h: 28 };

type Box = { x: number; y: number; width: number; height: number };

type Canvas = { w: number; h: number };

export function pillPlace(box: Box, canvas: Canvas): { left: number; top: number; side: PillSide } {
  const left = Math.max(0, Math.min(canvas.w - PILL.w, box.x + box.width / 2 - PILL.w / 2));
  const below = box.y + box.height - PILL.h / 2;
  const above = box.y - PILL.h / 2;
  const fitsBelow = below + PILL.h <= canvas.h;
  if (fitsBelow || above < 0) {
    return { left, top: Math.max(0, Math.min(below, canvas.h - PILL.h)), side: PillSide.Below };
  }

  return { left, top: above, side: PillSide.Above };
}

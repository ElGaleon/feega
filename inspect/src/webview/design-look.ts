import { Kind } from '@feega/live-edit/design-kind';
import type { DesignItem } from '../messages';

export enum Layout {
  Cards = 'cards',
  Rows = 'rows'
}

type Look = { layout: Layout; text: string; style: (item: DesignItem, value: string) => string };

const SAMPLE_TEXT = 'Aa';
const MIN_SAMPLE_PX = 12;
const MAX_SAMPLE_PX = 32;
const NO_STYLE = () => '';

const part = (item: DesignItem, name: string) => item.parts?.[name];
const sized = (size: string) => `font-size:clamp(${MIN_SAMPLE_PX}px,${size},${MAX_SAMPLE_PX}px)`;

const typeStyle = (item: DesignItem, value: string) => {
  const size = part(item, 'size');
  const weight = part(item, 'weight');
  const leading = part(item, 'leading');

  return [size ? sized(size) : '', weight ? `font-weight:${weight}` : '', leading ? `line-height:${leading}` : ''].filter(Boolean).join(';') || `font:${value}`;
};

const LOOKS: Record<Kind, Look> = {
  [Kind.Colour]: { layout: Layout.Cards, text: '', style: (_, value) => `background:${value}` },
  [Kind.Radius]: { layout: Layout.Cards, text: '', style: (_, value) => `border-radius:${value}` },
  [Kind.Shadow]: { layout: Layout.Cards, text: '', style: (_, value) => `box-shadow:${value}` },
  [Kind.Spacing]: { layout: Layout.Cards, text: '', style: (_, value) => `width:${value}` },
  [Kind.Font]: { layout: Layout.Rows, text: SAMPLE_TEXT, style: (_, value) => `font-family:${value}` },
  [Kind.Size]: { layout: Layout.Rows, text: SAMPLE_TEXT, style: (_, value) => sized(value) },
  [Kind.TextStyle]: { layout: Layout.Rows, text: SAMPLE_TEXT, style: typeStyle },
  [Kind.Other]: { layout: Layout.Rows, text: '', style: NO_STYLE }
};

export const layoutOf = (kind: Kind) => LOOKS[kind].layout;

export const sampleTextOf = (kind: Kind) => LOOKS[kind].text;

export const sampleStyleOf = (item: DesignItem, value: string) => LOOKS[item.kind].style(item, value);

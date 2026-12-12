import { describe, expect, it } from 'vitest';
import { Kind } from '@feega/live-edit/design-kind';
import type { DesignItem } from '../messages';
import { Layout, layoutOf, sampleStyleOf } from './design-look';

const item = (kind: Kind, parts?: Record<string, string>): DesignItem => ({ id: 'x', kind, value: 'v', parts, count: 0, uses: [] });

describe('design look', () => {
  it('lays swatch kinds out as cards and type kinds as rows', () => {
    expect([Kind.Colour, Kind.Radius, Kind.Shadow, Kind.Spacing].map(layoutOf)).toEqual(Array(4).fill(Layout.Cards));
    expect([Kind.Font, Kind.TextStyle, Kind.Size, Kind.Other].map(layoutOf)).toEqual(Array(4).fill(Layout.Rows));
  });

  it('styles a sample from the value or the text style parts', () => {
    expect(sampleStyleOf(item(Kind.Colour), '#ff6a1a')).toBe('background:#ff6a1a');
    expect(sampleStyleOf(item(Kind.TextStyle, { size: '48px', weight: '600' }), '')).toBe('font-size:clamp(12px,48px,32px);font-weight:600');
  });
});

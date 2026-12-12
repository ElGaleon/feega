import { describe, expect, it } from 'vitest';
import { viewBlock } from './view-block';

describe('view block', () => {
  it('lists every field of the view under one heading', () => {
    expect(viewBlock({ mode: 'flows', frame: '/pricing', device: 'phone' })).toBe('Feega view\nmode: flows\nframe: /pricing\ndevice: phone');
  });
});

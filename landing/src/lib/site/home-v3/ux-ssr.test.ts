import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import UxSection from './UxSection.svelte';

describe('UxSection SSR', () => {
  it('renders flows, review cards, and custom views without touching browser globals', () => {
    const { body } = render(UxSection);

    expect(body).toContain('map every user and agent flow.');
    expect(body).toContain('swipe through fixes in seconds.');
    expect(body).toContain('custom views, built by your agents.');
  });
});

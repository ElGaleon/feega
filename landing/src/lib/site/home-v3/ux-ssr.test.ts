import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import UxSection from './UxSection.svelte';

describe('UxSection SSR', () => {
  it('renders without touching browser globals on the server', () => {
    const { body } = render(UxSection);

    expect(body).toContain('map every user and agent flow.');
  });
});

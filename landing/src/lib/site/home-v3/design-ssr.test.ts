import { describe, expect, it } from 'vitest';
import { render } from 'svelte/server';
import DesignSection from './DesignSection.svelte';

describe('DesignSection SSR', () => {
  it('renders without touching browser globals on the server', () => {
    const { body } = render(DesignSection);

    expect(body).toContain('an IDE focused on what matters: your product.');
    expect(body).toContain('design by hand, or with your agents');
  });
});

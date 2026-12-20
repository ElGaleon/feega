import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from 'svelte/server';
import DesignSection from './DesignSection.svelte';

describe('DesignSection SSR', () => {
  it('renders without touching browser globals on the server', () => {
    const { body } = render(DesignSection);

    expect(body).toContain('an IDE focused on what matters: your product.');
    expect(body).toContain('design by hand, or with your agents');
  });

  it('does not stretch the AgentEditBox desktop hero across full-page height', () => {
    const src = readFileSync(resolve(import.meta.dirname, './AgentEditBox.svelte'), 'utf8');
    const heroRule = src.match(/\.kd-hero\s*\{([^}]*)\}/)?.[1] ?? '';

    expect(heroRule).not.toContain('flex: 1');
  });
});

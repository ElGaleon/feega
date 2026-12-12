import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { Badge } from './agent-badge';
import AgentAvatar from './AgentAvatar.svelte';

let mounted: ReturnType<typeof mount> | null = null;

afterEach(() => {
  mounted && unmount(mounted);
  mounted = null;
  document.body.innerHTML = '';
});

describe('the provider badge', () => {
  it('is an opaque chip of about 40% of the avatar holding a block-level logo', () => {
    mounted = mount(AgentAvatar, { target: document.body, props: { seed: 's', provider: 'claude', label: 'Claude', size: 32 } });
    flushSync();
    const chip = document.querySelector('[data-testid="provider-badge"]') as HTMLElement;
    const svg = chip.querySelector('svg')!;

    expect(chip.style.width).toBe('13px');
    expect(svg.getAttribute('width')).toBe('9');
    expect(svg.getAttribute('height')).toBe('9');
    expect(svg.getAttribute('viewBox')!.split(' ')[2]).toBe(svg.getAttribute('viewBox')!.split(' ')[3]);
  });

  it('sits at the bottom right and stays near 40% of a rail avatar', () => {
    mounted = mount(AgentAvatar, { target: document.body, props: { seed: 's', provider: 'claude', label: 'Claude', size: 26 } });
    flushSync();
    const chip = document.querySelector('[data-testid="provider-badge"]') as HTMLElement;

    expect(parseInt(chip.style.width) / 26).toBeLessThan(0.45);
    expect(parseInt(chip.style.width) / 26).toBeGreaterThan(0.38);
  });

  it('is left out when the badge is hidden', () => {
    mounted = mount(AgentAvatar, { target: document.body, props: { seed: 's', provider: 'claude', label: 'Claude', size: 26, badge: Badge.Hidden } });
    flushSync();

    expect(document.querySelector('[data-testid="provider-badge"]')).toBeNull();
    expect(document.querySelector('[data-testid="agent-avatar"]')).not.toBeNull();
  });
});

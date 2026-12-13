vi.hoisted(() => {
  globalThis.PointerEvent = class extends MouseEvent {} as never;
});

import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AskAgentPill from './AskAgentPill.svelte';
import { TagSide, tagSide } from './tag-side';

let mounted: ReturnType<typeof mount> | null = null;

afterEach(() => {
  mounted && unmount(mounted);
  mounted = null;
  document.body.innerHTML = '';
});

describe('the Ask agent pill on the selection', () => {
  it('asks without starting a canvas pick', () => {
    const onask = vi.fn();
    const down = vi.fn();
    const outer = document.body.appendChild(document.createElement('div'));
    outer.addEventListener('pointerdown', down);
    mounted = mount(AskAgentPill, { target: outer.appendChild(document.createElement('div')), props: { onask } });
    flushSync();
    const pill = document.querySelector('[data-testid=ask-agent-pill]') as HTMLButtonElement;

    pill.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    pill.click();

    expect(pill.textContent).toContain('Ask agent');
    expect(onask).toHaveBeenCalledOnce();
    expect(down).not.toHaveBeenCalled();
  });
});

describe('tagSide', () => {
  it('puts the tags above the box, and below it when there is no room above', () => {
    expect(tagSide(40)).toBe(TagSide.Above);
    expect(tagSide(4)).toBe(TagSide.Below);
    expect(tagSide(0)).toBe(TagSide.Below);
  });
});

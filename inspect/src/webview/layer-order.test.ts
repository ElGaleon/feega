import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const zOf = (file: string, selector: string): number => {
  const css = readFileSync(new URL(file, import.meta.url), 'utf8');
  const block = css.match(new RegExp(`${selector.replace('.', '\\.')}\\s*\\{[^}]*\\}`))?.[0] ?? '';
  return Number(block.match(/z-index:\s*(\d+)/)?.[1] ?? 0);
};

describe('menus open above the agent chat', () => {
  it('puts dropdown menus above the overlay and the pinned dock', () => {
    expect(zOf('./theme.css', '.dropdown-menu')).toBeGreaterThan(zOf('./AgentOverlay.svelte', '.overlay'));
    expect(zOf('./theme.css', '.dropdown-menu')).toBeGreaterThan(zOf('./AgentOverlay.svelte', '.scrim'));
  });
});

describe('modal dialogs open above the agent chat', () => {
  it('keeps a dialog above the chat overlay and the menus that float over it', () => {
    const dialog = zOf('./Dialog.svelte', '.scrim');

    expect(dialog).toBeGreaterThan(zOf('./AgentOverlay.svelte', '.overlay'));
    expect(dialog).toBeGreaterThan(zOf('./AgentOverlay.svelte', '.scrim'));
    expect(dialog).toBeGreaterThan(zOf('./theme.css', '.dropdown-menu'));
    expect(dialog).toBeLessThan(zOf('./WorktreeFrame.svelte', '.border'));
    expect(dialog).toBeLessThan(zOf('./SessionEnded.svelte', '.ended'));
  });
});

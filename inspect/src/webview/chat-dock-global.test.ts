import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const app = readFileSync(new URL('./App.svelte', import.meta.url), 'utf8');

const dockBlock = app.match(/\{#if [^}]*\}\s*<ChatDock[\s\S]*?\{\/if\}/)?.[0] ?? '';
const modeSwitch = app.match(/function pickSwitch[\s\S]*?\n  \}\n/)?.[0] ?? '';

describe('the docked chats are global, like the rail', () => {
  it('renders the dock in the shell, before the per-mode content', () => {
    expect(app.indexOf('<ChatDock')).toBeGreaterThan(app.indexOf('</ModeRail>'));
    expect(app.indexOf('<ChatDock')).toBeLessThan(app.indexOf('<main '));
  });

  it('shows the dock whenever columns are pinned, whatever the floating overlay does', () => {
    expect(dockBlock).not.toContain('agentFocus.overlay');
    expect(dockBlock).toContain('dockShown');
  });

  it('keeps the columns and their sessions when the mode switches', () => {
    expect(modeSwitch).not.toMatch(/dock\.(close|clear|trim)/);
    expect(modeSwitch).not.toMatch(/agentFocus\.overlay = false/);
  });
});

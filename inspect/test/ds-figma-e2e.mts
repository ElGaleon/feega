import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Kind } from '@feega/live-edit/design-kind';
import { ToView } from '../src/messages.ts';
import { DARK, openPanel } from './harness.mts';

const SOURCE = fileURLToPath(new URL('./fixtures/sveltekit-css', import.meta.url));
const MODULES = fileURLToPath(new URL('../../node_modules', import.meta.url));
const SETTLE_MS = 700;

const root = mkdtempSync(join(tmpdir(), 'ds-figma-'));
cpSync(SOURCE, root, { recursive: true });
symlinkSync(MODULES, join(root, 'node_modules'));

const panel = await openPanel(root, DARK);
const { page } = panel;
await page.setViewportSize({ width: 1440, height: 900 });
await page.waitForTimeout(SETTLE_MS);

await page.locator('[data-testid=design-system-mode]').click();
await panel.reply({ kind: ToView.Design, items: [{ id: '--brand', kind: Kind.Colour, token: '--brand', value: '#ff6a1a', count: 0, uses: [] }] });
await page.locator('[data-testid=figma-open]').click();
await page.waitForTimeout(SETTLE_MS);

assert.equal(await page.locator('[data-testid=figma-import]').isVisible(), true, 'Import from Figma shows its dialog on the Design system page');
console.log('ok');
process.exit(0);

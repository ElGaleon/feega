import { cpSync, readFileSync, mkdirSync, mkdtempSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Kind } from '@feega/live-edit/design-kind';
import { ToView } from '../src/messages.ts';
import type { DesignItem } from '../src/messages.ts';
import { DARK, openPanel } from './harness.mts';

const SHOTS = process.env.SHOTS_DIR!;
const PHASE = process.env.PHASE ?? 'after';
const SOURCE = fileURLToPath(new URL('./fixtures/sveltekit-css', import.meta.url));
const MODULES = fileURLToPath(new URL('../../node_modules', import.meta.url));
const SETTLE_MS = 700;
mkdirSync(SHOTS, { recursive: true });

const root = mkdtempSync(join(tmpdir(), 'ds-shots-'));
cpSync(SOURCE, root, { recursive: true });
symlinkSync(MODULES, join(root, 'node_modules'));

const use = (file: string, line: number, text: string) => ({ file, line, col: 3, text, part: '' });
const colour = (token: string, value: string, dark: string, count: number): DesignItem => ({ id: token, kind: Kind.Colour, token, value, modes: { Light: value, Dark: dark }, count, uses: [use('src/routes/+page.svelte', 12, `color: var(${token})`), use('src/lib/Hero.svelte', 40, `background: var(${token})`)].slice(0, Math.min(count, 2)) });
const fixture: DesignItem[] = [
  colour('--brand', '#ff6a1a', '#ff8a4a', 14),
  colour('--accent', '#1f6bff', '#5b92ff', 9),
  colour('--surface', '#ffffff', '#1a1a1a', 22),
  colour('--ink', '#111111', '#f2f2f2', 31),
  colour('--muted', '#8a8a8a', '#9a9a9a', 0),
  { id: 'font-body', kind: Kind.Font, token: '--font-body', value: "'Inter', system-ui, sans-serif", count: 8, uses: [use('src/app.css', 4, 'font-family: var(--font-body)')] },
  { id: 'ts-h1', kind: Kind.TextStyle, value: '48px / 600 / 1.05', parts: { size: '48px', weight: '600', leading: '1.05' }, count: 3, uses: [use('src/routes/+page.svelte', 20, 'h1 { font-size: 48px }')] },
  { id: 'ts-body', kind: Kind.TextStyle, value: '16px / 400 / 1.5', parts: { size: '16px', weight: '400', leading: '1.5' }, count: 6, uses: [] },
  { id: 'r-md', kind: Kind.Radius, token: '--radius-md', value: '8px', count: 7, uses: [use('src/lib/Card.svelte', 18, 'border-radius: var(--radius-md)')] },
  { id: 'r-lg', kind: Kind.Radius, token: '--radius-lg', value: '16px', count: 2, uses: [] },
  { id: 's-4', kind: Kind.Spacing, token: '--space-4', value: '16px', count: 19, uses: [use('src/lib/Card.svelte', 22, 'padding: var(--space-4)')] },
  { id: 's-8', kind: Kind.Spacing, token: '--space-8', value: '32px', count: 5, uses: [] },
  { id: 'sh-1', kind: Kind.Shadow, token: '--shadow-card', value: '0 4px 16px rgba(0,0,0,0.25)', count: 4, uses: [use('src/lib/Card.svelte', 30, 'box-shadow: var(--shadow-card)')] }
];

const items: DesignItem[] = process.env.ITEMS ? JSON.parse(readFileSync(process.env.ITEMS, 'utf8')) : fixture;

const panel = await openPanel(root, DARK);
const { page } = panel;
await page.setViewportSize({ width: 1440, height: 900 });
await page.waitForTimeout(SETTLE_MS);
const shot = async (name: string) => {
  await page.waitForTimeout(SETTLE_MS);
  await page.screenshot({ path: join(SHOTS, `${PHASE}-${name}.png`) });
};

await page.locator('[data-testid=design-system-mode]').click();
await panel.reply({ kind: ToView.Design, items });
await shot('list');

if (PHASE === 'after') {
  await page.locator('[data-testid=design-card]').first().click();
  await shot('colour');
  await page.keyboard.press('Escape');
  await page.locator('[data-testid=design-group][data-kind=text-style] [data-testid=design-card], [data-testid=design-group][data-kind=font] [data-testid=design-card]').first().click();
  await shot('typography');
} else {
  await page.locator('[data-testid=design-token]').first().click();
  await shot('colour');
  await page.keyboard.press('Escape');
  await page.locator('[data-testid=design-item]:not(:has([data-testid=design-token])) .head').first().click();
  await shot('typography');
}
process.exit(0);

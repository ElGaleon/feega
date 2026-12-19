import { join } from 'node:path';
import { AccountState, ShareState, ToView } from '../src/messages.ts';
import { DARK, openPanel } from './harness.mts';
const OUT = process.env.SHOTS!;
const panel = await openPanel(process.env.APP!, DARK);
const { page } = panel;
await page.setViewportSize({ width: 1280, height: 960 });
await page.waitForTimeout(3500);
const snap = async (n: string) => { await page.mouse.move(2, 2); await page.waitForTimeout(1200); await page.screenshot({ path: join(OUT, n + '.png') }); console.log('shot', n); };
const tryit = async (n: string, f: () => Promise<void>) => { try { await f(); await snap(n); } catch (e) { console.log('FAIL', n, String(e).slice(0, 200)); await snap(n + '-fail'); } };
await tryit('components', async () => {
  await page.locator('[data-testid="components-tab"]').click();
  await page.locator('[data-testid="component-folder"], [data-testid=component-row]').first().waitFor({ timeout: 15000 });
  await page.locator('[data-testid="components"] [aria-expanded="false"]').evaluateAll((f) => f.forEach((x) => (x as HTMLElement).click()));
  await page.waitForTimeout(500);
  console.log(await page.locator('[data-testid=component-row]').evaluateAll((r) => r.map((x) => (x as HTMLElement).dataset.name)));
});
await tryit('library', async () => {
  await page.locator('[data-testid="layers-tab"], text=Layers').first().click().catch(() => undefined);
  await page.locator('[data-testid=library-button]').click();
  await page.locator('[data-testid=library-item]').first().waitFor({ timeout: 15000 });
});
await page.keyboard.press('Escape');
await tryit('plugins', async () => {
  await page.locator('[data-testid=library-close]').click().catch(() => undefined);
  await page.locator('[data-testid=feega-menu], [aria-label*="Feega"]').first().click();
  await page.locator('[data-testid=open-plugins]').click();
  await page.locator('[data-testid=plugin-card]').first().waitFor({ timeout: 15000 });
});
await tryit('cms', async () => {
  await page.keyboard.press('Escape');
  await page.locator('[data-testid=cms-mode]').click();
  await page.waitForTimeout(4000);
});
await panel.close(); process.exit(0);

import assert from 'node:assert/strict';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { DARK, LIGHT, openPanel } from './harness.mts';

const OUT = join(homedir(), 'Documents/feega-media/views-demo');
const VIEWS = ['seo-pages', 'signups', 'signups-14d', 'signups-today'];

for (const [name, theme] of [['dark', DARK], ['light', LIGHT]] as const) {
  const panel = await openPanel(process.env.INSPECT_APP_ROOT!, theme);
  const { page } = panel;
  await page.locator('[data-testid=views-tab]').click();
  await page.locator('[data-testid=view-row]').nth(VIEWS.length - 1).waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll('[data-testid=view-row] .sum')].filter((e) => e.textContent).length === 4);
  await page.screenshot({ path: join(OUT, `${name}-1-list.png`) });

  const rows = page.locator('[data-testid=view-row]');
  for (let i = 0; i < VIEWS.length; i++) {
    await rows.nth(i).click();
    await page.locator('[data-testid=view-panel]').waitFor();
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(OUT, `${name}-${i + 2}-${await page.locator('[data-testid=view-panel]').getAttribute('data-kind')}-${i + 1}.png`) });
  }
  await page.locator('[data-testid=view-refresh]').click();
  await page.waitForTimeout(800);
  assert.match(await page.locator('[data-testid=view-updated]').innerText(), /Updated [0-3]s ago/);
  await panel.close();
}

import assert from 'node:assert/strict';
import { writeFileSync, appendFileSync, cpSync, mkdirSync, mkdtempSync, symlinkSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openAcpAgent } from '../src/host/ai/acp-session.ts';
import { DARK, openPanel } from './harness.mts';

const SHOTS = process.env.SHOTS_DIR ?? join(homedir(), 'Documents/feega-media/page-hub');
const LANDING = fileURLToPath(new URL('../../landing/src', import.meta.url));
const SOURCE = fileURLToPath(new URL('./fixtures/sveltekit-css', import.meta.url));
const MODULES = fileURLToPath(new URL('../../node_modules', import.meta.url));
const FAKE = fileURLToPath(new URL('../src/host/ai/fake-acp-agent.mjs', import.meta.url));
const SETTLE_MS = 3000;
const EDITED = 'Plan your launch before lunch';
mkdirSync(SHOTS, { recursive: true });

const root = mkdtempSync(join(tmpdir(), 'visual-diff-'));
cpSync(SOURCE, root, { recursive: true });
cpSync(join(LANDING, 'lib'), join(root, 'src/lib/landing'), { recursive: true });
cpSync(join(LANDING, 'routes'), join(root, 'src/lib/landing-routes'), { recursive: true });
symlinkSync(MODULES, join(root, 'node_modules'));
appendFileSync(join(root, 'src/routes/about/+page.svelte'), '\n');

const { page, pickAt, frame, close } = await openPanel(root, DARK, undefined, {
  env: () => ({ path: ['/bin'], home: '/none', exists: (p) => p === '/bin/opencode', appName: '', extensions: [] }),
  open: (_launch, deps) => openAcpAgent({ command: process.execPath, args: [FAKE, 'images', `verdict=${process.env.VERDICT ?? 'issue'}`] }, deps)
});
await page.setViewportSize({ width: 1440, height: 1000 });
await page.waitForTimeout(SETTLE_MS);

await pickAt('#cta');
await page.waitForTimeout(SETTLE_MS);
const field = page.locator('[data-row="padding"] input, [data-field*=padding] input').first();
await field.waitFor({ timeout: 5000 });
await field.fill('40');
await field.press('Enter');
await page.waitForTimeout(SETTLE_MS * 2);

await page.locator('[data-testid=changes-mode]').click();
await page.waitForTimeout(500);
await page.locator('[data-testid=change-visual]').first().click();
await page.waitForTimeout(800);
assert.equal(await page.locator('[data-testid=visual-before] img, [data-testid=visual-after] img').count(), 2, 'both pictures of the padding edit are shown');
await page.screenshot({ path: join(SHOTS, '29-visual-diff.png') });

await page.locator('[data-testid=design-mode], [data-testid=changes-mode]').first().click().catch(() => undefined);
await pickAt('#title');
await page.waitForTimeout(SETTLE_MS);
const title = await frame.locator('#title').first().boundingBox();
const frameBox = await page.locator('[data-testid=app-frame]').boundingBox();
await page.mouse.dblclick(title!.x + 8, title!.y + 8);
await page.waitForTimeout(800);
await page.keyboard.press('ControlOrMeta+a');
await page.keyboard.type(EDITED);
await page.keyboard.press('Escape');
await page.waitForTimeout(300);
await page.mouse.click(frameBox!.x + 4, frameBox!.y + frameBox!.height - 4);
await page.waitForTimeout(SETTLE_MS * 2);

await page.locator('[data-testid=changes-mode]').click();
await page.waitForTimeout(500);
const rows = page.locator('[data-testid=changes-list] .row');
console.log('rows', await rows.count());
for (let i = 0; i < (await rows.count()); i++) {
  if ((await rows.nth(i).innerText()).includes('text')) {
    await rows.nth(i).locator('[data-testid=change-visual]').click();
  }
}
await page.waitForTimeout(800);
assert.ok(await page.locator('[data-testid=word-diff] del').count(), 'the text edit shows removed words');
assert.ok(await page.locator('[data-testid=word-diff] ins').count(), 'the text edit shows added words');
if (process.env.DUMP) {
  const srcs = await page.locator('[data-testid=visual-before] img, [data-testid=visual-after] img').evaluateAll((n) => n.map((i) => (i as HTMLImageElement).src.split(',')[1]));
  srcs.forEach((b, i) => writeFileSync(join(process.env.DUMP!, `text-${i}.png`), Buffer.from(b, 'base64')));
}
await page.screenshot({ path: join(SHOTS, '29-text-diff.png') });

await page.evaluate(() => window.postMessage({ kind: 'agent-defs', agents: [{ slug: 'ui-polisher', name: 'UI Polisher', role: 'Reviews edits', provider: 'opencode', instructions: 'Review.' }] }, '*'));
await page.locator('[data-testid=rail-agent][data-slug=ui-polisher]').click();
await page.locator('[data-testid=ai-state][aria-label=Ready]').waitFor({ timeout: 20_000 });
await page.locator('[data-testid=changes-mode]').click();
await page.waitForTimeout(500);
await page.locator('[data-testid=change-review]').first().click();
await page.locator('[data-testid=review-verdict]').first().waitFor({ timeout: 20_000 });
await page.waitForFunction(() => !document.querySelector('[data-testid=review-verdict]')?.textContent?.includes('Reviewing'), undefined, { timeout: 20_000 });
console.log('verdict', await page.locator('[data-testid=review-verdict]').first().innerText());
await page.screenshot({ path: join(SHOTS, '29-review.png') });
await page.locator('[data-testid=changes-list] .row').first().screenshot({ path: join(SHOTS, '29-row-zoom.png') });
await close();
process.exit(0);

import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, realpathSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DARK, openPanel } from './harness.mts';

const SHOTS = process.env.SHOTS_DIR ?? '/private/tmp/claude-501/s/025841473338/scratchpad/topbar-git';
const SOURCE = fileURLToPath(new URL('./fixtures/cms-site', import.meta.url));
const MODULES = fileURLToPath(new URL('../../node_modules', import.meta.url));
const COPIED = ['index.html', 'style.css', 'feega.content.json', 'assets', 'package.json', 'vite.config.js'];
const MODES = ['design', 'flows', 'cms', 'personas', 'changes', 'design-system'];
const SETTLE_MS = 1200;
const BAR_HEIGHT = 48;
mkdirSync(SHOTS, { recursive: true });

Object.assign(process.env, { GIT_AUTHOR_NAME: 'Shots', GIT_AUTHOR_EMAIL: 's@example.com', GIT_COMMITTER_NAME: 'Shots', GIT_COMMITTER_EMAIL: 's@example.com', GIT_CONFIG_GLOBAL: '/dev/null' });
const root = join(realpathSync(mkdtempSync(join(tmpdir(), 'topbar-git-'))), 'site');
mkdirSync(root);
COPIED.forEach((name) => cpSync(join(SOURCE, name), join(root, name), { recursive: true }));
symlinkSync(MODULES, join(root, 'node_modules'));
const git = (...args: string[]) => execFileSync('git', args, { cwd: root });
git('init', '-q', '-b', 'main');
execFileSync('sh', ['-c', 'printf "node_modules\\n.feega\\n" > .gitignore'], { cwd: root });
git('add', '-A');
git('commit', '-q', '-m', 'Site');

let failed = false;
const panel = await openPanel(root, DARK, undefined, undefined, { session: true, destination: { project: root } });
const { page } = panel;
await page.setViewportSize({ width: 1440, height: 900 });
await page.waitForTimeout(SETTLE_MS * 2);

for (const mode of MODES) {
  await page.locator(`[data-mode=${mode}]`).first().click();
  await page.waitForTimeout(SETTLE_MS);
  const trigger = page.locator('[data-testid=edit-destination-trigger]');
  const visible = (await trigger.count()) > 0 && (await trigger.first().isVisible());
  const box = visible ? await trigger.first().boundingBox() : null;
  const toggle = await page.locator('[data-testid=left-toggle]').first().boundingBox().catch(() => null);
  const overlaps = box && toggle && toggle.x + toggle.width > box.x + 1 && toggle.y < box.y + box.height && box.y < toggle.y + toggle.height;
  const ok = visible && !overlaps;
  failed ||= !ok;
  console.log(ok ? 'PASS' : 'FAIL', mode, visible ? `trigger at ${Math.round(box!.x)},${Math.round(box!.y)}` : 'trigger missing', overlaps ? 'overlaps toggle' : '');
  await page.screenshot({ path: join(SHOTS, `${mode}-full.png`) });
  visible && (await page.screenshot({ path: join(SHOTS, `${mode}-topbar.png`), clip: { x: 0, y: 0, width: 1440, height: BAR_HEIGHT } }));
  if (visible) {
    await trigger.first().click();
    await page.waitForSelector('[data-testid=edit-destination-menu]');
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(SHOTS, `${mode}-menu.png`), clip: { x: 0, y: 0, width: 720, height: 520 } });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
  }
}
await panel.close();
process.exit(failed ? 1 : 0);

import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EditDestination } from '../src/host/edit-destination/destination.ts';
import { DARK, openPanel } from './harness.mts';

const SHOTS = process.env.SHOTS_DIR ?? '/private/tmp/claude-501/s/025841473338/scratchpad/editdest';
const SOURCE = fileURLToPath(new URL('./fixtures/sveltekit-css', import.meta.url));
const MODULES = fileURLToPath(new URL('../../node_modules', import.meta.url));
const PAGE = 'src/routes/+page.svelte';
const AT = `${PAGE}:17:3`;
const SETTLE_MS = 1500;
const BAR_HEIGHT = 80;
mkdirSync(SHOTS, { recursive: true });

const IDENTITY = { GIT_AUTHOR_NAME: 'Shots', GIT_AUTHOR_EMAIL: 'shots@example.com', GIT_COMMITTER_NAME: 'Shots', GIT_COMMITTER_EMAIL: 'shots@example.com', GIT_CONFIG_GLOBAL: '/dev/null' };
Object.assign(process.env, IDENTITY);

const parent = realpathSync(mkdtempSync(join(tmpdir(), 'edit-dest-')));
const root = join(parent, 'site');
cpSync(SOURCE, root, { recursive: true });
symlinkSync(MODULES, join(root, 'node_modules'));
const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
git('init', '-q', '-b', 'main');
execFileSync('sh', ['-c', 'printf "node_modules\\n.feega\\n.svelte-kit\\n" > .gitignore'], { cwd: root });
git('add', '-A');
git('commit', '-q', '-m', 'Site');

let failed = false;
const check = (name: string, ok: boolean, detail = '') => {
  console.log(ok ? 'PASS' : 'FAIL', name, detail);
  failed ||= !ok;
};

const padding = (value: string) => ({ at: AT, prop: 'padding', value, css: { padding: value } });
const text = (page: import('playwright').Page, id: string) => page.locator(`[data-testid=${id}]`).first().innerText();

async function barShot(page: import('playwright').Page, name: string) {
  const box = await page.locator('[data-testid=session-bar]').boundingBox();
  await page.screenshot({ path: join(SHOTS, `${name}-full.png`) });
  await page.screenshot({ path: join(SHOTS, `${name}-bar.png`), clip: { x: 0, y: Math.max(0, (box?.y ?? 860) - 20), width: 1440, height: BAR_HEIGHT } });
}

const first = await openPanel(root, DARK, undefined, undefined, { session: true, destination: { project: root } });
{
  const { page } = first;
  await page.setViewportSize({ width: 1440, height: 900 });
  const send = (m: unknown) => page.evaluate((msg) => (window as unknown as { toHost: (m: unknown) => Promise<void> }).toHost(msg), m);
  await page.waitForTimeout(SETTLE_MS);
  await send({ kind: 'edit', ask: padding('52px') });
  await page.waitForTimeout(SETTLE_MS);
  check('current branch: bar shows main', (await text(page, 'edit-where')) === 'main', await text(page, 'edit-where'));
  check('current branch: select is on Current branch', (await page.locator('[data-testid=edit-destination]').inputValue()) === EditDestination.CurrentBranch);
  check('current branch: file edited in place', readFileSync(join(root, PAGE), 'utf8') !== git('show', `HEAD:${PAGE}`));
  await barShot(page, '01-current-branch');

  await page.locator('[data-testid=feega-menu]').click();
  await page.waitForTimeout(600);
  await page.getByRole('menuitem', { name: 'Settings' }).hover();
  await page.waitForTimeout(500);
  await page.getByRole('menuitem', { name: 'General' }).hover();
  await page.waitForTimeout(500);
  const row = page.getByText('Where my edits go');
  check('settings menu lists Where my edits go', (await row.count()) > 0);
  await row.first().scrollIntoViewIfNeeded().catch(() => undefined);
  await page.screenshot({ path: join(SHOTS, '02-settings-menu.png') });
  await page.keyboard.press('Escape');

  git('checkout', '-q', '--', PAGE);
  await page.waitForTimeout(500);
  await page.locator('[data-testid=edit-destination]').selectOption(EditDestination.Worktree);
  await page.waitForTimeout(SETTLE_MS * 2);
  check('switch created the worktree', (await text(page, 'edit-where')).startsWith('worktree feega/edit-'), await text(page, 'edit-where'));
}
const branch = git('for-each-ref', '--format=%(refname:short)', 'refs/heads/feega/edit-*');
const id = branch.replace('feega/edit-', '');
const tree = join(parent, '.feega-worktrees', id);
check('worktree exists beside the project', existsSync(join(tree, PAGE)), tree);
await first.close();

symlinkSync(MODULES, join(tree, 'node_modules'));
const second = await openPanel(tree, DARK, undefined, undefined, { session: true, destination: { project: root, saved: { choice: EditDestination.Worktree, tree: { id, base: 'main', pr: null } } } });
{
  const { page } = second;
  await page.setViewportSize({ width: 1440, height: 900 });
  const send = (m: unknown) => page.evaluate((msg) => (window as unknown as { toHost: (m: unknown) => Promise<void> }).toHost(msg), m);
  await page.waitForTimeout(SETTLE_MS);
  await send({ kind: 'edit', ask: padding('64px') });
  await page.waitForTimeout(SETTLE_MS);
  check('worktree: bar names the worktree branch', (await text(page, 'edit-where')) === `worktree ${branch}`, await text(page, 'edit-where'));
  check('worktree: edit landed in the worktree file', readFileSync(join(tree, PAGE), 'utf8') !== git('show', `HEAD:${PAGE}`));
  check('worktree: user file untouched', readFileSync(join(root, PAGE), 'utf8').trimEnd() === git('show', `HEAD:${PAGE}`) && git('status', '--porcelain', '--untracked-files=no') === '', git('status', '--porcelain', '--untracked-files=no'));
  check('worktree: Merge, Open PR, Discard worktree offered', (await page.locator('[data-testid=edit-finish] option').allInnerTexts()).join('|').includes('Merge into main|Open pull request|Discard worktree'));
  await barShot(page, '03-worktree');

  await page.locator('[data-testid=edit-finish]').selectOption('merge');
  await page.waitForTimeout(SETTLE_MS * 2);
  check('merge landed the edit on main', readFileSync(join(root, PAGE), 'utf8').includes('64px') && git('rev-parse', '--abbrev-ref', 'HEAD') === 'main');
  check('merge removed worktree and branch', !existsSync(tree) && git('for-each-ref', 'refs/heads/feega/edit-*') === '');
  check('bar is back on the current branch', (await text(page, 'edit-where')) === 'main', await text(page, 'edit-where'));
  await barShot(page, '04-after-merge');
  console.log('notes', second.notes.join(' | '));
}
await second.close();

const bare = realpathSync(mkdtempSync(join(tmpdir(), 'edit-dest-nogit-')));
cpSync(SOURCE, bare, { recursive: true });
symlinkSync(MODULES, join(bare, 'node_modules'));
const third = await openPanel(bare, DARK, undefined, undefined, { session: true, destination: { project: bare } });
{
  const { page } = third;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(SETTLE_MS);
  await page.evaluate((msg) => (window as unknown as { toHost: (m: unknown) => Promise<void> }).toHost(msg), { kind: 'edit', ask: padding('8px') });
  await page.waitForSelector('[data-testid=edit-destination]', { timeout: 30000 }).catch((e) => console.log('wait', String(e).slice(0, 200)));
  const option = page.locator(`[data-testid=edit-destination] option[value=${EditDestination.Worktree}]`);
  check('no git: worktree option disabled with the reason', (await option.isDisabled()) && (await option.innerText()).includes('not a git repository'), await option.innerText());
  await barShot(page, '05-not-git');
}
await third.close();

process.exit(failed ? 1 : 0);

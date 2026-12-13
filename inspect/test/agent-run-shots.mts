import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AgentEventKind, type AgentSession, type OpenAgent } from '../src/host/ai/agent-session.ts';
import { DARK, openPanel } from './harness.mts';

const SHOTS = process.env.SHOTS_DIR ?? join(homedir(), 'Documents/feega-media/page-hub');
const SOURCE = fileURLToPath(new URL('./fixtures/sveltekit-css', import.meta.url));
const MODULES = fileURLToPath(new URL('../../node_modules', import.meta.url));
const SETTLE_MS = 2500;
const PAGE = 'src/routes/+page.svelte';
const CARD_RULE = 'border-radius: 8px;\n    background: #f8fafc;';
const ROUNDER = 'border-radius: 24px;\n    background: #f8fafc;';
const IDENTITY = { GIT_AUTHOR_NAME: 'Demo', GIT_AUTHOR_EMAIL: 'demo@example.com', GIT_COMMITTER_NAME: 'Demo', GIT_COMMITTER_EMAIL: 'demo@example.com' };
mkdirSync(SHOTS, { recursive: true });

const root = realpathSync(mkdtempSync(join(tmpdir(), 'agent-run-shots-')));
cpSync(SOURCE, root, { recursive: true });
symlinkSync(MODULES, join(root, 'node_modules'));
writeFileSync(join(root, '.gitignore'), 'node_modules\n.svelte-kit\n');
const git = (...args: string[]) => execFileSync('git', args, { cwd: root, env: { ...process.env, ...IDENTITY }, encoding: 'utf8' });
git('init', '-q', '-b', 'main');
git('add', '-A');
git('commit', '-q', '-m', 'first');

const fakeAgent: OpenAgent = async (_launch, deps) => {
  const session: AgentSession = {
    id: 'fake',
    resumed: false,
    images: true,
    send: async () => {
      deps.emit({ kind: AgentEventKind.Plan, entries: [{ content: 'Round the pricing card corners', status: 'completed' }, { content: 'Keep the padding and colours', status: 'completed' }] });
      const page = await deps.files.read(PAGE);
      await deps.files.write(PAGE, page.replace(CARD_RULE, ROUNDER));
      deps.emit({ kind: AgentEventKind.Text, text: 'Rounded the corners of the pricing cards from 8px to 24px. Nothing else changed.' });
      deps.emit({ kind: AgentEventKind.Done, reason: 'end_turn' });
    },
    cancel: async () => undefined,
    answer: () => undefined,
    setMode: async () => undefined,
    setConfig: async () => undefined,
    close: () => undefined
  };

  return session;
};

const panel = await openPanel(
  root,
  DARK,
  undefined,
  { env: () => ({ path: ['/bin'], home: '/none', exists: (p) => p === '/bin/opencode', appName: '', extensions: [] }), open: fakeAgent },
  { session: true, runs: true }
);
const { page } = panel;
await page.setViewportSize({ width: 1440, height: 1000 });
await page.waitForTimeout(SETTLE_MS);

await panel.pickAt('#card');
await page.waitForTimeout(SETTLE_MS);
const button = page.locator('[data-testid=ask-agent]');
await button.waitFor({ timeout: 10_000 });
await page.locator('[data-testid=ask-agent-pill]').waitFor({ timeout: 10_000 });
await page.screenshot({ path: join(SHOTS, '28-ask-agent.png') });
const at = (await page.locator('[data-testid=ask-agent-pill]').boundingBox())!;
const ZOOM = { w: 220, h: 90 };
await page.screenshot({ path: join(SHOTS, '28-ask-agent-zoom.png'), clip: { x: Math.max(0, at.x + at.width / 2 - ZOOM.w / 2), y: Math.max(0, at.y + at.height / 2 - ZOOM.h / 2), width: ZOOM.w, height: ZOOM.h } });

await panel.frame.locator('footer').scrollIntoViewIfNeeded();
await page.waitForTimeout(SETTLE_MS);
await panel.pickAt('footer');
await page.waitForTimeout(SETTLE_MS);
await page.locator('[data-testid=ask-agent-pill]').waitFor({ timeout: 10_000 });
await page.screenshot({ path: join(SHOTS, '28-ask-agent-footer.png') });
await panel.pickAt('#card');
await page.waitForTimeout(SETTLE_MS);

await page.locator('[data-testid=ask-agent-pill]').click();
await page.locator('[data-testid=ai-agent]').click();
await page.locator('[data-testid=ai-agent-option][data-agent=opencode]').click();
await page.locator('[data-testid=ai-state][aria-label=Ready]').waitFor({ timeout: 15_000 });
await page.locator('[data-testid=ai-run-note]').waitFor({ timeout: 10_000 });
await page.screenshot({ path: join(SHOTS, '28-ask-agent-chat.png') });

await page.locator('[data-testid=ai-input]').fill('make the cards rounder');
await page.locator('[data-testid=ai-input]').press('Enter');
await page.locator('[data-testid=agent-review][data-status=review]').waitFor({ timeout: 20_000 });
assert.equal(readFileSync(join(root, PAGE), 'utf8').includes(CARD_RULE), true, 'the user file is untouched before approval');
assert.equal(git('status', '--porcelain').trim(), '', 'the working tree is clean before approval');
await page.locator('[data-testid=agent-review]').scrollIntoViewIfNeeded();
await page.screenshot({ path: join(SHOTS, '28-agent-review.png') });

await page.locator('[data-testid=agent-review-approve]').click();
await page.locator('[data-testid=agent-review]').waitFor({ state: 'detached', timeout: 15_000 });
assert.equal(readFileSync(join(root, PAGE), 'utf8').includes(ROUNDER), true, 'approve lands the change');
await page.locator('[data-testid=changes-mode]').click();
await page.locator('[data-testid=agent-badge]').waitFor({ timeout: 10_000 });
await page.screenshot({ path: join(SHOTS, '28-agent-approved.png') });
console.log('branches', git('branch', '--list', 'feega/*').trim() || 'none');
await panel.close();
process.exit(0);

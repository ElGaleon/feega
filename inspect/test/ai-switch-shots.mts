import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openAcpAgent } from '../src/host/ai/acp-session.ts';
import { DARK, openPanel } from './harness.mts';

const SHOTS = process.env.SHOTS_DIR!;
const SOURCE = fileURLToPath(new URL('./fixtures/sveltekit-css', import.meta.url));
const MODULES = fileURLToPath(new URL('../../node_modules', import.meta.url));
const FAKE = fileURLToPath(new URL('../src/host/ai/fake-acp-agent.mjs', import.meta.url));
mkdirSync(SHOTS, { recursive: true });

function prepared(): string {
  const root = mkdtempSync(join(tmpdir(), 'rail-shots-'));
  cpSync(SOURCE, root, { recursive: true });
  symlinkSync(MODULES, join(root, 'node_modules'));
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root });
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Shots');
  git('config', 'user.email', 'shots@example.com');
  execFileSync('sh', ['-c', 'printf "node_modules\\n" > .gitignore'], { cwd: root });
  git('add', '-A');
  git('commit', '-q', '-m', 'Site');
  return root;
}

const BINARIES = ['opencode', 'grok', 'cursor-agent', 'copilot', 'claude', 'codex'];
const panel = await openPanel(prepared(), DARK, undefined, {
  env: () => ({ path: ['/bin'], home: '/none', exists: (p) => BINARIES.some((b) => p === `/bin/${b}`), appName: '', extensions: [] }),
  open: (_launch, deps) => openAcpAgent({ command: process.execPath, args: [FAKE] }, deps)
});
const { page } = panel;
await page.setViewportSize({ width: 1440, height: 900 });
await page.waitForTimeout(800);
const ready = () => page.locator('[data-testid=ai-state][aria-label=Ready]').waitFor({ timeout: 8_000 });

await page.evaluate(() => window.postMessage({ kind: 'agent-defs', agents: [
  { slug: 'copy-editor', name: 'Copy Editor', role: 'Tightens the words', provider: 'opencode', instructions: 'Cut filler.' }
] }, '*'));
await panel.pickAt('h1');
await page.waitForTimeout(600);
await page.locator('[data-testid=rail-agent][data-slug=copy-editor]').click();
await ready();
await page.locator('[data-testid=ai-input]').fill('Make the heading smaller');
await page.locator('[data-testid=ai-send]').click();
await page.locator('.agent', { hasText: 'Hello' }).waitFor({ timeout: 10_000 });
await ready();

await page.locator('[data-testid=ai-agent]').click();
await page.locator('[data-testid=ai-agent-menu]').waitFor();
await page.waitForTimeout(500);
await page.screenshot({ path: join(SHOTS, 'picker-logos.png') });
await page.screenshot({ path: join(SHOTS, 'picker-open-header.png'), clip: { x: 0, y: 0, width: 640, height: 620 } });

await page.locator('[data-testid=ai-agent-option][data-agent=grok]').click();
await page.locator('.note', { hasText: 'Switched to Grok Build' }).waitFor({ timeout: 10_000 });
await ready();
await page.locator('[data-testid=ai-input]').fill('Now make it bold');
await page.locator('[data-testid=ai-send]').click();
await page.locator('.agent', { hasText: 'Hello' }).nth(1).waitFor({ timeout: 10_000 });
await page.waitForTimeout(800);
await page.screenshot({ path: join(SHOTS, 'chat-after-switch.png') });
await page.screenshot({ path: join(SHOTS, 'header.png'), clip: { x: 0, y: 0, width: 640, height: 60 } });
await panel.close();
process.exit(0);

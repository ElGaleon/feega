import { createServer } from 'node:http';
import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { openAcpAgent } from '../src/host/ai/acp-session.ts';
import { homeHtml } from '../src/host/home/home-html.ts';
import { AccountState, ShareState, ToView } from '../src/messages.ts';
import { DARK, LIGHT, openPanel } from './harness.mts';

const THEME = process.env.THEME ?? 'dark';
const OUT = process.env.SHOTS!;
const APP = process.env.APP!;
const ONLY = (process.env.ONLY ?? '').split(',');
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 960);
const HOME_DIR = fileURLToPath(new URL('../dist/webview/home/', import.meta.url));
const FAKE = fileURLToPath(new URL('../src/host/ai/fake-acp-table.mjs', import.meta.url));

if (ONLY.includes('home')) {
  const NOW = Date.now();
  const DAY = 86_400_000;
  const row = (name: string, framework: string, dir: string, ago: number, lines: string[], active = false) => ({ name, framework, dir, at: NOW - ago, projectId: null, action: 'open-local', browserUrl: null, cloneUrl: null, lines, active });
  const model = {
    documents: '/Users/andrea/Documents',
    rows: [
      row('lumen-studio', 'SvelteKit', '/Users/andrea/Documents/GitHub/lumen-studio', 2 * 3_600_000, ['3 pages edited today', 'last change: hero spacing'], true),
      row('northwind-shop', 'Next.js', '/Users/andrea/Documents/GitHub/northwind-shop', DAY, ['pricing page', '2 clients invited']),
      row('feega-landing', 'SvelteKit', '/Users/andrea/Documents/GitHub/feega-landing', 2 * DAY, ['24 pages', 'design system synced']),
      row('atelier-rossi', 'Astro', '/Users/andrea/Documents/GitHub/atelier-rossi', 4 * DAY, ['blog and portfolio']),
      row('orbit-docs', 'Vite + React', '/Users/andrea/Documents/GitHub/orbit-docs', 9 * DAY, ['docs site']),
      row('mercato-app', 'Nuxt', '/Users/andrea/Documents/GitHub/mercato-app', 21 * DAY, ['marketplace'])
    ]
  };
  const server = createServer(async (req, res) => {
    const url = (req.url ?? '/').split('?')[0];
    if (url === '/') {
      res.writeHead(200, { 'content-type': 'text/html' }).end(homeHtml());
      return;
    }
    if (url === '/home/api/model') {
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(model));
      return;
    }
    const file = url.replace('/home/', '');
    const type = file.endsWith('.css') ? 'text/css' : file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream';
    try {
      res.writeHead(200, { 'content-type': type }).end(await readFile(join(HOME_DIR, file)));
    } catch {
      res.writeHead(404).end();
    }
  }).listen(5983);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: Number(process.env.DSF ?? 3), colorScheme: THEME === 'dark' ? 'dark' : 'light' });
  await page.goto('http://127.0.0.1:5983/');
  await page.waitForTimeout(2500);
  await page.screenshot({ path: join(OUT, `home-${THEME}.png`) });
  console.log('shot home');
  await browser.close();
  server.close();
  process.exit(0);
}

const AGENTS = [{ slug: 'ui-polisher', name: 'UI Polisher', role: 'Keeps spacing and type consistent', provider: 'opencode', instructions: 'Fix spacing.' }];
process.env.AGENT_DEFS = JSON.stringify(AGENTS);
const palette = THEME === 'dark' ? DARK : LIGHT;
const panel = await openPanel(APP, palette, undefined, {
  env: () => ({ path: ['/bin'], home: '/none', exists: (p) => p === '/bin/opencode', appName: '', extensions: [] }),
  open: (_launch, deps) => openAcpAgent({ command: process.execPath, args: [FAKE] }, deps)
});
const { page } = panel;
await page.emulateMedia({ colorScheme: THEME === 'dark' ? 'dark' : 'light' });
await page.setViewportSize({ width: W, height: H });
await page.waitForTimeout(3500);
const shot = async (name: string, settle = 1000) => {
  await page.mouse.move(2, 2);
  await page.waitForTimeout(settle);
  await page.screenshot({ path: join(OUT, `${name}-${THEME}.png`) });
  console.log('shot', name);
};
const quiet = async () => {
  await page.addStyleTag({ content: '[data-testid=checks-button] { visibility: hidden !important; }' });
};
await quiet();

if (ONLY.includes('components')) {
  const root = join(APP, 'src/lib/site');
  const found: { name: string; file: string; folder: string; uses: number; examples: never[] }[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!entry.name.endsWith('.svelte')) {
        continue;
      }
      const name = entry.name.replace('.svelte', '');
      const file = `src/lib/site/${relative(root, full)}`;
      const folder = dirname(file).replace(/^src\//, '');
      found.push({ name, file, folder, uses: 0, examples: [] });
    }
  };
  walk(root);
  await page.locator('[data-testid="components-tab"]').click();
  await panel.reply({ kind: ToView.Components, components: found });
  await page.locator('[data-testid=component-folder]').first().waitFor({ timeout: 20000 });
  await page.locator('[data-testid="components"] [aria-expanded="false"]').evaluateAll((f) => f.forEach((x) => (x as HTMLElement).click()));
  await page.waitForTimeout(800);
  await page.locator(`[data-testid=component-row][data-name=${process.env.COMP ?? 'InstallCta'}]`).first().click();
  await page.waitForTimeout(6000);
  await shot('components', 1500);
}

if (ONLY.includes('share')) {
  await panel.reply({ kind: ToView.Account, state: AccountState.SignedIn, email: 'andrea@lumen.studio' });
  const person = (userId: string, name: string, role: string) => ({ userId, name, role, guest: false });
  await panel.reply({ kind: ToView.Share, state: ShareState.Live, available: true, name: 'lumen-studio', visibility: 'link', orgSharing: true, linkSharing: true, upgradeUrl: 'https://oh.feega.app/app', teamUrl: 'https://oh.feega.app/app', url: 'https://feega.link/s/k3j9x2mq7a', expiresAt: new Date(Date.now() + 3 * 3_600_000).toISOString(), visitors: [person('u1', 'Elena Marchetti', 'editor'), person('u2', 'Tom Brandt', 'viewer')], notice: false });
  await panel.pickAt('h1');
  await page.waitForTimeout(1500);
  await page.locator('[data-testid=share-button]').click();
  await page.waitForTimeout(800);
  await shot('share-menu', 600);
  await page.locator('[data-testid=share-item-share]').click();
  await page.waitForTimeout(1000);
  await shot('share-panel', 600);
}

if (ONLY.includes('cms')) {
  await page.locator('[data-testid=cms-mode]').click();
  await page.waitForTimeout(3000);
  await page.locator('[data-testid=collection-page]', { hasText: /Pricing/ }).first().click();
  await page.waitForTimeout(3500);
  await page.locator('.cms-scroll').evaluate((e) => { e.scrollTop = 620; });
  await page.waitForTimeout(800);
  await shot('cms', 1500);
}

if (ONLY.includes('peers')) {
  await panel.pickAt('h1');
  await page.waitForTimeout(2000);
  const src = async (sel: string) => (await panel.frame.locator(sel).first().getAttribute('data-feega-src'))!;
  const box = async (sel: string) => (await panel.frame.locator(sel).first().boundingBox())!;
  const frameBox = (await page.locator('[data-testid=app-frame]').boundingBox())!;
  const at = async (sel: string, dx: number, dy: number) => {
    const b = await box(sel);
    return { x: b.x - frameBox.x + dx, y: b.y - frameBox.y + dy };
  };
  const h1 = await src('h1');
  const cta = await src('a:has-text("sign in for free")');
  await panel.reply({
    kind: ToView.Peers,
    peers: [
      { userId: 'peer-elena-7', name: 'Elena Marchetti', role: 'editor', selection: cta, cursor: await at('a:has-text("sign in for free")', 120, 30) },
      { userId: 'peer-tom-4', name: 'Tom Brandt', role: 'editor', cursor: await at('main p', 260, 20) },
      { userId: 'peer-priya-6', name: 'Priya Nair', role: 'viewer', selection: await src('main p'), cursor: await at('h1', 340, 130) }
    ]
  });
  void h1;
  await page.waitForTimeout(3000);
  console.log('cursors', await page.locator('[data-testid=peer-cursor]').count(), 'outlines', await page.locator('[data-testid=peer-outline]').count());
  await shot('peers', 1500);
}

if (ONLY.includes('market')) {
  await panel.pickAt('h1');
  await page.locator('[data-testid=insert-button]').click();
  await page.getByText('Library', { exact: true }).first().click();
  await page.locator('[data-testid=library-item]').first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(4000);
  await shot('library', 1500);
  await page.locator('[data-testid=library-item]').nth(Number(process.env.ITEM ?? 2)).click();
  await page.locator('[data-testid=library-detail]').waitFor({ timeout: 15000 }).catch(() => undefined);
  await page.waitForTimeout(4000);
  await shot('library-detail', 1500);
  await page.keyboard.press('Escape');
  await page.locator('[data-testid=library-close]').click().catch(() => undefined);
  await page.waitForTimeout(500);
  await page.locator('[aria-label*="Feega"]').first().click();
  await page.getByText('Plugins', { exact: true }).first().hover();
  await page.waitForTimeout(500);
  await page.locator('[data-testid=open-plugins]').click();
  await page.locator('[data-testid=plugin-card]').first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(3000);
  await shot('plugins', 1500);
}

if (ONLY.includes('changes')) {
  await panel.pickAt('h1');
  await page.waitForTimeout(1500);
  for (const [label, value] of [['font-size', '72'], ['line-height', '68'], ['letter-spacing', '-2.4']]) {
    const input = page.locator(`input[aria-label=${label}]`);
    await input.fill(value);
    await input.press('Enter');
    await page.waitForTimeout(1200);
  }
  const NOW = Date.now();
  const hero = 'src/lib/site/home/Hero.svelte';
  const rows = [
    { id: 1, at: `${hero}:39:3`, prop: 'font-size', value: '72px', scope: '', files: [hero], time: NOW - 240000 },
    { id: 2, at: `${hero}:39:3`, prop: 'line-height', value: '68px', scope: '', files: [hero], time: NOW - 180000 },
    { id: 3, at: `${hero}:39:3`, prop: 'letter-spacing', value: '-2.4px', scope: '', files: [hero], time: NOW - 120000 },
    { id: 4, at: 'src/lib/site/site.css:48:3', prop: 'gap', value: '16px', scope: '', files: ['src/lib/site/site.css'], time: NOW - 60000 }
  ];
  await page.evaluate((r) => window.postMessage({ kind: 'history', changes: r, canUndo: true, canRedo: false }, '*'), rows);
  await page.locator('[data-testid=changes-mode]').click();
  await page.evaluate((v) => window.postMessage({ kind: 'git', view: v }, '*'), { state: 'ready', branch: 'main', upstream: 'origin/main', remote: 'origin', ahead: 1, behind: 0, feega: [hero, 'src/lib/site/site.css'], others: [], message: 'Tighten the hero heading', open: false, host: 'github' });
  await page.getByText('Show diff').first().click();
  await page.waitForTimeout(7000);
  await shot('changes', 1500);
}
await panel.close();
process.exit(0);

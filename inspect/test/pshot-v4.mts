import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rmSync } from 'node:fs';
import { personasStore } from '../src/host/personas-store.ts';
import { Device, type BuyerPersona } from '../src/personas/persona.ts';
import { openAcpAgent } from '../src/host/ai/acp-session.ts';
import { AccountState, ShareState, ToView } from '../src/messages.ts';
import { DARK, LIGHT, openPanel } from './harness.mts';

const THEME = process.env.THEME ?? 'dark';
const OUT = process.env.SHOTS!;
const APP = process.env.APP!;
const ONLY = (process.env.ONLY ?? '').split(',');
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 960);
const FAKE = fileURLToPath(new URL('../src/host/ai/fake-acp-table.mjs', import.meta.url));
const personas: BuyerPersona[] = [
  { slug: 'marta-bellini', name: 'Marta Bellini', role: 'Agency owner', companyType: '14 person web agency, Milan', goals: 'Hand clients a site they can edit without calling us. Cut revision rounds from five to two.', frustrations: 'Clients who break the layout. Paying for seats that only review copy.', techSavvy: 3, device: Device.Desktop, patience: 3, priceSensitivity: 4, wouldPay: '40 euro a month per developer', notes: 'Decides after a client demo. Wants the invite flow for clients explained in one sentence.' },
  { slug: 'jonas-keller', name: 'Jonas Keller', role: 'Indie hacker', companyType: 'Solo, three small SaaS products', goals: 'Ship landing page changes between customer calls without opening Figma.', frustrations: 'Subscriptions that grow with every side project. Tools that need an account before the first edit.', techSavvy: 5, device: Device.Desktop, patience: 2, priceSensitivity: 5, wouldPay: 'Free, 15 euro for sync', notes: 'Reads the docs and the changelog before installing. Leaves if setup takes more than ten minutes.' },
  { slug: 'sofia-reyes', name: 'Sofia Reyes', role: 'Design lead', companyType: 'Series B fintech, 40 designers', goals: 'Keep the shipped product aligned with the design system without a handoff ritual.', frustrations: 'Pixel drift between Figma and code. Engineers rewriting her specs.', techSavvy: 4, device: Device.Desktop, patience: 4, priceSensitivity: 2, wouldPay: '30 euro a month per seat', notes: 'Needs tokens and components to show up as real code, not screenshots.' },
  { slug: 'liam-okafor', name: 'Liam Okafor', role: 'Frontend developer', companyType: 'Product studio, React and Svelte', goals: 'Stop fielding spacing and copy tweaks from designers in pull requests.', frustrations: 'Tools that rewrite his files in a style he would not merge.', techSavvy: 5, device: Device.Desktop, patience: 3, priceSensitivity: 3, wouldPay: '20 euro a month', notes: 'Checks the diff of every change. Trusts it only if the output matches the repo conventions.' }
];

const dir = join(APP, '.feega/personas');
rmSync(dir, { recursive: true, force: true });
const store = personasStore(APP);
for (const p of personas) {
  await store.save(p);
}

const AGENTS = [
  { slug: 'ui-polisher', name: 'UI Polisher', role: 'Keeps spacing and type consistent', provider: 'opencode', instructions: 'Fix spacing.' },
  { slug: 'copy-editor', name: 'Copy Editor', role: 'Tightens the words', provider: 'gemini', instructions: 'Cut filler.' }
];
process.env.AGENT_DEFS = JSON.stringify(AGENTS);
const palette = THEME === 'dark' ? DARK : LIGHT;
const panel = await openPanel(APP, palette, undefined, {
  env: () => ({ path: ['/bin'], home: '/none', exists: (p) => p === '/bin/opencode' || p === '/bin/gemini', appName: '', extensions: [] }),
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


const part = async (name: string, loc: import('@playwright/test').Locator, settle = 500) => {
  await page.mouse.move(2, 2);
  await page.waitForTimeout(settle);
  await loc.screenshot({ path: join(OUT, `${name}-${THEME}.png`) });
  console.log('part', name);
};
const clip = async (name: string, boxes: import('@playwright/test').Locator[], pad = 24) => {
  await page.mouse.move(2, 2);
  const rects = [];
  for (const b of boxes) {
    rects.push((await b.boundingBox())!);
  }
  const x = Math.min(...rects.map((r) => r.x)) - pad;
  const y = Math.min(...rects.map((r) => r.y)) - pad;
  const x2 = Math.max(...rects.map((r) => r.x + r.width)) + pad;
  const y2 = Math.max(...rects.map((r) => r.y + r.height)) + pad;
  await page.screenshot({ path: join(OUT, `${name}-${THEME}.png`), clip: { x: Math.max(0, x), y: Math.max(0, y), width: x2 - Math.max(0, x), height: y2 - Math.max(0, y) } });
  console.log('clip', name);
};
const run = async (name: string, fn: () => Promise<void>) => {
  if (!ONLY.includes(name)) {
    return;
  }
  try {
    await fn();
  } catch (e) {
    console.log('FAILED', name, String(e).split('\n')[0]);
  }
};

await run('props', async () => {
  await panel.pickAt('h1');
  await page.waitForTimeout(2000);
  await part('props-type', page.locator('[data-section=Typography]'));
  await part('props-bar', page.locator('[data-testid=properties]'));
});

await run('peers', async () => {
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
  await page.waitForTimeout(3000);
  const outline = page.locator('[data-testid=peer-outline]').first();
  await clip('peer-cursor', [page.locator('[data-testid=peer-cursor]').first(), outline, page.locator('[data-testid=peer-cursor]').nth(1)], 40);
  await clip('peer-avatars', [page.locator('[data-testid=peer-avatars]'), page.locator('[data-testid=self-avatar]'), page.locator('[data-testid=share-button]')], 14);
});

await run('share', async () => {
  await panel.reply({ kind: ToView.Account, state: AccountState.SignedIn, email: 'andrea@lumen.studio' });
  const person = (userId: string, name: string, role: string) => ({ userId, name, role, guest: false });
  await panel.reply({ kind: ToView.Share, state: ShareState.Live, available: true, name: 'lumen-studio', visibility: 'link', orgSharing: true, linkSharing: true, upgradeUrl: 'https://oh.feega.app/app', teamUrl: 'https://oh.feega.app/app', url: 'https://feega.link/s/k3j9x2mq7a', expiresAt: new Date(Date.now() + 3 * 3_600_000).toISOString(), visitors: [person('u1', 'Elena Marchetti', 'editor'), person('u2', 'Tom Brandt', 'viewer')], notice: false });
  await panel.pickAt('h1');
  await page.waitForTimeout(1500);
  await page.locator('[data-testid=share-button]').click();
  await page.waitForTimeout(800);
  await clip('share-menu', [page.locator('[data-testid=share-button]'), page.locator('[role=menu]').first()], 18);
  await page.locator('[data-testid=share-item-share]').click();
  await page.waitForTimeout(1200);
  await part('share-panel', page.locator('[data-testid=share-popover]'));
});

await run('changes', async () => {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  await panel.pickAt('h1');
  await page.waitForTimeout(1500);
  for (const [label, value] of [['font-size', '72'], ['line-height', '68'], ['letter-spacing', '-2.4']]) {
    const input = page.locator(`input[aria-label=${label}]`);
    await input.fill(value);
    await input.press('Enter');
    await page.waitForTimeout(1200);
  }
  const hero = 'src/lib/site/home/Hero.svelte';
  await panel.reply({ kind: ToView.Preview, ask: { at: `${hero}:39:3`, prop: 'letter-spacing', value: '-2.4px' } as never, reason: 'used by 3 other elements', files: [{ path: hero, line: 39, removed: ['  letter-spacing: -0.02em;', '  font-size: 84px;'], added: ['  letter-spacing: -2.4px;', '  font-size: 72px;'] }], by: { name: 'Elena Marchetti' } as never });
  await page.waitForTimeout(1500);
  if (await page.locator('[data-testid=impact-preview]').count()) {
    await part('changes-diff', page.locator('[data-testid=impact-preview]'));
  }
  await page.getByText("Don't ask again").first().evaluate(() => undefined).catch(() => undefined);
  await page.locator('[data-action=preview-cancel]').click().catch(() => undefined);
  const NOW = Date.now();
  const rows = [
    { id: 1, at: `${hero}:39:3`, prop: 'font-size', value: '72px', scope: '', files: [hero], time: NOW - 240000 },
    { id: 2, at: `${hero}:39:3`, prop: 'line-height', value: '68px', scope: '', files: [hero], time: NOW - 180000 },
    { id: 3, at: `${hero}:39:3`, prop: 'letter-spacing', value: '-2.4px', scope: '', files: [hero], time: NOW - 120000 },
    { id: 4, at: 'src/lib/site/site.css:48:3', prop: 'gap', value: '16px', scope: '', files: ['src/lib/site/site.css'], time: NOW - 60000 }
  ];
  await page.evaluate((r) => window.postMessage({ kind: 'history', changes: r, canUndo: true, canRedo: false }, '*'), rows);
  await page.locator('[data-testid=changes-mode]').click();
  await page.evaluate((v) => window.postMessage({ kind: 'git', view: v }, '*'), { state: 'ready', branch: 'main', upstream: 'origin/main', remote: 'origin', ahead: 1, behind: 0, feega: [hero, 'src/lib/site/site.css'], others: [], message: 'Tighten hero type', open: false, host: 'github' });
  await page.waitForTimeout(2500);
  await page.locator('[data-testid=toast], .toast').first().evaluate((e) => ((e as HTMLElement).style.display = 'none')).catch(() => undefined);
  const list = (await page.locator('[data-testid=changes-list]').boundingBox())!;
  const last = (await page.getByText('Revert', { exact: true }).last().boundingBox())!;
  const first = (await page.getByText('Included in this commit').boundingBox())!;
  await page.mouse.move(2, 2);
  await page.screenshot({ path: join(OUT, `changes-rows-${THEME}.png`), clip: { x: list.x, y: first.y - 12, width: list.width, height: last.y + last.height + 14 - first.y + 12 } });
  console.log('clip changes-rows');
  await clip('changes-commit', [page.locator('[data-testid=git-commit]'), page.getByText('Discard all changes')], 0);
});

await run('components', async () => {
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
  const row = page.locator(`[data-testid=component-row][data-name=${process.env.COMP ?? 'InstallCta'}]`).first();
  await row.click();
  await page.waitForTimeout(6000);
  const bg = THEME === 'dark' ? '#0a0a0a' : '#ffffff';
  const site = page.frames().find((f) => f.url().endsWith('/') && f !== page.mainFrame() && f !== panel.frame)!;
  const mount = page.frames().find((f) => f.url().includes('__feega/mount'))!;
  void site;
  for (const file of ['theme/tokens.css', 'theme/chrome.css', 'site.css']) {
    await mount.addStyleTag({ content: await readFile(join(APP, 'src/lib/site', file), 'utf8') });
  }
  await mount.evaluate((dark) => document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light'), THEME === 'dark');
  await mount.addStyleTag({ content: `html, body { background: ${bg} !important; color: var(--sx-ink) !important; font-family: var(--sx-font) !important; }` });
  await page.waitForTimeout(1500);
  await page.mouse.move(2, 2);
  await page.mouse.click(554, 450);
  await page.waitForTimeout(2500);
  await row.evaluate((e) => {
    (e as HTMLElement).style.background = 'var(--ui-accent, #0a84ff)';
    (e as HTMLElement).style.color = '#fff';
  });
  await shot('components-full', 1000);
});

await run('cms', async () => {
  await page.locator('[data-testid=cms-mode]').click();
  await page.waitForTimeout(3000);
  await page.locator('[data-testid=collection-page]', { hasText: /Pricing/ }).first().click();
  await page.waitForTimeout(3500);
  const form = (await page.locator('[data-testid=page-form]').boundingBox())!;
  await page.mouse.move(2, 2);
  await page.screenshot({ path: join(OUT, `cms-form-${THEME}.png`), clip: { x: form.x, y: form.y, width: form.width, height: Math.min(form.height, Number(process.env.FORMH ?? 520)) } });
  console.log('clip cms-form');
});

await run('market', async () => {
  await panel.pickAt('h1');
  await page.locator('[data-testid=insert-button]').click();
  await page.getByText('Library', { exact: true }).first().click();
  await page.locator('[data-testid=library-item]').first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(4000);
  await part('library-card', page.locator('[data-testid=library-item]').nth(Number(process.env.ITEM ?? 1)));
  await part('library-cards', page.locator('[data-testid=library-item]').nth(5));
});

await run('personas', async () => {
  await page.locator('[data-testid=personas-mode]').click();
  await panel.reply({ kind: ToView.Personas, ...(await store.read()) });
  await page.locator('[data-testid=persona-card]').first().waitFor();
  await page.waitForTimeout(1500);
  await part('persona', page.locator('[data-testid=persona-card]').nth(2));
});

await run('provider', async () => {
  await page.evaluate((agents) => window.postMessage({ kind: 'agent-defs', agents }, '*'), AGENTS);
  await panel.pickAt('h1');
  await page.waitForTimeout(1500);
  await page.locator('[data-testid=rail-agent]').first().click();
  await page.locator('[data-testid=ai-state][aria-label=Ready]').waitFor({ timeout: 20000 });
  await page.locator('[data-testid=ai-input]').fill('Make the hero heading a bit smaller');
  await page.locator('[data-testid=ai-send]').click();
  await page.locator('table').first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(2000);
  await page.locator('[data-testid=ai-agent]').click();
  await page.waitForTimeout(700);
  await clip('provider', [page.locator('[data-testid=ai-agent]'), page.locator('[data-testid=ai-agent-menu]')], 14);
  await part('provider-icon', page.locator('[data-testid=ai-agent]'));
});

await panel.close();
process.exit(0);

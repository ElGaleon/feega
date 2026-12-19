import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openAcpAgent } from '../src/host/ai/acp-session.ts';
import { viewOf } from '../src/host/design-view.ts';
import { personasStore } from '../src/host/personas-store.ts';
import { Device, type BuyerPersona } from '../src/personas/persona.ts';
import { ToView } from '../src/messages.ts';
import { DARK, LIGHT, openPanel } from './harness.mts';

const THEME = process.env.THEME ?? 'dark';
const OUT = process.env.SHOTS!;
const APP = process.env.APP!;
const ONLY = (process.env.ONLY ?? '').split(',');
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 960);
const FAKE = fileURLToPath(new URL('../src/host/ai/fake-acp-table.mjs', import.meta.url));
mkdirSync(OUT, { recursive: true });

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
    { slug: 'copy-editor', name: 'Copy Editor', role: 'Tightens the words', provider: 'gemini', instructions: 'Cut filler.' },
    { slug: 'layout-fixer', name: 'Layout Fixer', role: 'Fixes breakpoints', provider: 'opencode', instructions: 'Check mobile.' }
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
await page.waitForTimeout(3000);
const shot = async (name: string, settle = 800) => {
  await page.mouse.move(2, 2);
  await page.waitForTimeout(settle);
  await page.screenshot({ path: join(OUT, `${name}-${THEME}.png`) });
  console.log('shot', name);
};
const part = async (name: string, selector: string, index = 0) => {
  await page.mouse.move(2, 2);
  await page.waitForTimeout(500);
  await page.locator(selector).nth(index).screenshot({ path: join(OUT, `${name}-${THEME}.png`) });
  console.log('part', name);
};
const postAgents = () => page.evaluate((agents) => window.postMessage({ kind: 'agent-defs', agents }, '*'), AGENTS);

if (ONLY.includes('editor')) {
  await postAgents();
  await panel.pickAt('h1');
  await page.waitForTimeout(2500);
  await shot('editor');
}

if (ONLY.includes('rail')) {
  await postAgents();
  await panel.pickAt('main p');
  await page.waitForTimeout(2000);
  await shot('rail');
}

if (ONLY.includes('phone')) {
  await panel.pickAt('h1');
  await page.locator('[data-testid=device-button]').click();
  await page.getByText('iPhone 15', { exact: true }).first().click();
  await page.waitForTimeout(4000);
  await shot('phone');
}

if (ONLY.includes('chat')) {
  await postAgents();
  await panel.pickAt('h1');
  await page.waitForTimeout(1500);
  await page.locator('[data-testid=rail-agent][data-slug=ui-polisher]').click();
  await page.locator('[data-testid=ai-state][aria-label=Ready]').waitFor({ timeout: 20000 });
  await page.locator('[data-testid=ai-input]').fill('Make the hero heading a bit smaller');
  await page.locator('[data-testid=ai-send]').click();
  await page.locator('table').first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(2500);
  await shot('chat', 1500);
  const overlay = (await page.locator('[data-testid=agent-overlay]').boundingBox())!;
  const last = (await page.locator('[data-testid=agent-overlay] .agent').last().boundingBox())!;
  await page.mouse.move(2, 2);
  await page.screenshot({ path: join(OUT, `chat-reply-${THEME}.png`), clip: { x: overlay.x, y: overlay.y, width: overlay.width, height: last.y + last.height + 40 - overlay.y } });
  console.log('part chat-reply');
  await page.locator('[data-testid=ai-agent]').click();
  await page.waitForTimeout(600);
  await shot('provider', 600);
}

if (ONLY.includes('design')) {
  await page.locator('[data-testid=design-system-mode]').click();
  await panel.reply({ kind: ToView.Design, items: viewOf(await panel.edits.designScan()).filter((i) => i.kind === 'colour' && /^#[0-9a-f]{6}$/i.test(i.value)).sort((a, b) => b.count - a.count).slice(0, 30) });
  await page.waitForTimeout(1500);
  await part('design-grid', '[data-testid=design-group]');
  await page.locator('[data-testid=design-card]', { hasText: '#ff5100' }).first().click();
  await page.locator('[data-testid=design-editor]').waitFor();
  await part('design-panel', '[data-testid=design-editor]');
  await shot('design', 1200);
}

if (ONLY.includes('personas')) {
  await page.locator('[data-testid=personas-mode]').click();
  await panel.reply({ kind: ToView.Personas, ...(await store.read()) });
  await page.locator('[data-testid=persona-card]').first().waitFor();
  await page.waitForTimeout(1500);
  await part('persona-card', '[data-testid=persona-card]', 2);
  await part('persona-card2', '[data-testid=persona-card]', 0);
  await page.locator('[data-testid=persona-card]', { hasText: 'Sofia Reyes' }).click();
  await page.locator('[data-testid=persona-editor]').waitFor();
  await page.locator('[data-testid=persona-card]').first().evaluate((el) => {
    el.scrollIntoView({ block: 'start' });
  });
  await page.getByText('start testing').first().evaluate((el) => { el.style.visibility = 'hidden'; });
  await shot('personas', 1500);
}

if (ONLY.includes('flows')) {
  await page.locator('[data-testid=flows-mode]').click();
  await page.locator('[data-testid=pages-canvas]').waitFor();
  await page.locator('[data-testid=flows-empty-dismiss]').click().catch(() => undefined);
  await page.locator('.side-toggle').first().click();
  await page.waitForTimeout(2000);
  const total = await page.locator('[data-testid=canvas-frame]').count();
  for (let i = 0; i < 60 && (await page.locator('[data-testid=canvas-frame] iframe[data-ready=true]').count()) < total; i++) {
    await page.waitForTimeout(1000);
  }
  await page.waitForTimeout(4000);
  await page.locator('[data-testid=canvas-fit]').click();
  const percent = () => page.locator('[data-testid=canvas-percent]').innerText();
  const target = Number(process.env.ZOOM ?? 23);
  for (let i = 0; i < 12 && parseInt(await percent()) < target; i++) {
    await page.getByRole('button', { name: /zoom in/i }).first().click();
    await page.waitForTimeout(300);
  }
  const cx = (44 + W) / 2;
  const cy = (40 + H) / 2;
  for (let i = 0; i < 10; i++) {
    const c = await page.locator('[data-testid=canvas-frame]').evaluateAll((els) => {
      const rs = els.map((e) => e.getBoundingClientRect());
      return { x: (Math.min(...rs.map((r) => r.left)) + Math.max(...rs.map((r) => r.right))) / 2, y: (Math.min(...rs.map((r) => r.top)) + Math.max(...rs.map((r) => r.bottom))) / 2 };
    });
    if (Math.abs(c.x - cx) < 4 && Math.abs(c.y - cy) < 4) {
      break;
    }
    await page.mouse.move(cx + 40, cy);
    await page.mouse.wheel(c.x - cx, c.y - cy);
    await page.waitForTimeout(500);
  }
  console.log('zoom', await percent());
  await page.waitForTimeout(2000);
  await shot(process.env.NAME ?? 'flows', 4000);
}
await panel.close();
process.exit(0);

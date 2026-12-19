import { DARK, openPanel } from './harness.mts';
const panel = await openPanel(process.env.APP!, DARK);
const { page } = panel;
await page.setViewportSize({ width: 1280, height: 960 });
await page.waitForTimeout(4000);
console.log(await page.evaluate(() => {
  const out: string[] = [];
  for (const el of document.querySelectorAll('*')) {
    if (el.children.length === 0 && el.textContent?.trim() === '10') {
      const chain: string[] = [];
      for (let n: Element | null = el; n && chain.length < 5; n = n.parentElement) chain.push(`${n.tagName}.${n.className}[${n.getAttribute('data-testid')}]`);
      out.push(chain.join(' < '));
    }
  }
  return out;
}));
console.log(await page.evaluate(() => [...document.querySelectorAll('[data-testid]')].map((e) => e.getAttribute('data-testid')).filter((t) => /ai-|agent|provider|history|peer|avatar|presence|top/.test(t!)).join(' ')));
await panel.close(); process.exit(0);

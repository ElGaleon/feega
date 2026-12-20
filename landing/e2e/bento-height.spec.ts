import { expect, test } from '@playwright/test';

const WIDTHS = [1440, 1280, 1100, 1024, 1000, 960, 900, 820, 768, 390];
const MAX_CELL_HEIGHT = 700;
const LOAD_MS = 5_000;
const SETTLE_MS = 10_000;
const DRIFT_TOLERANCE = 2;

const cellHeights = () => Array.from(document.querySelectorAll('#bento .cell')).map((cell) => Math.round(cell.getBoundingClientRect().height));

for (const width of WIDTHS) {
  test(`bento cells stay bounded and stable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.locator('#bento').scrollIntoViewIfNeeded();
    await page.waitForTimeout(LOAD_MS);

    const first = await page.evaluate(cellHeights);
    await page.waitForTimeout(SETTLE_MS);
    const later = await page.evaluate(cellHeights);

    expect(first.length).toBe(6);
    for (const [index, height] of later.entries()) {
      expect(height, `cell ${index}`).toBeLessThanOrEqual(MAX_CELL_HEIGHT);
      expect(Math.abs(height - first[index]), `cell ${index} drift`).toBeLessThanOrEqual(DRIFT_TOLERANCE);
    }
  });
}

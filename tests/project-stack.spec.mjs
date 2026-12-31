import { test, expect } from '@playwright/test';

test('project cards remain pinned long enough to create a layered scroll sequence', async ({ page }, testInfo) => {
  await page.goto('/');
  const stages = page.locator('.v8-project-stage');
  const cards = page.locator('.v8-project-card');
  await expect(stages).toHaveCount(3);
  await expect(cards).toHaveCount(3);
  await page.evaluate(async () => { await document.fonts.ready; document.documentElement.style.scrollBehavior='auto'; });

  const geometry = await page.evaluate(() => {
    const stage = document.querySelector('.v8-project-stage');
    const card = document.querySelector('.v8-project-card');
    if (!stage || !card) throw new Error('Project stack elements are missing');
    const stageRect = stage.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    return {
      stageTop: stageRect.top + window.scrollY,
      stageHeight: stageRect.height,
      cardHeight: cardRect.height,
      stickyTop: Number.parseFloat(getComputedStyle(card).top),
      viewportHeight: window.innerHeight,
    };
  });

  expect(geometry.stageHeight - geometry.cardHeight).toBeGreaterThanOrEqual(120);

  const pinStart = Math.max(0, geometry.stageTop - geometry.stickyTop + 40);
  await page.evaluate(top => window.scrollTo({top,behavior:'instant'}), pinStart);
  await expect.poll(async () => Math.abs(await page.evaluate(() => window.scrollY)-pinStart)).toBeLessThan(2);
  await page.waitForTimeout(250);
  const firstTop = await cards.nth(0).evaluate(node => node.getBoundingClientRect().top);

  await page.evaluate(() => window.scrollBy({top:80,behavior:'instant'}));
  await expect.poll(async () => Math.abs(await page.evaluate(() => window.scrollY)-(pinStart+80))).toBeLessThan(2);
  await page.waitForTimeout(250);
  const secondTop = await cards.nth(0).evaluate(node => node.getBoundingClientRect().top);

  expect(Math.abs(secondTop - firstTop)).toBeLessThan(12);

  const stacking = await cards.evaluateAll(nodes => nodes.map(node => Number(getComputedStyle(node).zIndex)));
  expect(stacking).toEqual([1, 2, 3]);

  await page.screenshot({ path: testInfo.outputPath('project-stack-mid-scroll.png') });
});

import { test, expect } from '@playwright/test';

test('homepage renders the primary sections and approved RTL document direction', async ({ page }, testInfo) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('/');
  await expect(page).toHaveTitle(/Kikiz/i);
  await expect(page.locator('h1')).toHaveCount(2);
  await expect(page.locator('#about')).toBeAttached();
  await expect(page.locator('#services')).toBeAttached();
  await expect(page.locator('#projects')).toBeAttached();
  await expect(page.locator('#contact')).toBeAttached();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath('homepage.png'), fullPage: true });

  expect(pageErrors).toEqual([]);
});

test('Persian and English font families are loaded and applied', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);

  const typography = await page.evaluate(() => {
    const englishHeading = document.querySelector('h1');
    const persianParagraph = [...document.querySelectorAll('p')].find(element =>
      /[\u0600-\u06FF]/.test(element.textContent || ''),
    );
    return {
      headingFamily: getComputedStyle(englishHeading).fontFamily,
      persianFamily: persianParagraph ? getComputedStyle(persianParagraph).fontFamily : '',
      bodyFamily: getComputedStyle(document.body).fontFamily,
      estedadLoaded: document.fonts.check('400 16px "Estedad Variable"'),
      garamondLoaded: document.fonts.check('700 48px "EB Garamond"'),
      latoLoaded: document.fonts.check('400 16px "Lato"'),
    };
  });

  expect(typography.headingFamily).toContain('EB Garamond');
  expect(typography.persianFamily).toContain('Estedad Variable');
  expect(typography.bodyFamily).toContain('Lato');
  expect(typography.estedadLoaded).toBeTruthy();
  expect(typography.garamondLoaded).toBeTruthy();
  expect(typography.latoLoaded).toBeTruthy();
});

test('layout has no horizontal overflow at the target viewport', async ({ page }) => {
  await page.goto('/');
  const overflow = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(overflow.content).toBeLessThanOrEqual(overflow.viewport);
});

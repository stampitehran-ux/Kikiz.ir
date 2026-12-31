import { test, expect } from '@playwright/test';

test('homepage renders the redesigned editorial sections in RTL', async ({ page }, testInfo) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page).toHaveTitle(/KIKIZ/i);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toContainText('WE');
  const headerMark = page.locator('.site-header .brand-symbol');
  await expect(headerMark).toBeVisible();
  expect(await headerMark.evaluate(node => node.tagName.toLowerCase())).toBe('svg');
  await expect(page.locator('.sketch-route')).toBeAttached();
  await expect(page.locator('.hero-margin-note')).toContainText('از ایده تا روزهای واقعی اجرا');
  await expect(page.locator('#about')).toBeAttached();
  await expect(page.locator('.about-system-sketch')).toBeAttached();
  await expect(page.locator('#services')).toBeAttached();
  await expect(page.locator('.service-sketch')).toHaveCount(6);
  await expect(page.locator('.v8-project-sequence')).toBeAttached();
  await expect(page.locator('.v8-project-card')).toHaveCount(3);
  await expect(page.locator('.v8-project-drawing svg')).toHaveCount(3);
  await expect(page.locator('.process-editorial')).toBeAttached();
  await expect(page.locator('.thinks-editorial')).toBeAttached();
  await expect(page.locator('.talent-role-list span')).toHaveCount(6);
  await expect(page.locator('.contact-hand-note')).toBeAttached();
  await expect(page.locator('.services-view-all')).toHaveAttribute('href', '/services');
  await expect(page.locator('.projects-view-all')).toHaveAttribute('href', '/projects');
  await expect(page.locator('#projects')).toBeAttached();
  await expect(page.locator('#thinks')).toBeAttached();
  await expect(page.locator('#talent')).toBeAttached();
  await expect(page.locator('#team')).toBeAttached();
  await expect(page.locator('#contact')).toBeAttached();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  if (testInfo.project.name === 'mobile-chromium') {
    await expect(page.getByRole('button', { name: 'باز کردن منو' })).toBeVisible();
  } else {
    await expect(page.getByRole('navigation', { name: 'ناوبری اصلی' })).toBeVisible();
  }

  await page.evaluate(async () => { await document.fonts.ready; });
  await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; }' });
  const viewportHeight = page.viewportSize()?.height ?? 800;
  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let top = 0; top < pageHeight; top += Math.round(viewportHeight * 0.72)) {
    await page.evaluate(value => window.scrollTo(0, value), top);
    await page.waitForTimeout(180);
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(900);
  await page.screenshot({ path: testInfo.outputPath('homepage.png'), fullPage: true });
  await page.locator('.site-header').screenshot({ path: testInfo.outputPath('header.png') });
  await page.locator('#home').screenshot({ path: testInfo.outputPath('hero.png') });
  await page.locator('#about').screenshot({ path: testInfo.outputPath('about.png') });
  await page.locator('#services').screenshot({ path: testInfo.outputPath('services.png') });
  await page.locator('#projects').screenshot({ path: testInfo.outputPath('projects.png') });
  await page.locator('.process-section').screenshot({ path: testInfo.outputPath('process.png') });
  await page.locator('#talent').screenshot({ path: testInfo.outputPath('talent.png') });
  await page.locator('#thinks').screenshot({ path: testInfo.outputPath('thinks.png') });
  await page.locator('#team').screenshot({ path: testInfo.outputPath('team.png') });
  await page.locator('#contact').screenshot({ path: testInfo.outputPath('contact.png') });

  expect(pageErrors).toEqual([]);
});

test('editorial section markers draw in as they enter the viewport', async ({ page }) => {
  await page.goto('/');
  const marker = page.locator('#services .section-label .label-rule');
  await expect(marker).toBeAttached();
  await marker.scrollIntoViewIfNeeded();
  await expect.poll(async () => marker.evaluate(node => {
    const transform = getComputedStyle(node).transform;
    if (transform === 'none') return 1;
    return new DOMMatrix(transform).a;
  })).toBeGreaterThan(0.98);
});

test('Persian and English font families are loaded and applied', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async () => { await document.fonts.ready; });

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
      latoLoaded: document.fonts.check('700 48px "Lato"'),
      garamondLoaded: document.fonts.check('italic 400 48px "EB Garamond"'),
    };
  });

  expect(typography.headingFamily).toContain('Lato');
  expect(typography.persianFamily).toContain('Estedad Variable');
  expect(typography.bodyFamily).toContain('Lato');
  expect(typography.estedadLoaded).toBeTruthy();
  expect(typography.latoLoaded).toBeTruthy();
  expect(typography.garamondLoaded).toBeTruthy();
  const careFace = await page.locator('.care-word').evaluate(node => getComputedStyle(node).fontFamily);
  expect(careFace).toContain('EB Garamond');
});

test('layout has no horizontal overflow at the target viewport', async ({ page }) => {
  await page.goto('/');
  const overflow = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(overflow.content).toBeLessThanOrEqual(overflow.viewport);
});

test('primary navigation links resolve to homepage sections or the independent About route', async ({ page }) => {
  await page.goto('/');
  const links = await page.locator('.main-nav a').evaluateAll(nodes =>
    nodes.map(node => node.getAttribute('href')).filter(Boolean),
  );
  expect(links).toContain('/about');
  expect(links).toContain('/services');
  expect(links).toContain('/projects');
  for (const href of links.filter(value => value.startsWith('#'))) {
    await expect(page.locator(href)).toBeAttached();
  }
  const aboutResponse = await page.request.get('/about');
  const servicesResponse = await page.request.get('/services');
  const projectsResponse = await page.request.get('/projects');
  expect(aboutResponse.ok()).toBeTruthy();
  expect(servicesResponse.ok()).toBeTruthy();
  expect(projectsResponse.ok()).toBeTruthy();
});


test('mobile navigation opens, navigates and closes', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chromium', 'Mobile-only interaction');
  await page.goto('/');
  await page.getByRole('button', { name: 'باز کردن منو' }).click();
  const mobileNav = page.locator('#mobile-navigation');
  await expect(mobileNav).toBeVisible();
  await mobileNav.getByRole('link', { name: /خدمات/ }).click();
  await expect(page).toHaveURL(url => new URL(url).pathname === '/services');
  await expect(page.locator('#mobile-navigation')).toHaveCount(0);
});


test('editorial layout stays inside compact, tablet and desktop widths', async ({ page }) => {
  await page.goto('/');
  for (const width of [320, 360, 390, 720, 721, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(dimensions.content, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
  }
});


test('hero marker stays inside its headline line and does not collide with ABOUT YOUR', async ({ page }) => {
  await page.goto('/');
  const geometry = await page.evaluate(() => {
    const marker = document.querySelector('.care-circle')?.getBoundingClientRect();
    const nextLine = document.querySelector('.title-line-two')?.getBoundingClientRect();
    return { markerBottom: marker?.bottom ?? 0, nextLineTop: nextLine?.top ?? 0 };
  });
  expect(geometry.markerBottom).toBeLessThanOrEqual(geometry.nextLineTop + 1);
});

 
test('the independent About page route renders its editorial story in Persian RTL', async ({ page }, testInfo) => {
  await page.goto('/about');
  await expect(page).toHaveTitle(/درباره کیکیز/i);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toContainText('WE CARE');
  await expect(page.locator('#our-thinking')).toBeAttached();
  await expect(page.locator('.about-capability-row')).toHaveCount(5);
  await expect(page.locator('.about-capability-sketch')).toHaveCount(5);
  await expect(page.locator('.about-capability-note-hand')).toHaveCount(5);
  await expect(page.locator('.about-capability-field-intro')).toContainText('پنج حوزه');
  await expect(page.locator('.about-process-step')).toHaveCount(4);
  await expect(page.locator('.about-process-marker')).toHaveCount(4);
  await expect(page.locator('.about-process-step h3').nth(0)).toContainText('اول می‌شنویم');
  await expect(page.locator('.about-process-step h3').nth(3)).toContainText('می‌سنجیم');
  await expect(page.locator('.about-founder-list strong').nth(0)).toBeVisible();
  await expect(page.locator('.about-founder-list strong').nth(1)).toBeVisible();
  await expect(page.locator('.about-map-route')).toBeAttached();
  await expect(page.locator('.about-thinking-main h2')).toContainText('بخش‌ها');
  await expect(page.locator('.about-capability-row')).toHaveCount(5);
  await page.screenshot({ path: testInfo.outputPath('about-page.png'), fullPage: true });
  await page.locator('.about-hero').screenshot({ path: testInfo.outputPath('about-hero.png') });
  await page.locator('.about-capabilities').screenshot({ path: testInfo.outputPath('about-capabilities.png') });
  await page.locator('.about-process').screenshot({ path: testInfo.outputPath('about-process.png') });
});

test('About page remains within 320–1440px widths', async ({ page }) => {
  await page.goto('/about');
  for (const width of [320, 360, 390, 720, 721, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(dimensions.content, 'About page horizontal overflow at ' + width + 'px').toBeLessThanOrEqual(dimensions.viewport);
  }
});

test('About page mobile navigation opens and closes', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chromium', 'Mobile-only interaction');
  await page.goto('/about');
  await page.getByRole('button', { name: 'باز کردن منو' }).click();
  const nav = page.locator('#about-mobile-navigation');
  await expect(nav).toBeVisible();
  await nav.getByRole('link', { name: /خدمات/ }).click();
  await expect(page).toHaveURL(url => new URL(url).pathname === '/services');
  await expect(page.locator('#about-mobile-navigation')).toHaveCount(0);
});

test('About page respects reduced-motion preference', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/about');
  await expect(page.locator('.about-map-route')).toBeAttached();
  await expect(page.locator('.about-process-draw')).toBeAttached();
  await expect(page.locator('.about-process-marker')).toHaveCount(4);
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBeTruthy();
});



test('the independent Projects archive presents verified project notes in Persian RTL', async ({ page }, testInfo) => {
  await page.route('**/rest/v1/projects?*',route=>route.fulfill({status:200,contentType:'application/json',body:'[]'}));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/projects');
  await expect(page).toHaveTitle(/پروژه‌های کیکیز/i);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toContainText('WORK');
  await expect(page.locator('.projects-featured-heading h2')).toContainText('Huqqa');
  await expect(page.locator('.projects-index-row')).toHaveCount(13);
  await expect(page.locator('.projects-index-row h3').nth(1)).toContainText('Clap Farmanieh');
  await expect(page.locator('.projects-index-row h3').nth(12)).toContainText('Puffy Patty');
  await expect(page.locator('.projects-index-row').nth(0)).toHaveAttribute('href', '/projects/huqqa-lounge');
  await expect(page.locator('.projects-index-row').nth(12)).toHaveAttribute('href', '/projects/puffy-patty');
  await expect(page.locator('.projects-page .main-nav a[aria-current="page"]')).toHaveAttribute('href', '/projects');
  await expect(page.locator('.projects-file-status')).toContainText('داشبورد');
  await expect(page.locator('.projects-index-footnote')).toContainText('همه‌ی پروژه‌های کیکیز را نشان نمی‌دهد');
  await page.screenshot({ path: testInfo.outputPath('projects-page.png'), fullPage: true });
  await page.locator('.projects-page-hero').screenshot({ path: testInfo.outputPath('projects-hero.png') });
  await page.locator('.projects-featured-section').screenshot({ path: testInfo.outputPath('projects-featured-case.png') });
  await page.locator('.projects-index-section').screenshot({ path: testInfo.outputPath('projects-index.png') });
});


test('each selected project opens the same empty, reusable case-study template', async ({ page }, testInfo) => {
  await page.route('**/rest/v1/projects?*',route=>route.fulfill({status:200,contentType:'application/json',body:'[]'}));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/projects');
  const projectLinks = page.locator('.projects-index-row');
  await expect(projectLinks).toHaveCount(13);
  const hrefs = await projectLinks.evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
  expect(new Set(hrefs).size).toBe(13);
  for (const href of hrefs) {
    const response = await page.request.get(href);
    expect(response.ok(), `project route did not resolve: ${href}`).toBeTruthy();
  }
  await page.goto('/projects/clap-farmanieh');
  await expect(page).toHaveTitle(/Clap Farmanieh/i);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('.project-detail-title-wrap h1')).toContainText('Clap Farmanieh');
  await expect(page.locator('.project-detail-empty-copy h2')).toContainText('روایت نشده');
  await expect(page.locator('.project-detail-status')).toContainText('محتوایی برای انتشار ثبت نشده');
  await expect(page.locator('.project-detail-empty')).toBeVisible();
  await expect(page.locator('.project-detail-content')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('project-detail-empty-template.png'), fullPage: true });
});

test('project detail template remains responsive at compact and desktop widths', async ({ page }) => {
  await page.goto('/projects/huqqa-lounge');
  for (const width of [320, 360, 390, 720, 721, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(dimensions.content, `project detail horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
  }
});

test('Projects archive remains within 320–1440px widths', async ({ page }) => {
  await page.goto('/projects');
  for (const width of [320, 360, 390, 720, 721, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(dimensions.content, 'Projects page horizontal overflow at ' + width + 'px').toBeLessThanOrEqual(dimensions.viewport);
  }
});

test('Projects page mobile navigation opens and closes', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chromium', 'Mobile-only interaction');
  await page.goto('/projects');
  await page.getByRole('button', { name: 'باز کردن منو' }).click();
  const nav = page.locator('#projects-mobile-navigation');
  await expect(nav).toBeVisible();
  await nav.getByRole('link', { name: /درباره ما/ }).click();
  await expect(page).toHaveURL(url => new URL(url).pathname === '/about');
  await expect(page.locator('#projects-mobile-navigation')).toHaveCount(0);
});

test('the independent Services page presents six complete service practices in Persian RTL', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/services');
  await expect(page).toHaveTitle(/خدمات کیکیز/i);
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toContainText('MAKE THE');
  await expect(page.locator('.services-detail')).toHaveCount(6);
  await expect(page.locator('.services-detail-body h3')).toHaveCount(6);
  await expect(page.locator('.services-detail-sketch')).toHaveCount(6);
  await expect(page.locator('.services-impact-paper')).toBeAttached();
  await expect(page.locator('.impact-branches span')).toHaveCount(4);
  await expect(page.locator('.services-stage-list article')).toHaveCount(4);
  await expect(page.locator('.services-method-list article')).toHaveCount(4);
  await expect(page.locator('.services-map-route')).toBeAttached();
  await expect(page.locator('.services-method-draw')).toBeAttached();
  await expect(page.locator('.services-page .main-nav a[aria-current="page"]')).toHaveAttribute('href', '/services');
  await page.screenshot({ path: testInfo.outputPath('services-page.png'), fullPage: true });
  await page.locator('.services-hero').screenshot({ path: testInfo.outputPath('services-hero.png') });
  await page.locator('.services-connect').screenshot({ path: testInfo.outputPath('services-connected-thinking.png') });
  await page.locator('.services-index').screenshot({ path: testInfo.outputPath('services-categories.png') });
  await page.locator('.services-stages').screenshot({ path: testInfo.outputPath('services-stages.png') });
  await page.locator('.services-method').screenshot({ path: testInfo.outputPath('services-method.png') });
});

test('Services page remains within 320–1440px widths', async ({ page }) => {
  await page.goto('/services');
  for (const width of [320, 360, 390, 720, 721, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(dimensions.content, 'Services page horizontal overflow at ' + width + 'px').toBeLessThanOrEqual(dimensions.viewport);
  }
});

test('Services page mobile navigation opens and closes', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chromium', 'Mobile-only interaction');
  await page.goto('/services');
  await page.getByRole('button', { name: 'باز کردن منو' }).click();
  const nav = page.locator('#services-mobile-navigation');
  await expect(nav).toBeVisible();
  await nav.getByRole('link', { name: /درباره ما/ }).click();
  await expect(page).toHaveURL(url => new URL(url).pathname === '/about');
  await expect(page.locator('#services-mobile-navigation')).toHaveCount(0);
});

test('Services page respects reduced-motion preference', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/services');
  await expect(page.locator('.services-map-route')).toBeAttached();
  await expect(page.locator('.services-method-draw')).toBeAttached();
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBeTruthy();
});


test('homepage editorial sections use distinct content-led compositions', async ({ page }) => {
  await page.goto('/');
  const requiredStructures = [
    '.about-system-sketch',
    '.services-list-human',
    '.v8-project-sequence',
    '.process-editorial',
    '.thinks-editorial',
    '.talent-role-list',
    '.contact-hand-note',
  ];
  for (const selector of requiredStructures) {
    await expect(page.locator(selector)).toBeAttached();
  }
  expect(await page.locator('.service-sketch').count()).toBe(6);
  expect(await page.locator('.v8-project-card').count()).toBe(3);
  await expect(page.locator('.v8-project-card h3').nth(0)).toContainText('Huqqa Lounge');
  await expect(page.locator('.v8-project-card h3').nth(1)).toContainText('Clap Farmanieh');
  await expect(page.locator('.v8-project-card h3').nth(2)).toContainText('Azulik');
});

test('Services categories are not laid out as identical repeated rows on desktop', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'Desktop composition check');
  await page.goto('/services');
  await expect(page.locator('.services-detail-body')).toHaveCount(6);
  const areas = await page.locator('.services-detail-body').evaluateAll(nodes =>
    nodes.slice(0, 6).map(node => getComputedStyle(node).gridTemplateAreas),
  );
  expect(areas.length).toBe(6);
  expect(new Set(areas).size).toBeGreaterThan(1);
  await expect(page.locator('.services-detail-sketch')).toHaveCount(6);
});


test('About capability rows keep usable text columns on mobile', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chromium', 'Mobile layout check');
  await page.goto('/about');
  await expect(page.locator('.about-capability-row')).toHaveCount(5);
  await page.evaluate(async () => { await document.fonts.ready; });
  const widths = await page.locator('.about-capability-row').evaluateAll(rows =>
    rows.map(row => ({
      title: row.querySelector('h3')?.getBoundingClientRect().width ?? 0,
      copy: row.querySelector('p')?.getBoundingClientRect().width ?? 0,
      row: row.getBoundingClientRect().width,
    })),
  );
  expect(widths).toHaveLength(5);
  for (const item of widths) {
    expect(item.title, 'Capability title has a narrow column').toBeGreaterThan(180);
    expect(item.copy, 'Capability description has a narrow column').toBeGreaterThan(180);
    expect(item.title).toBeLessThanOrEqual(item.row);
    expect(item.copy).toBeLessThanOrEqual(item.row);
  }
  await expect(page.locator('.about-capability-sketch')).toHaveCount(5);
  await expect(page.locator('.about-capability-note-hand')).toHaveCount(5);
  await page.locator('.about-capabilities').screenshot({ path: testInfo.outputPath('about-capabilities-mobile-layout.png') });
});



test('KIKIZ admin route requires authenticated admin login and has no signup UI', async ({ page }) => {
  await page.goto('/admin/projects');
  await expect(page).toHaveTitle(/مدیریت پروژه‌ها/i);
  await expect(page.getByRole('heading', { name: 'ورود به مدیریت کیکیز' })).toBeVisible();
  await expect(page.getByLabel('ایمیل کاری')).toBeVisible();
  await expect(page.getByLabel('رمز عبور')).toBeVisible();
  await expect(page.getByRole('button', { name: 'ورود امن' })).toBeVisible();
  await expect(page.getByText(/ثبت‌نام از این پنل ممکن نیست/)).toBeVisible();
  await expect(page.locator('.admin-project-item')).toHaveCount(0);
});

test('KIKIZ admin login is responsive without horizontal overflow', async ({ page }) => {
  await page.goto('/admin/projects');
  for (const width of [320, 360, 390, 720, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(dimensions.content, 'Admin login horizontal overflow at ' + width + 'px').toBeLessThanOrEqual(dimensions.viewport);
  }
});

test('authenticated project dashboard creates a server-backed draft', async ({ page }) => {
  const rows = [{
    id: 'project-huqqa', slug: 'huqqa-lounge', name: 'Huqqa Lounge', category: 'Hospitality',
    status: 'draft', intro: '', challenge: '', approach: '', services: [], outcomes: [],
    hero_media_path: null, gallery: [], quote: null, seo_title: '', seo_description: '',
    sort_order: 10, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  }];
  await page.route('**/auth/v1/token?grant_type=password', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ access_token: 'mock-access-token', refresh_token: 'mock-refresh-token', expires_in: 3600,
      user: { id: 'admin-user', email: 'admin@kikiz.ir', app_metadata: { role: 'kikiz_admin' } } }),
  }));
  await page.route('**/rest/v1/projects**', async route => {
    if (route.request().method() === 'GET') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows) });
    if (route.request().method() === 'POST') {
      const body = route.request().postDataJSON();
      const row = { ...body, id: 'project-new', created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
      rows.push(row);
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify([row]) });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows) });
  });
  await page.goto('/admin/projects');
  await page.getByLabel('ایمیل کاری').fill('admin@kikiz.ir');
  await page.getByLabel('رمز عبور').fill('not-a-real-password');
  await page.getByRole('button', { name: 'ورود امن' }).click();
  await expect(page.locator('.admin-project-item')).toHaveCount(1);
  await page.getByRole('button', { name: 'پروژه جدید' }).click();
  await page.getByLabel('نام پروژه').fill('Test project');
  await page.getByLabel('معرفی کوتاه').fill('A verified test introduction.');
  await page.getByRole('button', { name: 'ذخیره پیش‌نویس' }).click();
  await expect(page.getByRole('status')).toHaveText('پیش‌نویس در دیتابیس ذخیره شد.');
  expect(rows).toHaveLength(2);
  expect(rows[1].name).toBe('Test project');
  expect(rows[1].status).toBe('draft');
});

test('public project detail reads published content only', async ({ page }) => {
  await page.route('**/rest/v1/projects?*', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify([{
      id: 'project-huqqa', slug: 'huqqa-lounge', name: 'Huqqa Lounge', category: 'Hospitality',
      status: 'published', intro: 'Public case study content.', challenge: '', approach: '',
      services: [], outcomes: [], hero_media_path: null, gallery: [], quote: null,
      seo_title: 'Huqqa case study', seo_description: 'Published description.', sort_order: 10,
    }]),
  }));
  await page.goto('/projects/huqqa-lounge');
  await expect(page.locator('.project-detail-title-wrap h1')).toContainText('Huqqa Lounge');
  await expect(page.locator('.project-detail-story')).toContainText('Public case study content.');
});

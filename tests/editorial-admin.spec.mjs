import { test, expect } from '@playwright/test';
async function openAdminNavigation(page) {
  const menu = page.locator('.admin-mobile-nav')
  await expect(menu).toBeAttached()
  if (await menu.locator('summary').isVisible() && !await menu.evaluate(node => node.open)) {
    await menu.locator('summary').click()
  }
}


const timestamp = () => new Date().toISOString();
const response = (route, body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
const auth = (admin = true) => ({
  access_token: 'qa-mock-token', refresh_token: 'qa-refresh-token', expires_in: 3600,
  user: { id: 'qa-user', email: 'qa-editor@example.test', app_metadata: admin ? { role: 'kikiz_admin' } : {}, user_metadata: { role: 'kikiz_admin' } },
});

async function setup(page, { admin = true, initial = [] } = {}) {
  const rows = [...initial];
  const writes = [];
  let serial = 0;
  await page.route('**/auth/v1/token?grant_type=password', route => response(route, auth(admin)));
  await page.route('**/auth/v1/user',route=>response(route,auth(admin).user));
  await page.route('**/auth/v1/logout?scope=local',route=>route.fulfill({status:204}));
  await page.route('**/rest/v1/projects?*', route => response(route, []));
  await page.route('**/rest/v1/editorial_entries**', async route => {
    const req = route.request();
    expect(req.headers().authorization).toBe('Bearer qa-mock-token');
    const url = new URL(req.url());
    if (req.method() === 'GET') {
      expect(url.searchParams.get('kind')).toBe('eq.thinks');
      return response(route, rows);
    }
    const before = rows.find(row => url.searchParams.get('id') === 'eq.' + row.id);
    if (req.method() === 'DELETE') {
      writes.push({ method: 'DELETE', id: before?.id });
      if (!before) return response(route, []);
      rows.splice(rows.indexOf(before), 1);
      return response(route, [before]);
    }
    const payload = req.postDataJSON();
    expect(payload.kind).toBe('thinks');
    expect(payload).not.toHaveProperty('published_at');
    expect(payload).not.toHaveProperty('created_at');
    expect(payload).not.toHaveProperty('updated_at');
    writes.push({ method: req.method(), payload });
    if (req.method() === 'PATCH') {
      if (!before || url.searchParams.get('updated_at') !== 'eq.' + before.updated_at) return response(route, []);
      const after = {...before, ...payload, updated_at: timestamp(), published_at: payload.status === 'published' ? timestamp() : null};
      rows.splice(rows.indexOf(before), 1, after);
      return response(route, [after]);
    }
    const id = 'qa-entry-' + ++serial;
    const created = {...payload, id, translation_group: payload.translation_group ?? 'qa-group-'+serial, updated_at: timestamp(), created_at: timestamp(), published_at: null};
    rows.push(created);
    return response(route, [created], 201);
  });
  return { rows, writes };
}
async function login(page) {
  await page.getByLabel('ایمیل کاری').fill('qa-editor@example.test');
  await page.getByLabel('رمز عبور').fill('synthetic-test-password');
  await page.getByRole('button', { name: 'ورود امن' }).click();
}

test('THINKS admin shares login and blocks non-admin even when user_metadata claims admin', async ({page}) => {
  await setup(page, {admin:false});
  await page.goto('/admin/thinks');
  await expect(page.getByRole('heading', {name:'ورود به مدیریت کیکیز'})).toBeVisible();
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  await login(page);
  await expect(page.getByRole('alert')).toContainText('این حساب دسترسی مدیریت کیکیز ندارد');
  await expect(page.getByRole('navigation', {name:'ماژول‌های مدیریت'})).toHaveCount(0);
});

test('central CMS navigation reuses admin session across Projects and THINKS', async ({page}) => {
  await setup(page);
  await page.goto('/admin/projects');
  await login(page);
  await openAdminNavigation(page);
  const nav = page.getByRole('navigation', {name:'ماژول‌های مدیریت'});
  await expect(nav.getByRole('link', {name:'KIKIZ THINKS'})).toBeVisible();
  await nav.getByRole('link', {name:'KIKIZ THINKS'}).click();
  await expect(page).toHaveURL(/\/admin\/thinks$/);
  await expect(page.getByRole('heading', {name:'KIKIZ THINKS.'})).toBeVisible();
  await openAdminNavigation(page);
  await expect(nav.getByRole('link', {name:'KIKIZ THINKS'})).toHaveAttribute('aria-current','page');
  await expect(page.getByLabel('ایمیل کاری')).toHaveCount(0);
  await expect(nav.getByRole('link', {name:'ترجمه پروژه‌ها',exact:true})).toHaveAttribute('href','/admin/project-translations');
  await nav.getByRole('link', {name:'پروژه‌ها',exact:true}).click();
  await expect(page).toHaveURL(/\/admin\/projects$/);
  await expect(page.getByRole('heading', {name:'پروژه‌ها', exact:true})).toBeVisible();
});

test('THINKS editor validates, drafts, publishes, translates, archives and deletes via mocked REST', async ({page}, testInfo) => {
  const { rows, writes } = await setup(page);
  await page.goto('/admin/thinks');
  await login(page);
  await expect(page.getByRole('heading', {name:'KIKIZ THINKS.'})).toBeVisible();
  await expect(page.getByText('نوشته‌ای در این فهرست وجود ندارد.')).toBeVisible();
  await expect(page.locator('.thinks-admin-pillar-strip button')).toHaveCount(5);
  await page.getByRole('button', {name:'نوشته جدید',exact:true}).first().click();
  await page.getByLabel('شناسه صفحه (slug)').fill('qa-editorial-test');
  await page.getByLabel('دسته',{exact:true}).selectOption('trend-radar');
  await page.getByRole('button', {name:'انتشار نوشته'}).click();
  await expect(page.getByRole('alert')).toContainText('عنوان، خلاصه و متن نوشته باید کامل باشند');
  expect(writes).toHaveLength(0);
  await page.getByLabel('عنوان',{exact:true}).fill('نوشته آزمایشی');
  await page.getByRole('button', {name:'ذخیره پیش‌نویس'}).click();
  await expect(page.getByRole('status')).toContainText('پیش‌نویس ذخیره شد');
  expect(rows[0].status).toBe('draft');
  expect(rows[0].pillar).toBe('trend-radar');
  await expect(page.getByLabel('شناسه صفحه (slug)')).toBeDisabled();
  await page.getByLabel('خلاصه',{exact:true}).fill('خلاصه‌ی تست.');
  await page.getByLabel('متن نوشته',{exact:true}).fill('این متن فقط یک داده آزمایشی است.');
  await page.getByLabel('عنوان SEO').fill('QA SEO');
  await page.getByRole('button', {name:'انتشار نوشته'}).click();
  await expect(page.getByRole('status')).toContainText('وضعیت انتشار نوشته ذخیره شد');
  expect(rows[0].status).toBe('published');
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0,0); });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.screenshot({path:testInfo.outputPath('editorial-admin-viewport.png')});
  await page.screenshot({path:testInfo.outputPath('editorial-admin.png'),fullPage:true,style:'.admin-sidebar{position:relative !important;}'});
  await page.getByRole('button', {name:'افزودن نسخه زبانی'}).click();
  await page.getByLabel('زبان',{exact:true}).selectOption('en');
  await expect(page.getByLabel('متن نوشته',{exact:true})).toHaveAttribute('dir','ltr');
  await page.getByLabel('عنوان',{exact:true}).fill('QA English version');
  await page.getByRole('button', {name:'ذخیره پیش‌نویس'}).click();
  await expect(page.getByRole('status')).toContainText('پیش‌نویس ذخیره شد');
  expect(rows).toHaveLength(2);
  expect(rows[1].translation_group).toBe(rows[0].translation_group);
  expect(rows[1].locale).toBe('en');
  expect(rows[0].status).toBe('published');
  await page.getByRole('button',{name:'بایگانی',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('نوشته بایگانی شد');
  expect(rows[1].status).toBe('archived');
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'حذف',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('نوشته حذف شد');
  expect(rows).toHaveLength(1);
  await page.getByRole('button',{name:'لغو انتشار',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('پیش‌نویس ذخیره شد');
  expect(rows[0].status).toBe('draft');
  expect(rows[0].published_at).toBeNull();
});

test('editor refuses to report success for a stale version', async ({page}) => {
  const entry = {
    id:'qa-existing', translation_group:'qa-group', kind:'thinks', pillar:'perspective', locale:'fa',
    slug:'qa-stale', title:'QA version', summary:'',body:'',seo_title:'',seo_description:'',status:'draft',
    updated_at:'2026-01-01T00:00:00Z',created_at:'2026-01-01T00:00:00Z',published_at:null,
  };
  const { rows } = await setup(page,{initial:[entry]});
  await page.goto('/admin/thinks');
  await login(page);
  await expect(page.getByLabel('عنوان',{exact:true})).toHaveValue('QA version');
  rows[0] = {...entry,updated_at:'2026-01-02T00:00:00Z',title:'New version elsewhere'};
  await page.getByLabel('عنوان',{exact:true}).fill('Stale edit');
  await page.getByRole('button',{name:'ذخیره پیش‌نویس'}).click();
  await expect(page.getByRole('alert')).toContainText('محتوا ذخیره نشد');
  await expect(page.getByRole('status')).toHaveCount(0);
  expect(rows[0].title).toBe('New version elsewhere');
});

test('THINKS admin editor fits 320–1440px with usable mobile module navigation', async ({page}) => {
  await setup(page);
  await page.goto('/admin/thinks');
  await login(page);
  await page.getByRole('button',{name:'نوشته جدید',exact:true}).first().click();
  for (const width of [320,360,390,720,768,1024,1440]) {
    await page.setViewportSize({width,height:900});
    await openAdminNavigation(page);
    await expect(page.getByRole('navigation',{name:'ماژول‌های مدیریت'})).toBeVisible();
    const dimensions = await page.evaluate(()=>({viewport:document.documentElement.clientWidth,content:document.documentElement.scrollWidth}));
    expect(dimensions.content, 'THINKS editor overflow at '+width).toBeLessThanOrEqual(dimensions.viewport);
  }
});

test('editorial cover reuses library files and requires localized alt text before publication',async({page})=>{
  const {rows,writes}=await setup(page);
  await page.route('**/storage/v1/object/list/project-media',route=>{
    expect(route.request().headers().authorization).toBe('Bearer qa-mock-token');
    return response(route,route.request().postDataJSON().prefix==='library'?[{id:'one-file',name:'cover.png',metadata:{size:100}}]:[{id:null,name:'library',metadata:null}]);
  });
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0yQAAAAASUVORK5CYII=','base64');
  await page.route('**/storage/v1/object/authenticated/project-media/library/cover.png',route=>{
    expect(route.request().headers().authorization).toBe('Bearer qa-mock-token');
    return route.fulfill({status:200,contentType:'image/png',body:png});
  });
  await page.goto('/admin/thinks');await login(page);
  await page.getByRole('button',{name:'نوشته جدید',exact:true}).first().click();
  await page.getByLabel('شناسه صفحه (slug)').fill('qa-cover');
  await page.getByLabel('عنوان',{exact:true}).fill('QA title');
  await page.getByLabel('خلاصه',{exact:true}).fill('QA summary');
  await page.getByLabel('متن نوشته',{exact:true}).fill('QA body');
  await page.getByRole('button',{name:'انتخاب تصویر شاخص از کتابخانه'}).click();
  await page.getByRole('button',{name:'library پوشه'}).click();
  await page.getByRole('button',{name:'انتخاب تصویر',exact:true}).click();
  await page.getByRole('button',{name:'انتشار نوشته'}).click();
  await expect(page.getByRole('alert')).toContainText('توضیح جایگزین تصویر الزامی است');
  expect(writes).toHaveLength(0);
  await page.getByLabel('توضیح جایگزین تصویر').fill('توضیح آزمایشی');
  await page.getByRole('button',{name:'انتشار نوشته'}).click();
  await expect(page.getByRole('status')).toContainText('وضعیت انتشار نوشته ذخیره شد');
  expect(rows[0].cover_media_path).toBe('library/cover.png');
  expect(rows[0].cover_alt).toBe('توضیح آزمایشی');
  await page.getByRole('button',{name:'حذف تصویر شاخص'}).click();
  await page.getByRole('button',{name:'به‌روزرسانی انتشار'}).click();
  await expect(page.getByRole('status')).toContainText('وضعیت انتشار نوشته ذخیره شد');
  expect(rows[0].cover_media_path).toBeNull();
});

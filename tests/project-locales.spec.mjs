import {test,expect} from '@playwright/test';
const reply=(r,b)=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(b)});
const cases=[
 {locale:'fa',dir:'rtl',prefix:'',heading:'کار، در بستر واقعی خودش.',empty:'این پرونده هنوز'},
 {locale:'en',dir:'ltr',prefix:'/en',heading:'Work in its real context.',empty:'This case has not'},
 {locale:'ar',dir:'rtl',prefix:'/ar',heading:'العمل في سياقه الحقيقي.',empty:'لم يُروَ هذا الملف'},
 {locale:'zh',dir:'ltr',prefix:'/zh',heading:'在真实背景中理解工作。',empty:'这个案例尚未'}
];
test('localized project archive and empty case template preserve original design and slug paths',async({page},testInfo)=>{
 await page.route('**/rest/v1/**',r=>reply(r,[]));
 for(const c of cases){
  await page.goto(c.prefix+'/projects');
  await expect(page.locator('html')).toHaveAttribute('lang',c.locale);await expect(page.locator('html')).toHaveAttribute('dir',c.dir);
  await expect(page.locator('.projects-page-copy h2')).toHaveText(c.heading);
  await expect(page.locator('.projects-index-row')).toHaveCount(13);
  await expect(page.locator('.projects-index-row').first()).toHaveAttribute('href',c.prefix+'/projects/huqqa-lounge');
  await expect(page.locator('.home-language-rail a[aria-current=page]')).toHaveAttribute('href',c.prefix+'/projects');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  if(c.locale==='en'||c.locale==='zh')expect(await page.locator('.projects-page').innerText()).not.toMatch(/[\u0600-\u06ff]/);
  for(const width of [320,390,768,1024,1440]){await page.setViewportSize({width,height:900});const size=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));expect(size.s).toBeLessThanOrEqual(size.w)}
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:testInfo.outputPath('projects-'+c.locale+'.png')});
  await page.locator('.projects-index-row').first().click();await expect(page).toHaveURL(new RegExp(c.prefix+'/projects/huqqa-lounge$'));
  await expect(page.locator('.project-detail-empty-copy h2')).toContainText(c.empty);await expect(page.locator('.project-detail-page')).toHaveAttribute('lang',c.locale);
  await expect(page.locator('.home-language-rail a[aria-current=page]')).toHaveAttribute('href',c.prefix+'/projects/huqqa-lounge');
  if(c.locale==='en'||c.locale==='zh')expect(await page.locator('.project-detail-page').innerText()).not.toMatch(/[\u0600-\u06ff]/);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:900});const size=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));expect(size.s).toBeLessThanOrEqual(size.w)}
 }
 await page.goto('/projects/en');await expect(page.locator('html')).toHaveAttribute('lang','fa');await expect(page.getByRole('heading',{name:'این پرونده پیدا نشد.'})).toBeVisible();
});
test('homepage and project-file language selector use locale prefix rather than project slug',async({page})=>{
 await page.route('**/rest/v1/**',r=>reply(r,[]));
 await page.goto('/en');await page.locator('.projects-view-all').click();await expect(page).toHaveURL(/\/en\/projects$/);
 await page.locator('.projects-index-row').first().click();await page.locator('.home-language-rail a[lang=ar]').click();await expect(page).toHaveURL(/\/ar\/projects\/huqqa-lounge$/);
 await page.locator('.project-detail-footer a').first().click();await expect(page).toHaveURL(/\/ar\/projects$/);
});

import {test,expect} from '@playwright/test';
const reply=(r,b)=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(b)});
const cases=[
 {locale:'fa',path:'/',dir:'rtl',nav:'ناوبری اصلی',body:'ما فقط به ظاهر برند فکر نمی‌کنیم',service:'Concept & launch',talent:'/talent',thinks:'/thinks',team:'/team'},
 {locale:'en',path:'/en',dir:'ltr',nav:'Main navigation',body:'We think beyond the way a brand looks',service:'Concept & launch',talent:'/talent/en',thinks:'/thinks/en',team:'/team/en'},
 {locale:'ar',path:'/ar',dir:'rtl',nav:'التنقل الرئيسي',body:'لا نفكّر في مظهر العلامة التجارية فقط',service:'المفهوم والافتتاح',talent:'/talent/ar',thinks:'/thinks/ar',team:'/team/ar'},
 {locale:'zh',path:'/zh',dir:'ltr',nav:'主导航',body:'我们思考的不只是品牌的外观',service:'概念与开业',talent:'/talent/zh',thinks:'/thinks/zh',team:'/team/zh'}
];
test('all four home locales use correct content, direction, locale-specific links and responsive layout',async({page},testInfo)=>{
 const locales=[];await page.route('**/rest/v1/team_members?*',r=>{locales.push(new URL(r.request().url()).searchParams.get('locale'));return reply(r,[])});
 for(const c of cases){
  await page.goto(c.path);await expect(page.locator('html')).toHaveAttribute('lang',c.locale);await expect(page.locator('html')).toHaveAttribute('dir',c.dir);
  await expect(page.locator('.hero-pretitle')).toContainText(c.body);await expect(page.locator('.service-row-copy h3').first()).toHaveText(c.service);
  await expect(page.locator('.home-language-rail a[aria-current=page]')).toHaveAttribute('href',c.path);
  await expect(page.locator('.talent-link')).toHaveAttribute('href',c.talent);await expect(page.locator('.thinks-home-cta')).toHaveAttribute('href',c.thinks);await expect(page.locator('a.team-directory-link').first()).toHaveAttribute('href',c.team);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  await expect(page.locator('.projects-view-all')).toHaveAttribute('href',c.locale==='fa'?'/projects':'/'+c.locale+'/projects');
  if(c.locale==='en'||c.locale==='zh'){const text=await page.locator('.site-shell').innerText();expect(text).not.toMatch(/[\u0600-\u06ff]/)}
  for(const width of [320,390,768,1024,1440]){
   await page.setViewportSize({width,height:900});const size=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));expect(size.s,c.locale+' '+width).toBeLessThanOrEqual(size.w);
  }
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:testInfo.outputPath('home-'+c.locale+'-mobile.png')});
 }
 for(const locale of ['fa','en','ar','zh'])expect(locales).toContain('eq.'+locale);
});
test('language rail and editorial, talent, form return routes retain language',async({page})=>{
 await page.route('**/rest/v1/**',r=>reply(r,[]));await page.goto('/');
 await page.getByRole('navigation',{name:'زبان سایت'}).getByRole('link',{name:'English'}).click();await expect(page).toHaveURL(/\/en$/);
 await page.locator('.thinks-home-cta').click();await expect(page).toHaveURL(/\/thinks\/en$/);
 await page.locator('.thinks-public-header .brand-lockup').click();await expect(page).toHaveURL(/\/en$/);
 await page.locator('.talent-link').click();await expect(page).toHaveURL(/\/talent\/en$/);
 await page.locator('.people-page .brand-lockup').click();await expect(page).toHaveURL(/\/en$/);
 await page.locator('a[href="/collaborate/en"]').click();await expect(page).toHaveURL(/\/collaborate\/en$/);
 await page.locator('.thinks-public-header .brand-lockup').click();await expect(page).toHaveURL(/\/en$/);
});

import {test,expect} from '@playwright/test';
const reply=(r,b)=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(b)});
const cases=[
 {locale:'fa',dir:'rtl',prefix:'',about:'کسب‌وکار فقط یک برند نیست.',services:'یک کسب‌وکار خوب',service:'Concept & business direction'},
 {locale:'en',dir:'ltr',prefix:'/en',about:'A business is more than a brand.',services:'A good business is built on sound',service:'Concept & business direction'},
 {locale:'ar',dir:'rtl',prefix:'/ar',about:'العمل ليس مجرد علامة تجارية.',services:'المشروع الجيد يُبنى',service:'المفهوم وتوجيه الأعمال'},
 {locale:'zh',dir:'ltr',prefix:'/zh',about:'企业不仅仅是一个品牌。',services:'优质企业建立在正确且协调一致的决策之上。',service:'概念与商业方向'}
];
test('About and Services preserve original content/design in all four languages and viewport widths',async({page},testInfo)=>{
 await page.route('**/rest/v1/**',r=>reply(r,[]));
 for(const c of cases){
  for(const kind of ['about','services']){
   await page.goto(c.prefix+'/'+kind);
   const main=page.locator('.'+kind+'-page');
   await expect(main).toHaveAttribute('lang',c.locale);await expect(page.locator('html')).toHaveAttribute('dir',c.dir);
   await expect(page.locator('.'+kind+'-hero-fa')).toContainText(c[kind]);
   await expect(page.locator('.home-language-rail a[aria-current=page]')).toHaveAttribute('href',c.prefix+'/'+kind);
   await expect(page.locator('.'+kind+'-header .brand-lockup')).toHaveAttribute('href',c.prefix||'/');
   await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
   if(kind==='services'){
    await expect(page.locator('.services-detail')).toHaveCount(6);
    await expect(page.locator('.services-detail h3').first()).toHaveText(c.service);
    await expect(page.locator('.services-detail-copy li')).toHaveCount(24);
   }else{await expect(page.locator('.about-capability-row')).toHaveCount(5);await expect(page.locator('.about-process-step')).toHaveCount(4)}
   if(c.locale==='en'||c.locale==='zh')expect(await main.innerText()).not.toMatch(/[\u0600-\u06ff]/);
   for(const width of [320,390,768,1024,1150,1440]){await page.setViewportSize({width,height:900});const size=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));expect(size.s,c.locale+' '+kind+' '+width).toBeLessThanOrEqual(size.w)}
   await page.setViewportSize({width:390,height:844});await page.screenshot({path:testInfo.outputPath(kind+'-'+c.locale+'-mobile.png')});
  }
 }
});
test('locale switching and home navigation resolve real localized core pages; projects fallback remains marked',async({page})=>{
 await page.route('**/rest/v1/**',r=>reply(r,[]));await page.goto('/en');
 await expect(page.locator('.services-view-all')).toHaveAttribute('href','/en/services');
 await page.locator('.services-view-all').click();await expect(page).toHaveURL(/\/en\/services$/);
 await page.locator('.home-language-rail a[lang=ar]').click();await expect(page).toHaveURL(/\/ar\/services$/);
 await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'فتح القائمة'}).click();await expect(page.locator('#services-mobile-navigation a[href="/ar/about"]')).toBeVisible();
 await page.locator('#services-mobile-navigation a[href="/ar/about"]').click();await expect(page).toHaveURL(/\/ar\/about$/);
 await page.getByRole('button',{name:'فتح القائمة'}).click();await expect(page.locator('#about-mobile-navigation a[href="/projects"] .home-fa-badge')).toHaveText('FA');
 await page.locator('.about-header .brand-lockup').click();await expect(page).toHaveURL(/\/ar$/);
});

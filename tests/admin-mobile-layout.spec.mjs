import {test,expect} from '@playwright/test';
const manager={id:'synthetic-manager',app_metadata:{role:'kikiz_admin'}};
for (const width of [320,390,430,1440]) {
 test('manager navigation and settings at '+width,async({page},testInfo)=>{
  await page.setViewportSize({width,height:900});
  await page.addInitScript(user=>localStorage.setItem('kikiz-admin-auth-v1',JSON.stringify({user,access_token:'synthetic',refresh_token:'synthetic',expires_at:Math.floor(Date.now()/1000)+3600})),manager);
  await page.route('**/auth/v1/user',r=>r.fulfill({json:manager}));
  await page.route('**/rest/v1/**',r=>r.fulfill({json:[]}));
  await page.goto('/admin/settings');
  await expect(page.getByLabel('نام برند')).toBeVisible();
  const nav=page.locator('.admin-mobile-nav');
  if(width<761) {
   await expect(nav.locator('nav')).toBeHidden();
   await nav.locator('summary').focus();
   await page.keyboard.press('Enter');
   await expect(nav.locator('nav')).toBeVisible();
   await expect(nav.locator('[aria-current=page]')).toHaveText(/تنظیمات وب‌سایت/);
   await page.keyboard.press('Enter');
  } else await expect(nav.locator('nav')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  if(width===390) {
   const dark=page.getByRole('button',{name:/تاریک/});
   await dark.click();
   await expect(page.getByLabel('نام برند')).toBeVisible();
   const axePath=(await import('node:module')).createRequire(import.meta.url).resolve('axe-core/axe.min.js');
   await page.addScriptTag({path:axePath});
   const result=await page.evaluate(async()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa']}}));
   expect(result.violations).toEqual([]);
  }
  if ((width===390||width===1440)&&testInfo.project.name==='desktop-chromium') {
   await page.screenshot({path:'../dashboard-'+width+'.png',fullPage:true});
  }
 });
}

import {test,expect} from '@playwright/test';
const reply=(r,b)=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(b)});
test('keyboard skip links move focus to main content across four languages and route families',async({page})=>{
 await page.route('**/rest/v1/**',r=>reply(r,[]));
 for(const [url,target] of [['/','home'],['/en/about','page-content'],['/ar/services','page-content'],['/zh/projects','page-content'],['/en/projects/huqqa-lounge','page-content'],['/thinks/ar','thinks-reading'],['/team/en','page-content'],['/apply/zh','page-content']]){
  await page.goto(url);const link=page.locator('.site-skip-link,.thinks-skip-link');await expect(link).toHaveCount(1);await expect(page.locator('#'+target)).toBeAttached();await page.keyboard.press('Tab');await expect(link).toBeFocused();await expect(link).toBeInViewport();await page.keyboard.press('Enter');await expect(page.locator('#'+target)).toBeFocused();await expect(page).toHaveURL(new RegExp('#'+target+'$'));
 }
});
test('authenticated workspace has one main landmark and keyboard bypass without changing session',async({page})=>{
 const user={id:'qa-a11y',app_metadata:{role:'kikiz_admin'}};
 await page.addInitScript(u=>localStorage.setItem('kikiz-admin-auth-v1',JSON.stringify({access_token:'qa-only',refresh_token:'qa-only',expires_at:Math.floor(Date.now()/1000)+3600,user:u})),user);await page.route('**/auth/v1/user',r=>reply(r,user));await page.route('**/rest/v1/**',r=>reply(r,[]));await page.goto('/admin/projects');await expect(page.getByRole('heading',{name:'پروژه‌ها',exact:true})).toBeVisible();await expect(page.getByRole('main')).toHaveCount(1);await expect(page.getByRole('complementary',{name:'ناوبری مدیریت'})).toBeVisible();await page.keyboard.press('Tab');await expect(page.locator('.site-skip-link')).toBeFocused();await page.keyboard.press('Enter');await expect(page.locator('#admin-content')).toBeFocused();await expect(page.getByLabel('جست‌وجوی پروژه')).toBeVisible();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('kikiz-admin-auth-v1')).access_token)).toBe('qa-only');
});

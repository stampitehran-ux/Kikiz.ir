import {test,expect} from '@playwright/test';
test('every review route stays noindex nofollow and raw build robots is blocked',async({page,request})=>{
 await page.route('**/rest/v1/**',r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}))
 for(const path of ['/','/about','/services','/projects','/projects/qa-nonexistent','/thinks','/thinks/en','/team','/talent/zh','/apply','/admin/analytics','/unknown-review']){
  await page.goto(path);await expect(page.locator('meta[name=robots]')).toHaveCount(1);await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
 }
 expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /');
 expect(await (await request.get('/sitemap.xml')).text()).not.toContain('https://kikiz.ir');
});

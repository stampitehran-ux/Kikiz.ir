import {test,expect} from '@playwright/test';
async function openAdminNavigation(page) {
  const menu = page.locator('.admin-mobile-nav')
  await expect(menu).toBeAttached()
  if (await menu.locator('summary').isVisible() && !await menu.evaluate(node => node.open)) {
    await menu.locator('summary').click()
  }
}

const user={id:'qa-owner',email:'qa@example.test',app_metadata:{role:'kikiz_admin'}};
const response=(route,body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
async function cacheAdmin(page,expires=3600){
 await page.addInitScript(({user,expires})=>{if(!sessionStorage.getItem('qa-cache-set')){sessionStorage.setItem('qa-cache-set','yes');localStorage.setItem('kikiz-admin-auth-v1',JSON.stringify({access_token:'qa-cached-jwt',refresh_token:'qa-refresh',expires_at:Math.floor(Date.now()/1000)+expires,user}))}},{user,expires});
}
test('cached admin is held behind server validation and non-admin never reaches workspace',async({page})=>{
 await cacheAdmin(page);
 let releases;const gate=new Promise(r=>releases=r);let reads=0;
 await page.route('**/auth/v1/user',async route=>{
  expect(route.request().headers().authorization).toBe('Bearer qa-cached-jwt');await gate;
  return response(route,{...user,app_metadata:{},user_metadata:{role:'kikiz_admin'}});
 });
 await page.route('**/rest/v1/projects?*',route=>{reads++;return response(route,[])});
 await page.goto('/admin/projects');
 await expect(page.getByRole('heading',{name:'بررسی نشست مدیریت'})).toBeVisible();
 expect(reads).toBe(0);
 releases();
 await expect(page.getByRole('heading',{name:'ورود به مدیریت کیکیز'})).toBeVisible();
 expect(reads).toBe(0);
 expect(await page.evaluate(()=>localStorage.getItem('kikiz-admin-auth-v1'))).toBeNull();
});
test('valid restored manager can navigate and sign out locally with server-scoped logout',async({page})=>{
 await cacheAdmin(page);
 let verifies=0,logout=0;
 await page.route('**/auth/v1/user',route=>{verifies++;return response(route,user)});
 await page.route('**/auth/v1/logout?scope=local',route=>{
  expect(route.request().method()).toBe('POST');
  expect(route.request().headers().authorization).toBe('Bearer qa-cached-jwt');logout++;return route.fulfill({status:204});
 });
 await page.route('**/rest/v1/projects?*',route=>response(route,[]));
 await page.route('**/rest/v1/editorial_entries?*',route=>response(route,[]));
 await page.goto('/admin/projects');await expect(page.getByRole('heading',{name:'پروژه‌ها',exact:true})).toBeVisible();
 await openAdminNavigation(page);
 await page.getByRole('navigation',{name:'ماژول‌های مدیریت'}).getByRole('link',{name:'KIKIZ THINKS'}).click();
 await expect(page.getByRole('heading',{name:'KIKIZ THINKS.'})).toBeVisible();
 expect(verifies).toBeGreaterThanOrEqual(2);
 await page.getByRole('button',{name:'خروج',exact:true}).click();
 await expect(page.getByRole('heading',{name:'ورود به مدیریت کیکیز'})).toBeVisible();
 await expect.poll(()=>logout).toBe(1);
 expect(await page.evaluate(()=>localStorage.getItem('kikiz-admin-auth-v1'))).toBeNull();
});
test('expired cached token is refreshed once and checked before data reads',async({page})=>{
 await cacheAdmin(page,-20);let refreshes=0,userChecks=0;
 await page.route('**/auth/v1/token?grant_type=refresh_token',route=>{
  refreshes++;expect(route.request().postDataJSON().refresh_token).toBe('qa-refresh');
  return response(route,{access_token:'qa-new-jwt',refresh_token:'qa-new-refresh',expires_in:3600,user});
 });
 await page.route('**/auth/v1/user',route=>{
  userChecks++;expect(route.request().headers().authorization).toBe('Bearer qa-new-jwt');return response(route,user);
 });
 await page.route('**/rest/v1/projects?*',route=>{
  expect(route.request().headers().authorization).toBe('Bearer qa-new-jwt');return response(route,[]);
 });
 await page.goto('/admin/projects');
 await expect(page.getByRole('heading',{name:'پروژه‌ها',exact:true})).toBeVisible();
 expect(refreshes).toBe(1);expect(userChecks).toBeGreaterThanOrEqual(1);
});
test('failed server logout still clears the browser and reports incomplete revocation',async({page})=>{
 await cacheAdmin(page);
 await page.route('**/auth/v1/user',route=>response(route,user));
 await page.route('**/rest/v1/projects?*',route=>response(route,[]));
 await page.route('**/auth/v1/logout?scope=local',route=>response(route,{message:'QA network failure'},500));
 await page.goto('/admin/projects');await expect(page.getByRole('heading',{name:'پروژه‌ها',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'خروج',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('تأیید خروج از سرور دریافت نشد');
 expect(await page.evaluate(()=>localStorage.getItem('kikiz-admin-auth-v1'))).toBeNull();
});
test('expired protected API response closes the admin workspace',async({page})=>{
 await cacheAdmin(page);
 await page.route('**/auth/v1/user',route=>response(route,user));
 await page.route('**/rest/v1/projects?*',route=>response(route,{message:'QA expired'},401));
 await page.goto('/admin/projects');
 await expect(page.getByRole('heading',{name:'ورود به مدیریت کیکیز'})).toBeVisible();
 expect(await page.evaluate(()=>localStorage.getItem('kikiz-admin-auth-v1'))).toBeNull();
});

test('a late refresh cannot restore a session cleared while the request was pending',async({page})=>{
 await cacheAdmin(page,-30);
 let started,release;
 const requested=new Promise(r=>started=r),gate=new Promise(r=>release=r);
 await page.route('**/auth/v1/token?grant_type=refresh_token',async route=>{
  started();await gate;return response(route,{access_token:'qa-stale-jwt',refresh_token:'qa-stale-refresh',expires_in:3600,user});
 });
 let userRequests=0;
 await page.route('**/auth/v1/user',route=>{userRequests++;return response(route,user)});
 await page.goto('/admin/projects');
 await requested;
 await page.evaluate(()=>localStorage.removeItem('kikiz-admin-auth-v1'));
 release();
 await expect(page.getByRole('heading',{name:'ورود به مدیریت کیکیز'})).toBeVisible();
 expect(await page.evaluate(()=>localStorage.getItem('kikiz-admin-auth-v1'))).toBeNull();
 expect(userRequests).toBe(0);
});

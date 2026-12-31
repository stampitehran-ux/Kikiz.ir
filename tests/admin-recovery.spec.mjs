import {test,expect} from '@playwright/test';
import {createHash} from 'node:crypto';
const reply=(route,body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
const owner={id:'qa-owner',email:'qa@example.test',app_metadata:{role:'kikiz_admin'}};
test('PKCE recovery changes password in memory only and sends local-scoped logout',async({page},testInfo)=>{
 let challenge,verifier,updates=0,logout=0;
 await page.route('**/auth/v1/recover?redirect_to=*',route=>{
  const u=new URL(route.request().url()),body=route.request().postDataJSON();expect(body.email).toBe('qa@example.test');expect(body.code_challenge_method).toBe('s256');challenge=body.code_challenge;
  expect(u.searchParams.get('redirect_to')).toMatch(/\/admin\/recover\/$/);return reply(route,{});
 });
 await page.route('**/auth/v1/token?grant_type=pkce',route=>{
  const body=route.request().postDataJSON();expect(body.auth_code).toBe('qa-code');verifier=body.code_verifier;
  expect(createHash('sha256').update(verifier).digest('base64url')).toBe(challenge);
  return reply(route,{access_token:'qa-recovery-only-token',refresh_token:'never-store',user:owner});
 });
 await page.route('**/auth/v1/user',route=>{
  expect(route.request().headers().authorization).toBe('Bearer qa-recovery-only-token');
  if(route.request().method()==='PUT'){updates++;expect(route.request().postDataJSON()).toEqual({password:'Qa-test-password-2026'});}
  return reply(route,owner);
 });
 await page.route('**/auth/v1/logout?scope=local',route=>{
  logout++;expect(route.request().headers().authorization).toBe('Bearer qa-recovery-only-token');return route.fulfill({status:204});
 });
 await page.goto('/admin/projects');
 await page.getByRole('link',{name:'رمز عبور را فراموش کرده‌ام'}).click();
 await page.getByLabel('ایمیل کاری').fill('qa@example.test');
 await page.getByRole('button',{name:'درخواست ایمیل بازیابی'}).click();
 await expect(page.getByRole('status')).toContainText('اگر حساب معتبر باشد');
 expect(challenge).toMatch(/^[a-zA-Z0-9_-]{43}$/);
 await page.goto('/admin/recover/?code=qa-code');
 await expect(page.getByRole('heading',{name:'تعیین رمز جدید'})).toBeVisible();
 expect(new URL(page.url()).search).toBe('');
 expect(await page.evaluate(()=>localStorage.getItem('kikiz-admin-auth-v1'))).toBeNull();
 expect(await page.evaluate(()=>localStorage.getItem('kikiz-admin-recovery-pkce-v1'))).toBeNull();
 await page.getByLabel('رمز جدید',{exact:true}).fill('Qa-test-password-2026');
 await page.getByLabel('تکرار رمز جدید').fill('not-the-same');
 await page.getByRole('button',{name:'ذخیره رمز جدید'}).click();
 await expect(page.getByRole('alert')).toContainText('یکسان نیستند');expect(updates).toBe(0);
 await page.getByLabel('رمز جدید',{exact:true}).fill('Qa-test-password-2026');
 await page.getByLabel('تکرار رمز جدید').fill('Qa-test-password-2026');
 await page.getByRole('button',{name:'ذخیره رمز جدید'}).click();
 await expect(page.getByRole('heading',{name:'رمز تغییر کرد'})).toBeVisible();
 expect(updates).toBe(1);expect(logout).toBe(1);
 expect(await page.evaluate(()=>localStorage.getItem('kikiz-admin-auth-v1'))).toBeNull();
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
 const card=await page.locator('.admin-login-card').boundingBox();const viewport=page.viewportSize();
 expect(Math.abs(card.x+card.width/2-viewport.width/2)).toBeLessThan(3);
 await page.screenshot({path:testInfo.outputPath('recovery-complete.png')});
});
test('recovery cannot exchange a link without same-browser verifier, or accept implicit token',async({page})=>{
 let calls=0;await page.route('**/auth/v1/token?grant_type=pkce',route=>{calls++;return reply(route,{})});
 await page.goto('/admin/recover/?code=stolen-code');
 await expect(page.getByRole('alert')).toContainText('این لینک بازیابی معتبر نیست');
 expect(calls).toBe(0);expect(new URL(page.url()).search).toBe('');
 await page.goto('/admin/recover/#access_token=qa-untrusted&type=recovery');
 await expect(page.getByRole('alert')).toContainText('لینک بازیابی معتبر نیست');
 await expect.poll(()=>new URL(page.url()).hash).toBe('');expect(await page.getByLabel('رمز جدید',{exact:true}).count()).toBe(0);
});
test('server role denial blocks password change even with a valid PKCE exchange',async({page})=>{
 await page.route('**/auth/v1/recover?redirect_to=*',route=>reply(route,{}));
 await page.route('**/auth/v1/token?grant_type=pkce',route=>reply(route,{access_token:'qa-nonadmin',user:{...owner,app_metadata:{},user_metadata:{role:'kikiz_admin'}}}));
 await page.route('**/auth/v1/logout?scope=local',route=>route.fulfill({status:204}));
 await page.goto('/admin/recover/');
 await page.getByLabel('ایمیل کاری').fill('qa@example.test');
 await page.getByRole('button',{name:'درخواست ایمیل بازیابی'}).click();
 await expect(page.getByRole('status')).toContainText('اگر حساب معتبر باشد');
 await page.goto('/admin/recover/?code=qa-non-admin');
 await expect(page.getByRole('alert')).toContainText('تأیید لینک بازیابی ممکن نشد');
 await expect(page.getByLabel('رمز جدید',{exact:true})).toHaveCount(0);
});

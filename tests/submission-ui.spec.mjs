import {test,expect} from '@playwright/test';
async function openAdminNavigation(page) {
  const menu = page.locator('.admin-mobile-nav')
  await expect(menu).toBeAttached()
  if (await menu.locator('summary').isVisible() && !await menu.evaluate(node => node.open)) {
    await menu.locator('summary').click()
  }
}

const reply=(route,body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
const owner={id:'qa-owner',email:'qa@example.test',app_metadata:{role:'kikiz_admin'}};
const row=(kind,status='new')=>({id:'qa-'+kind,kind,locale:'fa',full_name:'QA '+kind,email:'qa@example.test',phone:'+12025550123',city:'QA',business_name:kind==='collaboration'?'QA business':null,discipline:kind==='recruitment'?'bar':null,experience_years:kind==='recruitment'?3:null,message:'Synthetic QA only',privacy_version:'qa-policy',consent_at:'2026-01-01T00:00:00Z',status,created_at:'2026-01-01T00:00:00Z',updated_at:'2026-01-01T00:00:00Z'});
test('unconfigured form routes have no submit inputs, no third-party widget and no public writes',async({page},testInfo)=>{
 let widget=0,writes=0;
 await page.route('https://challenges.cloudflare.com/**',r=>{widget++;return r.abort()});
 await page.route('**/functions/v1/submit-kikiz-inquiry',r=>{writes++;return reply(r,{ok:true},201)});
 for(const locale of ['fa','en','ar','zh']){
  for(const kind of ['apply','collaborate']){
   await page.goto('/'+kind+'/'+locale);
   await expect(page.locator('.submission-unavailable')).toBeVisible();
   await expect(page.locator('form')).toHaveCount(0);
   await expect(page.locator('html')).toHaveAttribute('lang',locale);
   await expect(page.locator('html')).toHaveAttribute('dir',['fa','ar'].includes(locale)?'rtl':'ltr');
   await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
   const result=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));
   expect(result.s).toBeLessThanOrEqual(result.w);
  }
 }
 expect(writes).toBe(0);expect(widget).toBe(0);
 await page.goto('/apply');await page.screenshot({path:testInfo.outputPath('inactive-form.png'),fullPage:true});
});
test('admin queues isolate request kinds, status-only update, stale rejection and no duplicate sign-in',async({page},testInfo)=>{
 let rows=[row('collaboration'),row('recruitment')],patches=[];
 await page.route('**/auth/v1/token?grant_type=password',r=>reply(r,{access_token:'qa-sub-token',refresh_token:'qa-refresh',expires_in:3600,user:owner}));
 await page.route('**/auth/v1/user',r=>reply(r,owner));
 await page.route('**/rest/v1/kikiz_submissions**',r=>{
  const req=r.request(),q=new URL(req.url()).searchParams;
  expect(req.headers().authorization).toBe('Bearer qa-sub-token');
  const kind=q.get('kind').slice(3);
  if(req.method()==='GET')return reply(r,rows);
  const payload=req.postDataJSON();expect(Object.keys(payload)).toEqual(['status']);patches.push(payload);
  const before=rows.find(x=>x.kind===kind&&'eq.'+x.id===q.get('id'));
  expect(q.get('updated_at')).toBe('eq.'+before.updated_at);
  if(payload.status==='closed')return reply(r,[]); // stale server result
  const updated={...before,status:payload.status,updated_at:'2026-01-01T00:01:00Z'};rows=rows.map(x=>x===before?updated:x);return reply(r,[updated]);
 });
 await page.goto('/admin/inquiries');await page.getByLabel('ایمیل کاری').fill('qa@example.test');await page.getByLabel('رمز عبور').fill('qa-only');await page.getByRole('button',{name:'ورود امن'}).click();
 await expect(page.getByRole('heading',{name:'درخواست‌های همکاری'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'QA collaboration'})).toBeVisible();
 await expect(page.getByText('QA recruitment',{exact:true})).toHaveCount(0);
 await page.getByLabel('وضعیت پیگیری').selectOption('under_review');
 await page.getByRole('button',{name:'ذخیره وضعیت'}).click();
 await expect(page.getByRole('status')).toContainText('وضعیت درخواست ذخیره شد');
 expect(patches.at(-1)).toEqual({status:'under_review'});
 await page.getByLabel('وضعیت پیگیری').selectOption('closed');await page.getByRole('button',{name:'ذخیره وضعیت'}).click();await expect(page.getByRole('alert')).toContainText('تأیید نشد');
 await openAdminNavigation(page);
 await page.getByRole('navigation',{name:'ماژول‌های مدیریت'}).getByRole('link',{name:'درخواست استخدام'}).click();
 await expect(page.getByRole('heading',{name:'درخواست‌های استخدام'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'QA recruitment'})).toBeVisible();
 await expect(page.getByText('QA collaboration',{exact:true})).toHaveCount(0);
 await expect(page.getByLabel('ایمیل کاری')).toHaveCount(0);
 await page.screenshot({path:testInfo.outputPath('queue-qa.png'),fullPage:true});
});
test('non-manager cannot read submissions even with a forged user_metadata role',async({page})=>{
 let reads=0;
 await page.route('**/auth/v1/token?grant_type=password',r=>reply(r,{access_token:'qa',refresh_token:'qa',expires_in:3600,user:{...owner,app_metadata:{},user_metadata:{role:'kikiz_admin'}}}));
 await page.route('**/auth/v1/logout?scope=local',r=>r.fulfill({status:204}));
 await page.route('**/rest/v1/kikiz_submissions**',r=>{reads++;return reply(r,[])});
 await page.goto('/admin/recruitment');await page.getByLabel('ایمیل کاری').fill('qa@example.test');await page.getByLabel('رمز عبور').fill('qa-only');await page.getByRole('button',{name:'ورود امن'}).click();
 await expect(page.getByRole('alert')).toContainText('این حساب دسترسی مدیریت کیکیز ندارد');expect(reads).toBe(0);
});

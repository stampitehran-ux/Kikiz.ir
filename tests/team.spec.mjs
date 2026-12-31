import {test,expect} from '@playwright/test';
const reply=(route,body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
const session={access_token:'qa-team-token',refresh_token:'qa-refresh',expires_in:3600,user:{id:'qa-admin',email:'qa@example.test',app_metadata:{role:'kikiz_admin'}}};
const row=(slug,status='draft',locale='fa')=>({id:'qa-'+slug,slug,status,locale,name:'QA '+slug,role_title:'QA role',bio:'QA fixture only',portrait_path:null,portrait_alt:'',sort_order:10,updated_at:'2026-01-01T00:00:00Z'});
async function mock(page,initial=[],admin=true){
 let rows=[...initial],writes=[],publicReads=[];
 await page.route('**/auth/v1/token?grant_type=password',route=>reply(route,admin?session:{...session,user:{...session.user,app_metadata:{},user_metadata:{role:'kikiz_admin'}}}));
 await page.route('**/auth/v1/user',route=>reply(route,session.user));
  await page.route('**/auth/v1/logout?scope=local',route=>route.fulfill({status:204}));
 await page.route('**/rest/v1/team_members**',async route=>{
  const req=route.request(),q=new URL(req.url()).searchParams;
  if(req.method()==='GET'&&q.get('status')==='eq.published'){
   expect(req.headers().authorization).not.toContain('qa-team-token');publicReads.push(q.get('locale'));return reply(route,rows);
  }
  expect(req.headers().authorization).toBe('Bearer qa-team-token');
  if(req.method()==='GET')return reply(route,rows);
  let before=rows.find(t=>'eq.'+t.id===q.get('id'));
  if(req.method()==='DELETE'){writes.push(req.method());if(!before)return reply(route,[]);rows=rows.filter(t=>t!==before);return reply(route,[before])}
  const payload=req.postDataJSON();expect(payload).not.toHaveProperty('published_at');expect(payload).not.toHaveProperty('updated_at');
  writes.push(payload);
  const updated={...before,...payload,id:before?.id??'qa-new',updated_at:new Date().toISOString()};
  if(before)rows=rows.map(t=>t===before?updated:t);else rows.push(updated);
  return reply(route,[updated],req.method()==='POST'?201:200);
 });
 return {writes,publicReads};
}
async function login(page){await page.getByLabel('ایمیل کاری').fill('qa@example.test');await page.getByLabel('رمز عبور').fill('testing-only');await page.getByRole('button',{name:'ورود امن'}).click()}
test('team management supports draft, validation, publish, reorder, unpublish and delete',async({page},testInfo)=>{
 const {writes}=await mock(page);
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0yQAAAAASUVORK5CYII=','base64');
 await page.route('**/storage/v1/object/list/project-media',route=>{
  expect(route.request().headers().authorization).toBe('Bearer qa-team-token');
  return reply(route,route.request().postDataJSON().prefix==='library'?[{id:'one-file',name:'qa-team.png',metadata:{size:100}}]:[{id:null,name:'library',metadata:null}]);
 });
 await page.route('**/storage/v1/object/authenticated/project-media/library/qa-team.png',route=>route.fulfill({status:200,contentType:'image/png',body:png}));
 await page.goto('/admin/team');await login(page);
 await page.getByRole('button',{name:'عضو جدید'}).click();
 await page.getByLabel('شناسه (slug)').fill('qa-person');
 await page.getByRole('button',{name:'انتشار',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('نام و سمت برای انتشار الزامی است');
 expect(writes).toHaveLength(0);
 await page.getByLabel('نام نمایشی').fill('QA profile');await page.getByLabel('سمت اجرایی').fill('QA role');
 await page.getByLabel('ترتیب نمایش').fill('4');
 await page.getByRole('button',{name:'ذخیره پیش‌نویس'}).click();await expect(page.getByRole('status')).toContainText('پیش‌نویس ذخیره شد');
 expect(writes.at(-1).status).toBe('draft');
 await page.getByRole('button',{name:'انتخاب تصویر از کتابخانه'}).click();
 await page.getByRole('button',{name:'library پوشه'}).click();
 await page.getByRole('button',{name:'انتخاب تصویر',exact:true}).click();
 await page.getByRole('button',{name:'انتشار',exact:true}).click();
 await expect(page.getByRole('alert')).toContainText('توضیح جایگزین تصویر');
 await page.getByLabel('توضیح جایگزین تصویر').fill('QA portrait');
 await page.getByRole('button',{name:'انتشار',exact:true}).click();await expect(page.getByRole('status')).toContainText('پرونده منتشر شد');
 expect(writes.at(-1).sort_order).toBe(4);
 await page.goto('/team');await expect(page.getByRole('heading',{name:'QA profile'})).toBeVisible();await page.locator('.people-profile figure').scrollIntoViewIfNeeded();await expect(page.getByAltText('QA portrait')).toHaveAttribute('src',/^blob:/);
 await page.goto('/admin/team');await page.getByRole('button',{name:'لغو انتشار'}).click();await expect(page.getByRole('status')).toContainText('پیش‌نویس ذخیره شد');
 await page.goto('/team');await expect(page.getByRole('heading',{name:'QA profile'})).toHaveCount(0);
 await page.goto('/admin/team');await page.screenshot({path:testInfo.outputPath('team-admin.png')});
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'حذف',exact:true}).click();await expect(page.getByRole('status')).toContainText('پرونده حذف شد');
});
test('team denies forged admin roles',async({page})=>{
 await mock(page,[],false);await page.goto('/admin/team');await login(page);await expect(page.getByRole('alert')).toContainText('این حساب دسترسی مدیریت کیکیز ندارد');
 await expect(page.getByRole('heading',{name:'اعضای تیم'})).toHaveCount(0);
});
test('team and talent routes support four languages without exposing drafts or invented jobs',async({page},testInfo)=>{
 const {publicReads}=await mock(page,['fa','en','ar','zh'].map(l=>row('public-'+l,'published',l)).concat(row('private-team','draft')));
 for(const locale of ['fa','en','ar','zh']){
  await page.goto('/team/'+locale);
  await expect(page.locator('html')).toHaveAttribute('lang',locale);
  await expect(page.locator('html')).toHaveAttribute('dir',['fa','ar'].includes(locale)?'rtl':'ltr');
  await expect(page.getByRole('heading',{name:'QA public-'+locale})).toBeVisible();
  await expect(page.getByText('QA private-team')).toHaveCount(0);
  await page.goto('/talent/'+locale);
  await expect(page.locator('.people-roles>div')).toHaveCount(6);
  await expect(page.locator('html')).toHaveAttribute('lang',locale);
  await expect(page.locator('form')).toHaveCount(0);
  const dims=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));
  expect(dims.s).toBeLessThanOrEqual(dims.w);
 }
 expect(publicReads).toEqual(expect.arrayContaining(['eq.fa','eq.en','eq.ar','eq.zh']));
 await page.goto('/talent');await page.screenshot({path:testInfo.outputPath('talent-public.png'),fullPage:true});
 await page.goto('/team');await expect(page.getByRole('heading',{name:'QA public-fa'})).toBeVisible();await page.screenshot({path:testInfo.outputPath('team-public.png'),fullPage:true});
});

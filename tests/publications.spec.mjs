import {test,expect} from '@playwright/test';
async function openAdminNavigation(page) {
  const menu = page.locator('.admin-mobile-nav')
  await expect(menu).toBeAttached()
  if (await menu.locator('summary').isVisible() && !await menu.evaluate(node => node.open)) {
    await menu.locator('summary').click()
  }
}


test.use({timezoneId:'Asia/Tehran'});
const now=()=>new Date().toISOString();
const response=(route,body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
const adminAuth={access_token:'qa-pub-admin',refresh_token:'qa-refresh',expires_in:3600,user:{id:'qa-admin',email:'qa@example.test',app_metadata:{role:'kikiz_admin'}}};
async function setup(page,fixtures=[],admin=true){
  const records=[...fixtures];const writes=[];let serial=0;
  await page.route('**/auth/v1/token?grant_type=password',route=>response(route,admin?adminAuth:{...adminAuth,user:{...adminAuth.user,app_metadata:{},user_metadata:{role:'kikiz_admin'}}}));
  await page.route('**/auth/v1/user',route=>response(route,adminAuth.user));
  await page.route('**/auth/v1/logout?scope=local',route=>route.fulfill({status:204}));
  await page.route('**/rest/v1/projects?*',route=>response(route,[]));
  await page.route('**/rest/v1/editorial_entries**',async route=>{
    const req=route.request(),params=new URL(req.url()).searchParams;
    if(req.method()==='GET'){
      const kind=params.get('kind')?.slice(3);
      expect(['article','news','event','thinks']).toContain(kind);
      const isPublic=params.get('status')==='eq.published';
      if(isPublic){
        expect(req.headers().authorization).not.toContain('qa-pub-admin');
        // Return also non-published fixtures to test UI defense.
        return response(route,records.filter(r=>r.kind===kind&&(!params.has('locale')||params.get('locale')==='eq.'+r.locale)&&(!params.has('slug')||params.get('slug')==='eq.'+r.slug)&&(!params.has('translation_group')||params.get('translation_group')==='eq.'+r.translation_group)));
      }
      expect(req.headers().authorization).toBe('Bearer qa-pub-admin');
      return response(route,records.filter(r=>r.kind===kind));
    }
    expect(req.headers().authorization).toBe('Bearer qa-pub-admin');
    const before=records.find(r=>params.get('id')==='eq.'+r.id);
    if(req.method()==='DELETE'){
      if(!before||params.get('kind')!=='eq.'+before.kind)return response(route,[]);
      records.splice(records.indexOf(before),1);writes.push({method:'DELETE',kind:before.kind});return response(route,[before]);
    }
    const payload=req.postDataJSON();writes.push({method:req.method(),payload});
    expect(payload.pillar).toBeNull();
    if(req.method()==='PATCH'){
      expect(params.get('kind')).toBe('eq.'+payload.kind);
      if(!before)return response(route,[]);
      const after={...before,...payload,updated_at:now(),published_at:payload.status==='published'?now():null};
      records.splice(records.indexOf(before),1,after);return response(route,[after]);
    }
    const id='qa-publication-'+(++serial);
    const created={...payload,id,translation_group:payload.translation_group??('a0000000-0000-4000-8000-00000000000'+serial),created_at:now(),updated_at:now(),published_at:payload.status==='published'?now():null};
    records.push(created);return response(route,[created],201);
  });
  return {records,writes};
}
async function login(page){
  await page.getByLabel('ایمیل کاری').fill('qa@example.test');
  await page.getByLabel('رمز عبور').fill('test-password-only');
  await page.getByRole('button',{name:'ورود امن'}).click();
}
const fillContent=async(page,slug,title)=>{
  await page.getByLabel('شناسه صفحه (slug)').fill(slug);
  await page.getByLabel('عنوان',{exact:true}).fill(title);
  await page.getByLabel('خلاصه',{exact:true}).fill('خلاصه آزمایشی');
  await page.getByLabel('متن نوشته',{exact:true}).fill('متن تست، بدون محتوای واقعی.');
};
const fixture=(kind,slug,status='published',extra={})=>({id:'qa-'+slug,kind,pillar:null,locale:'fa',slug,title:'QA '+slug,summary:'محتوای صرفاً آزمایشی',body:'متن تست',status,seo_title:'',seo_description:'',published_at:'2026-01-02T00:00:00Z',translation_group:'b0000000-0000-4000-8000-000000000001',event_starts_at:null,...extra});

test('article and news modules share login, create localized content and isolate kinds',async({page},testInfo)=>{
  const {records}=await setup(page);
  await page.goto('/admin/articles');
  await login(page);
  await expect(page.getByRole('heading',{name:'مقالات.'})).toBeVisible();
  await page.getByRole('button',{name:'مقاله جدید',exact:true}).first().click();
  await expect(page.getByLabel('دسته',{exact:true})).toHaveCount(0);
  await fillContent(page,'qa-article','مقاله آزمایشی');
  await page.getByRole('button',{name:'ذخیره پیش‌نویس'}).click();
  await expect(page.getByRole('status')).toContainText('پیش‌نویس ذخیره شد');
  await page.getByRole('button',{name:'انتشار مقاله'}).click();
  await expect(page.getByRole('status')).toContainText('وضعیت انتشار نوشته ذخیره شد');
  expect(records[0].kind).toBe('article');expect(records[0].status).toBe('published');
  await page.getByRole('button',{name:'افزودن نسخه زبانی'}).click();
  await page.getByLabel('زبان',{exact:true}).selectOption('en');
  await page.getByLabel('عنوان',{exact:true}).fill('QA article translation');
  await page.getByRole('button',{name:'ذخیره پیش‌نویس'}).click();
  await expect(page.getByRole('status')).toContainText('پیش‌نویس ذخیره شد');
  expect(records[1].translation_group).toBe(records[0].translation_group);
  await openAdminNavigation(page);
  const nav=page.getByRole('navigation',{name:'ماژول‌های مدیریت'});
  await nav.getByRole('link',{name:'اخبار',exact:true}).click();
  await expect(page.locator('.thinks-admin-item')).toHaveCount(0);
  await expect(page.getByLabel('ایمیل کاری')).toHaveCount(0);
  await page.getByRole('button',{name:'خبر جدید',exact:true}).first().click();
  await fillContent(page,'qa-news','خبر آزمایشی');
  await page.getByRole('button',{name:'انتشار خبر'}).click();
  await expect(page.getByRole('status')).toContainText('وضعیت انتشار نوشته ذخیره شد');
  expect(records[2].kind).toBe('news');
  await page.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';window.scrollTo(0,0)});
  await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(0);
  await page.screenshot({path:testInfo.outputPath('news-admin.png')});
  await page.getByRole('button',{name:'بایگانی',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('نوشته بایگانی شد');
  expect(records[2].status).toBe('archived');
  page.once('dialog',d=>d.accept());
  await page.getByRole('button',{name:'حذف',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('نوشته حذف شد');
  expect(records).toHaveLength(2);
});

test('event editor requires start time, round-trips Tehran local time and supports unpublish',async({page},testInfo)=>{
  const {records,writes}=await setup(page);
  await page.goto('/admin/events');
  await login(page);
  await page.getByRole('button',{name:'رویداد جدید',exact:true}).first().click();
  await fillContent(page,'qa-event','رویداد آزمایشی');
  await page.getByRole('button',{name:'انتشار رویداد'}).click();
  await expect(page.getByRole('alert')).toContainText('زمان شروع معتبر لازم است');
  expect(writes).toHaveLength(0);
  await page.getByLabel('زمان شروع رویداد').fill('2027-01-15T19:30');
  await page.getByRole('button',{name:'انتشار رویداد'}).click();
  await expect(page.getByRole('status')).toContainText('وضعیت انتشار نوشته ذخیره شد');
  expect(records[0].event_starts_at).toBe('2027-01-15T16:00:00.000Z');
  await expect(page.getByLabel('زمان شروع رویداد')).toHaveValue('2027-01-15T19:30');
  await page.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';window.scrollTo(0,0)});
  await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(0);
  await page.screenshot({path:testInfo.outputPath('event-admin.png')});
  await page.getByRole('button',{name:'لغو انتشار'}).click();
  await expect(page.getByRole('status')).toContainText('پیش‌نویس ذخیره شد');
  expect(records[0].status).toBe('draft');
});

test('direct event admin denies non-admin role',async({page})=>{
  await setup(page,[],false);
  await page.goto('/admin/events');
  await login(page);
  await expect(page.getByRole('alert')).toContainText('این حساب دسترسی مدیریت کیکیز ندارد');
  await expect(page.getByRole('navigation',{name:'ماژول‌های مدیریت'})).toHaveCount(0);
});

test('article, official news and events have published-only localized readers and accurate date',async({page},testInfo)=>{
  const start='2027-01-15T16:00:00Z';
  await setup(page,[fixture('article','qa-article'),fixture('article','private-article','draft'),fixture('news','qa-news'),fixture('news','private-news','archived'),fixture('event','qa-event','published',{event_starts_at:start}),fixture('event','private-event','draft',{event_starts_at:start}),fixture('event','invalid-event','published',{event_starts_at:null}),fixture('article','qa-article-en','published',{locale:'en',title:'QA English article'})]);
  await page.goto('/');
  await page.getByRole('navigation',{name:'نشریه کیکیز'}).getByRole('link',{name:'مقالات'}).click();
  await expect(page).toHaveURL(/\/articles$/);
  await expect(page.locator('.thinks-story')).toHaveCount(1);
  await expect(page.locator('.thinks-story')).toContainText('QA qa-article');
  await page.locator('.thinks-story a').click();
  await expect(page.locator('.thinks-detail-head h1')).toContainText('QA qa-article');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kikiz.ir/articles/fa/qa-article');
  await page.goto('/news');await expect(page.locator('.thinks-story')).toHaveCount(1);
  await expect(page.locator('.thinks-story')).toContainText('QA qa-news');
  await page.getByRole('navigation',{name:'KIKIZ publications'}).getByRole('link',{name:'رویدادها'}).click();
  await expect(page).toHaveURL(/\/events$/);
  await expect(page.locator('.thinks-story')).toHaveCount(1);
  await expect(page.locator('.thinks-story time')).toHaveAttribute('datetime',start);
  await expect(page.locator('.thinks-story time')).toContainText('به وقت تهران');
  await page.screenshot({path:testInfo.outputPath('public-events.png'),fullPage:true});
  await page.locator('.thinks-story a').click();
  await expect(page.locator('.thinks-detail-head time')).toHaveAttribute('datetime',start);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  await page.goto('/events/fa/private-event');
  await expect(page.getByRole('status')).toContainText('این نوشته پیدا نشد');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  await page.goto('/articles/en');
  await expect(page.locator('html')).toHaveAttribute('dir','ltr');
  await expect(page.locator('.thinks-story')).toContainText('QA English article');
});

test('new editorial routes retain mobile navigation and responsive layout',async({page})=>{
  await setup(page,[fixture('article','qa-article'),fixture('news','qa-news'),fixture('event','qa-event','published',{event_starts_at:'2027-01-15T16:00:00Z'})]);
  for(const path of ['/articles','/news','/events','/events/fa/qa-event']){
    await page.goto(path);
    await expect(page.locator('.thinks-public-header')).toBeVisible();
    await expect(page.locator('.thinks-story,.thinks-detail-article').first()).toBeVisible();
    for(const width of [320,390,768,1024,1440]){
      await page.setViewportSize({width,height:900});
      const size=await page.evaluate(()=>({view:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
      expect(size.scroll,path+' overflow at '+width).toBeLessThanOrEqual(size.view);
    }
  }
  await page.goto('/admin/events');await login(page);
  await page.getByRole('button',{name:'رویداد جدید',exact:true}).first().click();
  for(const width of [320,390,768,1024,1440]){
    await page.setViewportSize({width,height:900});
    await openAdminNavigation(page);
    await expect(page.getByRole('navigation',{name:'ماژول‌های مدیریت'})).toBeVisible();
    const size=await page.evaluate(()=>({view:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
    expect(size.scroll,'event admin overflow at '+width).toBeLessThanOrEqual(size.view);
  }
});

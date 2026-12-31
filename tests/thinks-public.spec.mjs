import { test, expect } from '@playwright/test';

const group='c0000000-0000-4000-8000-000000000001';
const base={id:'qa-1',kind:'thinks',pillar:'perspective',locale:'fa',slug:'qa-first',title:'نوشته آزمایشی اول',summary:'این خلاصه فقط برای تست است.',body:'<img src=x onerror=alert(1)>\n\nمتن آزمایشی.',status:'published',published_at:'2026-01-02T00:00:00Z',seo_title:'عنوان آزمایشی SEO',seo_description:'توضیح آزمایشی',translation_group:group};
const second={...base,id:'qa-2',slug:'qa-second',title:'نوشته آزمایشی دوم',pillar:'trend-radar',translation_group:'c0000000-0000-4000-8000-000000000002'};
const draft={...base,id:'qa-draft',slug:'qa-draft',title:'PRIVATE DRAFT',status:'draft'};
const archived={...base,id:'qa-archive',slug:'qa-archive',title:'PRIVATE ARCHIVE',status:'archived'};
const english={...base,id:'qa-en',locale:'en',slug:'qa-first-en',title:'QA English story',summary:'A test fixture only.',body:'English test text.'};
const arabic={...base,id:'qa-ar',locale:'ar',slug:'qa-first-ar',title:'مقال تجريبي',summary:'نص للاختبار فقط.'};
const chinese={...base,id:'qa-zh',locale:'zh',slug:'qa-first-zh',title:'测试文章',summary:'仅供测试。'};
const assets=[base,second,draft,archived,english,arabic,chinese];
const fulfill=(route,body,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
async function mockPublic(page,{records=assets,failOnce=false}={}){
  const requests=[];
  await page.route('**/rest/v1/editorial_entries?*',async route=>{
    const url=new URL(route.request().url()); const params=url.searchParams;
    expect(route.request().method()).toBe('GET');
    expect(params.get('status')).toBe('eq.published');
    expect(params.get('kind')).toBe('eq.thinks');
    expect(route.request().headers().authorization).not.toContain('qa-admin-token');
    requests.push(Object.fromEntries(params.entries()));
    if(failOnce&&requests.length===1)return fulfill(route,{message:'internal test error: permission denied'},401);
    if(params.has('translation_group')){
      return fulfill(route,records.filter(r=>'eq.'+r.translation_group===params.get('translation_group')));
    }
    const locale=params.get('locale')?.slice(3);
    const slug=params.get('slug')?.slice(3);
    if(slug)return fulfill(route,records.filter(r=>r.locale===locale&&r.slug===slug));
    // Include non-published fixtures deliberately to prove UI defense-in-depth.
    return fulfill(route,records.filter(r=>r.locale===locale));
  });
  return requests;
}

test('homepage routes to THINKS and pillar filters show only published fixtures',async({page},testInfo)=>{
  const requests=await mockPublic(page);
  await page.goto('/');
  await expect(page.locator('.thinks-home-cta')).toHaveAttribute('href','/thinks');
  await page.locator('.thinks-topic-3').click();
  await expect(page).toHaveURL(/\/thinks\?pillar=trend-radar$/);
  await expect(page.locator('.thinks-story')).toHaveCount(1);
  await expect(page.locator('.thinks-story')).toContainText('نوشته آزمایشی دوم');
  await expect(page.getByText('PRIVATE DRAFT')).toHaveCount(0);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  await page.getByRole('button',{name:'همه نوشته‌ها'}).click();
  await expect(page.locator('.thinks-story')).toHaveCount(2);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  expect(requests[0].select).not.toContain('body');
  await expect(page.locator('html')).toHaveAttribute('dir','rtl');
  await page.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';window.scrollTo(0,0)});
  await expect.poll(()=>page.evaluate(()=>window.scrollY)).toBe(0);
  await page.screenshot({path:testInfo.outputPath('thinks-index.png'),fullPage:true});
});

test('public detail safely renders text, correct metadata, and published translations',async({page},testInfo)=>{
  await mockPublic(page);
  await page.addInitScript(()=>localStorage.setItem('kikiz-admin-auth-v1',JSON.stringify({access_token:'qa-admin-token',refresh_token:'qa-refresh',expires_at:9876543210,user:{id:'qa',app_metadata:{role:'kikiz_admin'}}})));
  await page.goto('/thinks/fa/qa-first');
  await expect(page.locator('.thinks-detail-head h1')).toContainText('نوشته آزمایشی اول');
  await expect(page.locator('.thinks-detail-body')).toContainText('<img src=x onerror=alert(1)>');
  await expect(page.locator('.thinks-detail-body img')).toHaveCount(0);
  await expect(page).toHaveTitle('عنوان آزمایشی SEO | KIKIZ THINKS');
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content','توضیح آزمایشی');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kikiz.ir/thinks/fa/qa-first');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  const translations=page.getByRole('navigation',{name:'نسخه‌های منتشرشده این نوشته'});
  await expect(translations.getByRole('link')).toHaveCount(4);
  await page.screenshot({path:testInfo.outputPath('thinks-article.png'),fullPage:true});
  await translations.getByRole('link',{name:'English'}).click();
  await expect(page).toHaveURL(/\/thinks\/en\/qa-first-en$/);
  await expect(page.locator('html')).toHaveAttribute('dir','ltr');
  await expect(page.locator('html')).toHaveAttribute('lang','en');
  await expect(page.locator('.thinks-detail-head h1')).toContainText('QA English story');
});

test('missing, draft and archived detail are noindex and never display private content',async({page})=>{
  await mockPublic(page);
  for(const slug of ['qa-missing','qa-draft','qa-archive']){
    await page.goto('/thinks/fa/'+slug);
    await expect(page.getByRole('status')).toContainText('این نوشته پیدا نشد');
    await expect(page.locator('.thinks-detail-body')).toHaveCount(0);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  }
  await page.goto('/thinks/invalid/qa-first');
  await expect(page.getByRole('status')).toContainText('این نوشته پیدا نشد');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
});

test('public journal distinguishes a retrieval error and empty state, with retry',async({page})=>{
  await mockPublic(page,{records:[],failOnce:true});
  await page.goto('/thinks');
  await expect(page.getByRole('alert')).toContainText('نوشته‌ها در حال حاضر در دسترس نیستند');
  await expect(page.getByText('internal test error')).toHaveCount(0);
  await page.getByRole('button',{name:'تلاش دوباره'}).click();
  await expect(page.getByRole('status')).toContainText('هنوز نوشته‌ای در این بخش منتشر نشده است');
  await expect(page.locator('.thinks-story')).toHaveCount(0);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
});

test('public THINKS supports four locales and responsive reduced-motion layout',async({page})=>{
  await mockPublic(page);
  for(const [locale,dir,title] of [['fa','rtl','نوشته آزمایشی اول'],['en','ltr','QA English story'],['ar','rtl','مقال تجريبي'],['zh','ltr','测试文章']]){
    await page.goto(locale==='fa'?'/thinks':'/thinks/'+locale);
    await expect(page.locator('html')).toHaveAttribute('dir',dir);
    await expect(page.locator('html')).toHaveAttribute('lang',locale);
    await expect(page.locator('.thinks-story').first()).toContainText(title);
    for(const width of [320,390,768,1024,1440]){
      await page.setViewportSize({width,height:900});
      const size=await page.evaluate(()=>({view:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
      expect(size.scroll,locale+' overflow at '+width).toBeLessThanOrEqual(size.view);
    }
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const arrow of await page.locator('.think-sketch-arrow').all()) await expect(arrow).toHaveCSS('animation-name','none');
});

test('published editorial cover uses anonymous private endpoint and draft cover remains hidden',async({page})=>{
  const cover={...base,cover_media_path:'library/qa-cover.png',cover_alt:'تصویر شاخص آزمایشی'};
  const hidden={...draft,cover_media_path:'library/qa-draft.png',cover_alt:'PRIVATE COVER'};
  await mockPublic(page,{records:[cover,hidden]});
  const requests=[];
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0yQAAAAASUVORK5CYII=','base64');
  await page.route('**/storage/v1/object/**',route=>{
    const req=route.request();requests.push(req.url());
    expect(req.url()).toContain('/object/authenticated/project-media/library/qa-cover.png');
    expect(req.headers().authorization).not.toContain('qa-admin-token');
    return route.fulfill({status:200,contentType:'image/png',body:png});
  });
  await page.addInitScript(()=>localStorage.setItem('kikiz-admin-auth-v1',JSON.stringify({access_token:'qa-admin-token',refresh_token:'qa-refresh',expires_at:9876543210,user:{id:'qa',app_metadata:{role:'kikiz_admin'}}})));
  await page.goto('/thinks/fa/qa-first');
  await expect(page.getByAltText('تصویر شاخص آزمایشی')).toHaveAttribute('src',/^blob:/);
  await page.goto('/thinks/fa/qa-draft');
  await expect(page.getByRole('status')).toContainText('این نوشته پیدا نشد');
  await expect(page.locator('.thinks-detail-cover')).toHaveCount(0);
  expect(requests.every(url=>!url.includes('qa-draft'))).toBeTruthy();
});

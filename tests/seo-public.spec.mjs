import {test,expect} from '@playwright/test';
const reply=(r,b)=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(b)});
const story={id:'seo-qa',kind:'article',locale:'fa',slug:'seo-qa',title:'QA story',summary:'QA summary',body:'QA body',status:'published',published_at:'2026-01-02T00:00:00Z',translation_group:'00000000-0000-4000-8000-000000000001',seo_title:'QA SEO',seo_description:'QA description'};
test('public client canonical, localized alternatives, structured data and admin exclusion',async({page})=>{
 await page.route('**/rest/v1/**',r=>reply(r,[]));
 for(const path of ['/','/about','/services','/talent/en']){
  await page.goto(path);await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','index, follow');await expect(page.locator('link[rel=canonical]')).toHaveCount(1);await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kikiz.ir'+path);await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content','https://kikiz.ir'+path);
 }
 await expect(page.locator('link[hreflang="fa"]')).toHaveAttribute('href','https://kikiz.ir/talent');await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute('href','https://kikiz.ir/talent');
 await page.goto('/');await expect(page.locator('script[data-kikiz-seo]')).toHaveCount(1);const graph=await page.locator('script[data-kikiz-seo]').textContent();expect(JSON.parse(graph)['@graph'][0].name).toBe('KIKIZ');
 for(const path of ['/admin/analytics','/admin/recover']){await page.goto(path);await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');}
 await page.goto('/unexpected-qa-route');await expect(page.getByRole('heading',{name:'این صفحه پیدا نشد.'})).toBeVisible();await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, follow');await expect(page.locator('link[rel=canonical]')).toHaveCount(0);
});
test('published editorial detail receives actual translated alternates only, missing and filtered pages noindex',async({page})=>{
 await page.route('**/rest/v1/editorial_entries?*',r=>{
  const q=new URL(r.request().url()).searchParams;
  if(q.has('translation_group'))return reply(r,[story,{...story,locale:'en',slug:'qa-en'},{...story,locale:'ar',slug:'private-draft',status:'draft'}]);
  if(q.get('slug')==='eq.seo-qa')return reply(r,[story]);return reply(r,[]);
 });
 await page.goto('/articles/fa/seo-qa');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','index, follow');
 await expect(page.locator('link[hreflang=en]')).toHaveAttribute('href','https://kikiz.ir/articles/en/qa-en');await expect(page.locator('link[hreflang=ar]')).toHaveCount(0);
 await expect(page.locator('script[data-kikiz-seo]')).toHaveCount(1);const schema=JSON.parse(await page.locator('script[data-kikiz-seo]').textContent());expect(schema.headline).toBe(story.title);
 await page.goto('/articles/fa/not-published');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, follow');await expect(page.locator('script[data-kikiz-seo]')).toHaveCount(0);
 await page.goto('/thinks?pillar=perspective');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, follow');
});

test('home language alternatives are reciprocal and CMS original stays explicitly marked',async({page})=>{
 await page.route('**/rest/v1/projects?*',r=>reply(r,[{id:'p',slug:'qa-original',name:'QA project',category:'Hospitality',status:'published',intro:'متن اصلی آزمایشی',sort_order:0,hero_media_path:null}]));
 await page.route('**/rest/v1/team_members?*',r=>reply(r,[]));
 for(const [path,locale,dir] of [['/','fa','rtl'],['/en','en','ltr'],['/ar','ar','rtl'],['/zh','zh','ltr']]){
  await page.goto(path);await expect(page.locator('html')).toHaveAttribute('lang',locale);await expect(page.locator('html')).toHaveAttribute('dir',dir);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kikiz.ir'+path);await expect(page.locator('link[hreflang]')).toHaveCount(5);
  await expect(page.locator('.v8-project-copy p')).toContainText('متن اصلی آزمایشی');if(locale!=='fa')await expect(page.locator('.home-original-note')).toBeVisible();
 }
});

test('localized About and Services publish self-canonical reciprocal alternatives only in public client',async({page})=>{
 await page.route('**/rest/v1/**',r=>reply(r,[]));
 for(const kind of ['about','services'])for(const [prefix,locale] of [['','fa'],['/en','en'],['/ar','ar'],['/zh','zh']]){
  const path=prefix+'/'+kind;await page.goto(path);await expect(page.locator('html')).toHaveAttribute('lang',locale);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','index, follow');await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kikiz.ir'+path);await expect(page.locator('link[hreflang]')).toHaveCount(5);await expect(page.locator('link[hreflang=fa]')).toHaveAttribute('href','https://kikiz.ir/'+kind);
 }
});

test('localized project UI original content remains explicit, canonical FA and noindex until genuine translation',async({page})=>{
 const row={id:'qa-proj',slug:'en',name:'QA project',category:'Hospitality',status:'published',intro:'متن اصلی آزمایشی',challenge:'',approach:'',services:[],outcomes:[],sort_order:0,hero_media_path:null,gallery:[],quote:null,seo_title:'',seo_description:''};
 await page.route('**/rest/v1/projects?*',r=>reply(r,new URL(r.request().url()).searchParams.get('slug')==='eq.not-found'?[]:[row]));
 await page.goto('/en/projects');await expect(page.locator('html')).toHaveAttribute('lang','en');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, follow');await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kikiz.ir/projects');
 await expect(page.locator('.projects-index-row').first()).toHaveAttribute('href','/en/projects/en');
 await page.locator('.projects-index-row').first().click();await expect(page.locator('.project-original-disclosure')).toContainText('Original case content');await expect(page.locator('.project-detail-story p')).toContainText(row.intro);
 await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kikiz.ir/projects/en');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, follow');await expect(page.locator('link[hreflang]')).toHaveCount(0);
 await page.goto('/projects/en');await expect(page.locator('html')).toHaveAttribute('lang','fa');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','index, follow');
 await page.goto('/zh/projects/not-found');await expect(page.getByRole('heading',{name:'未找到该案例档案。'})).toBeVisible();await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, follow');
});

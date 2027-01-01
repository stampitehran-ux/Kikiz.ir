import {test,expect} from '@playwright/test';
const reply=(r,b)=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(b)});
const story={id:'seo-qa',kind:'article',locale:'fa',slug:'seo-qa',title:'QA story',summary:'QA summary',body:'QA body',status:'published',published_at:'2026-01-02T00:00:00Z',translation_group:'00000000-0000-4000-8000-000000000001',seo_title:'QA SEO',seo_description:'QA description'};
test('public client canonical, localized alternatives, structured data and admin exclusion',async({page})=>{
 await page.route('**/rest/v1/**',r=>reply(r,[]));
 for(const path of ['/','/about','/services','/talent/en']){
  await page.goto(path);await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');await expect(page.locator('link[rel=canonical]')).toHaveCount(1);await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kikiz.ir'+path);await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content','https://kikiz.ir'+path);
 }
 await expect(page.locator('link[hreflang="fa"]')).toHaveAttribute('href','https://kikiz.ir/talent');await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute('href','https://kikiz.ir/talent');
 await page.goto('/');await expect(page.locator('script[data-kikiz-seo]')).toHaveCount(1);const graph=await page.locator('script[data-kikiz-seo]').textContent();expect(JSON.parse(graph)['@graph'][0].name).toBe('KIKIZ');
 for(const path of ['/admin/analytics','/admin/recover']){await page.goto(path);await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');}
 await page.goto('/unexpected-qa-route');await expect(page.getByRole('heading',{name:'این صفحه پیدا نشد.'})).toBeVisible();await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');await expect(page.locator('link[rel=canonical]')).toHaveCount(0);
});
test('published editorial detail receives actual translated alternates only, missing and filtered pages noindex',async({page})=>{
 await page.route('**/rest/v1/editorial_entries?*',r=>{
  const q=new URL(r.request().url()).searchParams;
  if(q.has('translation_group'))return reply(r,[story,{...story,locale:'en',slug:'qa-en'},{...story,locale:'ar',slug:'private-draft',status:'draft'}]);
  if(q.get('slug')==='eq.seo-qa')return reply(r,[story]);return reply(r,[]);
 });
 await page.goto('/articles/fa/seo-qa');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
 await expect(page.locator('link[hreflang=en]')).toHaveAttribute('href','https://kikiz.ir/articles/en/qa-en');await expect(page.locator('link[hreflang=ar]')).toHaveCount(0);
 await expect(page.locator('script[data-kikiz-seo]')).toHaveCount(1);const schema=JSON.parse(await page.locator('script[data-kikiz-seo]').textContent());expect(schema.headline).toBe(story.title);
 await page.goto('/articles/fa/not-published');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');await expect(page.locator('script[data-kikiz-seo]')).toHaveCount(0);
 await page.goto('/thinks?pillar=perspective');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
});

test('home language alternatives are reciprocal and CMS original stays explicitly marked',async({page})=>{
 await page.route('**/rest/v1/projects?*',r=>reply(r,[{id:'p',slug:'qa-original',name:'QA project',category:'Hospitality',status:'published',intro:'متن اصلی آزمایشی',sort_order:0,hero_media_path:null}]));
 await page.route('**/rest/v1/team_members?*',r=>{if(new URL(page.url()).pathname==='/en')expect(new URL(r.request().url()).searchParams.get('limit')).toBe('6');return reply(r,[])});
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
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kikiz.ir'+path);await expect(page.locator('link[hreflang]')).toHaveCount(5);await expect(page.locator('link[hreflang=fa]')).toHaveAttribute('href','https://kikiz.ir/'+kind);
 }
});

test('localized project UI original content remains explicit, canonical FA and noindex until genuine translation',async({page})=>{
 const row={id:'qa-proj',slug:'en',name:'QA project',category:'Hospitality',status:'published',intro:'متن اصلی آزمایشی',challenge:'',approach:'',services:[],outcomes:[],sort_order:0,hero_media_path:null,gallery:[],quote:null,seo_title:'',seo_description:''};
 await page.route('**/rest/v1/projects?*',r=>reply(r,new URL(r.request().url()).searchParams.get('slug')==='eq.not-found'?[]:[row]));
 await page.goto('/en/projects');await expect(page.locator('html')).toHaveAttribute('lang','en');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kikiz.ir/projects');
 await expect(page.locator('.projects-index-row').first()).toHaveAttribute('href','/en/projects/en');
 await page.locator('.projects-index-row').first().click();await expect(page.locator('.project-original-disclosure')).toContainText('Original case content');await expect(page.locator('.project-detail-story p')).toContainText(row.intro);
 await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kikiz.ir/projects/en');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');await expect(page.locator('link[hreflang]')).toHaveCount(0);
 await page.goto('/projects/en');await expect(page.locator('html')).toHaveAttribute('lang','fa');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
 await page.goto('/zh/projects/not-found');await expect(page.getByRole('heading',{name:'未找到该案例档案。'})).toBeVisible();await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
});

const localeParent={id:'00000000-0000-4000-8000-000000000221',slug:'qa-translated',name:'Original QA',category:'Original category',status:'published',intro:'متن اصلی آزمایشی',challenge:'Original challenge',approach:'Original approach',services:['Original service'],outcomes:['Original outcome'],sort_order:0,hero_media_path:'qa-translated/cover.png',gallery:[{path:'qa-translated/gallery.png',alt:'Original alt',caption:'Original caption'}],quote:{text:'Original quote',attribution:'Original speaker'},seo_title:'Original title',seo_description:'Original description',updated_at:'2026-01-02T00:00:00Z'};
const localeCopy=(locale,extra={})=>({project_id:localeParent.id,locale,name:'QA '+locale+' name'+({en:'',ar:' — اختبار',zh:' — 测试'}[locale]??''),category:'QA '+locale+' category',intro:'QA '+locale+' intro'+({en:'',ar:' — نص تجريبي فقط',zh:' — 仅用于测试'}[locale]??''),challenge:'QA '+locale+' challenge',approach:'QA '+locale+' approach',services:['QA '+locale+' service'],outcomes:['QA '+locale+' outcome'],media_copy:[{path:localeParent.hero_media_path,alt:'QA '+locale+' cover alt',caption:'QA '+locale+' cover caption'},{path:localeParent.gallery[0].path,alt:'QA '+locale+' gallery alt',caption:'QA '+locale+' gallery caption'}],quote_text:'QA '+locale+' quote',quote_attribution:'QA '+locale+' speaker',quote_role:'QA role',seo_title:'QA '+locale+' title',seo_description:'QA '+locale+' description',source_updated_at:localeParent.updated_at,status:'published',...extra});
async function projectLocaleMock(page,{failure=false,rows=[localeCopy('en'),localeCopy('ar'),localeCopy('zh')],parents=[localeParent]}={}){
 await page.addInitScript(()=>localStorage.setItem('kikiz-admin-auth-v1',JSON.stringify({access_token:'never-use-admin',refresh_token:'never-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'qa',app_metadata:{role:'kikiz_admin'}}})));
 await page.route('**/rest/v1/projects?*',r=>{expect(r.request().headers().authorization).not.toContain('never-use-admin');const slug=new URL(r.request().url()).searchParams.get('slug');return reply(r,slug?parents.filter(p=>'eq.'+p.slug===slug):parents)});
 await page.route('**/rest/v1/project_translations?*',r=>{const q=new URL(r.request().url()).searchParams;expect(q.get('status')).toBe('eq.published');expect(q.get('project_id')).toContain(localeParent.id);if(new URL(page.url()).pathname==='/en')expect(q.get('locale')).toBe('eq.en');expect(r.request().headers().authorization).not.toContain('never-use-admin');if(failure)return r.fulfill({status:503,contentType:'application/json',body:'{}'});return reply(r,rows)});
 await page.route('**/storage/v1/object/authenticated/project-media/qa-translated/**',r=>{expect(r.request().headers().authorization).not.toContain('never-use-admin');return r.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0yQAAAAASUVORK5CYII=','base64')})});
 await page.route('**/rest/v1/team_members?*',r=>{if(new URL(page.url()).pathname==='/en')expect(new URL(r.request().url()).searchParams.get('limit')).toBe('6');return reply(r,[])});
}
test('current approved translation fixtures render all public copy, locale metadata, media and reciprocal alternates',async({page},testInfo)=>{
 await projectLocaleMock(page);
 for(const locale of ['en','ar','zh']){
  await page.goto('/'+locale+'/projects');await expect(page.locator('.projects-index-row')).toContainText('QA '+locale+' name');await expect(page.locator('.projects-index-row .home-original-note')).toHaveCount(0);await page.locator('.projects-featured-picture').scrollIntoViewIfNeeded();await expect(page.getByAltText('QA '+locale+' cover alt')).toHaveAttribute('src',/^blob:/);await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kikiz.ir/'+locale+'/projects');await expect(page.locator('link[hreflang]')).toHaveCount(5);
  await page.locator('.projects-index-row').click();await expect(page.locator('.project-detail-title-wrap h1')).toContainText('QA '+locale+' name');await expect(page.locator('.project-original-disclosure')).toHaveCount(0);await expect(page.locator('.project-detail-content')).toContainText('QA '+locale+' challenge');await expect(page.locator('.project-detail-content')).toContainText('QA '+locale+' outcome');await expect(page.locator('.project-detail-content')).toContainText('QA '+locale+' service');await expect(page.locator('.project-detail-quote')).toContainText('QA '+locale+' quote');await page.locator('.project-detail-gallery').scrollIntoViewIfNeeded();await expect(page.getByAltText('QA '+locale+' gallery alt')).toHaveAttribute('src',/^blob:/);await expect(page.locator('.project-detail-gallery figcaption')).toContainText('QA '+locale+' gallery caption');await expect(page.locator('.project-detail-content')).not.toContainText('Original outcome');await expect(page).toHaveTitle('QA '+locale+' title');await expect(page.locator('meta[name=description]')).toHaveAttribute('content','QA '+locale+' description');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kikiz.ir/'+locale+'/projects/qa-translated');await expect(page.locator('link[hreflang]')).toHaveCount(5);
  for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:844});const dimensions=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));expect(dimensions.s).toBeLessThanOrEqual(dimensions.w)}
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:testInfo.outputPath('translation-'+locale+'.png')});
 }
 await page.goto('/projects/qa-translated');await expect(page.locator('.project-detail-title-wrap h1')).toContainText('Original QA');await expect(page.locator('link[hreflang=en]')).toHaveAttribute('href','https://kikiz.ir/en/projects/qa-translated');
 await page.goto('/en');await expect(page.locator('.v8-project-card h3')).toContainText('QA en name');await expect(page.locator('.v8-project-card .home-original-note')).toHaveCount(0);
});
test('stale, draft, wrong-project and failed translation requests never leak or claim translated publication',async({page})=>{
 await projectLocaleMock(page,{rows:[localeCopy('en',{source_updated_at:'2025-01-01T00:00:00Z',name:'STALE PRIVATE'}),localeCopy('ar',{status:'draft',name:'DRAFT PRIVATE'}),localeCopy('zh',{project_id:'00000000-0000-4000-8000-000000000222',name:'WRONG PRIVATE'})]});
 for(const l of ['en','ar','zh']){await page.goto('/'+l+'/projects/qa-translated');await expect(page.locator('.project-original-disclosure')).toBeVisible();await expect(page.locator('.project-detail-title-wrap h1')).toContainText('Original QA');await expect(page.locator('.project-detail-content')).not.toContainText('PRIVATE');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');await expect(page.locator('link[hreflang]')).toHaveCount(0)}
 await page.route('**/rest/v1/project_translations?*',r=>r.fulfill({status:503,contentType:'application/json',body:'{}'}));await page.goto('/en/projects/qa-translated');await expect(page.locator('.project-original-disclosure')).toContainText('temporarily unavailable');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
 await page.goto('/en/projects');await expect(page.locator('.projects-public-state')).toContainText('temporarily unavailable');await expect(page.locator('.projects-index-row .home-original-note')).toBeVisible();
 await page.goto('/en');await expect(page.locator('.v8-project-public-state')).toContainText('temporarily unavailable');await expect(page.locator('.v8-project-card .home-original-note')).toBeVisible();
 await page.route('**/rest/v1/projects?*',r=>reply(r,[{...localeParent,status:'draft'}]));await page.goto('/en/projects/qa-translated');await expect(page.getByRole('heading',{name:'This case file was not found.'})).toBeVisible();
});

test('home does not load editorial or people page chunks until direct navigation',async({page})=>{
 await page.route('**/rest/v1/**',r=>reply(r,[]));const requested=[];page.on('request',r=>{if(r.url().includes('/assets/'))requested.push(new URL(r.url()).pathname)});
 await page.goto('/');await expect(page.locator('.hero-title')).toBeVisible();await expect(page.locator('.team-section')).toBeAttached();expect(requested.some(u=>/\/(ThinksPage|PeoplePage)-[^/]+\.js$/.test(u))).toBe(false);
 await page.goto('/thinks/en');await expect(page.locator('.thinks-public-page')).toBeVisible();expect(requested.some(u=>/\/ThinksPage-[^/]+\.js$/.test(u))).toBe(true);
 await page.goto('/team/en');await expect(page.locator('.people-hero')).toBeVisible();expect(requested.some(u=>/\/PeoplePage-[^/]+\.js$/.test(u))).toBe(true);
});

test('actual local strict CSP allows theme, published REST and manager login while blocking inline injection',async({page})=>{
 const {createNodeSeoServer}=await import('../server/node-adapter.mjs'),{readFile}=await import('node:fs/promises');const dist=new URL('../dist/',import.meta.url),html=await readFile(new URL('index.html',dist),'utf8');const server=createNodeSeoServer({html,source:null,releaseEnabled:false,dist:dist.pathname});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 await page.addInitScript(()=>{window.qaCsp=[];document.addEventListener('securitypolicyviolation',e=>window.qaCsp.push({directive:e.violatedDirective,blocked:e.blockedURI}))});
 const fixture={id:'qa-csp',slug:'qa-csp',name:'QA CSP fixture',category:'QA',intro:'Synthetic public copy',status:'published',services:[],outcomes:[],gallery:[],quote:null,hero_media_path:'qa-csp/cover.png',sort_order:0};
 await page.route('**/rest/v1/projects?*',r=>reply(r,[fixture]));await page.route('**/rest/v1/team_members?*',r=>reply(r,[]));
 try{await page.goto(base+'/');await expect(page.locator('.v8-project-card h3')).toContainText('QA CSP fixture');await page.locator('.theme-switch').getByRole('button',{name:'تاریک',exact:true}).click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');expect(await page.evaluate(()=>window.qaCsp)).toEqual([]);
 await page.route('**/storage/v1/object/authenticated/project-media/qa-csp/cover.png',r=>r.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0yQAAAAASUVORK5CYII=','base64')}));
 await page.goto(base+'/projects/qa-csp');await expect(page.getByAltText('QA CSP fixture')).toHaveAttribute('src',/^blob:/);expect(await page.evaluate(()=>window.qaCsp)).toEqual([]);
 await page.goto(base+'/admin/projects');await expect(page.getByRole('heading',{name:'ورود به مدیریت کیکیز'})).toBeVisible();await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');await expect(page.locator('meta[name=referrer]')).toHaveAttribute('content','no-referrer');expect(await page.evaluate(()=>window.qaCsp)).toEqual([]);
 const user={id:'qa-csp-manager',app_metadata:{role:'kikiz_admin'}};await page.route('**/auth/v1/user',r=>reply(r,user));await page.route('**/auth/v1/logout?scope=local',r=>r.fulfill({status:204}));await page.evaluate(u=>localStorage.setItem('kikiz-admin-auth-v1',JSON.stringify({access_token:'qa-only',refresh_token:'qa-only',expires_at:Math.floor(Date.now()/1000)+3600,user:u})),user);await page.reload();await expect(page.getByRole('heading',{name:'پروژه‌ها',exact:true})).toBeVisible();expect(await page.evaluate(()=>window.qaCsp)).toEqual([]);await page.getByRole('button',{name:'خروج',exact:true}).click();await expect(page.getByRole('heading',{name:'ورود به مدیریت کیکیز'})).toBeVisible();expect(await page.evaluate(()=>localStorage.getItem('kikiz-admin-auth-v1'))).toBeNull();
 await page.evaluate(()=>{const script=document.createElement('script');script.textContent='window.qaUnexpectedInlineExecution=true';document.head.appendChild(script)});await expect.poll(()=>page.evaluate(()=>window.qaCsp.some(x=>x.directive.startsWith('script-src')&&x.blocked==='inline'))).toBe(true);expect(await page.evaluate(()=>!!window.qaUnexpectedInlineExecution)).toBe(false);
 }finally{await new Promise(r=>server.close(r))}
});

test('only actual canonical server-approved HTML retains index eligibility after JavaScript; standalone canonical and private remain blocked',async({page})=>{
 const {createNodeSeoServer}=await import('../server/node-adapter.mjs'),{readFile}=await import('node:fs/promises'),{request}=await import('node:http');
 const dist=new URL('../dist/',import.meta.url),html=await readFile(new URL('index.html',dist),'utf8');
 const source={projects:async()=>[],project:async()=>null,projectTranslations:async()=>[],editorial:async()=>[],article:async()=>null,translations:async()=>[],editorialAll:async()=>[],team:async()=>[],teamAll:async()=>[]};
 const server=createNodeSeoServer({html,source,releaseEnabled:true,dist:dist.pathname});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 // Browser sees canonical HTTPS URL but EVERY canonical request is routed to a
 // loopback fixture server; there is no real deployment or DNS connection.
 const fetchLocal=(path,host)=>new Promise((resolve,reject)=>{const a=request({host:'127.0.0.1',port:server.address().port,path,headers:{Host:host}},res=>{const b=[];res.on('data',x=>b.push(x));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(b)}))});a.on('error',reject);a.end()});
 await page.route('**/rest/v1/**',r=>reply(r,[]));await page.route('https://kikiz.ir/**',async route=>{
  const u=new URL(route.request().url());
  if(u.searchParams.has('qa-static'))return route.fulfill({status:200,contentType:'text/html',body:html});
  const response=await fetchLocal(u.pathname+u.search,'kikiz.ir');
  return route.fulfill({status:response.status,headers:response.headers,body:response.body});
 });
 try{
  for(const path of ['/','/en/about','/ar/services']){
   await page.goto('https://kikiz.ir'+path);await expect(page.locator('.theme-switch').first()).toBeVisible();
   await expect(page.locator('meta[name=kikiz-index-policy]')).toHaveAttribute('content','release-indexable');
   await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','index, follow');await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://kikiz.ir'+path);
  }
  await page.goto('https://kikiz.ir/thinks?pillar=perspective');await expect(page.locator('.theme-switch').first()).toBeVisible();
  await expect(page.locator('meta[name=kikiz-index-policy]')).toHaveAttribute('content','release-noindex');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, follow');
  await page.goto('https://kikiz.ir/admin/recover');await expect(page.locator('.theme-switch').first()).toBeVisible();
  await expect(page.locator('meta[name=kikiz-index-policy]')).toHaveAttribute('content','blocked');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  await page.goto('https://kikiz.ir/en/about?qa-static=1');await expect(page.locator('.theme-switch').first()).toBeVisible();
  await expect(page.locator('meta[name=kikiz-index-policy]')).toHaveCount(0);await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
  await page.goto('http://127.0.0.1:'+server.address().port+'/en/about');await expect(page.locator('.theme-switch').first()).toBeVisible();
  await expect(page.locator('meta[name=kikiz-index-policy]')).toHaveAttribute('content','blocked');await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, nofollow');
 }finally{
  await new Promise(resolve=>{
   server.close(resolve);
   // Chromium can leave a speculative connection open after the last assertion.
   server.closeAllConnections();
  });
 }
});

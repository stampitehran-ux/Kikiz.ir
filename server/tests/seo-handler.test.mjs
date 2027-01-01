import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {request} from 'node:http';
import {createSeoHandler,origin} from '../seo-handler.mjs';
import {createNodeSeoServer} from '../node-adapter.mjs';
import {createPublicSeoSource} from '../public-seo-data.mjs';
const raw=await readFile(new URL('../../index.html',import.meta.url),'utf8');
const html=raw.replace('</head>','<meta name="kikiz-build-mode" content="release-candidate" /></head>');
const project={slug:'qa-public',name:'QA public <project>',intro:'Only public QA',status:'published'};
const article={id:'a',kind:'article',locale:'fa',slug:'qa-story',title:'QA </script><script>unsafe</script>',summary:'Public QA "summary"',body:'<img onerror=alert(1)>\n\nActual test paragraph.',status:'published',published_at:'2026-01-02T00:00:00Z',translation_group:'00000000-0000-4000-8000-000000000001'};
const english={...article,id:'b',locale:'en',slug:'qa-story-en',title:'QA English'};
const draft={...article,id:'d',locale:'ar',slug:'qa-draft',title:'PRIVATE DRAFT',status:'draft'};
const archived={...project,slug:'qa-archived',name:'PRIVATE ARCHIVE',status:'archived'};
const source={projects:async()=>[project,archived],project:async(slug)=>[project,archived].find(x=>x.slug===slug),editorial:async()=>[article,draft],article:async(_k,l,s)=>[article,english,draft].find(x=>x.locale===l&&x.slug===s),translations:async()=>[article,english,draft],editorialAll:async()=>[article,english,draft],team:async()=>[],teamAll:async()=>[]};
const req=(path,host=origin,method='GET')=>new Request(host+path,{method});
test('review and noncanonical host cannot be indexed even with release config; no data read',async()=>{
 const forbidden=new Proxy({}, {get(){throw Error('must not fetch')}});
 const qa=createSeoHandler({html:raw,source:forbidden,releaseEnabled:true});assert.equal((await qa(req('/sitemap.xml'))).status,404);
 for(const [enabled,host] of [[false,origin],[true,'https://private.example.test']]){
  const h=createSeoHandler({html,source:forbidden,releaseEnabled:enabled});
  const response=await h(req('/articles/fa/qa-story',host));assert.equal(response.status,200);assert.equal(response.headers.get('x-robots-tag'),'noindex, nofollow');assert.doesNotMatch(await response.text(),/QA public/);
  assert.match(await (await h(req('/robots.txt',host))).text(),/Disallow: \//);
  assert.equal((await h(req('/sitemap.xml',host))).status,404);
 }
});
test('published-only HTML, escaped content, canonical, valid alternates and real status',async()=>{
 const h=createSeoHandler({html,source,releaseEnabled:true});
 let r=await h(req('/articles/fa/qa-story'));assert.equal(r.status,200);assert.equal(r.headers.get('x-robots-tag'),null);
 const body=await r.text();assert.match(body,/href="https:\/\/kikiz.ir\/articles\/fa\/qa-story"/);assert.match(body,/hreflang="en" href="https:\/\/kikiz.ir\/articles\/en\/qa-story-en"/);assert.doesNotMatch(body,/qa-draft|PRIVATE DRAFT|<img onerror|<script>unsafe/);assert.match(body,/&lt;img onerror=alert\(1\)&gt;/);assert.match(body,/Actual test paragraph/);assert.equal((body.match(/rel="canonical"/g)||[]).length,1);assert.match(body,/application\/ld\+json/);
 r=await h(req('/articles/ar/qa-draft'));assert.equal(r.status,404);assert.match(r.headers.get('x-robots-tag'),/noindex/);assert.doesNotMatch(await r.text(),/PRIVATE DRAFT/);
 r=await h(req('/projects/qa-archived'));assert.equal(r.status,404);assert.doesNotMatch(await r.text(),/PRIVATE ARCHIVE/);
 r=await h(req('/projects/qa-public'));assert.equal(r.status,200);assert.match(await r.text(),/QA public &lt;project&gt;/);
 r=await h(req('/en/projects/qa-public'));assert.equal(r.status,200);assert.match(r.headers.get('x-robots-tag'),/noindex/);const fallback=await r.text();assert.match(fallback,/Original case content/);assert.match(fallback,/href="https:\/\/kikiz.ir\/projects\/qa-public"/);assert.doesNotMatch(fallback,/hreflang=/);
 r=await h(req('/ar/projects'));assert.equal(r.status,200);assert.match(await r.text(),/href="\/ar\/projects\/qa-public"/);assert.match(r.headers.get('x-robots-tag'),/noindex/);assert.equal((await h(req('/zh/projects/qa-archived'))).status,404);
 for(const path of ['/unknown','/team/bad','/articles/fa/invalid%2Fslug'])assert.equal((await h(req(path))).status,404);
 r=await h(req('/admin/analytics'));assert.match(r.headers.get('x-robots-tag'),/noindex, nofollow/);assert.doesNotMatch(await r.text(),/application\/ld\+json/);
 r=await h(req('/talent/fa'));assert.equal(r.status,308);assert.equal(r.headers.get('location'),origin+'/talent');
 r=await h(req('/talent/en'));assert.match(await r.text(),/hreflang="fa" href="https:\/\/kikiz.ir\/talent"/);
 r=await h(req('/ar'));assert.equal(r.status,200);const arabic=await r.text();assert.match(arabic,/<html lang="ar" dir="rtl">/);assert.match(arabic,/hreflang="en" href="https:\/\/kikiz.ir\/en"/);assert.match(arabic,/href="\/thinks\/ar"/);assert.equal((await h(req('/fa'))).status,308);
 for(const locale of ['en','ar','zh'])for(const page of ['about','services']){const path='/'+locale+'/'+page;const r=await h(req(path));assert.equal(r.status,200);const content=await r.text();assert.ok(content.includes('href="'+origin+path+'"'));assert.ok(content.includes('hreflang="fa" href="'+origin+'/'+page+'"'));}
 assert.equal((await h(req('/fa/about'))).status,308);
});
test('sitemap contains only canonical published routes; no fake or draft records; outage 503',async()=>{
 const h=createSeoHandler({html,source,releaseEnabled:true});
 const sitemap=await (await h(req('/sitemap.xml'))).text();
 assert.match(sitemap,/https:\/\/kikiz.ir\/articles\/fa\/qa-story/);assert.match(sitemap,/https:\/\/kikiz.ir\/articles\/en\/qa-story-en/);assert.match(sitemap,/https:\/\/kikiz.ir\/projects\/qa-public/);for(const locale of ['en','ar','zh']){assert.ok(sitemap.includes(origin+'/'+locale+'</loc>'));assert.ok(sitemap.includes(origin+'/'+locale+'/about</loc>'));assert.ok(sitemap.includes(origin+'/'+locale+'/services</loc>'));}assert.doesNotMatch(sitemap,/qa-draft|archived|\/admin|\/apply|\/collaborate|\/team<|\/en\/projects|\/ar\/projects|\/zh\/projects/);
 assert.match(await (await h(req('/robots.txt'))).text(),/Sitemap: https:\/\/kikiz.ir\/sitemap.xml/);
 const broken=createSeoHandler({html,source:{...source,editorialAll:async()=>{throw Error('private error')},project:async()=>{throw Error('private error')}},releaseEnabled:true});
 assert.equal((await broken(req('/sitemap.xml'))).status,503);const r=await broken(req('/projects/qa-public'));assert.equal(r.status,503);assert.doesNotMatch(await r.text(),/private error/);
});
test('public source explicitly filters published fields and rejects service keys',async()=>{
 assert.throws(()=>createPublicSeoSource({url:'https://db.example.test',key:'sb_secret_not_allowed'}));
 let queries=[];const s=createPublicSeoSource({url:'https://db.example.test',key:'sb_publishable_qa_only',fetcher:async(url,init)=>{
  const u=new URL(url);queries.push(u);assert.equal(u.searchParams.get('status'),'eq.published');assert.equal(init.headers.Authorization,'Bearer sb_publishable_qa_only');assert.notEqual(u.searchParams.get('select'),'*');
  return Response.json([project,archived].filter(r=>u.searchParams.get('slug')?r.slug==='qa-public':true));
 }});
 assert.equal((await s.projects()).length,1);assert.equal((await s.project('qa-public')).slug,'qa-public');assert.equal(queries.length,2);
});
test('real local HTTP adapter returns route status and raw published HTML before JS',async()=>{
 const server=createNodeSeoServer({html,source,releaseEnabled:true,dist:new URL('../../dist',import.meta.url).pathname});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const call=(path,host='kikiz.ir')=>new Promise((resolve,reject)=>{const r=request({host:'127.0.0.1',port:server.address().port,path,headers:{Host:host}},res=>{let s='';res.on('data',x=>s+=x);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:s}))});r.on('error',reject);r.end()});
 try{
  const valid=await call('/projects/qa-public');assert.equal(valid.status,200);assert.match(valid.body,/Only public QA/);
  assert.equal((await call('/projects/qa-archived')).status,404);
  assert.equal((await call('/sitemap.xml','localhost')).status,404);
  const admin=await call('/admin/projects');assert.equal(admin.headers['x-robots-tag'],'noindex, nofollow');
  assert.equal((await call('/assets/%2e%2e%2findex.html')).status,404);
 }finally{await new Promise(resolve=>server.close(resolve))}
});

test('published project translations alone receive locale canonical, reciprocal alternates and sitemap routes',async()=>{
 const p={...project,id:'00000000-0000-4000-8000-000000000221',updated_at:'2026-01-02T00:00:00Z',hero_media_path:'qa-public/cover.png',gallery:[],quote:null};
 const t={project_id:p.id,locale:'en',name:'QA English <test>',category:'QA',intro:'Localized <script>unsafe</script>',seo_title:'QA translated title',seo_description:'QA translated description',status:'published',source_updated_at:p.updated_at,media_copy:[{path:p.hero_media_path,alt:'Translated alt'}],challenge:'QA translated challenge',approach:'',services:['QA service'],outcomes:[],quote_text:'',quote_attribution:'',quote_role:''};
 const copies=[t,{...t,locale:'ar',source_updated_at:'2025-01-01T00:00:00Z',name:'STALE PRIVATE'},{...t,locale:'zh',status:'draft',name:'DRAFT PRIVATE'}];
 const s={...source,projects:async()=>[p],projectsIndex:async()=>[p],project:async()=>p,projectTranslations:async()=>copies};
 const h=createSeoHandler({html,source:s,releaseEnabled:true});let r=await h(req('/en/projects/qa-public'));assert.equal(r.status,200);assert.equal(r.headers.get('x-robots-tag'),null);let body=await r.text();assert.match(body,/QA translated title/);assert.match(body,/Localized &lt;script&gt;unsafe&lt;\/script&gt;/);assert.match(body,/hreflang="fa" href="https:\/\/kikiz.ir\/projects\/qa-public"/);assert.match(body,/rel="canonical" href="https:\/\/kikiz.ir\/en\/projects\/qa-public"/);assert.doesNotMatch(body,/hreflang="ar"|hreflang="zh"|STALE PRIVATE|DRAFT PRIVATE|<script>unsafe/);
 r=await h(req('/projects/qa-public'));assert.match(await r.text(),/hreflang="en" href="https:\/\/kikiz.ir\/en\/projects\/qa-public"/);
 r=await h(req('/en/projects'));assert.equal(r.headers.get('x-robots-tag'),null);assert.match(await r.text(),/QA English &lt;test&gt;/);
 for(const l of ['ar','zh']){r=await h(req('/'+l+'/projects/qa-public'));assert.match(r.headers.get('x-robots-tag'),/noindex/);assert.doesNotMatch(await r.text(),/STALE PRIVATE|DRAFT PRIVATE|hreflang=/)}
 const sitemap=await (await h(req('/sitemap.xml'))).text();assert.match(sitemap,/\/en\/projects\/qa-public<\/loc>/);assert.match(sitemap,/\/en\/projects<\/loc>/);assert.doesNotMatch(sitemap,/\/ar\/projects|\/zh\/projects/);
 const failure=createSeoHandler({html,source:{...s,projectTranslations:async()=>{throw Error('private database error')}},releaseEnabled:true});r=await failure(req('/en/projects/qa-public'));assert.match(r.headers.get('x-robots-tag'),/noindex/);assert.match(await r.text(),/Translations are temporarily unavailable/);assert.equal((await failure(req('/sitemap.xml'))).status,503);
 const server=createNodeSeoServer({html,source:s,releaseEnabled:true,dist:new URL('../../dist',import.meta.url).pathname});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{const response=await new Promise((resolve,reject)=>{const r=request({host:'127.0.0.1',port:server.address().port,path:'/en/projects/qa-public',headers:{Host:'kikiz.ir'}},res=>{let body='';res.on('data',x=>body+=x);res.on('end',()=>resolve({status:res.statusCode,body}))});r.on('error',reject);r.end()});assert.equal(response.status,200);assert.match(response.body,/rel="canonical" href="https:\/\/kikiz.ir\/en\/projects\/qa-public"/);assert.match(response.body,/Localized &lt;script&gt;unsafe&lt;\/script&gt;/)}finally{await new Promise(resolve=>server.close(resolve))}
});

test('public translation source scopes published copy to valid parent IDs without privileged credentials',async()=>{
 const id='00000000-0000-4000-8000-000000000221';const unexpected='00000000-0000-4000-8000-000000000222';let called=0;
 const source=createPublicSeoSource({url:'https://db.example.test',key:'sb_publishable_qa_only',fetcher:async(url,init)=>{called++;const u=new URL(url);assert.equal(u.pathname,'/rest/v1/project_translations');assert.equal(u.searchParams.get('project_id'),'in.('+id+')');assert.equal(u.searchParams.get('status'),'eq.published');assert.equal(u.searchParams.get('order'),'project_id.asc,locale.asc');assert.equal(init.cache,'no-store');assert.equal(init.headers.Authorization,'Bearer sb_publishable_qa_only');return Response.json([{project_id:id,locale:'en'},{project_id:unexpected,locale:'ar'}])}});
 assert.deepEqual(await source.projectTranslations([{id:'not-a-uuid'},{id}]),[{project_id:id,locale:'en'}]);assert.equal(called,1);assert.deepEqual(await source.projectTranslations([{id:'not-a-uuid'}]),[]);assert.equal(called,1);
});

test('policy only allows configured validated origins and one marked static bootstrap',async()=>{
 const {siteSecurityHeaders}=await import('../security-headers.mjs');const safe=siteSecurityHeaders('<script data-kikiz-theme-bootstrap>/*fixed*/</script><script>window.untrusted=1</script><meta name="kikiz-data-origin" content="https://qa.example.test"/><meta name="kikiz-captcha-mode" content="local"/>',true)['content-security-policy'];
 assert.match(safe,/connect-src 'self' https:\/\/qa\.example\.test;/);assert.match(safe,/frame-src 'none'/);assert.match(safe,/worker-src 'self'/);assert.doesNotMatch(safe,/cloudflare|altcha\.org/);assert.match(siteSecurityHeaders('<meta name="kikiz-captcha-mode" content="local"/>')['content-security-policy'],/worker-src 'none'/);assert.equal((safe.match(/sha256-/g)||[]).length,1);assert.doesNotMatch(safe.split('; ').find(x=>x.startsWith('script-src ')),/unsafe-inline|unsafe-eval/);
 const unsafe=siteSecurityHeaders('<meta name="kikiz-data-origin" content="https://qa.example.test; script-src *"/><script>bad</script>')['content-security-policy'];assert.match(unsafe,/connect-src 'self';/);assert.match(unsafe,/frame-src 'none'/);assert.doesNotMatch(unsafe,/qa\.example\.test|sha256-|challenges\.cloudflare\.com/);
});

test('editorial SEO archive, translation and sitemap queries filter nonblank body without retrieving full body',async()=>{
 let calls=0;
 const source=createPublicSeoSource({url:'https://db.example.test',key:'sb_publishable_qa_only',fetcher:async(url,init)=>{
  calls++;const q=new URL(url).searchParams;
  assert.equal(q.get('status'),'eq.published');assert.equal(q.get('body'),'match.[^[:space:]]');assert.ok(!q.get('select').split(',').includes('body'));assert.equal(init.headers.Authorization,'Bearer sb_publishable_qa_only');return Response.json([article]);
 }});
 await source.editorial('article','fa');await source.translations('article',article.translation_group);await source.editorialAll();assert.equal(calls,3);
});

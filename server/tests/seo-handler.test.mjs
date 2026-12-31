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

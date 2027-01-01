import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {request} from 'node:http';
import {createNodeSeoServer} from '../node-adapter.mjs';
import {origin} from '../seo-handler.mjs';
const dist=new URL('../../dist/',import.meta.url),html=await readFile(new URL('index.html',dist),'utf8');
const locales=['fa','en','ar','zh'];
const project={id:'00000000-0000-4000-8000-000000000221',slug:'qa-crawl',name:'QA project',intro:'Synthetic project fixture only',status:'published',updated_at:'2026-01-02T00:00:00Z',hero_media_path:'qa/hero.png',gallery:[{path:'qa/gallery.png'}],quote:null};
const archived={...project,slug:'qa-archived',status:'archived',name:'PRIVATE ARCHIVE'};
const copy=(locale,complete=true)=>({project_id:project.id,locale,status:'published',source_updated_at:project.updated_at,name:'QA '+locale+' project',intro:'QA translated intro',category:'QA',seo_title:'QA title '+locale,seo_description:'QA description '+locale,media_copy:[{path:'qa/hero.png',alt:'QA cover'} ,...(complete?[{path:'qa/gallery.png',alt:'QA gallery'}]:[])],challenge:'QA',approach:'QA',quote_text:'',quote_attribution:'',quote_role:'',services:[],outcomes:[]});
const copies=[copy('en'),copy('ar',false),copy('zh')];
const kinds=['thinks','article','news','event'];
const editorial=kinds.flatMap((kind,i)=>locales.map(locale=>({id:kind+locale,kind,locale,slug:'qa-'+kind+'-'+locale,title:'QA '+kind+' '+locale,summary:'Synthetic QA description',body:'Synthetic QA body',status:'published',published_at:'2026-01-02T00:00:00Z',event_starts_at:'2026-01-03T00:00:00Z',translation_group:'00000000-0000-4000-8000-00000000000'+(i+1)})));
const draft={...editorial[0],slug:'qa-draft',status:'draft',title:'PRIVATE DRAFT'};
const blank={...editorial[0],slug:'qa-empty-body',body:'\n\t ',title:'QA empty body'};
const people=locales.map(locale=>({id:locale,locale,name:'QA person '+locale,role_title:'QA role',status:'published',bio:'Synthetic QA bio'}));
const source={projects:async()=>[project,archived],projectsIndex:async()=>[project,archived],project:async slug=>[project,archived].find(p=>p.slug===slug),projectTranslations:async()=>copies,editorialAll:async()=>[...editorial,draft,blank],editorial:async(kind,locale)=>[...editorial,draft,blank].filter(e=>e.kind===kind&&e.locale===locale),article:async(kind,locale,slug)=>[...editorial,draft,blank].find(e=>e.kind===kind&&e.locale===locale&&e.slug===slug),translations:async(kind,group)=>editorial.filter(e=>e.kind===kind&&e.translation_group===group),teamAll:async()=>people,team:async locale=>people.filter(p=>p.locale===locale)};
async function withServer(src,fn){
 const server=createNodeSeoServer({html,source:src,releaseEnabled:true,dist:dist.pathname});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const call=(path,host='kikiz.ir',method='GET')=>new Promise((resolve,reject)=>{const a=request({host:'127.0.0.1',port:server.address().port,path,method,headers:{Host:host}},res=>{let body='';res.on('data',x=>body+=x);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body}))});a.on('error',reject);a.end()});
 try{await fn(call)}finally{await new Promise(r=>server.close(r))}
}
const matches=(str,re)=>[...str.matchAll(re)].map(x=>x[1]);
// This fixture has known route families. Checking only the links and schema
// blocks that happen to exist would let a whole missing group pass unnoticed.
const expectedUrls=new Set(),expectedAlternates=new Map(),expectedStories=new Map();
function languageGroup(pathFor,eligible=locales){
 const links=eligible.map(locale=>({locale,url:origin+pathFor(locale)}));
 for(const link of links){
  expectedUrls.add(link.url);
  expectedAlternates.set(link.url,[...links,{locale:'x-default',url:origin+pathFor('fa')}]);
 }
}
const prefix=locale=>locale==='fa'?'':'/'+locale;
languageGroup(l=>prefix(l)||'/');
for(const section of ['about','services','projects'])languageGroup(l=>prefix(l)+'/'+section);
languageGroup(l=>prefix(l)+'/projects/'+project.slug,['fa','en','zh']);
languageGroup(l=>'/talent'+prefix(l));
for(const l of locales)expectedUrls.add(origin+'/team'+prefix(l));
for(const [kind,section] of Object.entries({thinks:'thinks',article:'articles',news:'news',event:'events'})){
 const storyPath=l=>'/'+section+'/'+l+'/qa-'+kind+'-'+l;
 languageGroup(storyPath);
 for(const l of locales){
  expectedUrls.add(origin+'/'+section+prefix(l));
  expectedStories.set(origin+storyPath(l),editorial.find(r=>r.locale===l&&r.kind===kind));
 }
}
function checkEvidence(url,body,alts){
 const sorted=links=>[...links].sort((a,b)=>a.locale.localeCompare(b.locale));
 if(expectedAlternates.has(url))assert.deepEqual(sorted(alts),sorted(expectedAlternates.get(url)),url+' full locale set');
 const schemas=matches(body,/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi).map(raw=>JSON.parse(raw));
 const story=expectedStories.get(url),home=locales.find(l=>url===origin+(prefix(l)||'/'));
 const context='https://schema.org',publisher={'@type':'Organization',name:'KIKIZ',url:origin+'/'};
 if(home){
  const id=origin+'/#organization';
  assert.deepEqual(schemas,[{'@context':context,'@graph':[
   {'@context':context,...publisher,'@id':id},
   {'@context':context,'@type':'WebSite',name:'KIKIZ',url:origin+'/',inLanguage:home==='fa'?'fa':locales,publisher:{'@id':id}}
  ]}],url);
  return;
 }
 if(story){
  assert.ok(body.includes('<h1>'+story.title+'</h1>')&&body.includes('<p>'+story.summary+'</p>')&&body.includes('<p>'+story.body+'</p>'),url+' visible evidence');
  if(story.kind!=='event'){
   assert.deepEqual(schemas,[{'@context':context,'@type':story.kind==='news'?'NewsArticle':'Article',
    headline:story.title,description:story.summary,inLanguage:story.locale,datePublished:story.published_at,
    mainEntityOfPage:url,publisher}],url);
   return;
  }
 }
 // No verified Event, JobPosting, reviews or other structured facts in these fixtures.
 assert.deepEqual(schemas,[],url+' unexpected structured data');
}
test('actual built candidate HTTP crawl: every sitemap URL is canonical index-eligible, correctly localized and has reciprocal alternatives',async()=>{
 await withServer(source,async call=>{
  const sitemap=await call('/sitemap.xml');assert.equal(sitemap.status,200);assert.match(sitemap.headers['content-type'],/application\/xml/);
  const urls=matches(sitemap.body,/<loc>([^<]+)<\/loc>/g);assert.equal(urls.length,59);assert.equal(new Set(urls).size,59);
  assert.deepEqual(new Set(urls),expectedUrls);
  assert.ok(urls.includes(origin+'/ar/projects'));assert.ok(!urls.includes(origin+'/ar/projects/qa-crawl'));assert.doesNotMatch(sitemap.body,/qa-draft|qa-archived|qa-empty-body|\/admin|\/apply|\/collaborate/);
  const records=new Map();
  for(const url of urls){
   const u=new URL(url);assert.equal(u.origin,origin);assert.equal(u.search,'');const r=await call(u.pathname);
   assert.equal(r.status,200,url);assert.equal(r.headers['x-robots-tag'],undefined,url);assert.match(r.body,/name="robots" content="index, follow"/);assert.match(r.body,/name="kikiz-index-policy" content="release-indexable"/);
   assert.deepEqual(matches(r.body,/<link rel="canonical" href="([^"]+)"/g),[url],url);
   assert.equal(matches(r.body,/<title>([^<]+)<\/title>/g).length,1,url);
   assert.equal(matches(r.body,/<meta name="description" content="([^"]+)"/g).length,1,url);
   assert.doesNotMatch(r.body,/PRIVATE DRAFT|PRIVATE ARCHIVE/);assert.match(r.body,/<main lang="(?:fa|en|ar|zh)" dir="(?:rtl|ltr)">/);
   const lang=r.body.match(/<html lang="([^"]+)" dir="([^"]+)">/);assert.ok(lang,url);
   assert.equal(lang[2],['fa','ar'].includes(lang[1])?'rtl':'ltr',url);
   const parts=u.pathname.split('/').filter(Boolean),expected=locales.includes(parts[0])?parts[0]:locales.includes(parts[1])?parts[1]:'fa';assert.equal(lang[1],expected,url);
   const alts=[...r.body.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(x=>({locale:x[1],url:x[2]}));records.set(url,{locale:lang[1],alts});
   checkEvidence(url,r.body,alts);
  }
  for(const [url,r] of records)for(const alt of r.alts){
   assert.ok(records.has(alt.url),url+' -> '+alt.url);
   if(alt.locale==='x-default'){assert.equal(records.get(alt.url).locale,'fa');continue}
   assert.equal(records.get(alt.url).locale,alt.locale);
   assert.ok(records.get(alt.url).alts.some(back=>back.locale===r.locale&&back.url===url),url+' reciprocity');
  }
  const robots=await call('/robots.txt');assert.match(robots.body,/Sitemap: https:\/\/kikiz.ir\/sitemap.xml/);
  const head=await call('/en/about','kikiz.ir','HEAD');assert.equal(head.status,200);assert.equal(head.body,'');
  for(const path of ['/admin/projects','/admin/recover','/apply/en','/collaborate','/thinks?pillar=perspective','/ar/projects/qa-crawl','/projects/qa-archived','/articles/fa/qa-missing','/thinks/fa/qa-draft','/thinks/fa/qa-empty-body','/not-real']){
   const r=await call(path);assert.match(r.headers['x-robots-tag'],/noindex/,path);assert.doesNotMatch(r.body,/name="kikiz-index-policy" content="release-indexable"/,path);assert.doesNotMatch(r.body,/PRIVATE DRAFT|PRIVATE ARCHIVE/);
   if(path.includes('qa-archived')||path.includes('qa-missing')||path.includes('qa-draft')||path.includes('qa-empty-body')||path==='/not-real')assert.equal(r.status,404,path);
  }
  for(const path of ['/fa','/fa/about','/talent/fa','/en/about/']){const r=await call(path);assert.equal(r.status,308);assert.ok(r.headers.location.startsWith(origin));}
  for(const path of ['/','/admin/projects','/en/about']){
   const r=await call(path,'localhost');assert.equal(r.status,200);assert.equal(r.headers['x-robots-tag'],'noindex, nofollow');assert.match(r.body,/name="kikiz-index-policy" content="blocked"/);
  }
  assert.equal((await call('/sitemap.xml','localhost')).status,404);
 })
});
test('crawl outage is real 503 and noindex, no private source errors',async()=>{
 const broken={...source,editorialAll:async()=>{throw Error('private QA error')},project:async()=>{throw Error('private QA error')}};
 await withServer(broken,async call=>{
  for(const path of ['/sitemap.xml','/projects/qa-crawl']){const r=await call(path);assert.equal(r.status,503,path);assert.match(r.headers['x-robots-tag'],/noindex/);assert.doesNotMatch(r.body,/private QA error|release-indexable/)}
 })
});

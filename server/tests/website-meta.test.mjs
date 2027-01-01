import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createPublicSeoSource } from '../public-seo-data.mjs';
import { createSeoHandler, origin } from '../seo-handler.mjs';

test('published locale settings customize homepage metadata without changing route policy',async()=>{
 const raw=await readFile(new URL('../../index.html',import.meta.url),'utf8');
 const html=raw.replace('</head>','<meta name="kikiz-build-mode" content="release-candidate" /></head>');
 let row={locale:'en',status:'published',seo_title:'Fixture <name>',seo_description:'Fixture description'};
 let unavailable=false,reads=0;
 const source=createPublicSeoSource({url:'https://qa.invalid',key:'sb_publishable_test',fetcher:async(input,options)=>{
  reads++;
  const url=new URL(input);
  assert.equal(url.pathname,'/rest/v1/website_settings');
  assert.equal(url.searchParams.get('select'),'locale,status,seo_title,seo_description');
  assert.equal(url.searchParams.get('locale'),'eq.en');
  assert.equal(url.searchParams.get('status'),'eq.published');
  assert.equal(options.cache,'no-store');
  return unavailable?new Response(null,{status:503}):Response.json(row?[row]:[]);
 }});
 const handle=createSeoHandler({html,source,releaseEnabled:true});
 const open=path=>handle(new Request(origin+path));
 const page=await open('/en');
 const body=await page.text();
 assert.match(body,/<title>Fixture &lt;name&gt;<\/title>/);
 assert.match(body,/<link rel="canonical" href="https:\/\/kikiz\.ir\/en"/);
 assert.match(body,/hreflang="fa"/);
 for(const invalid of [{...row,status:'draft'},{...row,locale:'fa'},null]){
  row=invalid;
  const fallback=await open('/en');
  assert.equal(fallback.status,200);
  assert.doesNotMatch(await fallback.text(),/Fixture description/);
 }
 unavailable=true;
 assert.equal((await open('/en')).status,200);
 const before=reads;
 const admin=await open('/admin/settings');
 assert.equal(admin.headers.get('cache-control'),'no-store');
 assert.equal(admin.headers.get('x-robots-tag'),'noindex, nofollow');
 assert.equal(reads,before);
 assert.doesNotMatch(await admin.text(),/Fixture description/);
});

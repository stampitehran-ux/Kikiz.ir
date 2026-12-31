import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createSeoHandler,origin} from '../seo-handler.mjs';
test('actual isolated candidate dist remains blocked raw but adapter supplies crawlable HTML',async()=>{
 const root=new URL('../../dist/',import.meta.url);
 const html=await readFile(new URL('index.html',root),'utf8');
 assert.match(html,/name="kikiz-build-mode" content="release-candidate"/);
 assert.match(html,/name="robots" content="noindex, nofollow"/);
 assert.match(await readFile(new URL('robots.txt',root),'utf8'),/Disallow: \//);
 const source={projects:async()=>[],editorialAll:async()=>[],teamAll:async()=>[]};
 const handler=createSeoHandler({html,source,releaseEnabled:true});
 const res=await handler(new Request(origin+'/services'));assert.equal(res.status,200);const page=await res.text();
 assert.match(page,/name="robots" content="index, follow"/);assert.match(page,/href="https:\/\/kikiz.ir\/services"/);assert.match(page,/<main lang="fa" dir="rtl">/);assert.match(page,/\/assets\/index-/);assert.equal((page.match(/name="robots"/g)||[]).length,1);
});

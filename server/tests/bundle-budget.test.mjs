import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {brotliDecompressSync,gunzipSync} from 'node:zlib';
// Initial static candidate code and stylesheet budget, including any modulepreloads.
// This is an exact artifact budget, not a Lighthouse/field Web Vitals assertion.
test('candidate initial asset budgets and compressed counterparts',async()=>{
 const root=new URL('../../dist/',import.meta.url),html=await readFile(new URL('index.html',root),'utf8');
 assert.match(html,/name="kikiz-build-mode" content="release-candidate"/);
 const assets=[...new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"\s]+\.(?:js|css))"/g)].map(m=>m[1]))];
 assert.ok(assets.some(p=>p.endsWith('.js'))&&assets.some(p=>p.endsWith('.css')),'candidate must contain initial JS and CSS');
 const sizes={jsRaw:0,jsGzip:0,jsBr:0,cssRaw:0,cssGzip:0,cssBr:0};
 for(const asset of assets){const u=new URL(asset.slice(1),root),kind=asset.endsWith('.js')?'js':'css',raw=await readFile(u);let gzip=raw,br=raw;if(raw.length>=1024){gzip=await readFile(new URL(u.href+'.gz'));br=await readFile(new URL(u.href+'.br'));assert.deepEqual(gunzipSync(gzip),raw);assert.deepEqual(brotliDecompressSync(br),raw)}sizes[kind+'Raw']+=raw.length;sizes[kind+'Gzip']+=gzip.length;sizes[kind+'Br']+=br.length}
 const limits={jsRaw:400000,jsGzip:132000,cssRaw:90000,cssGzip:25000};for(const [key,limit] of Object.entries(limits))assert.ok(sizes[key]<=limit,`${key}: ${sizes[key]} > ${limit} bytes`);
 assert.ok(sizes.jsBr+sizes.cssBr<=150000,`initial Brotli total ${sizes.jsBr+sizes.cssBr} >150000 bytes`);
 console.log('Initial candidate bytes:',JSON.stringify(sizes));
});

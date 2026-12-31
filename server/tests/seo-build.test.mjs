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

test('real candidate asset adapter negotiates precompressed JS/CSS safely and preserves identity',async()=>{
 const {createNodeSeoServer}=await import('../node-adapter.mjs'),{request}=await import('node:http'),{brotliDecompressSync,gunzipSync}=await import('node:zlib');
 const root=new URL('../../dist/',import.meta.url),html=await readFile(new URL('index.html',root),'utf8'),asset=html.match(/src="(\/assets\/[^"\s]+\.js)"/)[1],original=await readFile(new URL(asset.slice(1),root));
 const server=createNodeSeoServer({html,source:null,releaseEnabled:false,dist:root.pathname});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const call=(path,encoding,method='GET')=>new Promise((resolve,reject)=>{const headers=encoding===undefined?{}:{'Accept-Encoding':encoding},r=request({host:'127.0.0.1',port:server.address().port,path,method,headers},res=>{const chunks=[];res.on('data',x=>chunks.push(x));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks)}))});r.on('error',reject);r.end()});
 try{
  const plain=await call(asset);assert.equal(plain.status,200);assert.deepEqual(plain.body,original);assert.equal(plain.headers.vary,'Accept-Encoding');assert.equal(plain.headers['content-encoding'],undefined);
  for(const [encoding,header,decode] of [['br','gzip, deflate, br',brotliDecompressSync],['gzip','br;q=0, gzip;q=1',gunzipSync]]){const r=await call(asset,header);assert.equal(r.status,200);assert.equal(r.headers['content-encoding'],encoding);assert.equal(r.headers['content-type'],plain.headers['content-type']);assert.equal(r.headers['content-length'],String(r.body.length));assert.equal(r.headers['cache-control'],plain.headers['cache-control']);assert.deepEqual(decode(r.body),original);assert.ok(r.body.length<original.length/2);const head=await call(asset,header,'HEAD');assert.equal(head.body.length,0);assert.equal(head.headers['content-encoding'],encoding);assert.equal(head.headers['content-length'],r.headers['content-length'])}
  const preferred=await call(asset,'br;q=0.2,gzip;q=0.9,identity;q=0.1');assert.equal(preferred.headers['content-encoding'],'gzip');assert.deepEqual(gunzipSync(preferred.body),original);
  const css=html.match(/href="(\/assets\/[^"\s]+\.css)"/)[1],cssRaw=await readFile(new URL(css.slice(1),root)),cssBr=await call(css,'br');assert.equal(cssBr.status,200);assert.equal(cssBr.headers['content-type'],'text/css; charset=utf-8');assert.deepEqual(brotliDecompressSync(cssBr.body),cssRaw);
  const identity=await call(asset,'br;q=0,gzip;q=0');assert.deepEqual(identity.body,original);assert.equal(identity.headers['content-encoding'],undefined);assert.equal((await call(asset,'identity;q=0,*;q=0')).status,406);
  assert.equal((await call(asset+'.br','br')).status,404);assert.equal((await call('/assets/%2e%2e%2findex.html','br')).status,404);
  const raw=await call('/','br');assert.equal(raw.headers['content-encoding'],undefined);assert.equal(raw.headers['cache-control'],'no-store');assert.match(raw.headers['x-robots-tag'],/noindex/);
 }finally{await new Promise(r=>server.close(r))}
});

test('local actual HTML adapter enforces hash-authorized script policy and private security headers',async()=>{
 const {createNodeSeoServer}=await import('../node-adapter.mjs'),{createHash}=await import('node:crypto'),{request}=await import('node:http');
 const root=new URL('../../dist/',import.meta.url),html=await readFile(new URL('index.html',root),'utf8'),theme=html.match(/<script data-kikiz-theme-bootstrap>([\s\S]*?)<\/script>/)[1],hash=createHash('sha256').update(theme).digest('base64');
 const dataOrigin=html.match(/<meta name="kikiz-data-origin" content="([^"<>]*)"/)[1];assert.ok(dataOrigin.startsWith('https://')||dataOrigin==='');
 const server=createNodeSeoServer({html,source:null,releaseEnabled:false,dist:root.pathname});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const call=path=>new Promise((resolve,reject)=>{const r=request({host:'127.0.0.1',port:server.address().port,path},res=>{let body='';res.on('data',x=>body+=x);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body}))});r.on('error',reject);r.end()});
 try{for(const path of ['/','/admin/recover']){const r=await call(path),policy=r.headers['content-security-policy'];assert.equal(r.status,200);assert.equal(r.headers['x-frame-options'],'DENY');assert.equal(r.headers['x-content-type-options'],'nosniff');assert.equal(r.headers['referrer-policy'],'no-referrer');assert.equal(r.headers['cache-control'],'no-store');assert.match(r.body,/name="referrer" content="no-referrer"/);assert.match(r.headers['permissions-policy'],/camera=\(\)/);const script=policy.split('; ').find(x=>x.startsWith('script-src '));assert.ok(script.includes("'sha256-"+hash+"'"));assert.doesNotMatch(script,/unsafe-inline|unsafe-eval|\*/);assert.match(policy,/frame-ancestors 'none'/);assert.match(policy,/frame-src 'none'/);assert.match(policy,/object-src 'none'/);if(dataOrigin)assert.ok(policy.split('; ').find(x=>x.startsWith('connect-src ')).includes(dataOrigin));}}finally{await new Promise(r=>server.close(r))}
});

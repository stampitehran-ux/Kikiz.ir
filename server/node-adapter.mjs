// Portable Node adapter for the existing Vite dist. Runs locally unless an
// owner-approved hosting configuration explicitly routes requests to it.
// No deployment or network calls on import.
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,dirname,extname,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createSeoHandler,origin} from './seo-handler.mjs';
import {createPublicSeoSource} from './public-seo-data.mjs';
import {siteSecurityHeaders} from './security-headers.mjs';
const types={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff2':'font/woff2','.woff':'font/woff','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.avif':'image/avif'};
// Negotiate only static, precompressed JS/CSS. Explicit q=0 always excludes
// an encoding, including when a wildcard is also present. Dynamic HTML remains
// uncompressed/no-store and no protected response or user data is cached.
function encodings(header){
 const q=new Map();for(const part of String(header??'').toLowerCase().split(',')){const [name,...params]=part.trim().split(';');if(!name)continue;const quality=params.find(x=>x.trim().startsWith('q='));const value=quality?Number(quality.trim().slice(2)):1;q.set(name,Number.isFinite(value)&&value>=0&&value<=1?value:0)}
 const quality=name=>q.has(name)?q.get(name):name==='identity'?(q.get('*')===0?0:1):(q.get('*')??0);
 return ['br','gzip','identity'].map(name=>({name,q:quality(name)})).filter(x=>x.q>0).sort((a,b)=>b.q-a.q).map(x=>x.name);
}
export function createNodeSeoServer({html,source,releaseEnabled=false,dist}){
 const handler=createSeoHandler({html,source,releaseEnabled}),assets=resolve(dist,'assets'),htmlHeaders=siteSecurityHeaders(html),formHeaders=siteSecurityHeaders(html,true);
 return createServer(async(req,res)=>{
  try{
   if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{'X-Robots-Tag':'noindex, nofollow'});res.end();return}
   // Do not honor arbitrary forwarded host headers. Hosting proxy must preserve
   // exact canonical Host and terminate HTTPS; local/preview host stays noindex.
   const site=req.headers.host==='kikiz.ir'?origin:'http://localhost';
   const u=new URL(req.url??'/',site);
   if(u.origin!==site){res.writeHead(400);res.end();return}
   if(u.pathname.startsWith('/assets/')){
    const name=decodeURIComponent(u.pathname.slice(8));
    // Vite emits flat hashed assets. Refuse all traversal and directory listing.
    if(!/^[A-Za-z0-9._-]+$/.test(name)||name==='.'||name==='..'){res.writeHead(404);res.end();return}
    const path=resolve(assets,name),type=types[extname(path)];if(!path.startsWith(assets+sep)||!type){res.writeHead(404);res.end();return}
    try{
     if(!(await stat(path)).isFile())throw Error('not a file');const compressible=/\.(js|css)$/.test(name),choices=compressible?encodings(req.headers['accept-encoding']):['identity'];
     let bytes,encoding;for(const choice of choices){try{bytes=await readFile(choice==='identity'?path:path+(choice==='br'?'.br':'.gz'));encoding=choice;break}catch{/* Older build may not contain the variant. */}}
     if(!bytes){res.writeHead(406,{'Vary':'Accept-Encoding','Cache-Control':'no-store'});res.end();return}
     res.writeHead(200,{...(name.startsWith('submission.worker-')?{'Content-Security-Policy':"default-src 'none'; connect-src 'none'"}:{}),'Content-Type':type,'Content-Length':String(bytes.length),'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff',...(compressible?{'Vary':'Accept-Encoding'}:{}),...(encoding==='identity'?{}:{'Content-Encoding':encoding})});
     res.end(req.method==='HEAD'?undefined:bytes)
    }catch{res.writeHead(404);res.end()}
    return
   }
   const response=await handler(new Request(u,{method:req.method}));
   const headers=Object.fromEntries(response.headers);
   if(response.headers.get('content-type')?.startsWith('text/html')){const privatePage=/^\/admin(?:\/|$)/.test(u.pathname)||response.headers.get('x-robots-tag')==='noindex, nofollow';const form=/^\/(apply|collaborate)(\/(fa|ar|en|zh))?\/?$/.test(u.pathname);Object.assign(headers,form?formHeaders:htmlHeaders,{'referrer-policy':privatePage?'no-referrer':'strict-origin-when-cross-origin'});}
   res.writeHead(response.status,headers);
   res.end(req.method==='HEAD'?undefined:Buffer.from(await response.arrayBuffer()));
  }catch{res.writeHead(503,{'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});res.end()}
 });
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const dist=resolve(dirname(fileURLToPath(import.meta.url)),'../dist');
 const html=await readFile(resolve(dist,'index.html'),'utf8');
 const releaseEnabled=process.env.KIKIZ_SEO_RELEASE_ENABLED==='true';
 const source=releaseEnabled?createPublicSeoSource({url:process.env.KIKIZ_SEO_SUPABASE_URL,key:process.env.KIKIZ_SEO_PUBLISHABLE_KEY}):null;
 const port=Number(process.env.PORT??4174),host=process.env.HOST??'127.0.0.1';
 createNodeSeoServer({html,source,releaseEnabled,dist}).listen(port,host,()=>console.log('KIKIZ SEO adapter listening; release '+(releaseEnabled?'enabled by explicit config':'disabled')));
}

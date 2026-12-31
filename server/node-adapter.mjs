// Portable Node adapter for the existing Vite dist. Runs locally unless an
// owner-approved hosting configuration explicitly routes requests to it.
// No deployment or network calls on import.
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,dirname,extname,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createSeoHandler,origin} from './seo-handler.mjs';
import {createPublicSeoSource} from './public-seo-data.mjs';
const types={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff2':'font/woff2','.woff':'font/woff','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.avif':'image/avif'};
export function createNodeSeoServer({html,source,releaseEnabled=false,dist}){
 const handler=createSeoHandler({html,source,releaseEnabled}),assets=resolve(dist,'assets');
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
    const path=resolve(assets,name);if(!path.startsWith(assets+sep)){res.writeHead(404);res.end();return}
    try{if(!(await stat(path)).isFile())throw Error('not a file');const bytes=await readFile(path);res.writeHead(200,{'Content-Type':types[extname(path)]??'application/octet-stream','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:bytes)}catch{res.writeHead(404);res.end()}
    return
   }
   const response=await handler(new Request(u,{method:req.method}));
   res.writeHead(response.status,Object.fromEntries(response.headers));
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

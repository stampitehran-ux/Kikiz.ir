// Build-time public asset compression; only immutable JS/CSS in the actual dist.
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {brotliCompressSync,gzipSync,constants} from 'node:zlib';
const dir=new URL('../dist/assets/',import.meta.url);
let files=0,raw=0,br=0,gzip=0;
for(const entry of await readdir(dir,{withFileTypes:true})){
 if(!entry.isFile()||!/^[-A-Za-z0-9._]+\.(js|css)$/.test(entry.name))continue;
 const path=new URL(entry.name,dir),data=await readFile(path);if(data.length<1024)continue;
 const b=brotliCompressSync(data,{params:{[constants.BROTLI_PARAM_QUALITY]:9}}),g=gzipSync(data,{level:9});
 if(b.length<data.length)await writeFile(new URL(entry.name+'.br',dir),b);if(g.length<data.length)await writeFile(new URL(entry.name+'.gz',dir),g);
 files++;raw+=data.length;br+=Math.min(b.length,data.length);gzip+=Math.min(g.length,data.length);
}
console.log(`Compressed ${files} public JS/CSS assets: ${raw} raw, ${br} br, ${gzip} gzip bytes`);

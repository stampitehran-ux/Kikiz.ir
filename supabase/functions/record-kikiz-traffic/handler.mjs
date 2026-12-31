// Fixed vocabulary. No raw URL, identifiers, referrer, IP or arbitrary fields.
const sections=new Set(['home','about','services','projects','project_detail','thinks','articles','news','events','team','talent','apply','collaborate']);
const actions=new Set(['view','apply_link','collaborate_link']);
const maxBytes=512;
function response(status,origin){
 const h={'Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'};
 if(origin)h['Access-Control-Allow-Origin']=origin;
 return new Response(null,{status,headers:h});
}
async function read(request){
 const len=request.headers.get('content-length');
 if(len!==null&&(!/^\d+$/.test(len)||Number(len)>maxBytes))throw Error('size');
 if(!request.body||request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')throw Error('body');
 const reader=request.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let n=0,s='';
 try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>maxBytes){await reader.cancel();throw Error('size');}s+=decoder.decode(value,{stream:true});}return JSON.parse(s+decoder.decode());}
 finally{reader.releaseLock();}
}
export function createTrafficHandler(deps){
 return async request=>{
  const origin=request.headers.get('origin');
  if(!origin||!deps.origins.includes(origin))return response(403,null);
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, apikey','Cache-Control':'no-store','Vary':'Origin'}});
  if(request.method!=='POST')return response(405,origin);
  if(!deps.enabled||!deps.version)return response(503,origin);
  if(request.headers.get('sec-gpc')==='1'||request.headers.get('dnt')==='1')return response(400,origin);
  let data;
  try{data=await read(request);}catch{return response(400,origin);}
  if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).sort().join(',')!=='action,consent,section,version'||data.consent!==true||data.version!==deps.version||!sections.has(data.section)||!actions.has(data.action))return response(400,origin);
  try{return response(await deps.record(data.section,data.action)?204:429,origin);}catch{return response(503,origin);}
 };
}
export function trafficRuntime(env,fetcher=fetch){
 let origins=[];
 try{origins=[...new Set((env.KIKIZ_TRAFFIC_ORIGINS??'').split(',').map(s=>s.trim()).filter(Boolean).map(s=>{
  const u=new URL(s);if(u.origin!==s||!(u.protocol==='https:'||(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname))))throw Error('origin');return s;
 }))];}catch{origins=[];}
 const url=(env.SUPABASE_URL??'').replace(/\/$/,''),key=env.SUPABASE_SERVICE_ROLE_KEY,version=env.KIKIZ_TRAFFIC_CONSENT_VERSION;
 const enabled=env.KIKIZ_TRAFFIC_ENABLED==='true'&&!!url&&!!key&&/^[a-zA-Z0-9._-]{1,60}$/.test(version??'')&&origins.length>0;
 return {enabled,origins,version,record:async(section,action)=>{
  const result=await fetcher(url+'/rest/v1/rpc/record_kikiz_traffic',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({p_section:section,p_action:action}),signal:AbortSignal.timeout(6000)});
  if(!result.ok)throw Error('unavailable');const accepted=await result.json();if(typeof accepted!=='boolean')throw Error('invalid response');return accepted;
 }};
}

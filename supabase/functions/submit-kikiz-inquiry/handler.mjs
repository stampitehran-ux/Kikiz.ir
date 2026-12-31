// Pure Web API handler: usable by Deno Edge Runtime or local Node HTTP tests.
// Never log a request body, contact identifier, CAPTCHA response or secret.
const MAX_BODY_BYTES=16*1024;
const LOCALES=new Set(['fa','en','ar','zh']);
const DISCIPLINES=new Set(['culinary','service','bar','operations','creative','support']);
const COMMON=['kind','locale','full_name','email','phone','city','message','privacy_version','consent','website','captcha_token'];
const KIND_FIELDS={collaboration:['business_name'],recruitment:['discipline','experience_years']};
const DIGITS='۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩';
class InputError extends Error{constructor(code,status=400){super(code);this.code=code;this.status=status;}}
const validString=(v,min,max)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max&&!/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(v);
function optional(v,max){if(v===undefined||v===null||v==='')return '';if(!validString(v,0,max))throw new InputError('invalid_fields');return v.trim().normalize('NFC');}
function normalizePhone(v){return v.replace(/[۰-۹٠-٩]/g,x=>String(DIGITS.indexOf(x)%10)).replace(/[\s()-]/g,'');}
export function normalizeSubmission(value,privacyVersion){
 if(!value||typeof value!=='object'||Array.isArray(value)||!Object.hasOwn(KIND_FIELDS,value.kind)||!LOCALES.has(value.locale))throw new InputError('invalid_fields');
 const allowed=new Set([...COMMON,...KIND_FIELDS[value.kind]]);
 if(Object.keys(value).some(k=>!allowed.has(k)))throw new InputError('invalid_fields');
 if(value.website!==undefined&&value.website!=='')throw new InputError('invalid_fields');
 if(value.consent!==true||value.privacy_version!==privacyVersion)throw new InputError('consent_required');
 if(!validString(value.full_name,2,120))throw new InputError('invalid_fields');
 const email=optional(value.email,254).toLowerCase();
 const phone=normalizePhone(optional(value.phone,60));
 if((!email&&!phone)||(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))||(phone&&!/^\+?[0-9]{7,15}$/.test(phone)))throw new InputError('invalid_contact');
 const message=optional(value.message,2000);
 if(!validString(value.captcha_token,1,2048))throw new InputError('captcha_required');
 const row={kind:value.kind,locale:value.locale,full_name:value.full_name.trim().normalize('NFC'),email:email||null,phone:phone||null,city:optional(value.city,120),message,privacy_version:privacyVersion};
 if(value.kind==='collaboration'){
  if(message.length<15)throw new InputError('invalid_fields');
  row.business_name=optional(value.business_name,160)||null;
 }else{
  if(!DISCIPLINES.has(value.discipline))throw new InputError('invalid_fields');
  const years=value.experience_years;
  if(years!==undefined&&years!==null&&(!Number.isInteger(years)||years<0||years>50))throw new InputError('invalid_fields');
  row.discipline=value.discipline;row.experience_years=years??null;
 }
 return {row,token:value.captcha_token.trim(),action:'kikiz_'+value.kind};
}
async function boundedJSON(request){
 const len=request.headers.get('content-length');
 if(len!==null&&(!/^\d+$/.test(len)||Number(len)>MAX_BODY_BYTES))throw new InputError('too_large',413);
 if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')throw new InputError('invalid_content_type',415);
 if(!request.body)throw new InputError('invalid_json');
 const reader=request.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let total=0,text='';
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_BODY_BYTES){await reader.cancel();throw new InputError('too_large',413)}text+=decoder.decode(value,{stream:true});}
  return JSON.parse(text+decoder.decode());
 }catch(e){if(e instanceof InputError)throw e;throw new InputError('invalid_json');}
 finally{reader.releaseLock();}
}
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
export async function makeRateKey(secret,contact){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return hex(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(contact)));
}
function json(body,status,origin){
 const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Vary':'Origin'};
 if(origin)headers['Access-Control-Allow-Origin']=origin;
 return new Response(JSON.stringify(body),{status,headers});
}
/**
 * Dependencies:
 * enabled, origins, privacyVersion, hmacSecret; reserve(scope,key),
 * verifyCaptcha(token,action,hostname) -> boolean, insert(row) -> void.
 * Do not interpret injected mock outcomes as real provider or hosted writes.
 */
export function createSubmissionHandler(deps){
 return async request=>{
  const origin=request.headers.get('origin'),allowed=!!origin&&deps.origins.includes(origin);
  if(!allowed)return json({ok:false,code:'origin_denied'},403,null);
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, apikey','Access-Control-Max-Age':'600','Vary':'Origin','Cache-Control':'no-store'}});
  if(request.method!=='POST')return json({ok:false,code:'method_not_allowed'},405,origin);
  if(!deps.enabled||!deps.privacyVersion||typeof deps.hmacSecret!=='string'||deps.hmacSecret.length<32)return json({ok:false,code:'unavailable'},503,origin);
  let normalized;
  try{normalized=normalizeSubmission(await boundedJSON(request),deps.privacyVersion);}
  catch(e){return json({ok:false,code:e instanceof InputError?e.code:'invalid_fields'},e instanceof InputError?e.status:400,origin);}
  try{
   if(!await deps.reserve('attempt','global'))return json({ok:false,code:'rate_limited'},429,origin);
   // Siteverify must succeed, and match the actual allowed origin hostname and action.
   if(!await deps.verifyCaptcha(normalized.token,normalized.action,new URL(origin).hostname))return json({ok:false,code:'captcha_invalid'},400,origin);
   const contacts=[normalized.row.email&&'email:'+normalized.row.email,normalized.row.phone&&'phone:'+normalized.row.phone].filter(Boolean);
   for(const contact of contacts){
    const key=await makeRateKey(deps.hmacSecret,contact);
    if(!await deps.reserve('contact',key))return json({ok:false,code:'rate_limited'},429,origin);
   }
   if(!await deps.reserve('accepted','global'))return json({ok:false,code:'rate_limited'},429,origin);
   await deps.insert(normalized.row);
   return json({ok:true},201,origin);
  }catch{return json({ok:false,code:'unavailable'},503,origin);}
 };
}
function parseOrigins(value){
 try{return [...new Set((value??'').split(',').map(s=>s.trim()).filter(Boolean).map(s=>{
  const url=new URL(s);if((url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)))||s!==url.origin)throw Error('invalid origin');return url.origin;
 }))]}catch{return [];}
}
// Actual runtime adapter uses the provider HTTPS APIs. It never uses a browser
// service key, accepts a signed-in account on behalf of the applicant, or
// lets the browser control server-owned columns.
export function runtimeDependencies(env,fetcher=fetch){
 const origins=parseOrigins(env.KIKIZ_ALLOWED_ORIGINS);
 const privacyVersion=env.KIKIZ_PRIVACY_VERSION??'';
 const url=(env.SUPABASE_URL??'').replace(/\/$/,'');
 const serviceKey=env.SUPABASE_SERVICE_ROLE_KEY??'';
 const captchaSecret=env.KIKIZ_TURNSTILE_SECRET??'';
 const hmacSecret=env.KIKIZ_RATE_HMAC_SECRET??'';
 const enabled=env.KIKIZ_SUBMISSIONS_ENABLED==='true'&&origins.length>0&&/^https:\/\//.test(url)&&serviceKey.length>0&&captchaSecret.length>0&&hmacSecret.length>=32&&/^[a-zA-Z0-9._-]{1,60}$/.test(privacyVersion);
 const serviceHeaders={'apikey':serviceKey,'Authorization':'Bearer '+serviceKey,'Content-Type':'application/json'};
 return {enabled,origins,privacyVersion,hmacSecret,
  async reserve(scope,key){
   const response=await fetcher(url+'/rest/v1/rpc/reserve_kikiz_form_slot',{method:'POST',headers:serviceHeaders,body:JSON.stringify({p_scope:scope,p_key:key}),signal:AbortSignal.timeout(6000)});
   if(!response.ok)throw Error('rate unavailable');
   return (await response.json())===true;
  },
  async verifyCaptcha(token,action,hostname){
   const response=await fetcher('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret:captchaSecret,response:token}),signal:AbortSignal.timeout(6000)});
   if(!response.ok)throw Error('captcha unavailable');
   const result=await response.json();
   if(result?.['error-codes']?.includes('internal-error')||result?.['error-codes']?.includes('invalid-input-secret'))throw Error('captcha unavailable');
   return result?.success===true&&result.action===action&&result.hostname===hostname;
  },
  async insert(row){
   const response=await fetcher(url+'/rest/v1/kikiz_submissions',{method:'POST',headers:{...serviceHeaders,Prefer:'return=minimal'},body:JSON.stringify(row),signal:AbortSignal.timeout(6000)});
   if(!response.ok)throw Error('insert unavailable');
  }
 };
}

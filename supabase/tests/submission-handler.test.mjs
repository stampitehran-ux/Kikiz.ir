import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSubmissionHandler,normalizeSubmission,runtimeDependencies,makeRateKey} from '../functions/submit-kikiz-inquiry/handler.mjs';
const origin='https://qa.example.test';
const hmacSecret='test-only-'.repeat(5);
const privacyVersion='qa-not-production';
const base={kind:'collaboration',locale:'fa',full_name:' QA User ',email:' QA@EXAMPLE.TEST ',phone:'۰۹۱۲ ۳۴۵ ۶۷۸۹',city:'QA',business_name:'QA venture',message:'A synthetic project inquiry for isolated testing only.',privacy_version:privacyVersion,consent:true,website:'',captcha_token:'qa-token'};
const recruit={kind:'recruitment',locale:'en',full_name:'QA applicant',phone:'+12025550123',discipline:'bar',experience_years:3,message:'',privacy_version:privacyVersion,consent:true,captcha_token:'qa-token'};
function req(body=base,headers={},method='POST',requestOrigin=origin){
 return new Request(origin+'/submit',{method,headers:{Origin:requestOrigin,'Content-Type':'application/json',...headers},...(method==='POST'?{body:typeof body==='string'?body:JSON.stringify(body)}:{})});
}
function fixture(overrides={}){
 const writes=[],calls=[];
 const deps={enabled:true,origins:[origin],privacyVersion,hmacSecret,
  async reserve(scope,key){calls.push(['reserve',scope,key]);return true},
  async verifyCaptcha(token,action,host){calls.push(['captcha',token,action,host]);return true},
  async insert(row){calls.push(['insert']);writes.push(row)},...overrides};
 return {handler:createSubmissionHandler(deps),calls,writes,deps};
}
test('not configured is fail-closed, CORS origin exact and preflight explicit',async()=>{
 const {handler,calls}=fixture({enabled:false});
 assert.equal((await handler(req())).status,503);
 assert.equal((await handler(req(base,{},'POST','https://evil.example.test'))).status,403);
 assert.equal((await handler(req(base,{},'GET'))).status,405);
 const preflight=await handler(req(base,{},'OPTIONS'));assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),origin);
 assert.equal(calls.length,0);
 assert.equal(runtimeDependencies({}).enabled,false);
});
test('collaboration handler normalizes Persian digit contact and never persists CAPTCHA or consent honeypot',async()=>{
 const {handler,calls,writes}=fixture();
 const r=await handler(req());assert.equal(r.status,201);assert.deepEqual(await r.json(),{ok:true});
 assert.equal(r.headers.get('cache-control'),'no-store');
 assert.equal(writes.length,1);const row=writes[0];
 assert.equal(row.email,'qa@example.test');assert.equal(row.phone,'09123456789');assert.equal(row.full_name,'QA User');
 for(const k of ['captcha_token','token','website','consent','status','created_at','id','actor_id'])assert.equal(Object.hasOwn(row,k),false);
 assert.deepEqual(calls[0],['reserve','attempt','global']);
 assert.deepEqual(calls[1],['captcha','qa-token','kikiz_collaboration','qa.example.test']);
 assert.equal(calls[2][1],'contact');assert.equal(calls[2][2],await makeRateKey(hmacSecret,'email:qa@example.test'));assert.match(calls[2][2],/^[0-9a-f]{64}$/);
 assert.equal(calls[3][2],await makeRateKey(hmacSecret,'phone:09123456789'));
 assert.deepEqual(calls[4],['reserve','accepted','global']);
});
test('recruitment uses separate kind fields, role and consent version; no public job listings or uploads',async()=>{
 const {handler,writes}=fixture();
 assert.equal((await handler(req(recruit))).status,201);
 assert.equal(writes[0].kind,'recruitment');assert.equal(writes[0].discipline,'bar');assert.equal(writes[0].experience_years,3);
 assert.equal(Object.hasOwn(writes[0],'business_name'),false);
});
test('malformed, spoofed, oversized and excessive PII fields rejected before network',async()=>{
 const {handler,calls}=fixture();
 for(const body of [
 {...base,consent:false},{...base,privacy_version:'old'},{...base,website:'bot'},
 {...base,email:'invalid',phone:''},{...base,email:'',phone:''},{...base,phone:'123'},
 {...base,full_name:' '},{...base,message:'short'},{...base,captcha_token:''},
 {...base,status:'published'},{...base,attachment:'private-file'},{...base,national_id:'secret'},
 {...recruit,discipline:'unknown'},{...recruit,experience_years:51},{...recruit,business_name:'not allowed'},
 {...recruit,experience_years:'3'},null,[],JSON.stringify(base)+'invalid'
 ]){const r=await handler(req(body));assert.equal(r.status,400,typeof body==='string'?body.slice(0,20):JSON.stringify(body));}
 assert.equal((await handler(req(base,{'Content-Type':'text/plain'}))).status,415);
 assert.equal((await handler(req('x'.repeat(18000)))).status,413);
 assert.equal(calls.length,0);
});
test('attempt, contact and global quotas deny before insertion, invalid CAPTCHA denies',async()=>{
 for(const denied of ['attempt','contact','accepted']){
  const {handler,writes}=fixture({reserve:async scope=>scope!==denied});
  assert.equal((await handler(req())).status,429);assert.equal(writes.length,0);
 }
 const {handler,writes}=fixture({verifyCaptcha:async()=>false});assert.equal((await handler(req())).status,400);assert.equal(writes.length,0);
});
test('provider and DB failures never claim success or disclose backend errors',async()=>{
 for(const field of ['reserve','verifyCaptcha','insert']){
  const {handler}=fixture({[field]:async()=>{throw Error('private provider details')}});
  const r=await handler(req());assert.equal(r.status,503);assert.deepEqual(await r.json(),{ok:false,code:'unavailable'});
 }
});
test('real HTTP adapter enforces provider hostname/action and sends privileged credential only to own DB',async()=>{
 const env={KIKIZ_SUBMISSIONS_ENABLED:'true',KIKIZ_ALLOWED_ORIGINS:origin,KIKIZ_PRIVACY_VERSION:privacyVersion,KIKIZ_RATE_HMAC_SECRET:hmacSecret,KIKIZ_TURNSTILE_SECRET:'qa-secret',SUPABASE_URL:'https://db.example.test',SUPABASE_SERVICE_ROLE_KEY:'qa-service-role'};
 const callLog=[];
 let answer={success:true,hostname:'mismatch.example.test',action:'kikiz_collaboration'};
 const fetcher=async(url,init)=>{
  const raw=JSON.parse(init.body);callLog.push({url,headers:init.headers,raw});
  if(url.includes('siteverify'))return Response.json(answer);
  if(url.includes('/rpc/'))return Response.json(true);
  return new Response(null,{status:201});
 };
 const handler=createSubmissionHandler(runtimeDependencies(env,fetcher));
 assert.equal((await handler(req())).status,400);
 answer={success:true,hostname:'qa.example.test',action:'wrong-action'};
 assert.equal((await handler(req())).status,400);
 assert.ok(!callLog.some(c=>c.url.endsWith('/kikiz_submissions')));
 answer={success:true,hostname:'qa.example.test',action:'kikiz_collaboration'};
 assert.equal((await handler(req())).status,201);
 for(const call of callLog){
  if(call.url.includes('siteverify')){
   assert.equal(call.headers.Authorization,undefined);assert.equal(call.raw.secret,'qa-secret');assert.equal(call.raw.response,'qa-token');assert.equal(call.raw.email,undefined);
  }else{
   assert.equal(call.headers.Authorization,'Bearer qa-service-role');assert.equal(call.raw.captcha_token,undefined);assert.equal(call.raw.secret,undefined);
  }
 }
 assert.equal(runtimeDependencies({...env,KIKIZ_ALLOWED_ORIGINS:'*'},fetcher).enabled,false);
 assert.equal(runtimeDependencies({...env,KIKIZ_ALLOWED_ORIGINS:'http://qa.example.test'},fetcher).enabled,false);
 assert.equal(runtimeDependencies({...env,KIKIZ_SUBMISSIONS_ENABLED:'false'},fetcher).enabled,false);
});

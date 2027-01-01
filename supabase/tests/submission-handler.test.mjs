import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSubmissionHandler,runtimeDependencies,makeRateKey} from '../functions/submit-kikiz-inquiry/handler.mjs';
import {solveProof} from '../functions/submit-kikiz-inquiry/proof-contract.mjs';
const proofSecret=crypto.randomUUID();
const origin='https://qa.example.test';
const hmacSecret='test-only-'.repeat(5);
const privacyVersion='qa-not-production';
const base={kind:'collaboration',locale:'fa',full_name:' QA User ',email:' QA@EXAMPLE.TEST ',phone:'۰۹۱۲ ۳۴۵ ۶۷۸۹',city:'QA',business_name:'QA venture',message:'A synthetic project inquiry for isolated testing only.',privacy_version:privacyVersion,consent:true,website:'',captcha_token:'qa-token'};
const recruit={kind:'recruitment',locale:'en',full_name:'QA applicant',phone:'+12025550123',discipline:'bar',experience_years:3,message:'',privacy_version:privacyVersion,consent:true,website:'',captcha_token:'qa-token'};
function req(body=base,headers={},method='POST',requestOrigin=origin){
 return new Request(origin+'/submit',{method,headers:{Origin:requestOrigin,'Content-Type':'application/json',...headers},...(method==='POST'?{body:typeof body==='string'?body:JSON.stringify(body)}:{})});
}

const issue={op:'challenge',kind:base.kind,privacy_version:privacyVersion,website:'',consent:true};
const context={origin,kind:base.kind,policy:privacyVersion};
function fixture(overrides={}){
 const writes=[],calls=[];
 const deps={enabled:true,origins:[origin],privacyVersion,hmacSecret,proofSecret,
  async reserve(scope){calls.push(scope);return true},
  async submit(row,proof,keys){writes.push({row,proof,keys});return 'accepted'},...overrides};
 return {handler:createSubmissionHandler(deps),calls,writes};
}
async function solve(handler,body=base){
 const response=await handler(req({...issue,kind:body.kind}));
 assert.equal(response.status,200);
 assert.equal(response.headers.get('cache-control'),'no-store');
 assert.equal(response.headers.get('x-robots-tag'),'noindex, nofollow');
 const {challenge}=await response.json();
 assert.deepEqual(challenge.parameters.data,{...context,kind:body.kind});
 const token=await solveProof(challenge,{...context,kind:body.kind});assert.ok(token);
 return {...body,captcha_token:token};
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

test('issuance needs consent, exact policy, empty honeypot and no contact details',async()=>{
 const {handler,calls}=fixture();
 for(const value of [{consent:false},{consent:'yes'},{privacy_version:'old'},{website:'spam'},{kind:['collaboration']},{email:base.email},{kind:'other'},{website:null}]){
  assert.equal((await handler(req({...issue,...value}))).status,400);
 }
 assert.deepEqual(calls,[]);
 assert.equal((await fixture({reserve:async()=>false}).handler(req(issue))).status,429);
 assert.equal((await fixture({reserve:async()=>{throw Error('unavailable')}}).handler(req(issue))).status,503);
});
test('signed collaboration proof, normalized Persian phone and pseudonymous quotas exclude CAPTCHA timing and form metadata',async()=>{
 const {handler,calls,writes}=fixture();
 const body=await solve(handler);
 assert.deepEqual(Object.keys(JSON.parse(body.captcha_token).solution).sort(),['counter','derivedKey']);
 const response=await handler(req(body));assert.equal(response.status,201);assert.deepEqual(await response.json(),{ok:true});
 assert.deepEqual(calls,['issue','attempt']);assert.equal(writes.length,1);
 const {row,proof,keys}=writes[0];
 assert.equal(row.email,'qa@example.test');assert.equal(row.phone,'09123456789');assert.equal(row.full_name,'QA User');
 for(const k of ['captcha_token','token','website','consent','status','created_at','id','actor_id'])assert.equal(Object.hasOwn(row,k),false);
 assert.match(proof.nonce,/^[a-f0-9]{32}$/);
 assert.deepEqual(keys,[await makeRateKey(hmacSecret,'email:qa@example.test'),await makeRateKey(hmacSecret,'phone:09123456789')]);
});
test('a real recruitment proof is bound to its exact action, origin and privacy version',async()=>{
 const {handler,writes}=fixture({origins:[origin,'https://other.example.test']});
 const body=await solve(handler,recruit);
 assert.equal((await handler(req({...base,captcha_token:body.captcha_token}))).status,400);
 assert.equal((await handler(req(body,{},'POST','https://other.example.test'))).status,400);
 assert.equal((await fixture({privacyVersion:'new'}).handler(req({...body,privacy_version:'new'}))).status,400);
 assert.equal((await handler(req(body))).status,201);
 assert.equal(writes.length,1);assert.equal(writes[0].row.experience_years,3);
 assert.equal(Object.hasOwn(writes[0].row,'business_name'),false);
});
test('malformed, spoofed, oversized and excessive PII fields rejected before network',async()=>{
 const {handler,calls}=fixture();
 for(const body of [
 {...base,consent:false},{...base,privacy_version:'old'},{...base,website:'bot'},{...base,website:undefined},
 {...base,email:'invalid',phone:''},{...base,email:'',phone:''},{...base,phone:'123'},
 {...base,full_name:' '},{...base,message:'short'},{...base,captcha_token:''},
 {...base,status:'published'},{...base,attachment:'private-file'},{...base,national_id:'secret'},
 {...recruit,discipline:'unknown'},{...recruit,experience_years:51},{...recruit,business_name:'not allowed'},
 {...recruit,experience_years:'3'},null,[],JSON.stringify(base)+'invalid'
 ]){const r=await handler(req(body));assert.equal(r.status,400,'invalid payload');}
 assert.equal((await handler(req(base,{'Content-Type':'text/plain'}))).status,415);
 assert.equal((await handler(req('x'.repeat(18000)))).status,413);
 assert.equal(calls.length,0);
});

test('forged, excessive work and nonsensical solutions fail before storage',async()=>{
 const {handler,writes}=fixture();
 const {challenge,solution}=JSON.parse((await solve(handler)).captcha_token);
 const huge={...challenge,parameters:{...challenge.parameters,cost:999999999}};
 assert.equal(await solveProof(huge,context),null);
 for(const token of ['null','{}','bad',JSON.stringify({challenge:huge,solution}),
  JSON.stringify({challenge:{...challenge,signature:'0'.repeat(64)},solution}),
  JSON.stringify({challenge:{...challenge,parameters:{...challenge.parameters,expiresAt:challenge.parameters.expiresAt-1}},solution}),
  JSON.stringify({challenge,solution:{...solution,counter:512}}),
  JSON.stringify({challenge,solution:{...solution,counter:0}}),
  JSON.stringify({challenge,solution:{...solution,derivedKey:'f'.repeat(64)}})]){
   assert.equal((await handler(req({...base,captcha_token:token}))).status,400);
 }
 assert.equal(writes.length,0);
});
test('attempt, replay, quotas, malformed DB responses and outages never claim success',async()=>{
 const body=await solve(fixture().handler);
 for(const [overrides,status] of [
  [{reserve:async()=>false},429],[{submit:async()=>'captcha_invalid'},400],
  [{submit:async()=>'rate_limited'},429],[{submit:async()=>true},503],
  [{submit:async()=>{throw Error('private backend details')}},503],
  [{reserve:async()=>{throw Error('private backend details')}},503]
 ]){
  const {handler,writes}=fixture(overrides);
  const response=await handler(req(body));
  assert.equal(response.status,status);assert.equal(writes.length,0);
  if(status===503)assert.deepEqual(await response.json(),{ok:false,code:'unavailable'});
 }
});
test('no credentials outside exact RPCs, redirects or partial configuration',async()=>{
 const env={KIKIZ_SUBMISSIONS_ENABLED:'true',KIKIZ_ALLOWED_ORIGINS:origin,KIKIZ_PRIVACY_VERSION:privacyVersion,KIKIZ_RATE_HMAC_SECRET:hmacSecret,KIKIZ_ALTCHA_HMAC_SECRET:proofSecret,SUPABASE_URL:'https://db.example.test',SUPABASE_SERVICE_ROLE_KEY:'qa-service-role'};
 const calls=[];
 const fetcher=async(url,init)=>{
  assert.equal(init.redirect,'error');assert.equal(init.headers.Authorization,'Bearer qa-service-role');
  assert.ok(!init.body.includes('captcha_token')&&!init.body.includes('derivedKey'));
  calls.push(url);
  return Response.json(url.endsWith('submit_kikiz_altcha')?'accepted':true);
 };
 const handler=createSubmissionHandler(runtimeDependencies(env,fetcher));
 assert.equal((await handler(req(await solve(handler)))).status,201);
 assert.deepEqual(calls,['reserve_kikiz_altcha','reserve_kikiz_form_slot','submit_kikiz_altcha'].map(s=>env.SUPABASE_URL+'/rest/v1/rpc/'+s));
 for(const config of [{KIKIZ_ALLOWED_ORIGINS:'*'},{KIKIZ_ALLOWED_ORIGINS:'http://qa.example.test'},{KIKIZ_SUBMISSIONS_ENABLED:'false'},
  {KIKIZ_ALTCHA_HMAC_SECRET:''},{KIKIZ_ALTCHA_HMAC_SECRET:'x'},{KIKIZ_ALTCHA_HMAC_SECRET:hmacSecret},
  {SUPABASE_URL:'https://db.example.test/redirect'},{KIKIZ_PRIVACY_VERSION:''},{SUPABASE_SERVICE_ROLE_KEY:''}]){
   assert.equal(runtimeDependencies({...env,...config},fetcher).enabled,false);
 }
});

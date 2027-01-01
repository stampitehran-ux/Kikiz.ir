// Disposable CI only. Real loopback Deno HTTP and PostgreSQL. The psql
// transport replaces PostgREST, never ALTCHA, the quota or the database.
import assert from 'node:assert/strict';
import {createChallenge} from 'altcha-lib';
import {deriveKey} from 'altcha-lib/algorithms/web/pbkdf2';
import {createSubmissionHandler,runtimeDependencies} from '../functions/submit-kikiz-inquiry/handler.mjs';
import {solveProof,WORK} from '../functions/submit-kikiz-inquiry/proof-contract.mjs';
if(Deno.env.get('PGDATABASE')!=='kikiz_test'||!['localhost','127.0.0.1'].includes(Deno.env.get('PGHOST')))throw Error('refuse non-disposable database');
const origin='https://qa.example.test',policy='ci-'+crypto.randomUUID();
const env={KIKIZ_SUBMISSIONS_ENABLED:'true',KIKIZ_ALLOWED_ORIGINS:origin,KIKIZ_PRIVACY_VERSION:policy,
 KIKIZ_RATE_HMAC_SECRET:crypto.randomUUID(),KIKIZ_ALTCHA_HMAC_SECRET:crypto.randomUUID(),
 SUPABASE_URL:'https://db.example.test',SUPABASE_SERVICE_ROLE_KEY:crypto.randomUUID()};
const body={kind:'collaboration',locale:'fa',full_name:'CI synthetic',email:'qa-'+crypto.randomUUID()+'@example.test',
 city:'QA',message:'Only a disposable integration fixture.',privacy_version:policy,website:'',consent:true};
const issue={op:'challenge',kind:body.kind,privacy_version:policy,consent:true,website:''};
const context={origin,kind:body.kind,policy};
async function sql(statement,vars={}){
 const args=['-X','-v','ON_ERROR_STOP=1','-Atq'];
 for(const [name,value] of Object.entries(vars))args.push('-v',name+'='+String(value));
 const child=new Deno.Command('psql',{args,stdin:'piped',stdout:'piped',stderr:'piped'}).spawn();
 const writer=child.stdin.getWriter();
 await writer.write(new TextEncoder().encode(statement));await writer.close();
 const {success,stdout}=await child.output();
 if(!success)throw Error('disposable SQL failed');
 return new TextDecoder().decode(stdout).trim().split('\n').at(-1);
}
const rpc=async (url,init)=>{
 assert.equal(init.headers.Authorization,'Bearer '+env.SUPABASE_SERVICE_ROLE_KEY);
 const payload=JSON.parse(init.body),path=env.SUPABASE_URL+'/rest/v1/rpc/',role='SET ROLE service_role; ';
 if(url===path+'reserve_kikiz_altcha')return Response.json(await sql(role+'select public.reserve_kikiz_altcha();')==='t');
 if(url===path+'reserve_kikiz_form_slot')return Response.json(await sql(role+"select public.reserve_kikiz_form_slot(:'p_scope',:'p_key');",payload)==='t');
 assert.equal(url,path+'submit_kikiz_altcha');
 return Response.json(await sql(role+"select public.submit_kikiz_altcha(:'nonce',:'expires_at'::bigint,array(select jsonb_array_elements_text(:'contacts'::jsonb)),:'row'::jsonb);",
  {nonce:payload.p_nonce,expires_at:payload.p_expires_at,contacts:JSON.stringify(payload.p_contact_keys),row:JSON.stringify(payload.p_submission)}));
};
const handler=createSubmissionHandler(runtimeDependencies(env,rpc));
const server=Deno.serve({hostname:'127.0.0.1',port:0,onListen(){}},handler);
const endpoint='http://127.0.0.1:'+server.addr.port+'/functions/v1/submit-kikiz-inquiry';
async function post(data){
 const r=await fetch(endpoint,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(data)});
 return {status:r.status,body:await r.json()};
}
async function getToken(){
 const issued=await post(issue);assert.equal(issued.status,200);
 const token=await solveProof(issued.body.challenge,context);assert.ok(token);
 return token;
}
const count=role=>sql(role+" select count(*) from public.kikiz_submissions where privacy_version=:'policy' and status='new';",{policy});
try{
 assert.equal((await post({...issue,consent:false})).status,400);
 const token=await getToken();
 const tampered=JSON.parse(token);
 tampered.challenge.signature='0'.repeat(64);
 const expired=await createChallenge({...WORK,counter:1,data:context,deriveKey,hmacSignatureSecret:env.KIKIZ_ALTCHA_HMAC_SECRET,expiresAt:Math.floor(Date.now()/1000)-1});
 const expiredToken=await solveProof(JSON.parse(JSON.stringify(expired)),context);assert.ok(expiredToken);
 for(const invalid of [JSON.stringify(tampered),expiredToken,'invalid']){
  assert.equal((await post({...body,captcha_token:invalid})).status,400);
 }
 assert.equal((await post({...body,captcha_token:token,website:'bot'})).status,400);
 assert.equal(await count(''),'0');
 const send=()=>post({...body,captcha_token:token});
 const race=await Promise.all(Array.from({length:8},send));
 assert.equal(race.filter(r=>r.status===201&&r.body.ok===true).length,1);
 assert.equal(race.filter(r=>r.status===400&&r.body.code==='captcha_invalid').length,7);
 assert.equal((await send()).status,400);
 assert.equal(await count(''),'1');
 assert.equal(await count('SET ROLE authenticated;'),'0');
 assert.equal(await count(`SET ROLE authenticated; SELECT set_config('request.jwt.claims','{"app_metadata":{"role":"kikiz_admin"}}',false);`),'1');
 for(const status of [201,201,429])assert.equal((await post({...body,captcha_token:await getToken()})).status,status);
 assert.equal(await count(''),'3');
 console.log('PASS Deno HTTP + ALTCHA + PostgreSQL. Forgery, expiry, honeypot, consent, 1/8 race, replay, roles and contact cap. psql substitutes for PostgREST.');
}finally{
 await server.shutdown();
 await sql("DELETE FROM public.kikiz_submissions WHERE privacy_version=:'policy';",{policy});
}

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTrafficHandler,trafficRuntime} from '../functions/record-kikiz-traffic/handler.mjs';
const origin='https://qa.example.test',version='test-policy';
const body={section:'home',action:'view',consent:true,version};
const req=(data=body,headers={},method='POST')=>new Request('https://edge.example.test',{method,headers:{origin,'content-type':'application/json',...headers},...(method==='POST'?{body:JSON.stringify(data)}:{})});
test('disabled and origin-denied never call database',async()=>{
 let calls=0;const h=createTrafficHandler({enabled:false,origins:[origin],version,record:async()=>{calls++;return true}});
 assert.equal((await h(req())).status,503);assert.equal((await h(req(body,{origin:'https://bad.example.test'}))).status,403);assert.equal((await h(req(body,{},'OPTIONS'))).status,204);assert.equal(calls,0);
});
test('rejects PII, unknown action, consent, privacy signals and oversized input',async()=>{
 let calls=0;const h=createTrafficHandler({enabled:true,origins:[origin],version,record:async()=>{calls++;return true}});
 for(const b of [{...body,url:'https://site.test/a?q=private'},{...body,section:'admin'},{...body,action:'other'},{...body,consent:false},{...body,version:'other'},{...body,section:'x'.repeat(600)}])assert.equal((await h(req(b))).status,400);
 for(const headers of [{dnt:'1'},{'sec-gpc':'1'}])assert.equal((await h(req(body,headers))).status,400);
 assert.equal(calls,0);
});
test('valid event sends taxonomy only, rate cap and outage fail closed',async()=>{
 let args=[];const h=createTrafficHandler({enabled:true,origins:[origin],version,record:async(...a)=>{args.push(a);if(args.length===3)throw Error('db');return args.length===1;}});
 assert.equal((await h(req())).status,204);assert.equal((await h(req())).status,429);assert.equal((await h(req())).status,503);
 assert.deepEqual(args,[['home','view'],['home','view'],['home','view']]);
});
test('runtime calls service-only RPC, no raw request fields or public key',async()=>{
 const deps=trafficRuntime({KIKIZ_TRAFFIC_ENABLED:'true',KIKIZ_TRAFFIC_ORIGINS:origin,KIKIZ_TRAFFIC_CONSENT_VERSION:version,SUPABASE_URL:'https://db.example.test',SUPABASE_SERVICE_ROLE_KEY:'qa-only'},async(url,init)=>{
  assert.equal(url,'https://db.example.test/rest/v1/rpc/record_kikiz_traffic');assert.equal(init.headers.Authorization,'Bearer qa-only');assert.deepEqual(JSON.parse(init.body),{p_section:'home',p_action:'view'});return new Response('true');
 });
 assert.equal((await createTrafficHandler(deps)(req())).status,204);
 assert.equal(trafficRuntime({KIKIZ_TRAFFIC_ENABLED:'true'}).enabled,false);
});

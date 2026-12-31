// CI-only integration with disposable local PostgreSQL. CAPTCHA provider is
// deliberately stubbed; database role, limiter, constraints and write are real.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createSubmissionHandler} from '../functions/submit-kikiz-inquiry/handler.mjs';
if(process.env.PGDATABASE!=='kikiz_test'||!['localhost','127.0.0.1'].includes(process.env.PGHOST))throw Error('refuse non-disposable database');
function sql(statement,vars={}){
 const args=['-v','ON_ERROR_STOP=1','-Atq'];
 for(const [name,value] of Object.entries(vars))args.push('-v',name+'='+String(value??''));
 return execFileSync('psql',args,{input:statement,encoding:'utf8'}).trim();
}
const origin='https://qa.example.test';
const handler=createSubmissionHandler({
 enabled:true,origins:[origin],privacyVersion:'ci-isolated',hmacSecret:'synthetic-local-only-secret-'.repeat(2),
 async reserve(scope,key){return sql("SET ROLE service_role; SELECT public.reserve_kikiz_form_slot(:'scope',:'key');",{scope,key})==='t'},
 async verifyCaptcha(token,action,hostname){return token==='synthetic-ci-token'&&action==='kikiz_collaboration'&&hostname==='qa.example.test'},
 async insert(row){
  sql("SET ROLE service_role; INSERT INTO public.kikiz_submissions(kind,locale,full_name,email,phone,city,business_name,message,privacy_version) VALUES (:'kind',:'locale',:'full_name',nullif(:'email',''),nullif(:'phone',''),:'city',nullif(:'business_name',''),:'message',:'privacy_version');",row);
 }
});
try{
 const body={kind:'collaboration',locale:'fa',full_name:'CI synthetic',email:'qa-integration@example.test',city:'QA',message:'Only a disposable integration fixture.',privacy_version:'ci-isolated',consent:true,captcha_token:'synthetic-ci-token'};
 const response=await handler(new Request(origin+'/submit',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)}));
 assert.equal(response.status,201);assert.deepEqual(await response.json(),{ok:true});
 const visible=sql("SET ROLE authenticated; SELECT set_config('request.jwt.claims','{\"app_metadata\":{\"role\":\"kikiz_admin\"}}',false); SELECT count(*) FROM public.kikiz_submissions WHERE privacy_version='ci-isolated' AND status='new';");
 assert.equal(visible.split('\n').at(-1),'1');
 const rejected=await handler(new Request(origin+'/submit',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({...body,captcha_token:'invalid'})}));
 assert.equal(rejected.status,400);
 assert.equal(sql("SELECT count(*) FROM public.kikiz_submissions WHERE privacy_version='ci-isolated';"),'1');
 console.log('PASS real disposable PostgreSQL handler integration (CAPTCHA provider stubbed)');
}finally{
 sql("DELETE FROM public.kikiz_submissions WHERE privacy_version='ci-isolated';");
}

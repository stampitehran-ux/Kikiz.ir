// Disposable CI DB only. Handler calls real service-role SQL, no hosted traffic.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createTrafficHandler} from '../functions/record-kikiz-traffic/handler.mjs';
if(process.env.PGDATABASE!=='kikiz_test'||!['localhost','127.0.0.1'].includes(process.env.PGHOST))throw Error('refuse non-disposable database');
function sql(statement,vars={}){
 const args=['-v','ON_ERROR_STOP=1','-Atq'];for(const [k,v] of Object.entries(vars))args.push('-v',k+'='+v);
 return execFileSync('psql',args,{input:statement,encoding:'utf8'}).trim();
}
const origin='https://qa.example.test',version='ci-only';
const handler=createTrafficHandler({enabled:true,origins:[origin],version,async record(section,action){return sql("SET ROLE service_role; SELECT public.record_kikiz_traffic(:'section',:'action');",{section,action})==='t'}});
const req=data=>new Request(origin+'/collect',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(data)});
try{
 const body={section:'talent',action:'view',consent:true,version};
 assert.equal((await handler(req(body))).status,204);
 assert.equal((await handler(req(body))).status,204);
 assert.equal((await handler(req({...body,referrer:'https://private.example.test/'}))).status,400);
 assert.equal(sql("SELECT hits FROM public.kikiz_traffic_daily WHERE day=(now() at time zone 'Asia/Tehran')::date AND section='talent' AND action='view';"),'2');
 console.log('PASS actual disposable PostgreSQL traffic handler integration (no hosted traffic)');
}finally{
 sql("DELETE FROM public.kikiz_traffic_daily WHERE section='talent' AND action='view'; DELETE FROM private.traffic_quota;");
}

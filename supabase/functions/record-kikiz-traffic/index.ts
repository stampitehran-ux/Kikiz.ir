import {createTrafficHandler,trafficRuntime} from './handler.mjs';
const keys=['KIKIZ_TRAFFIC_ENABLED','KIKIZ_TRAFFIC_ORIGINS','KIKIZ_TRAFFIC_CONSENT_VERSION','SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY'];
const env=Object.fromEntries(keys.map(key=>[key,Deno.env.get(key)]));
Deno.serve(createTrafficHandler(trafficRuntime(env)));

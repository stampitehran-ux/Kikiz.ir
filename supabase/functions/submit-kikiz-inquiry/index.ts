import {createSubmissionHandler,runtimeDependencies} from './handler.mjs';
// No deployment, CAPTCHA provisioning or runtime secrets are created by this code.
const keys=['KIKIZ_SUBMISSIONS_ENABLED','KIKIZ_ALLOWED_ORIGINS','KIKIZ_PRIVACY_VERSION','KIKIZ_RATE_HMAC_SECRET','KIKIZ_ALTCHA_HMAC_SECRET','SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY'];
const env=Object.fromEntries(keys.map(key=>[key,Deno.env.get(key)]));
Deno.serve(createSubmissionHandler(runtimeDependencies(env)));

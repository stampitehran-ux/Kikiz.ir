import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
if(process.env.PGDATABASE!=='kikiz_test'||!['localhost','127.0.0.1'].includes(process.env.PGHOST))throw Error('refuse non-disposable database');
const user='00000000-0000-4000-8000-000000000009',id='00000000-0000-4000-8000-000000000099';
const sql=q=>execFileSync('psql',['-v','ON_ERROR_STOP=1','-Atq'],{input:q,encoding:'utf8'}).trim().split('\n').at(-1);
const manager=q=>sql(`SET ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"${user}","app_metadata":{"role":"kikiz_admin"}}',false); ${q}`);
const visible=()=>sql(`SET ROLE anon; SELECT count(*) FROM public.project_translations WHERE project_id='${id}';`);
try{
 sql(`INSERT INTO auth.users(id) VALUES('${user}');`);
 manager(`INSERT INTO public.projects(id,slug,name,intro,status) VALUES('${id}','qa-revision-parent','QA original','QA original introduction','published');`);
 manager(`INSERT INTO public.project_translations(project_id,locale,name,intro,seo_title,seo_description,status) VALUES('${id}','en','QA localized','QA localized introduction','QA title','QA description','published');`);
 assert.equal(visible(),'1');
 manager(`UPDATE public.projects SET intro='QA revised introduction' WHERE id='${id}';`);
 assert.equal(visible(),'0');
 assert.equal(manager(`SELECT count(*) FROM public.project_translations t JOIN public.projects p ON p.id=t.project_id WHERE t.project_id='${id}' AND t.source_updated_at<>p.updated_at AND t.status='published';`),'1');
 manager(`UPDATE public.project_translations SET intro='QA reviewed revised translation' WHERE project_id='${id}' AND locale='en';`);
 assert.equal(visible(),'1');
 manager(`UPDATE public.projects SET status='draft' WHERE id='${id}';`);
 manager(`UPDATE public.projects SET status='published' WHERE id='${id}';`);
 assert.equal(visible(),'0');
 console.log('PASS actual disposable PostgreSQL parent revision hides stale translations until explicit review');
}finally{
 sql(`DELETE FROM public.projects WHERE id='${id}'; DELETE FROM auth.users WHERE id='${user}';`);
}

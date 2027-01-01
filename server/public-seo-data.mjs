// Public-only source. Never pass a service-role key. No network request unless
// an explicitly configured adapter calls this function.
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const locales=['fa','en','ar','zh'];
export const kinds={thinks:'thinks',articles:'article',news:'news',events:'event'};
export const paths={thinks:'/thinks',article:'/articles',news:'/news',event:'/events'};
const text=v=>typeof v==='string'&&v.trim().length>0;
const date=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
export const validSlug=v=>typeof v==='string'&&v.length<=120&&slug.test(v);
export function publicProject(r){return r&&r.status==='published'&&validSlug(r.slug)&&text(r.name)&&text(r.intro)}
export function publicProjectTranslation(r,p,detail=false){
 if(!publicProject(p)||!p.id||!p.updated_at||!r||r.project_id!==p.id||r.status!=='published'||!['en','ar','zh'].includes(r.locale)||r.source_updated_at!==p.updated_at||![r.name,r.intro,r.seo_title,r.seo_description].every(text)||typeof r.category!=='string'||!Array.isArray(r.media_copy))return false;
 const refs=[p.hero_media_path,...(detail?(p.gallery??[]).map(g=>g.path):[])].filter(Boolean);
 if(!refs.every(path=>r.media_copy.some(m=>m?.path===path&&text(m.alt)&&typeof(m.caption??'')==='string')))return false;
 return !detail||[r.challenge,r.approach,r.quote_text,r.quote_attribution,r.quote_role].every(x=>typeof x==='string')&&Array.isArray(r.services)&&r.services.every(x=>typeof x==='string')&&Array.isArray(r.outcomes)&&r.outcomes.every(x=>typeof x==='string')&&(!r.quote_text||text(p.quote?.text)&&text(r.quote_attribution));
}
export function publicEditorial(r){return r&&r.status==='published'&&validSlug(r.slug)&&locales.includes(r.locale)&&Object.hasOwn(paths,r.kind)&&text(r.title)&&text(r.summary)&&(!Object.hasOwn(r,'body')||text(r.body))&&date(r.published_at)&&(r.kind!=='event'||date(r.event_starts_at))}
export function publicTeam(r){return r&&r.status==='published'&&locales.includes(r.locale)&&text(r.name)&&text(r.role_title)}
export function indexPath(kind,locale){return paths[kind]+(locale==='fa'?'':'/'+locale)}
export function detailPath(r){return paths[r.kind]+'/'+r.locale+'/'+r.slug}
export function createPublicSeoSource({url,key,fetcher=fetch}){
 const base=new URL(url);
 if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash||base.pathname!=='/'||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))throw Error('public SEO source requires HTTPS and publishable key');
 async function list(table,select,filters,limit=1000,timeout=6000){
  const q=new URLSearchParams({select,status:'eq.published',order:'id.asc',limit:String(limit),...filters});
  const result=await fetcher(base.origin+'/rest/v1/'+table+'?'+q,{headers:{apikey:key,Authorization:'Bearer '+key},cache:'no-store',signal:AbortSignal.timeout(timeout)});
  if(!result.ok)throw Error('public content unavailable');
  const data=await result.json();if(!Array.isArray(data)||data.length>limit)throw Error('invalid content response');return data;
 }
 async function all(table,select,filter={},validate){
  const rows=[];for(let offset=0;offset<10000;offset+=500){
   const page=await list(table,select,{...filter,offset:String(offset)},500);rows.push(...page.filter(validate));if(page.length<500)return rows;
  }throw Error('sitemap limit exceeded');
 }
 const p='id,slug,name,intro,status,seo_title,seo_description,updated_at,sort_order,hero_media_path,gallery,quote,category';
 const pd=p+',challenge,approach,services,outcomes';
 const pt='project_id,locale,name,category,intro,status,source_updated_at,seo_title,seo_description,media_copy,challenge,approach,services,outcomes,quote_text,quote_attribution,quote_role';
 const e='id,kind,locale,slug,title,summary,status,seo_title,seo_description,translation_group,published_at,event_starts_at,updated_at';
 // Query the body for non-whitespace without returning full text to archive/sitemap readers.
 const editorialBody={body:'match.[^[:space:]]'};
 const t='id,slug,locale,name,role_title,bio,status,sort_order';
 return {
  websiteMeta:async locale=>{
   const [row]=await list('website_settings','locale,status,seo_title,seo_description',{locale:'eq.'+locale},1,1500);
   return row?.locale===locale&&row.status==='published'?row:null;
  },
  projects:()=>all('projects',p,{},publicProject),
  projectsIndex:async()=>(await list('projects',p,{order:'sort_order.asc,name.asc,slug.asc'},1000)).filter(publicProject),
  project:async(slug)=>(await list('projects',pd,{slug:'eq.'+slug},1)).find(r=>publicProject(r)&&r.slug===slug)??null,
  projectTranslations:async(projects)=>{
   const ids=[...new Set(projects.map(p=>p.id).filter(id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)))];
   const result=[];for(let i=0;i<ids.length;i+=40){const batch=ids.slice(i,i+40);const rows=await list('project_translations',pt,{project_id:'in.('+batch.join(',')+')',order:'project_id.asc,locale.asc'},batch.length*3);result.push(...rows.filter(r=>batch.includes(r?.project_id)));}return result;
  },
  editorial:async(kind,locale)=>(await list('editorial_entries',e,{...editorialBody,kind:'eq.'+kind,locale:'eq.'+locale,order:'published_at.desc,slug.asc'},1000)).filter(r=>publicEditorial(r)&&r.kind===kind&&r.locale===locale),
  article:async(kind,locale,slug)=>(await list('editorial_entries',e+',body',{...editorialBody,kind:'eq.'+kind,locale:'eq.'+locale,slug:'eq.'+slug},1)).find(r=>publicEditorial(r)&&r.kind===kind&&r.locale===locale&&r.slug===slug&&text(r.body))??null,
  translations:async(kind,group)=>group&&/^[0-9a-f-]{36}$/i.test(group)?(await list('editorial_entries',e,{...editorialBody,kind:'eq.'+kind,translation_group:'eq.'+group},20)).filter(r=>publicEditorial(r)&&r.kind===kind&&r.translation_group===group):[],
  editorialAll:()=>all('editorial_entries','id,kind,locale,slug,title,summary,status,published_at,event_starts_at',editorialBody,publicEditorial),
  team:async locale=>(await list('team_members',t,{locale:'eq.'+locale,order:'sort_order.asc,name.asc,slug.asc'},1000)).filter(r=>publicTeam(r)&&r.locale===locale),
  teamAll:()=>all('team_members','id,locale,name,role_title,status',{},publicTeam)
 };
}

export const trafficSections=['home','about','services','projects','project_detail','thinks','articles','news','events','team','talent','apply','collaborate'] as const
export const trafficActions=['view','apply_link','collaborate_link'] as const
export type TrafficSection=typeof trafficSections[number]
export type TrafficAction=typeof trafficActions[number]
export type TrafficSummary={days:7|30|90;start_day:string;end_exclusive:string;recorded_days:number;records:{section:TrafficSection;action:TrafficAction;hits:number}[]}
export type TrafficConfig={url:string;key:string;version:string;policy:string}
const validLocale=/^(fa|en|ar|zh)$/
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/
export function trafficSection(path:string):TrafficSection|null{
 const parts=path.replace(/\/+$/,'').split('/').filter(Boolean)
 if(!parts.length||(parts.length===1&&validLocale.test(parts[0])))return 'home'
 if(['about','services'].includes(parts[0])&&parts.length===1)return parts[0] as TrafficSection
 if(parts.length===2&&validLocale.test(parts[0])&&['about','services'].includes(parts[1]))return parts[1] as TrafficSection
 const p=validLocale.test(parts[0])&&parts[1]==='projects'?parts.slice(1):parts
 if(p[0]==='projects'){if(p.length===1)return 'projects';if(p.length===2&&slug.test(p[1]))return 'project_detail';return null}
 if(['thinks','articles','news','events'].includes(parts[0])&&(parts.length===1||(parts.length===2&&validLocale.test(parts[1]))||(parts.length===3&&validLocale.test(parts[1])&&slug.test(parts[2]))))return parts[0] as TrafficSection
 if(['team','talent','apply','collaborate'].includes(parts[0])&&(parts.length===1||(parts.length===2&&validLocale.test(parts[1]))))return parts[0] as TrafficSection
 return null
}
export function trafficPrivacySignal(){
 const nav=navigator as Navigator&{globalPrivacyControl?:boolean;msDoNotTrack?:string}
 return nav.globalPrivacyControl===true||nav.doNotTrack==='1'||nav.doNotTrack==='yes'||nav.msDoNotTrack==='1'
}
export function trafficConfig():TrafficConfig|null{
 if(import.meta.env.VITE_KIKIZ_REVIEW_PREVIEW==='true'||import.meta.env.VITE_KIKIZ_TRAFFIC_ENABLED!=='true')return null
 const url=(import.meta.env.VITE_SUPABASE_URL??'').trim(),key=(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY??'').trim(),version=(import.meta.env.VITE_KIKIZ_TRAFFIC_CONSENT_VERSION??'').trim(),policy=(import.meta.env.VITE_KIKIZ_TRAFFIC_POLICY_URL??'').trim()
 try{const u=new URL(url),p=new URL(policy,window.location.origin);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||!key||!/^[a-zA-Z0-9._-]{1,60}$/.test(version)||!policy||p.origin!==window.location.origin||p.username||p.password||p.pathname==='/'||p.search||p.hash)return null}catch{return null}
 return {url:url.replace(/\/$/,''),key,version,policy}
}
export const TRAFFIC_CONSENT_KEY='kikiz-measurement-choice-v1'
export function trafficChoice(version:string):'yes'|'no'|null{
 try{const v=localStorage.getItem(TRAFFIC_CONSENT_KEY);return v===version+':yes'?'yes':v===version+':no'?'no':null}catch{return null}
}
export function saveTrafficChoice(version:string,choice:'yes'|'no'){try{localStorage.setItem(TRAFFIC_CONSENT_KEY,version+':'+choice)}catch{}}
export function sendTraffic(cfg:TrafficConfig,section:TrafficSection,action:TrafficAction){
 if(trafficPrivacySignal())return
 // Only fixed taxonomy and opt-in version, never a path, query, referrer or token.
 void fetch(cfg.url+'/functions/v1/record-kikiz-traffic',{method:'POST',headers:{apikey:cfg.key,'Content-Type':'application/json'},body:JSON.stringify({section,action,version:cfg.version,consent:true}),credentials:'omit',cache:'no-store',keepalive:true,referrerPolicy:'no-referrer'}).catch(()=>{})
}
export function parseTraffic(value:unknown,period:7|30|90):TrafficSummary{
 const invalid=()=>{throw new Error('آمار بازدید معتبر نیست.')}
 if(!value||typeof value!=='object')return invalid()
 const v=value as TrafficSummary
 const date=(s:unknown)=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
 if(v.days!==period||!date(v.start_day)||!date(v.end_exclusive)||Date.parse(v.end_exclusive)-Date.parse(v.start_day)!==period*86400000||!Number.isInteger(v.recorded_days)||v.recorded_days<0||v.recorded_days>period||!Array.isArray(v.records)||v.records.length>trafficSections.length*trafficActions.length)return invalid()
 const seen=new Set<string>()
 for(const r of v.records){if(!r||!trafficSections.includes(r.section)||!trafficActions.includes(r.action)||!Number.isSafeInteger(r.hits)||r.hits<1||seen.has(r.section+':'+r.action))return invalid();seen.add(r.section+':'+r.action)}
 if((v.recorded_days===0)!==(v.records.length===0))return invalid()
 return v
}

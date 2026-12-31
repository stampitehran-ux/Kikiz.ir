export type SubmissionKind='collaboration'|'recruitment'
export const submissionStatuses=['new','under_review','contacted','closed'] as const
export type SubmissionStatus=typeof submissionStatuses[number]
export const submissionStatusLabels:Record<SubmissionStatus,string>={new:'جدید',under_review:'در حال بررسی',contacted:'تماس گرفته شده',closed:'بسته شده'}
export const submissionDisciplines=['culinary','service','bar','operations','creative','support'] as const
export type SubmissionDiscipline=typeof submissionDisciplines[number]
export const disciplineLabels:Record<SubmissionDiscipline,string>={culinary:'آشپزخانه و آشپزی',service:'سرویس و سالن',bar:'نوشیدنی و بار',operations:'مدیریت و عملیات',creative:'بازاریابی و خلاقیت',support:'منابع انسانی، مالی و پشتیبانی'}
export type SubmissionRecord={
 id:string;kind:SubmissionKind;locale:'fa'|'en'|'ar'|'zh';full_name:string;email:string|null;phone:string|null;city:string;business_name:string|null;discipline:SubmissionDiscipline|null;experience_years:number|null;message:string;privacy_version:string;consent_at:string;status:SubmissionStatus;created_at:string;updated_at:string
}
export const SUBMISSION_PAGE_SIZE=30

export function submissionConfig(){
 const enabled=import.meta.env.VITE_KIKIZ_SUBMISSIONS_ENABLED==='true'
 const siteKey=(import.meta.env.VITE_KIKIZ_TURNSTILE_SITE_KEY??'').trim()
 const privacyVersion=(import.meta.env.VITE_KIKIZ_PRIVACY_VERSION??'').trim()
 const privacyURL=(import.meta.env.VITE_KIKIZ_PRIVACY_URL??'').trim()
 const apiURL=(import.meta.env.VITE_SUPABASE_URL??'').trim()
 const apiKey=(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY??'').trim()
 let validPolicy=false
 try{const parsed=new URL(privacyURL,window.location.origin);validPolicy=!!privacyURL&&parsed.origin===window.location.origin&&!parsed.username&&!parsed.password&&['http:','https:'].includes(parsed.protocol)}catch{}
 const ready=enabled&&!!siteKey&&/^[a-zA-Z0-9._-]{1,60}$/.test(privacyVersion)&&validPolicy&&!!apiURL&&!!apiKey
 return {ready,siteKey,privacyVersion,privacyURL,apiURL,apiKey}
}
const serverCodes=new Set(['invalid_fields','invalid_contact','consent_required','captcha_required','captcha_invalid','rate_limited','unavailable','too_large'])
export class SubmissionError extends Error{code:string;constructor(code:string){super(code);this.code=code}}
export async function submitPublicInquiry(body:Record<string,unknown>){
 const cfg=submissionConfig()
 if(!cfg.ready)throw new SubmissionError('unavailable')
 const controller=new AbortController(),timer=window.setTimeout(()=>controller.abort(),20000)
 try{
  // Always public key only; never read/use an administrator session here.
  const response=await fetch(cfg.apiURL.replace(/\/$/,'')+'/functions/v1/submit-kikiz-inquiry',{method:'POST',headers:{apikey:cfg.apiKey,'Content-Type':'application/json'},cache:'no-store',signal:controller.signal,body:JSON.stringify(body)})
  const data=await response.json().catch(()=>({}))
  if(response.status!==201||data.ok!==true)throw new SubmissionError(serverCodes.has(data.code)?data.code:'unavailable')
 }catch(e){if(e instanceof SubmissionError)throw e;throw new SubmissionError('unavailable')}
 finally{window.clearTimeout(timer)}
}

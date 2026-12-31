export const analyticsPeriods=[7,30,90] as const
export type AnalyticsPeriod=typeof analyticsPeriods[number]
export const contentKinds=['projects','thinks','article','news','event','team'] as const
export type ContentKind=typeof contentKinds[number]
export const intakeKinds=['collaboration','recruitment'] as const
export type IntakeKind=typeof intakeKinds[number]
export type ContentCounts={kind:ContentKind;draft:number;published:number;archived:number;missing_seo:number|null}
export type IntakeCounts={kind:IntakeKind;total:number;previous_total:number;new:number;under_review:number;contacted:number;closed:number}
export type DailyCounts={day:string;collaboration:number;recruitment:number}
export type AnalyticsSummary={days:AnalyticsPeriod;start_day:string;end_exclusive:string;as_of:string;content:ContentCounts[];submissions:IntakeCounts[];daily:DailyCounts[]}
const count=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0
const obj=(x:unknown):x is Record<string,unknown>=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const date=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
function invalid():never{throw new Error('پاسخ آمار معتبر نیست.')}
export function parseAnalytics(v:unknown,period:AnalyticsPeriod):AnalyticsSummary{
 if(!obj(v)||v.days!==period||!date(v.start_day)||!date(v.end_exclusive)||typeof v.as_of!=='string'||!Number.isFinite(Date.parse(v.as_of)))return invalid()
 const start=Date.parse(v.start_day),end=Date.parse(v.end_exclusive)
 if(end-start!==period*86400000||!Array.isArray(v.content)||!Array.isArray(v.submissions)||!Array.isArray(v.daily)||v.content.length!==6||v.submissions.length!==2||v.daily.length!==period)return invalid()
 const content=v.content as unknown[],submissions=v.submissions as unknown[],daily=v.daily as unknown[]
 for(const kind of contentKinds){
  const found=content.filter(x=>obj(x)&&x.kind===kind)
  if(found.length!==1)return invalid()
  const x=found[0] as Record<string,unknown>
  if(!count(x.draft)||!count(x.published)||!count(x.archived)||(kind==='team'?x.missing_seo!==null:(!count(x.missing_seo)||x.missing_seo>x.published)))return invalid()
 }
 for(const kind of intakeKinds){
  const found=submissions.filter(x=>obj(x)&&x.kind===kind)
  if(found.length!==1)return invalid()
  const x=found[0] as Record<string,unknown>
  if(!count(x.total)||!count(x.previous_total)||!count(x.new)||!count(x.under_review)||!count(x.contacted)||!count(x.closed)||x.total!==x.new+x.under_review+x.contacted+x.closed)return invalid()
 }
 let c=0,r=0
 for(let i=0;i<daily.length;i++){
  const x=daily[i]
  if(!obj(x)||!date(x.day)||Date.parse(x.day)!==start+i*86400000||!count(x.collaboration)||!count(x.recruitment))return invalid()
  c+=x.collaboration;r+=x.recruitment
 }
 if(c!==(submissions.find(x=>obj(x)&&x.kind==='collaboration') as IntakeCounts).total||r!==(submissions.find(x=>obj(x)&&x.kind==='recruitment') as IntakeCounts).total)return invalid()
 return v as unknown as AnalyticsSummary
}

// A mature intake cohort with a fixed seven-day observation window. This is
// manager workflow, not a visitor, sale, hire or traffic-to-lead conversion.
export type FollowupCounts={kind:IntakeKind;received:number;contacted_within_7d:number}
export type FollowupSummary={days:AnalyticsPeriod;start_day:string;end_exclusive:string;observation_days:7;records:FollowupCounts[]}
export function parseFollowup(v:unknown,period:AnalyticsPeriod):FollowupSummary{
 if(!obj(v)||v.days!==period||v.observation_days!==7||!date(v.start_day)||!date(v.end_exclusive)||Date.parse(v.end_exclusive)-Date.parse(v.start_day)!==period*86400000||!Array.isArray(v.records)||v.records.length!==2)return invalid()
 for(const kind of intakeKinds){
  const found=v.records.filter(x=>obj(x)&&x.kind===kind)
  if(found.length!==1)return invalid()
  const x=found[0] as Record<string,unknown>
  if(!count(x.received)||!count(x.contacted_within_7d)||x.contacted_within_7d>x.received)return invalid()
 }
 return v as unknown as FollowupSummary
}

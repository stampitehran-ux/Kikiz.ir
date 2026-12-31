import type {AnalyticsPeriod,AnalyticsSummary,ContentKind,FollowupSummary,IntakeKind} from './analytics'
import type {SearchSummary} from './search-console'
import type {TrafficSummary} from './traffic'

type Window={start:string;end:string;timezone:'Asia/Tehran'|'America/Los_Angeles'}
export type Insight =
 | {id:string;code:'missing_metadata';kind:ContentKind;published:number;missing:number;asOf:string}
 | {id:string;code:'intake_change';kind:IntakeKind;current:number;previous:number;window:Window;previousWindow:Window}
 | {id:string;code:'followup_review';kind:IntakeKind;received:number;contacted:number;window:Window}
 | {id:string;code:'search_ctr_drop';currentClicks:number;currentImpressions:number;previousClicks:number;previousImpressions:number;window:Window;previousWindow:Window}
type Inputs={period:AnalyticsPeriod;analytics:AnalyticsSummary|null;followup:FollowupSummary|null;search:SearchSummary|null;traffic:TrafficSummary|null}
const shift=(day:string,n:number)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)
const full=(start:string,end:string,timezone:Window['timezone']):Window=>({start,end,timezone})
// Review thresholds, not benchmarks, predictions, or significance tests.
// All inputs come from existing independently validated aggregate RPC responses.
// No external requests, identifiers, private applicant fields, or raw text.
export function deriveInsights({period,analytics,followup,search}:Inputs):Insight[]{
 const out:Insight[]=[]
 if(analytics?.days===period){
  for(const record of analytics.content){
   if(record.missing_seo!==null&&record.missing_seo>0)out.push({id:'metadata:'+record.kind,code:'missing_metadata',kind:record.kind,published:record.published,missing:record.missing_seo,asOf:analytics.as_of})
  }
  for(const record of analytics.submissions){
   const diff=record.total-record.previous_total
   // Do not infer a rate change from a near-zero baseline or a tiny absolute change.
   if(record.previous_total>=10&&Math.abs(diff)>=5&&Math.abs(diff)/record.previous_total>=.3)
    out.push({id:'intake:'+record.kind,code:'intake_change',kind:record.kind,current:record.total,previous:record.previous_total,window:full(analytics.start_day,analytics.end_exclusive,'Asia/Tehran'),previousWindow:full(shift(analytics.start_day,-period),analytics.start_day,'Asia/Tehran')})
  }
 }
 if(followup?.days===period){
  for(const record of followup.records){
   if(record.received>=10&&record.contacted_within_7d/record.received<.7)
    out.push({id:'followup:'+record.kind,code:'followup_review',kind:record.kind,received:record.received,contacted:record.contacted_within_7d,window:full(followup.start_day,followup.end_exclusive,'Asia/Tehran')})
  }
 }
 if(search?.days===period&&period>=30){
  const end=search.end_exclusive,mid=shift(end,-7),start=shift(end,-14)
  const current=search.records.filter(r=>r.day>=mid&&r.day<end),previous=search.records.filter(r=>r.day>=start&&r.day<mid)
  // Two fully covered, equally long Pacific-time windows only. No cross-source joins.
  if(current.length===7&&previous.length===7){
   const ci=current.reduce((a,r)=>a+r.impressions,0),cc=current.reduce((a,r)=>a+r.clicks,0)
   const pi=previous.reduce((a,r)=>a+r.impressions,0),pc=previous.reduce((a,r)=>a+r.clicks,0)
   const currentCtr=ci?cc/ci:0,previousCtr=pi?pc/pi:0
   if(ci>=100&&pi>=100&&cc+pc>=10&&previousCtr-currentCtr>=.02&&(previousCtr-currentCtr)/previousCtr>=.3)
    out.push({id:'search:ctr-drop',code:'search_ctr_drop',currentClicks:cc,currentImpressions:ci,previousClicks:pc,previousImpressions:pi,window:full(mid,end,'America/Los_Angeles'),previousWindow:full(start,mid,'America/Los_Angeles')})
  }
 }
 return out
}
export function insightCoverage({period,analytics,followup,search,traffic}:Inputs){
 return {analytics:analytics?.days===period,followup:followup?.days===period,search:search?.days===period?search.records.length:null,traffic:traffic?.days===period?traffic.recorded_days:null}
}
// Future provider handoff contract: only this bounded fixed-code/numeric/date
// evidence snapshot may leave the server AFTER explicit provider approval.
// The model may order existing evidence IDs, not create facts or prose. No
// provider call exists in this increment; never label this rules engine AI.
export type InsightRanking={ordered_ids:string[]}
export function validateInsightRanking(input:unknown,available:readonly Insight[]):InsightRanking{
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==1)throw Error('invalid insight ranking')
 const ids=(input as InsightRanking).ordered_ids
 const allowed=new Set(available.map(r=>r.id))
 if(!Array.isArray(ids)||ids.length!==allowed.size||ids.length>10||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!allowed.has(id)))throw Error('invalid insight ranking')
 return {ordered_ids:[...ids]}
}

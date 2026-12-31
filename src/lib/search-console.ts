import type {AnalyticsPeriod} from './analytics'
export type SearchDay={day:string;clicks:number;impressions:number}
export type SearchSummary={days:AnalyticsPeriod;start_day:string;end_exclusive:string;source:'manager_import';timezone:'America/Los_Angeles';records:SearchDay[];imported_at:string|null}
const error=()=>{throw Error('فایل یا آمار جست‌وجو معتبر نیست.')}
const isDate=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
const count=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=1_000_000_000
const validRow=(r:unknown):r is SearchDay=>!!r&&typeof r==='object'&&Object.keys(r).length===3&&isDate((r as SearchDay).day)&&count((r as SearchDay).clicks)&&count((r as SearchDay).impressions)&&(r as SearchDay).clicks<=(r as SearchDay).impressions
// Strict normalized UTF-8 CSV: date/clicks/impressions ONLY. Source file stays
// in the browser; rejects query/page data, formulas, extra columns and duplicates.
export function parseSearchCsv(raw:string):SearchDay[]{
 if(raw.length>24_000)return error()
 const lines=raw.replace(/^\uFEFF/,'').trim().split(/\r?\n/)
 if(lines.length<2||lines.length>91||lines[0].trim().toLowerCase()!=='date,clicks,impressions')return error()
 const rows:SearchDay[]=[];const seen=new Set<string>()
 for(const line of lines.slice(1)){
  const fields=line.trim().split(',')
  if(fields.length!==3||!/^\d+$/.test(fields[1])||!/^\d+$/.test(fields[2]))return error()
  const r={day:fields[0],clicks:Number(fields[1]),impressions:Number(fields[2])}
  if(!validRow(r)||seen.has(r.day))return error();seen.add(r.day);rows.push(r)
 }
 return rows.sort((a,b)=>a.day.localeCompare(b.day))
}
export function parseSearchSummary(v:unknown,period:AnalyticsPeriod):SearchSummary{
 if(!v||typeof v!=='object')return error()
 const x=v as SearchSummary
 if(x.days!==period||x.source!=='manager_import'||x.timezone!=='America/Los_Angeles'||!isDate(x.start_day)||!isDate(x.end_exclusive)||Date.parse(x.end_exclusive)-Date.parse(x.start_day)!==period*86400000||!Array.isArray(x.records)||x.records.length>period)return error()
 const seen=new Set<string>()
 for(const r of x.records){if(!validRow(r)||r.day<x.start_day||r.day>=x.end_exclusive||seen.has(r.day))return error();seen.add(r.day)}
 if(x.records.length?(typeof x.imported_at!=='string'||!Number.isFinite(Date.parse(x.imported_at))):x.imported_at!==null)return error()
 return x
}

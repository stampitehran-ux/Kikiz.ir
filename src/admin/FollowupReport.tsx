import {useEffect,useState} from 'react'
import {getAdminFollowup} from '../lib/supabase'
import {intakeKinds,type AnalyticsPeriod,type FollowupSummary} from '../lib/analytics'
const fmt=new Intl.NumberFormat('fa-IR')
const pct=new Intl.NumberFormat('fa-IR',{style:'percent',maximumFractionDigits:1})
const date=(v:string)=>new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeZone:'Asia/Tehran'}).format(new Date(v+'T12:00:00Z'))
const labels={collaboration:'همکاری',recruitment:'استخدام'}
export default function FollowupReport({period,revision,onReport}:{period:AnalyticsPeriod;revision:number;onReport:(value:FollowupSummary|null)=>void}){
 const [report,setReport]=useState<FollowupSummary|null>(null),[error,setError]=useState(false),[loading,setLoading]=useState(true)
 useEffect(()=>{
  const controller=new AbortController();setReport(null);onReport(null);setError(false);setLoading(true)
  const timeout=window.setTimeout(()=>{controller.abort();setError(true);setLoading(false)},15000)
  getAdminFollowup(period,controller.signal).then(result=>{if(!controller.signal.aborted){setReport(result);onReport(result)}})
  .catch(()=>{if(!controller.signal.aborted)setError(true)})
  .finally(()=>{if(!controller.signal.aborted){window.clearTimeout(timeout);setLoading(false)}})
  return ()=>{window.clearTimeout(timeout);controller.abort()}
 },[period,revision,onReport])
 const data=report?.days===period?report:null
 return <section className="analytics-panel" aria-label="پیگیری درخواست‌ها">
  <h2>از دریافت تا ثبت تماس</h2>
  <p>درصد درخواست‌هایی که حداکثر ظرف هفت روز پس از دریافت، وضعیت تماس برایشان ثبت شده است. این شاخص نه نرخ تبدیل بازدیدکننده است، نه فروش یا استخدام موفق.</p>
  {loading?<p role="status">در حال دریافت آمار پیگیری…</p>:error?<p role="status">منبع آمار پیگیری در دسترس نیست یا هنوز فعال نشده است.</p>:data&&<>
    <p className="analytics-caption">درخواست‌های دریافت‌شده از {date(data.start_day)} تا پیش از {date(data.end_exclusive)}، با فرصت کامل هفت‌روزه برای ثبت تماس؛ به وقت تهران.</p>
    <div className="analytics-table-wrap"><table><thead><tr><th scope="col">نوع درخواست</th><th scope="col">دریافت‌شده</th><th scope="col">تماس ثبت‌شده تا ۷ روز</th><th scope="col">درصد پیگیری</th></tr></thead><tbody>{intakeKinds.map(kind=>{const r=data.records.find(x=>x.kind===kind)!;return <tr key={kind}><th scope="row">{labels[kind]}</th><td>{fmt.format(r.received)}</td><td>{fmt.format(r.contacted_within_7d)}</td><td>{r.received===0?'ناموجود (بدون درخواست)':pct.format(r.contacted_within_7d/r.received)}</td></tr>})}</tbody></table></div>
    <p className="analytics-caption">مبنای شمارش، رویداد ثبت تغییر وضعیت به تماس است؛ تغییر مجدد وضعیت، شمارش را تکرار نمی‌کند. داده‌های حذف‌شده یا تماس ثبت‌نشده در سامانه دیده نمی‌شوند.</p>
  </>}
 </section>
}

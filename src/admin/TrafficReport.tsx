import {useEffect,useState} from 'react'
import {getAdminTraffic} from '../lib/supabase'
import {trafficSections,type TrafficSummary} from '../lib/traffic'
import type {AnalyticsPeriod} from '../lib/analytics'
const labels={home:'صفحه اصلی',about:'درباره ما',services:'خدمات',projects:'پروژه‌ها',project_detail:'جزئیات پروژه',thinks:'KIKIZ THINKS',articles:'مقالات',news:'اخبار',events:'رویدادها',team:'معرفی تیم',talent:'Talent Network',apply:'فرم استخدام',collaborate:'فرم همکاری'}
const num=(n:number)=>new Intl.NumberFormat('fa-IR').format(n)
export default function TrafficReport({period,revision,onReport}:{period:AnalyticsPeriod;revision:number;onReport:(value:TrafficSummary|null)=>void}){
 const [report,setReport]=useState<TrafficSummary|null>(null),[error,setError]=useState(false),[loading,setLoading]=useState(true)
 useEffect(()=>{
  const controller=new AbortController();setReport(null);onReport(null);setError(false);setLoading(true)
  const timeout=window.setTimeout(()=>{controller.abort();setError(true);setLoading(false)},15000)
  getAdminTraffic(period,controller.signal).then(result=>{if(!controller.signal.aborted){setReport(result);onReport(result)}})
  .catch(()=>{if(!controller.signal.aborted)setError(true)})
  .finally(()=>{if(!controller.signal.aborted){window.clearTimeout(timeout);setLoading(false)}})
  return ()=>{window.clearTimeout(timeout);controller.abort()}
 },[period,revision,onReport])
 const data=report?.days===period?report:null
 const sum=(action:string)=>data?.records.filter(r=>r.action===action).reduce((a,r)=>a+r.hits,0)??0
 return <section className="analytics-panel" aria-label="بازدید ثبت‌شده">
  <h2>بازدید و رفتار ثبت‌شده</h2>
  <p>شمار بازشدن بخش‌ها و کلیک لینک‌ها با رضایت کاربر؛ نه بازدیدکننده یکتا، نشست، نرخ تبدیل یا آمار کامل ترافیک. امکان شمارش تکراری یا ربات وجود دارد.</p>
  {loading?<p role="status">در حال دریافت آمار بازدید…</p>:error?<p role="status">منبع آمار بازدید در دسترس نیست یا هنوز فعال نشده است.</p>:data&&data.records.length===0?<p>در این دوره رویدادی ثبت نشده است؛ این به معنی نبود بازدید نیست.</p>:data&&<>
  <p>رویداد ثبت‌شده در {num(data.recorded_days)} روز از {num(period)} روز کامل. پوشش واقعی جمع‌آوری مشخص نیست.</p>
  <div className="analytics-cards"><article><span>بازشدن بخش‌ها</span><strong>{num(sum('view'))}</strong></article><article><span>کلیک لینک همکاری</span><strong>{num(sum('collaborate_link'))}</strong></article><article><span>کلیک لینک استخدام</span><strong>{num(sum('apply_link'))}</strong></article></div>
  <div className="analytics-table-wrap"><table><thead><tr><th scope="col">بخش</th><th scope="col">بازشدن</th><th scope="col">همکاری</th><th scope="col">استخدام</th></tr></thead><tbody>{trafficSections.filter(section=>data.records.some(r=>r.section===section)).map(section=><tr key={section}><th scope="row">{labels[section]}</th>{(['view','collaborate_link','apply_link'] as const).map(action=><td key={action}>{num(data.records.find(r=>r.section===section&&r.action===action)?.hits??0)}</td>)}</tr>)}</tbody></table></div>
  </>}
 </section>
}

import {useEffect,useState} from 'react'
import {RefreshCw,BarChart3} from 'lucide-react'
import {AdminLogin,AdminSessionCheck,AdminWorkspace,useAdminAccess} from './AdminWorkspace'
import {getAdminAnalytics} from '../lib/supabase'
import {analyticsPeriods,contentKinds,intakeKinds,type AnalyticsPeriod,type AnalyticsSummary} from '../lib/analytics'
import './admin-analytics.css'
import TrafficReport from './TrafficReport'
import FollowupReport from './FollowupReport'
import SearchReport from './SearchReport'
import InsightsPanel from './InsightsPanel'
import type {FollowupSummary} from '../lib/analytics'
import type {SearchSummary} from '../lib/search-console'
import type {TrafficSummary} from '../lib/traffic'
const fmt=new Intl.NumberFormat('fa-IR')
const date=(v:string)=>new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeZone:'Asia/Tehran'}).format(new Date(v.length===10?v+'T12:00:00Z':v))
const contentLabels={projects:'پروژه‌ها',thinks:'KIKIZ THINKS',article:'مقالات',news:'اخبار',event:'رویدادها',team:'معرفی اعضای تیم'}
const intakeLabels={collaboration:'همکاری',recruitment:'استخدام'}
const n=(v:number)=>fmt.format(v)
export default function AdminAnalyticsPage(){
 const {user,setUser,logout,checking,notice}=useAdminAccess('آمار و تحلیل')
 const [period,setPeriod]=useState<AnalyticsPeriod>(30),[revision,setRevision]=useState(0)
 const [followup,setFollowup]=useState<FollowupSummary|null>(null),[search,setSearch]=useState<SearchSummary|null>(null),[traffic,setTraffic]=useState<TrafficSummary|null>(null)
 const [summary,setSummary]=useState<AnalyticsSummary|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState(false)
 useEffect(()=>{
  setSummary(null);setFollowup(null);setSearch(null);setTraffic(null);setError(false)
  if(!user){setLoading(false);return}
  const controller=new AbortController();setLoading(true)
  const timeout=window.setTimeout(()=>{if(!controller.signal.aborted){controller.abort();setLoading(false);setError(true)}},15000)
  getAdminAnalytics(period,controller.signal).then(result=>{if(!controller.signal.aborted)setSummary(result)})
   .catch(()=>{if(!controller.signal.aborted)setError(true)})
   .finally(()=>{if(!controller.signal.aborted){window.clearTimeout(timeout);setLoading(false)}})
  return ()=>{window.clearTimeout(timeout);controller.abort()}
 },[user,period,revision])
 if(checking)return <AdminSessionCheck/>
 if(!user)return <AdminLogin onLogin={setUser} notice={notice}/>
 const data=summary?.days===period?summary:null
 const max=data?Math.max(1,...data.daily.map(d=>d.collaboration+d.recruitment)):1
 return <AdminWorkspace section="analytics" user={user} onLogout={logout}>
 <div className="analytics-page">
  <header className="analytics-heading"><div><span className="admin-kicker">KIKIZ / WORKSPACE NOTES</span><h1>آمار و تحلیل</h1><p>گزارش تجمیعی از اطلاعات ثبت‌شده، نه داده نمونه یا پیش‌بینی.</p></div><BarChart3 size={34} aria-hidden="true"/></header>
  <div className="analytics-controls"><label>بازه دریافت درخواست<select value={period} onChange={e=>{setSummary(null);setFollowup(null);setSearch(null);setTraffic(null);setPeriod(Number(e.target.value) as AnalyticsPeriod)}}>{analyticsPeriods.map(d=><option key={d} value={d}>{n(d)} روز کامل گذشته</option>)}</select></label><button className="admin-secondary-button" type="button" disabled={loading} onClick={()=>{setSummary(null);setFollowup(null);setSearch(null);setTraffic(null);setRevision(v=>v+1)}}><RefreshCw size={15}/> به‌روزرسانی</button></div>
  {loading&&<p role="status">در حال دریافت آمار از دیتابیس…</p>}
  {error&&<p className="admin-error" role="alert">آمار در دسترس نیست. ممکن است سرویس گزارش‌گیری هنوز فعال نشده باشد یا اتصال قطع شده باشد.</p>}
  {data&&!loading&&!error&&<>
   <p className="analytics-caption">بازه: از {date(data.start_day)} تا پیش از {date(data.end_exclusive)}، به وقت تهران. آمار محتوا مربوط به همین لحظه است.</p>
   <div className="analytics-cards">{intakeKinds.map(kind=>{const s=data.submissions.find(x=>x.kind===kind)!;return <article key={kind}><span>درخواست {intakeLabels[kind]}</span><strong>{n(s.total)}</strong><small>بازه کامل پیشین: {n(s.previous_total)}</small><p>جدید: {n(s.new)} · در بررسی: {n(s.under_review)} · تماس: {n(s.contacted)} · بسته: {n(s.closed)}</p></article>})}<article><span>محتوای منتشرشده</span><strong>{n(data.content.reduce((a,x)=>a+x.published,0))}</strong><small>رکوردهای زبانی نیز جدا شمرده می‌شوند.</small></article></div>
   <section className="analytics-panel"><h2>ورودی روزانه درخواست‌ها</h2><p>تعداد درخواست‌های ثبت‌شده، نه تعداد بازدید یا نرخ تبدیل.</p><div className="analytics-legend"><span><i className="collab"/> همکاری</span><span><i className="recruit"/> استخدام</span></div>
   {data.daily.every(d=>d.collaboration+d.recruitment===0)?<p className="analytics-empty">در این بازه هیچ درخواستی ثبت نشده است.</p>:<div className="analytics-chart" aria-hidden="true">{data.daily.map(d=><div key={d.day} title={date(d.day)+' | '+n(d.collaboration)+' / '+n(d.recruitment)} className="analytics-column"><div style={{height:(d.collaboration/max*100)+'%'}} className="collab"/><div style={{height:(d.recruitment/max*100)+'%'}} className="recruit"/></div>)}</div>}
   <details><summary>جدول دقیق روزانه</summary><div className="analytics-table-wrap"><table><thead><tr><th scope="col">روز</th><th scope="col">همکاری</th><th scope="col">استخدام</th></tr></thead><tbody>{data.daily.map(d=><tr key={d.day}><th scope="row">{date(d.day)}</th><td>{n(d.collaboration)}</td><td>{n(d.recruitment)}</td></tr>)}</tbody></table></div></details>
   </section>
   <section className="analytics-panel"><h2>سلامت محتوای سایت</h2><p>موارد فاقد عنوان یا توضیح SEO صریح؛ این عدد معیار رتبه گوگل نیست.</p><div className="analytics-table-wrap"><table><thead><tr><th scope="col">نوع محتوا</th><th scope="col">پیش‌نویس</th><th scope="col">منتشر</th><th scope="col">آرشیو</th><th scope="col">متادیتای ناقص</th></tr></thead><tbody>{contentKinds.map(kind=>{const c=data.content.find(x=>x.kind===kind)!;return <tr key={kind}><th scope="row">{contentLabels[kind]}</th><td>{n(c.draft)}</td><td>{n(c.published)}</td><td>{n(c.archived)}</td><td>{c.missing_seo===null?'—':n(c.missing_seo)}</td></tr>})}</tbody></table></div></section>
   <p className="analytics-caption">آخرین دریافت از دیتابیس: {date(data.as_of)}. وضعیت درخواست‌ها در زمان گزارش است؛ مسیر تاریخی تغییر وضعیت یا استخدام موفق را نشان نمی‌دهد.</p>
  </>}
  <FollowupReport period={period} revision={revision} onReport={setFollowup}/><TrafficReport period={period} revision={revision} onReport={setTraffic}/><SearchReport period={period} revision={revision} onReport={setSearch}/><InsightsPanel period={period} analytics={data&&!error&&!loading?data:null} followup={followup} search={search} traffic={traffic}/><section className="analytics-panel analytics-unavailable"><h2>داده جست‌وجو، نرخ تبدیل و AI Insights</h2><p>هنوز منبع تأییدشده برای اتصال مستقیم جست‌وجو و نرخ تبدیل بازدیدکننده وصل نشده است. نتیجه‌گیری هوش مصنوعی فعال نیست.</p></section>
 </div></AdminWorkspace>
}

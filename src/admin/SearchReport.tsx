import {useEffect,useRef,useState} from 'react'
import {getAdminSearch,importAdminSearch} from '../lib/supabase'
import {parseSearchCsv,type SearchDay,type SearchSummary} from '../lib/search-console'
import type {AnalyticsPeriod} from '../lib/analytics'
const n=(v:number)=>new Intl.NumberFormat('fa-IR').format(v)
const pct=(v:number)=>new Intl.NumberFormat('fa-IR',{style:'percent',maximumFractionDigits:2}).format(v)
export default function SearchReport({period,revision,onReport}:{period:AnalyticsPeriod;revision:number;onReport:(value:SearchSummary|null)=>void}){
 const [report,setReport]=useState<SearchSummary|null>(null),[error,setError]=useState(false),[loading,setLoading]=useState(true),[reload,setReload]=useState(0)
 const [rows,setRows]=useState<SearchDay[]>([]),[confirmed,setConfirmed]=useState(false),[fileError,setFileError]=useState(false),[saving,setSaving]=useState(false),[notice,setNotice]=useState(''),[saveError,setSaveError]=useState(false)
 const write=useRef<AbortController|null>(null),readSequence=useRef(0)
 useEffect(()=>()=>{write.current?.abort();readSequence.current++},[])
 useEffect(()=>{
  const controller=new AbortController();setReport(null);onReport(null);setError(false);setLoading(true)
  const timeout=window.setTimeout(()=>{controller.abort();setError(true);setLoading(false)},15000)
  getAdminSearch(period,controller.signal).then(result=>{if(!controller.signal.aborted){setReport(result);onReport(result)}})
  .catch(()=>{if(!controller.signal.aborted)setError(true)})
  .finally(()=>{if(!controller.signal.aborted){window.clearTimeout(timeout);setLoading(false)}})
  return ()=>{window.clearTimeout(timeout);controller.abort()}
 },[period,revision,reload,onReport])
 const data=report?.days===period?report:null
 const clicks=data?.records.reduce((a,r)=>a+r.clicks,0)??0,impressions=data?.records.reduce((a,r)=>a+r.impressions,0)??0
 async function pick(file:File|null){
  const current=++readSequence.current;setRows([]);setConfirmed(false);setFileError(false);setSaveError(false);setNotice('')
  if(!file)return
  try{if(file.size>24000)throw Error();const parsed=parseSearchCsv(await file.text());if(current===readSequence.current)setRows(parsed)}
  catch{if(current===readSequence.current)setFileError(true)}
 }
 async function save(){
  if(!confirmed||!rows.length||saving||write.current)return
  const controller=new AbortController();write.current=controller;setSaving(true);setSaveError(false);setNotice('')
  const timeout=window.setTimeout(()=>controller.abort(),15000)
  try{const imported=await importAdminSearch(rows,controller.signal);if(!controller.signal.aborted){setNotice(n(imported)+' روز با موفقیت ذخیره شد.');setRows([]);setConfirmed(false);onReport(null);setReload(v=>v+1)}}
  catch{if(write.current===controller){setSaveError(true);onReport(null);setReload(v=>v+1)}}
  finally{window.clearTimeout(timeout);if(write.current===controller){write.current=null;setSaving(false)}}
 }
 return <section className="analytics-panel" aria-label="عملکرد جست‌وجو">
  <h2>عملکرد جست‌وجوی گوگل</h2>
  <p>منبع: فایل روزانه واردشده توسط مدیر از Search Console؛ اتصال مستقیم API برقرار نیست و اصالت فایل به‌صورت خودکار تأیید نمی‌شود. تاریخ‌ها به وقت Pacific Time هستند، جدا از گزارش تهران.</p>
  {loading?<p role="status">در حال دریافت آمار جست‌وجو…</p>:error?<p role="status">منبع آمار جست‌وجو در دسترس نیست یا هنوز فعال نشده است.</p>:data&&data.records.length===0?<p>در بازه انتخاب‌شده داده‌ای وارد نشده؛ به معنی نبود نمایش یا کلیک نیست.</p>:data&&<>
    <p className="analytics-caption">پوشش: {n(data.records.length)} روز از {n(period)} روز؛ <bdi>{data.start_day}</bdi> تا پیش از <bdi>{data.end_exclusive}</bdi>. سه روز کامل اخیر برای کاهش احتمال داده نهایی‌نشده کنار گذاشته می‌شوند.</p>
    {data.records.length<period&&<p>آمار ناقص است؛ اعداد فقط مجموع روزهای واردشده هستند، نه کل بازه.</p>}
    <div className="analytics-table-wrap"><table><thead><tr><th scope="col">کلیک ثبت‌شده</th><th scope="col">نمایش ثبت‌شده</th><th scope="col">نرخ کلیک روزهای واردشده</th></tr></thead><tbody><tr><td>{n(clicks)}</td><td>{n(impressions)}</td><td>{impressions?pct(clicks/impressions):'ناموجود (بدون نمایش)'}</td></tr></tbody></table></div>
    <p className="analytics-caption">آخرین ورود داده در این بازه: <bdi>{data.imported_at?new Date(data.imported_at).toISOString().slice(0,10):'—'}</bdi> (UTC). رتبه، بازدید سایت یا نرخ تبدیل از این شاخص نتیجه‌گیری نمی‌شود.</p>
  </>}
  <details className="search-import"><summary>ورود فایل روزانه Search Console</summary>
   <p>از گزارش Search results برای دامنه kikiz.ir، نوع Web، بدون فیلتر و با داده نهایی روزانه خروجی بگیر. فقط سه ستون <bdi>Date,Clicks,Impressions</bdi> با تاریخ میلادی YYYY-MM-DD را در فایل CSV نگه دار (حداکثر ۹۰ روز از ۱۸۰ روز گزارش اخیر). فایل اصلی، URL و عبارت‌های جست‌وجو ارسال نمی‌شوند.</p>
   <label className="search-file">فایل CSV روزانه<input type="file" accept=".csv,text/csv" disabled={saving} onChange={e=>{const file=e.target.files?.[0]??null;e.target.value='';void pick(file)}}/></label>
   {fileError&&<p className="admin-error" role="alert">فایل معتبر نیست؛ فقط سه ستون مشخص، عدد صحیح و تاریخ بدون تکرار مجاز است.</p>}
   {rows.length>0&&<><p>{n(rows.length)} روز آماده ورود: <bdi>{rows[0].day}</bdi> تا <bdi>{rows[rows.length-1].day}</bdi>.</p>
    <label className="search-confirm"><input type="checkbox" checked={confirmed} disabled={saving} onChange={e=>setConfirmed(e.target.checked)}/>تأیید می‌کنم خروجی نهایی Web متعلق به kikiz.ir است و روزهای مشترک با اطلاعات جدید جایگزین شوند.</label>
    <button className="admin-secondary-button" type="button" disabled={!confirmed||saving} onClick={()=>void save()}>{saving?'در حال ذخیره…':'ذخیره آمار واردشده'}</button>
   </>}
   {saveError&&<p className="admin-error" role="alert">ذخیره تأیید نشد؛ وضعیت گزارش را بررسی کن و فقط در صورت نیاز دوباره تلاش کن.</p>}
   {notice&&<p role="status">{notice}</p>}
  </details>
 </section>
}

import type {AnalyticsPeriod,AnalyticsSummary,FollowupSummary} from '../lib/analytics'
import type {TrafficSummary} from '../lib/traffic'
import type {SearchSummary} from '../lib/search-console'
import {deriveInsights,insightCoverage,type Insight} from '../lib/insights'
const n=(v:number)=>new Intl.NumberFormat('fa-IR').format(v)
const pct=(v:number)=>new Intl.NumberFormat('fa-IR',{style:'percent',maximumFractionDigits:1}).format(v)
const labels={projects:'پروژه‌ها',thinks:'KIKIZ THINKS',article:'مقالات',news:'اخبار',event:'رویدادها',team:'تیم',collaboration:'همکاری',recruitment:'استخدام'}
function Range({start,end,timezone}:{start:string;end:string;timezone:string}){return <span>از <bdi>{start}</bdi> تا پیش از <bdi>{end}</bdi> ({timezone==='Asia/Tehran'?'تهران':'Pacific Time'})</span>}
function InsightCard({item}:{item:Insight}){
 switch(item.code){
 case 'missing_metadata':return <article className="insight-card"><span className="insight-source">CMS · وضعیت فعلی</span><h3>متادیتای ناقص: {labels[item.kind]}</h3><p><strong>{n(item.missing)} از {n(item.published)}</strong> محتوای منتشرشده عنوان یا توضیح صریح SEO ندارد.</p><p className="analytics-caption">تاریخ گزارش: <bdi>{new Date(item.asOf).toISOString().slice(0,10)}</bdi> (UTC)</p><p><b>اقدام:</b> عنوان و توضیح اختصاصی هر محتوا را تکمیل و پیش‌نمایش موتور جست‌وجو را بررسی کن. این کمبود به‌تنهایی افت رتبه را ثابت نمی‌کند.</p></article>
 case 'intake_change':return <article className="insight-card"><span className="insight-source">درخواست‌های ثبت‌شده · مقایسه دو دوره کامل</span><h3>{item.current<item.previous?'کاهش':'افزایش'} درخواست {labels[item.kind]}</h3><p><strong>{n(item.previous)} ← {n(item.current)}</strong> درخواست؛ {pct(Math.abs(item.current-item.previous)/item.previous)} تغییر نسبت به دوره قبل.</p><p className="analytics-caption"><Range {...item.previousWindow}/>؛ <Range {...item.window}/></p><p><b>فرضیه برای بررسی:</b> تغییر تقاضا، کمپین، یا اختلال ثبت فرم محتمل است؛ هیچ‌کدام اثبات نشده.</p><p><b>اقدام:</b> تغییرات کمپین و دسترس‌پذیری فرم را با زمان‌بندی درخواست‌ها مقایسه کن.</p></article>
 case 'followup_review':return <article className="insight-card"><span className="insight-source">ثبت وضعیت تماس · دوره بالغ</span><h3>پیگیری {labels[item.kind]} نیازمند بررسی</h3><p><strong>{n(item.contacted)} از {n(item.received)}</strong> درخواست ({pct(item.contacted/item.received)}) ظرف هفت روز تماس ثبت‌شده دارند.</p><p className="analytics-caption"><Range {...item.window}/>؛ آستانه بررسی داخلی پیشنهادی: ۷۰٪، نه معیار صنعت.</p><p><b>فرضیه:</b> ظرفیت پیگیری یا ثبت‌نشدن تماس ممکن است علت باشد.</p><p><b>اقدام:</b> صف درخواست‌ها و ثبت وضعیت تماس را بررسی کن؛ نرخ استخدام یا فروش از این داده مشخص نیست.</p></article>
 case 'search_ctr_drop':return <article className="insight-card"><span className="insight-source">Search Console · داده واردشده توسط مدیر، نه API تأییدشده</span><h3>افت نرخ کلیک جست‌وجو در دو هفته مقایسه‌شده</h3><p><strong>{pct(item.previousClicks/item.previousImpressions)} ← {pct(item.currentClicks/item.currentImpressions)}</strong>؛ {n(item.previousClicks)} کلیک از {n(item.previousImpressions)} نمایش در دوره قبل و {n(item.currentClicks)} کلیک از {n(item.currentImpressions)} نمایش در دوره اخیر.</p><p className="analytics-caption"><Range {...item.previousWindow}/>؛ <Range {...item.window}/></p><p><b>فرضیه:</b> ترکیب جست‌وجو یا نحوه نمایش نتایج ممکن است تغییر کرده باشد؛ این داده علت را مشخص نمی‌کند.</p><p><b>اقدام:</b> در Search Console، صفحات، عبارت‌ها و عنوان نتایج را با دو بازه مشابه مقایسه کن.</p></article>
 }
}
export default function InsightsPanel(props:{period:AnalyticsPeriod;analytics:AnalyticsSummary|null;followup:FollowupSummary|null;search:SearchSummary|null;traffic:TrafficSummary|null}){
 const signals=deriveInsights(props),coverage=insightCoverage(props)
 return <section className="analytics-panel insights-panel" aria-label="بینش مبتنی بر داده">
  <span className="admin-kicker">KIKIZ / EVIDENCE NOTES</span><h2>بینش‌های قابل‌بررسی</h2>
  <p>این تحلیل بر اساس قواعد شفاف و آمار دریافت‌شده است، نه هوش مصنوعی فعال. فرضیه‌ها علت قطعی نیستند. آستانه‌ها برای اولویت‌بندی بررسی‌اند، نه معیار صنعت یا آزمون آماری.</p>
  <ul className="insights-coverage">
   <li>درخواست‌ها و CMS: {coverage.analytics?'دریافت شده':'در انتظار داده معتبر'}</li>
   <li>ثبت تماس: {coverage.followup?'دریافت شده':'در انتظار داده معتبر'}</li>
   <li>جست‌وجو: {coverage.search===null?'در انتظار داده معتبر':n(coverage.search)+' روز واردشده از '+n(props.period)}</li>
   <li>ترافیک: {coverage.traffic===null?'در انتظار داده معتبر':n(coverage.traffic)+' روز دارای رویداد ثبت‌شده؛ پوشش نامعلوم'}</li>
  </ul>
  {signals.length?<div className="insight-list">{signals.map(item=><InsightCard key={item.id} item={item}/>)}</div>:<p className="analytics-empty">با داده‌های فعلی، هیچ موردی از آستانه‌های بررسی عبور نکرده است. این به معنی عملکرد بدون مشکل نیست؛ برای برخی منابع هنوز داده کافی در دسترس نیست.</p>}
  <p className="analytics-caption">AI Insights: سرویس مدل فعال نشده است. ترافیک رضایت‌محور به‌دلیل پوشش نامعلوم برای استنتاج بازدیدکننده یکتا یا تبدیل استفاده نمی‌شود.</p>
 </section>
}

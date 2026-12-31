import {useEffect,useState} from 'react'
import {ArrowUpLeft,ArrowUpRight,RefreshCw} from 'lucide-react'
import {getPublishedTeam} from './lib/supabase'
import {editorialLocales,type EditorialLocale} from './lib/editorial'
import {teamRoute,type TeamMember} from './lib/team'
import {ProjectMediaImage} from './lib/ProjectMedia'
import {submissionConfig} from './lib/submissions'
import './editorial/thinks-public.css'
import './people.css'
const peopleCopy={
 fa:{team:'تیم کیکیز',talent:'شبکه استعداد کیکیز',home:'خانه',teamHeadline:'کار را آدم‌ها می‌سازند.',teamIntro:'معرفی آدم‌ها و تخصص‌هایی که پشت کار کیکیز هستند.',loading:'در حال دریافت فهرست…',empty:'هنوز عضوی برای این زبان منتشر نشده است.',error:'دریافت فهرست تیم ممکن نیست.',retry:'تلاش دوباره',talentHeadline:'آدم‌ها، قلب مهمان‌نوازی‌اند.',talentIntro:'برای ارتباط حرفه‌ای با نیروهای حوزه رستوران و مهمان‌نوازی؛ نه یک سایت عمومی آگهی استخدام.',disciplines:'حوزه‌های همکاری',roles:['آشپزخانه و آشپزی','سرویس و سالن','نوشیدنی و بار','مدیریت و عملیات','بازاریابی و خلاقیت','منابع انسانی، مالی و پشتیبانی'],note:'ارتباط با شبکه به معنای تضمین استخدام نیست. فرم ثبت درخواست هنوز فعال نیست.',contact:'راه‌های ارتباط با کیکیز'},
 en:{team:'KIKIZ Team',talent:'KIKIZ Talent Network',home:'Home',teamHeadline:'People make the work.',teamIntro:'Meet the people and expertise behind KIKIZ.',loading:'Loading profiles…',empty:'No team profiles have been published in this language yet.',error:'Team profiles are unavailable.',retry:'Try again',talentHeadline:'People are the heart of hospitality.',talentIntro:'A professional connection for restaurant and hospitality talent, not a public job board.',disciplines:'Areas of practice',roles:['Kitchen & culinary','Service & front of house','Beverage & bar','Management & operations','Marketing & creative','HR, finance & support'],note:'Connecting with the network does not guarantee employment. The online application form is not active yet.',contact:'Contact KIKIZ'},
 ar:{team:'فريق كيكيز',talent:'شبكة مواهب كيكيز',home:'الرئيسية',teamHeadline:'الناس يصنعون العمل.',teamIntro:'تعرّف على الأشخاص والخبرات وراء كيكيز.',loading:'جارٍ تحميل الملفات…',empty:'لم تُنشر ملفات الفريق بهذه اللغة بعد.',error:'تعذّر تحميل ملفات الفريق.',retry:'حاول مجدداً',talentHeadline:'الناس هم قلب الضيافة.',talentIntro:'للتواصل المهني مع مواهب المطاعم والضيافة، وليس منصة عامة لإعلانات الوظائف.',disciplines:'مجالات العمل',roles:['المطبخ والطهي','الخدمة وصالة المطعم','المشروبات والبار','الإدارة والعمليات','التسويق والإبداع','الموارد البشرية والمالية والدعم'],note:'التواصل مع الشبكة لا يضمن التوظيف. نموذج التقديم الإلكتروني غير متاح بعد.',contact:'تواصل مع كيكيز'},
 zh:{team:'KIKIZ 团队',talent:'KIKIZ 人才网络',home:'首页',teamHeadline:'工作由人创造。',teamIntro:'认识 KIKIZ 背后的团队与专业能力。',loading:'正在加载成员…',empty:'此语言尚无已发布的团队成员。',error:'无法加载团队成员。',retry:'重试',talentHeadline:'人才是餐饮服务的核心。',talentIntro:'连接餐饮与酒店服务行业的专业人才，而非公开招聘广告平台。',disciplines:'专业领域',roles:['厨房与烹饪','服务与前厅','饮品与吧台','管理与运营','营销与创意','人力资源、财务与支持'],note:'加入联系网络不保证获得工作机会。在线申请表尚未开放。',contact:'联系 KIKIZ'}
} as const
function peopleRoute(kind:'team'|'talent',locale:EditorialLocale){return kind==='team'?teamRoute(locale):locale==='fa'?'/talent':'/talent/'+locale}
export function usePublishedTeam(locale:EditorialLocale,enabled=true){
 const [rows,setRows]=useState<TeamMember[]>([]),[state,setState]=useState<'loading'|'ready'|'error'>('loading'),[retry,setRetry]=useState(0)
 useEffect(()=>{
  if(!enabled)return
  const controller=new AbortController();setState('loading')
  getPublishedTeam(locale,controller.signal).then(result=>{if(!controller.signal.aborted){setRows(result);setState('ready')}}).catch(()=>{if(!controller.signal.aborted){setRows([]);setState('error')}})
  return ()=>controller.abort()
 },[locale,enabled,retry])
 return {rows,state,reload:()=>setRetry(n=>n+1)}
}
function TeamDirectory({locale}:{locale:EditorialLocale}){
 const {rows,state,reload}=usePublishedTeam(locale)
 const copy=peopleCopy[locale]
 useEffect(()=>{const robots=document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');if(robots)robots.content=state==='ready'&&rows.length?'index, follow':'noindex, follow'},[state,rows.length])
 if(state==='loading')return <p role="status">{copy.loading}</p>
 if(state==='error')return <div role="alert" className="people-state">{copy.error}<button type="button" onClick={reload}><RefreshCw size={15}/>{copy.retry}</button></div>
 if(!rows.length)return <p role="status">{copy.empty}</p>
 return <div className="people-directory">{rows.map((member,index)=><article className="people-profile" key={member.id}>
   <span className="people-index" dir="ltr">{String(index+1).padStart(2,'0')}</span>
   {member.portrait_path&&member.portrait_alt?.trim()&&<figure><ProjectMediaImage path={member.portrait_path} alt={member.portrait_alt} locale={locale}/></figure>}
   <div><h2 dir="auto">{member.name}</h2><p className="people-role">{member.role_title}</p>{member.bio&&<p className="people-bio">{member.bio}</p>}</div>
  </article>)}</div>
}
export default function PeoplePage({kind}:{kind:'team'|'talent'}){
 const segment=window.location.pathname.replace(/\/+$/,'').split('/').filter(Boolean)
 const locale=(segment[1]||'fa') as EditorialLocale
 const valid=segment.length<=2&&editorialLocales.some(l=>l.id===locale)
 const language=valid?locale:'fa'
 const copy=peopleCopy[language],isTeam=kind==='team',rtl=language==='fa'||language==='ar'
 const title=isTeam?copy.team:copy.talent,description=isTeam?copy.teamIntro:copy.talentIntro
 const Arrow=rtl?ArrowUpLeft:ArrowUpRight
 useEffect(()=>{
  document.documentElement.lang=language;document.documentElement.dir=rtl?'rtl':'ltr';document.title=title+' | KIKIZ'
  const setMeta=(name:string,content:string)=>{let el=document.head.querySelector<HTMLMetaElement>('meta[name="'+name+'"]');if(!el){el=document.createElement('meta');el.name=name;document.head.appendChild(el)}el.content=content}
  setMeta('description',description);setMeta('robots',valid&&!isTeam?'index, follow':'noindex, follow')
  let canonical=document.head.querySelector<HTMLLinkElement>('link[rel=canonical]');if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.appendChild(canonical)}canonical.href='https://kikiz.ir'+peopleRoute(kind,language)
 },[title,description,language,rtl,valid,kind])
 if(!valid)return <main className="thinks-public-page people-page" dir={rtl?'rtl':'ltr'}><section className="people-content"><h1>404</h1><a href={peopleRoute(kind,'fa')}>{title}</a></section></main>
 return <main className="thinks-public-page people-page" lang={language} dir={rtl?'rtl':'ltr'}>
  <header className="thinks-public-header"><a className="brand-lockup" href="/" aria-label="KIKIZ home" dir="ltr">KIKIZ</a><nav className="thinks-public-nav" aria-label="Navigation"><a href="/">{copy.home}</a><a href={peopleRoute('team',language)} aria-current={isTeam?'page':undefined}>{copy.team}</a><a href={peopleRoute('talent',language)} aria-current={!isTeam?'page':undefined}>{copy.talent}</a></nav><nav className="thinks-lang-nav" aria-label="Languages">{editorialLocales.map(l=><a key={l.id} href={peopleRoute(kind,l.id)} lang={l.id} aria-current={l.id===language?'page':undefined}>{l.id.toUpperCase()}</a>)}</nav></header>
  <section className="people-content"><div className="people-marker" dir="ltr">KIKIZ / PEOPLE / {isTeam?'STUDIO':'TALENT NETWORK'}</div><div className="people-hero"><h1>{(isTeam?copy.teamHeadline:copy.talentHeadline).replace(/[.。]$/,'')}<span>{language==='zh'?'。':'.'}</span></h1><p>{description}</p><svg viewBox="0 0 170 64" aria-hidden="true"><path d="M5 38 Q45 2 82 31 T165 14 M131 6 L165 14 L147 35" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg></div>
  {isTeam?<TeamDirectory locale={language}/>:<><h2 className="people-disciplinary">{copy.disciplines}</h2><div className="people-roles">{copy.roles.map((r,i)=><div key={r}><span dir="ltr">0{i+1}</span><b>{r}</b></div>)}</div><p className="people-note">{submissionConfig().ready?({fa:'ارتباط با شبکه به معنی تضمین استخدام نیست.',en:'An application does not guarantee employment.',ar:'التواصل لا يضمن التوظيف.',zh:'申请并不保证就业。'}[language]):copy.note}</p><a className="people-contact" href={language==='fa'?'/apply':'/apply/'+language}>{({fa:'فرم ثبت درخواست',en:'Application form',ar:'نموذج الطلب',zh:'申请表'}[language])}<Arrow size={18}/></a><a className="people-contact" href="/#contact">{copy.contact}<Arrow size={18}/></a></>}
  </section><footer className="people-footer" dir="ltr">WE CARE ABOUT YOUR BUSINESS. <span>KIKIZ</span></footer>
 </main>
}

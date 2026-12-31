import {useEffect,useRef,useState} from 'react'
import {editorialLocales,type EditorialLocale} from './lib/editorial'
import {submissionConfig,submitPublicInquiry,SubmissionError,submissionDisciplines,type SubmissionKind} from './lib/submissions'
import './editorial/thinks-public.css'
import './people.css'
import './submission.css'
type CaptchaAPI={render:(element:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void}
declare global{interface Window{turnstile?:CaptchaAPI}}
let captchaLoader:Promise<CaptchaAPI>|null=null
function loadCaptcha():Promise<CaptchaAPI>{
 if(window.turnstile)return Promise.resolve(window.turnstile)
 if(captchaLoader)return captchaLoader
 captchaLoader=new Promise<CaptchaAPI>((resolve,reject)=>{
  const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.defer=true
  let timer=0
  const fail=()=>{window.clearTimeout(timer);script.remove();captchaLoader=null;reject(Error('captcha unavailable'))}
  script.onerror=fail
  script.onload=()=>{window.clearTimeout(timer);if(window.turnstile)resolve(window.turnstile);else fail()}
  timer=window.setTimeout(fail,15000);document.head.appendChild(script)
 })
 return captchaLoader
}
function CaptchaWidget({siteKey,action,revision,onToken,onUnavailable}:{siteKey:string;action:string;revision:number;onToken:(value:string)=>void;onUnavailable:(value:boolean)=>void}){
 const mount=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  let disposed=false,id:string|undefined,api:CaptchaAPI|undefined
  onToken('');onUnavailable(false)
  loadCaptcha().then(client=>{
   if(disposed||!mount.current)return
   api=client;id=client.render(mount.current,{sitekey:siteKey,action,language:'auto',size:window.innerWidth<400?'compact':'normal',callback:(value:string)=>{if(!disposed){onToken(value);onUnavailable(false)}},'expired-callback':()=>{if(!disposed){onToken('');onUnavailable(true)}},'error-callback':()=>{if(!disposed){onToken('');onUnavailable(true)}}})
  }).catch(()=>{if(!disposed){onToken('');onUnavailable(true)}})
  return ()=>{disposed=true;if(id&&api)try{api.remove(id)}catch{}}
 },[siteKey,action,revision,onToken,onUnavailable])
 return <div ref={mount} className="submission-captcha"/>
}
const copy={
 fa:{project:'درخواست همکاری',recruit:'درخواست ارتباط با شبکه استعداد',projectIntro:'از مسئله واقعی کسب‌وکار شروع کنیم. اطلاعات اولیه را برای بررسی همکاری ارسال کنید.',recruitIntro:'برای معرفی تخصص و تجربه‌ات به تیم جذب کیکیز؛ ارسال درخواست به معنی تضمین استخدام نیست.',home:'خانه',talent:'شبکه استعداد',unavailable:'ثبت آنلاین در حال حاضر فعال نیست. اطلاعات شخصی شما دریافت نمی‌شود.',contact:'راه‌های ارتباط با کیکیز',name:'نام و نام خانوادگی',email:'ایمیل',phone:'شماره تماس',contactNote:'حداقل یکی از ایمیل یا شماره تماس را وارد کنید.',city:'شهر (اختیاری)',business:'نام کسب‌وکار (اختیاری)',message:'شرح درخواست همکاری',note:'توضیحات تکمیلی (اختیاری)',role:'حوزه تخصص',select:'انتخاب کنید',experience:'سال تجربه (اختیاری)',consent:'اطلاعیه حریم خصوصی را خوانده‌ام و با بررسی درخواست موافقم.',privacy:'اطلاعیه حریم خصوصی',submit:'ارسال درخواست',sending:'در حال ارسال…',success:'درخواست ثبت شد.',successText:'در صورت امکان، تیم کیکیز با شما تماس خواهد گرفت.',captcha:'تأیید امنیتی برای ارسال الزامی است.',retry:'تلاش دوباره',invalid:'اطلاعات واردشده را بررسی کنید.',invalidContact:'ایمیل یا شماره تماس معتبر وارد کنید.',limited:'تعداد درخواست‌ها بیش از حد مجاز است. بعداً امتحان کنید.',error:'ارسال تأیید نشد. دوباره تلاش کنید.',roles:['آشپزخانه و آشپزی','سرویس و سالن','نوشیدنی و بار','مدیریت و عملیات','بازاریابی و خلاقیت','منابع انسانی، مالی و پشتیبانی']},
 en:{project:'Project collaboration',recruit:'Talent network application',projectIntro:'Start with the real question your business faces. Share the initial details for review.',recruitIntro:'Introduce your hospitality experience to KIKIZ Talent Network. An application does not guarantee employment.',home:'Home',talent:'Talent Network',unavailable:'Online submission is not active. We do not collect your personal information here.',contact:'Contact KIKIZ',name:'Full name',email:'Email',phone:'Phone number',contactNote:'Enter at least one valid email or phone number.',city:'City (optional)',business:'Business name (optional)',message:'Project inquiry details',note:'Additional notes (optional)',role:'Area of expertise',select:'Select one',experience:'Years of experience (optional)',consent:'I have read the privacy notice and consent to review of my request.',privacy:'Privacy notice',submit:'Submit request',sending:'Sending…',success:'Request received.',successText:'KIKIZ may contact you if there is a relevant opportunity.',captcha:'Security verification is required.',retry:'Try again',invalid:'Check the information you entered.',invalidContact:'Enter a valid email or phone number.',limited:'Too many requests. Please try later.',error:'Submission was not confirmed. Try again.',roles:['Kitchen & culinary','Service & front of house','Beverage & bar','Management & operations','Marketing & creative','HR, finance & support']},
 ar:{project:'طلب تعاون',recruit:'طلب الانضمام إلى شبكة المواهب',projectIntro:'شارك التفاصيل الأولية لمشروعك من أجل مراجعة إمكانية التعاون.',recruitIntro:'عرّف بخبراتك في الضيافة لفريق كيكيز. إرسال الطلب لا يضمن التوظيف.',home:'الرئيسية',talent:'شبكة المواهب',unavailable:'الإرسال الإلكتروني غير متاح حالياً. لا نجمع بياناتك الشخصية هنا.',contact:'تواصل مع كيكيز',name:'الاسم الكامل',email:'البريد الإلكتروني',phone:'رقم الهاتف',contactNote:'أدخل بريدًا إلكترونيًا أو رقم هاتف صالحًا واحدًا على الأقل.',city:'المدينة (اختياري)',business:'اسم النشاط (اختياري)',message:'تفاصيل طلب التعاون',note:'ملاحظات إضافية (اختياري)',role:'مجال الخبرة',select:'اختر',experience:'سنوات الخبرة (اختياري)',consent:'قرأت إشعار الخصوصية وأوافق على مراجعة طلبي.',privacy:'إشعار الخصوصية',submit:'إرسال الطلب',sending:'جارٍ الإرسال…',success:'تم استلام الطلب.',successText:'قد يتواصل معك فريق كيكيز عند وجود فرصة مناسبة.',captcha:'التحقق الأمني مطلوب.',retry:'حاول مجدداً',invalid:'تحقق من البيانات المدخلة.',invalidContact:'أدخل بريدًا أو رقم هاتف صالحًا.',limited:'طلبات كثيرة. حاول لاحقاً.',error:'لم يتم تأكيد الإرسال. حاول مجدداً.',roles:['المطبخ والطهي','الخدمة وصالة المطعم','المشروبات والبار','الإدارة والعمليات','التسويق والإبداع','الموارد البشرية والمالية والدعم']},
 zh:{project:'项目合作申请',recruit:'人才网络申请',projectIntro:'从业务实际问题出发，提交初步信息以便审核合作。',recruitIntro:'向 KIKIZ 人才网络介绍您的餐饮服务经验。提交申请并不保证就业。',home:'首页',talent:'人才网络',unavailable:'在线提交尚未开放，此处不会收集您的个人信息。',contact:'联系 KIKIZ',name:'姓名',email:'电子邮件',phone:'联系电话',contactNote:'请至少填写一个有效电子邮件或电话号码。',city:'城市（选填）',business:'企业名称（选填）',message:'合作申请详情',note:'补充说明（选填）',role:'专业领域',select:'请选择',experience:'工作年限（选填）',consent:'我已阅读隐私声明，并同意审核我的申请。',privacy:'隐私声明',submit:'提交申请',sending:'正在提交…',success:'申请已接收。',successText:'若有合适的机会，KIKIZ 团队可能会与您联系。',captcha:'提交需要安全验证。',retry:'重试',invalid:'请检查填写的信息。',invalidContact:'请输入有效邮箱或电话号码。',limited:'请求过多，请稍后重试。',error:'提交未确认，请重试。',roles:['厨房与烹饪','服务与前厅','饮品与吧台','管理与运营','营销与创意','人力资源、财务与支持']}
} as const
const routeFor=(kind:SubmissionKind,locale:EditorialLocale)=> (kind==='collaboration'?'/collaborate':'/apply')+(locale==='fa'?'':'/'+locale)
export default function SubmissionPage({kind}:{kind:SubmissionKind}){
 const path=location.pathname.replace(/\/+$/,'').split('/').filter(Boolean),wanted=(path[1]||'fa') as EditorialLocale
 const valid=path.length<=2&&editorialLocales.some(l=>l.id===wanted),locale=valid?wanted:'fa',rtl=locale==='fa'||locale==='ar'
 const t=copy[locale],project=kind==='collaboration',title=project?t.project:t.recruit,intro=project?t.projectIntro:t.recruitIntro
 const cfg=submissionConfig()
 const [token,setToken]=useState(''),[captchaUnavailable,setCaptchaUnavailable]=useState(false),[revision,setRevision]=useState(0),[busy,setBusy]=useState(false),[done,setDone]=useState(false),[error,setError]=useState('')
 const successRef=useRef<HTMLHeadingElement>(null)
 useEffect(()=>{
  document.documentElement.lang=locale;document.documentElement.dir=rtl?'rtl':'ltr';document.title=title+' | KIKIZ'
  for(const [name,content] of [['description',intro],['robots','noindex, follow']]){
   let meta=document.head.querySelector<HTMLMetaElement>('meta[name="'+name+'"]');if(!meta){meta=document.createElement('meta');meta.name=name;document.head.appendChild(meta)}meta.content=content
  }
  let canonical=document.head.querySelector<HTMLLinkElement>('link[rel=canonical]');if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.appendChild(canonical)}canonical.href='https://kikiz.ir'+routeFor(kind,locale)
 },[title,intro,locale,rtl,kind])
 useEffect(()=>{if(done)successRef.current?.focus()},[done])
 async function send(form:HTMLFormElement){
  if(busy||!cfg.ready||!token)return
  setBusy(true);setError('')
  const fd=new FormData(form),value=(k:string)=>String(fd.get(k)??'')
  const body:Record<string,unknown>={kind,locale,full_name:value('full_name'),email:value('email'),phone:value('phone'),city:value('city'),message:value('message'),website:value('website'),privacy_version:cfg.privacyVersion,consent:fd.get('consent')==='on',captcha_token:token}
  if(project)body.business_name=value('business_name')
  else{body.discipline=value('discipline');body.experience_years=value('experience_years')===''?null:Number(value('experience_years'))}
  try{await submitPublicInquiry(body);form.reset();setDone(true)}
  catch(e){const code=e instanceof SubmissionError?e.code:'unavailable';setError(code==='invalid_contact'?t.invalidContact:code==='rate_limited'?t.limited:code==='captcha_invalid'||code==='captcha_required'?t.captcha:code==='invalid_fields'||code==='consent_required'||code==='too_large'?t.invalid:t.error)}
  finally{setToken('');setRevision(n=>n+1);setBusy(false)}
 }
 return <main className="thinks-public-page people-page submission-page" lang={locale} dir={rtl?'rtl':'ltr'}>
 <header className="thinks-public-header"><a className="brand-lockup" href="/" dir="ltr">KIKIZ</a><nav className="thinks-public-nav" aria-label="Navigation"><a href="/">{t.home}</a><a href={locale==='fa'?'/talent':'/talent/'+locale}>{t.talent}</a></nav><nav className="thinks-lang-nav" aria-label="Languages">{editorialLocales.map(l=><a key={l.id} href={routeFor(kind,l.id)} lang={l.id} aria-current={l.id===locale?'page':undefined}>{l.id.toUpperCase()}</a>)}</nav></header>
 <section className="people-content"><div className="people-marker" dir="ltr">KIKIZ / {project?'PROJECT INQUIRY':'TALENT NETWORK'}</div><div className="people-hero"><h1>{valid?title:'404'}<span>.</span></h1><p>{intro}</p></div>
 {!valid||!cfg.ready?<div className="submission-unavailable" role="status"><h2>{t.unavailable}</h2><a className="people-contact" href="/#contact">{t.contact}</a></div>:
 done?<div className="submission-unavailable"><h2 ref={successRef} tabIndex={-1}>{t.success}</h2><p>{t.successText}</p><a href="/">{t.home}</a></div>:
 <form className="public-submission-form" onSubmit={e=>{e.preventDefault();void send(e.currentTarget)}} aria-busy={busy}>
 <fieldset disabled={busy}><legend>{title}</legend><div className="submission-fields">
 <label>{t.name}<input name="full_name" autoComplete="name" required minLength={2} maxLength={120}/></label>
 <label>{t.city}<input name="city" autoComplete="address-level2" maxLength={120}/></label>
 <label>{t.email}<input name="email" type="email" autoComplete="email" dir="ltr" maxLength={254} aria-describedby="submission-contact-note"/></label>
 <label>{t.phone}<input name="phone" type="tel" autoComplete="tel" dir="ltr" maxLength={60} aria-describedby="submission-contact-note"/></label>
 <p className="submission-field-note full" id="submission-contact-note">{t.contactNote}</p>
 {project?<><label className="full">{t.business}<input name="business_name" autoComplete="organization" maxLength={160}/></label><label className="full">{t.message}<textarea name="message" rows={6} required minLength={15} maxLength={2000}/></label></>:<><label>{t.role}<select name="discipline" required defaultValue=""><option value="" disabled>{t.select}</option>{submissionDisciplines.map((d,i)=><option key={d} value={d}>{t.roles[i]}</option>)}</select></label><label>{t.experience}<input name="experience_years" type="number" min={0} max={50} step={1}/></label><label className="full">{t.note}<textarea name="message" rows={4} maxLength={2000}/></label></>}
 <div className="submission-honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
 <label className="submission-consent full"><input name="consent" type="checkbox" required/><span>{t.consent} <a href={cfg.privacyURL} target="_blank" rel="noreferrer">{t.privacy}</a></span></label>
 </div><div className="submission-security"><p>{t.captcha}</p><CaptchaWidget siteKey={cfg.siteKey} action={'kikiz_'+kind} revision={revision} onToken={setToken} onUnavailable={setCaptchaUnavailable}/>
 {captchaUnavailable&&<button type="button" className="people-contact" onClick={()=>setRevision(n=>n+1)}>{t.retry}</button>}
 {error&&<p role="alert" className="submission-error">{error}</p>}
 <button type="submit" className="people-contact submission-submit" disabled={!token||busy}>{busy?t.sending:t.submit}</button></div></fieldset></form>}
 </section><footer className="people-footer" dir="ltr">WE CARE ABOUT YOUR BUSINESS. <span>KIKIZ</span></footer></main>
}

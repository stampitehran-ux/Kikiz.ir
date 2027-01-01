import {useEffect,useRef,useState} from 'react'
import {trafficConfig,trafficSection,trafficPrivacySignal,trafficChoice,saveTrafficChoice,sendTraffic,TRAFFIC_CONSENT_KEY} from './lib/traffic'
import './traffic-consent.css'
const copy={
 fa:{title:'راهنمای حریم خصوصی',body:'با اجازه شما فقط تعداد بازشدن بخش‌های سایت و کلیک لینک همکاری یا استخدام را می‌شماریم. شناسه بازدیدکننده یا اطلاعات فرم ارسال نمی‌شود. عدم پذیرش روی استفاده از سایت اثری ندارد.',accept:'اجازه می‌دهم',decline:'نمی‌پذیرم',policy:'سیاست حریم خصوصی',settings:'تنظیمات آمار'},
 en:{title:'Privacy choices',body:'With your permission, we count section opens and collaboration or recruitment link clicks. No visitor identifier or form details are sent. Declining does not affect the site.',accept:'Allow counts',decline:'Decline',policy:'Privacy policy',settings:'Measurement settings'},
 ar:{title:'خيارات الخصوصية',body:'بإذنك نحسب فتح أقسام الموقع والنقر على روابط التعاون أو التوظيف فقط. لا تُرسل معرّفات الزوار أو بيانات النماذج. الرفض لا يؤثر على استخدام الموقع.',accept:'السماح',decline:'رفض',policy:'سياسة الخصوصية',settings:'إعدادات القياس'},
 zh:{title:'隐私选项',body:'获得您的许可后，我们仅统计网站栏目打开次数和合作或招聘链接点击次数。不发送访客标识或表单信息。拒绝不影响网站使用。',accept:'允许统计',decline:'拒绝',policy:'隐私政策',settings:'统计设置'}
}
type Locale=keyof typeof copy
export default function TrafficConsent(){
 const cfg=trafficConfig(),section=trafficSection(window.location.pathname),blocked=trafficPrivacySignal()
 const [choice,setChoice]=useState(()=>cfg?trafficChoice(cfg.version):null)
 const [open,setOpen]=useState(false),sent=useRef(false)
 const segments=window.location.pathname.split('/'),raw=section==='home'||((section==='about'||section==='services'||section==='projects'||section==='project_detail')&&['fa','en','ar','zh'].includes(segments[1]))?segments[1]:segments[2],locale=(['fa','en','ar','zh'].includes(raw)&&(section!=='project_detail'||segments[2]==='projects')?raw:'fa') as Locale,t=copy[locale]
 useEffect(()=>{
  if(!cfg||!section||blocked||choice!=='yes')return
  // StrictMode remount effects should not double-count a single route load.
  if(!sent.current){sent.current=true;sendTraffic(cfg,section,'view')}
  const click=(e:MouseEvent)=>{
   if(!e.isTrusted||e.defaultPrevented||trafficPrivacySignal())return
   const target=e.target instanceof Element?e.target.closest('a[href]'):null
   if(!target)return
   try{const u=new URL((target as HTMLAnchorElement).href);if(u.origin!==location.origin)return;const destination=trafficSection(u.pathname);if(destination==='apply'||destination==='collaborate')sendTraffic(cfg,section,destination==='apply'?'apply_link':'collaborate_link')}catch{}
  }
  document.addEventListener('click',click)
  return ()=>document.removeEventListener('click',click)
 },[choice,section,blocked]) // fixed build configuration
 useEffect(()=>{
  if(!cfg)return
  const onStorage=(e:StorageEvent)=>{if(e.key===TRAFFIC_CONSENT_KEY||e.key===null)setChoice(trafficChoice(cfg.version))}
  window.addEventListener('storage',onStorage);return ()=>window.removeEventListener('storage',onStorage)
 },[])
 if(!cfg||!section||blocked)return null
 const choose=(v:'yes'|'no')=>{saveTrafficChoice(cfg.version,v);setChoice(v);setOpen(false)}
 return <aside className="traffic-choice" lang={locale} dir={locale==='fa'||locale==='ar'?'rtl':'ltr'} aria-label={t.title}>
  {open||choice===null?<div className="traffic-choice-panel"><h2>{t.title}</h2><p>{t.body}</p><a href={cfg.policy==='/privacy'&&locale!=='fa'?'/privacy/'+locale:cfg.policy}>{t.policy}</a><div className="traffic-choice-actions"><button type="button" onClick={()=>choose('yes')}>{t.accept}</button><button type="button" onClick={()=>choose('no')}>{t.decline}</button></div></div>:<button className="traffic-choice-settings" type="button" onClick={()=>setOpen(true)}>{t.settings}</button>}
 </aside>
}

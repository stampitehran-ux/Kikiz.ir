import {ThemeSwitch} from '../lib/ThemeSwitch'
import {useEffect,useRef,useState} from 'react'
import {LockKeyhole} from 'lucide-react'
import {beginAdminRecovery,exchangeAdminRecovery,updateRecoveredPassword,cancelAdminRecovery} from '../lib/admin-recovery'
import '../admin-projects.css'
import './admin-recovery.css'
const login='/admin/projects/'
type View='request'|'sent'|'checking'|'password'|'complete'
export default function AdminRecoveryPage(){
 const [initial]=useState(()=>({code:new URLSearchParams(location.search).get('code'),unexpected:!!location.hash||new URLSearchParams(location.search).has('error')}))
 const [view,setView]=useState<View>(initial.code?'checking':'request')
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[confirmation,setConfirmation]=useState('')
 const [busy,setBusy]=useState(false),[error,setError]=useState(initial.unexpected?'لینک بازیابی معتبر نیست. دوباره درخواست بدهید.':''),[notice,setNotice]=useState('')
 // Never store this bearer token in browser storage, URL or the admin session.
 const token=useRef(''),started=useRef(false),revision=useRef(0)
 useEffect(()=>{
  document.documentElement.lang='fa';document.documentElement.dir='rtl';document.title='بازیابی رمز مدیر | KIKIZ Studio'
  for(const [name,content] of [['robots','noindex, nofollow'],['referrer','no-referrer']]){
   let meta=document.head.querySelector<HTMLMetaElement>('meta[name="'+name+'"]')
   if(!meta){meta=document.createElement('meta');meta.name=name;document.head.appendChild(meta)}meta.content=content
  }
  if(started.current)return
  started.current=true
  if(location.search||location.hash)history.replaceState(null,'',location.pathname)
  if(initial.unexpected){setView('request');return}
  if(!initial.code)return
  const attempt=revision.current
  void exchangeAdminRecovery(initial.code).then(value=>{if(attempt!==revision.current){void cancelAdminRecovery(value);return}token.current=value;setView('password');setError('')}).catch(e=>{if(attempt===revision.current){setView('request');setError(e instanceof Error?e.message:'تأیید لینک ممکن نشد.')}})
 },[initial])
 useEffect(()=>{
  const clearUnexpected=()=>{
   if(!location.search&&!location.hash)return
   revision.current++
   history.replaceState(null,'',location.pathname)
   if(token.current){void cancelAdminRecovery(token.current);token.current=''}
   setView('request');setPassword('');setConfirmation('');setError('لینک بازیابی معتبر نیست. دوباره درخواست بدهید.')
  }
  window.addEventListener('hashchange',clearUnexpected);window.addEventListener('popstate',clearUnexpected)
  return ()=>{window.removeEventListener('hashchange',clearUnexpected);window.removeEventListener('popstate',clearUnexpected)}
 },[])
 async function send(){
  setBusy(true);setError('');setNotice('')
  try{await beginAdminRecovery(email);setView('sent');setEmail('')}
  catch(e){setError(e instanceof Error?e.message:'ارسال ممکن نیست.')}
  finally{setBusy(false)}
 }
 async function save(){
  if(!token.current||password!==confirmation){setError('رمز و تکرار آن یکسان نیستند.');return}
  setBusy(true);setError('')
  try{const revoked=await updateRecoveredPassword(token.current,password);token.current='';setView('complete');setNotice(revoked?'':'رمز تغییر کرد، اما تأیید خروج از نشست بازیابی دریافت نشد.')}
  catch(e){setError(e instanceof Error?e.message:'تغییر رمز ناموفق بود.')}
  finally{setBusy(false);setPassword('');setConfirmation('')}
 }
 return <main className="admin-projects admin-login-shell" dir="rtl"><section className="admin-login-card recovery-card">
  <a href={login} className="admin-brand" dir="ltr"><span className="admin-brand-mark">K</span><span>KIKIZ <small>STUDIO</small></span></a>
  <ThemeSwitch locale="fa"/>
  <span className="admin-kicker">PRIVATE WORKSPACE / PASSWORD RECOVERY</span>
  <h1>{view==='password'?'تعیین رمز جدید':view==='complete'?'رمز تغییر کرد':'بازیابی رمز مدیریت'}</h1>
  {error&&<p role="alert" className="admin-error">{error}</p>}
  {notice&&<p role="status">{notice}</p>}
  {view==='request'&&<><p>ایمیل حساب مدیر را وارد کنید. اگر حساب و تنظیمات بازیابی معتبر باشند، پیام بازیابی ارسال می‌شود.</p><form onSubmit={e=>{e.preventDefault();void send()}}><label>ایمیل کاری<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><button className="admin-primary-button" disabled={busy}>{busy?'در حال درخواست…':'درخواست ایمیل بازیابی'}</button></form></>}
  {view==='sent'&&<div role="status"><p>اگر حساب معتبر باشد، ایمیل بازیابی ارسال می‌شود. لینک را در همین مرورگر باز کنید. پوشه اسپم را هم بررسی کنید.</p><button className="admin-secondary-button" type="button" onClick={()=>setView('request')}>درخواست دوباره</button></div>}
  {view==='checking'&&<p role="status">در حال تأیید لینک با سرور…</p>}
  {view==='password'&&<form onSubmit={e=>{e.preventDefault();void save()}}><p>رمزی جدید، یکتا و حداقل ۱۲ کاراکتری انتخاب کنید.</p><label>رمز جدید<input type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={password} onChange={e=>setPassword(e.target.value)}/></label><label>تکرار رمز جدید<input type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={confirmation} onChange={e=>setConfirmation(e.target.value)}/></label><button className="admin-primary-button" disabled={busy}>{busy?'در حال تغییر…':'ذخیره رمز جدید'}</button></form>}
  {view==='complete'&&<p role="status">اکنون با رمز جدیدت وارد مدیریت شو.</p>}
  <a className="admin-recovery-link" href={login}>بازگشت به ورود مدیر</a>
  <span className="admin-login-foot"><LockKeyhole size={14}/> رمز یا لینک بازیابی را با دیگران به اشتراک نگذارید.</span>
 </section></main>
}

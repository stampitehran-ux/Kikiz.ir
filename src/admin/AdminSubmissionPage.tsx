import {useEffect,useState} from 'react'
import {Check,RefreshCw,Inbox} from 'lucide-react'
import {AdminLogin,AdminSessionCheck,AdminWorkspace,useAdminAccess} from './AdminWorkspace'
import {listAdminSubmissions,updateAdminSubmissionStatus} from '../lib/supabase'
import {submissionStatuses,submissionStatusLabels,disciplineLabels,SUBMISSION_PAGE_SIZE,type SubmissionKind,type SubmissionStatus,type SubmissionRecord} from '../lib/submissions'
import './admin-submissions.css'
const date=(v:string)=>{const d=new Date(v);return Number.isFinite(d.getTime())?new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Tehran'}).format(d):'—'}
export default function AdminSubmissionPage({kind}:{kind:SubmissionKind}){
 const collaboration=kind==='collaboration',title=collaboration?'درخواست‌های همکاری':'درخواست‌های استخدام'
 const {user,setUser,logout,checking,notice}=useAdminAccess(title)
 const [filter,setFilter]=useState<SubmissionStatus|'all'>('all'),[offset,setOffset]=useState(0),[revision,setRevision]=useState(0)
 const [rows,setRows]=useState<SubmissionRecord[]>([]),[selectedId,setSelectedId]=useState<string|null>(null)
 const [status,setStatus]=useState<SubmissionStatus>('new'),[loading,setLoading]=useState(false),[saving,setSaving]=useState(false)
 const [error,setError]=useState(''),[message,setMessage]=useState('')
 const selected=rows.find(r=>r.id===selectedId)
 useEffect(()=>{
  if(!user){setRows([]);setSelectedId(null);return}
  const controller=new AbortController();setLoading(true);setError('');setMessage('');setRows([]);setSelectedId(null)
  listAdminSubmissions(kind,filter,offset,controller.signal).then(result=>{
   if(controller.signal.aborted)return
   setRows(result);setSelectedId(result[0]?.id??null);setStatus(result[0]?.status??'new')
  }).catch(()=>{if(!controller.signal.aborted)setError('دریافت درخواست‌ها ممکن نیست. اتصال و سطح دسترسی را بررسی کنید.')})
   .finally(()=>{if(!controller.signal.aborted)setLoading(false)})
  return ()=>controller.abort()
 },[user,kind,filter,offset,revision])
 function choose(r:SubmissionRecord){if(saving)return;setSelectedId(r.id);setStatus(r.status);setError('');setMessage('')}
 async function save(){
  if(!selected||saving||status===selected.status)return
  setSaving(true);setError('');setMessage('')
  try{
   const updated=await updateAdminSubmissionStatus(selected,status)
   if(filter!=='all'&&updated.status!==filter){
    const remaining=rows.filter(r=>r.id!==updated.id);setRows(remaining);setSelectedId(remaining[0]?.id??null);setStatus(remaining[0]?.status??'new')
   }else{setRows(r=>r.map(item=>item.id===updated.id?updated:item));setStatus(updated.status)}
   setMessage('وضعیت درخواست ذخیره شد.')
  }catch(e){setError(e instanceof Error&&e.message.includes('تأیید نشد')?e.message:'ذخیره وضعیت ممکن نیست. دوباره بارگیری کنید.')}
  finally{setSaving(false)}
 }
 if(checking)return <AdminSessionCheck/>
 if(!user)return <AdminLogin onLogin={setUser} notice={notice}/>
 return <AdminWorkspace section={collaboration?'inquiries':'recruitment'} user={user} onLogout={logout}>
  <div className="admin-content admin-submissions"><div className="admin-heading"><div><span className="admin-kicker">PRIVATE INBOX / {collaboration?'PROJECT':'TALENT'}</span><h1>{title}</h1><p>فقط برای مدیر مجاز؛ اطلاعات شخصی را خارج از گردش کاری به اشتراک نگذارید.</p></div><div className="admin-heading-actions"><button type="button" className="admin-secondary-button" disabled={loading||saving} onClick={()=>setRevision(n=>n+1)}><RefreshCw size={16}/> تازه‌سازی</button></div></div>
  {error&&<p role="alert" className="admin-error">{error}</p>}{message&&<p role="status" className="admin-success">{message}</p>}
  <div className="admin-editor-layout"><section className="admin-project-list" aria-label="صندوق درخواست‌ها"><div className="admin-list-heading"><div><h2>صندوق درخواست‌ها</h2><span>{rows.length} در این صفحه</span></div><Inbox size={17}/></div>
  <label className="submission-filter">وضعیت<select value={filter} disabled={loading||saving} onChange={e=>{setFilter(e.target.value as SubmissionStatus|'all');setOffset(0)}}><option value="all">همه وضعیت‌ها</option>{submissionStatuses.map(s=><option key={s} value={s}>{submissionStatusLabels[s]}</option>)}</select></label>
  {loading?<p className="admin-empty">در حال بارگیری…</p>:!rows.length?<p className="admin-empty">{error?'فهرست در دسترس نیست.':'درخواستی در این صفحه وجود ندارد.'}</p>:<div className="admin-list-items">{rows.map(r=><button type="button" key={r.id} disabled={saving} className={'admin-project-item '+(selectedId===r.id?'selected':'')} aria-pressed={selectedId===r.id} onClick={()=>choose(r)}><span className="admin-project-name"><b dir="auto">{r.full_name}</b><small>{submissionStatusLabels[r.status]} · {date(r.created_at)}</small></span></button>)}</div>}
  <div className="submission-pagination"><button className="admin-secondary-button" disabled={!offset||loading||saving} onClick={()=>setOffset(n=>Math.max(0,n-SUBMISSION_PAGE_SIZE))}>قبلی</button><span>صفحه {Math.floor(offset/SUBMISSION_PAGE_SIZE)+1}</span><button className="admin-secondary-button" disabled={rows.length<SUBMISSION_PAGE_SIZE||loading||saving} onClick={()=>setOffset(n=>n+SUBMISSION_PAGE_SIZE)}>بعدی</button></div></section>
  <section className="admin-form-panel">{selected?<><div className="admin-form-top"><div><span className="admin-kicker">PRIVATE REQUEST</span><h2 dir="auto">{selected.full_name}</h2><p>{date(selected.created_at)} · {selected.locale.toUpperCase()}</p></div><span className="admin-draft-label">{submissionStatusLabels[selected.status]}</span></div>
  <div className="admin-form-section"><div className="admin-section-heading"><span>01</span><div><h3>اطلاعات ثبت‌شده</h3><p>این فیلدها فقط خواندنی هستند.</p></div></div><dl className="submission-detail">
  <div><dt>ایمیل</dt><dd dir="ltr">{selected.email||'—'}</dd></div><div><dt>تلفن</dt><dd dir="ltr">{selected.phone||'—'}</dd></div><div><dt>شهر</dt><dd>{selected.city||'—'}</dd></div>
  {collaboration?<div><dt>نام کسب‌وکار</dt><dd dir="auto">{selected.business_name||'—'}</dd></div>:<><div><dt>حوزه کاری</dt><dd>{selected.discipline?disciplineLabels[selected.discipline]:'—'}</dd></div><div><dt>سال تجربه</dt><dd>{selected.experience_years??'—'}</dd></div></>}
  <div className="full"><dt>توضیحات</dt><dd dir="auto">{selected.message||'—'}</dd></div><div className="full"><dt>رضایت ثبت‌شده</dt><dd>{date(selected.consent_at)} · <span dir="ltr">{selected.privacy_version}</span></dd></div></dl></div>
  <div className="admin-form-section"><div className="admin-section-heading"><span>02</span><div><h3>پیگیری درخواست</h3><p>تغییر وضعیت در سوابق ثبت می‌شود.</p></div></div><label className="submission-filter">وضعیت پیگیری<select value={status} disabled={saving} onChange={e=>setStatus(e.target.value as SubmissionStatus)}>{submissionStatuses.map(s=><option key={s} value={s}>{submissionStatusLabels[s]}</option>)}</select></label><button type="button" className="admin-primary-button" disabled={saving||status===selected.status} onClick={()=>void save()}><Check size={16}/>{saving?'در حال ذخیره…':'ذخیره وضعیت'}</button></div>
  </>:<p className="admin-empty">درخواستی را از فهرست انتخاب کنید.</p>}</section></div></div>
 </AdminWorkspace>
}

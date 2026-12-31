import {useEffect,useMemo,useState} from 'react'
import {Archive,Check,FilePlus2,RefreshCw,Search,Trash2,Users} from 'lucide-react'
import {AdminLogin,AdminSessionCheck,AdminWorkspace,useAdminAccess} from './AdminWorkspace'
import {MediaBrowser} from './MediaLibrary'
import {ProjectMediaImage} from '../lib/ProjectMedia'
import {listTeamMembers,saveTeamMember,deleteTeamMember} from '../lib/supabase'
import {emptyTeamMember,validateTeamMember,type TeamMember} from '../lib/team'
import {editorialLocales,editorialStatuses,type EditorialStatus,type EditorialLocale} from '../lib/editorial'
export default function AdminTeamPage(){
 const {user,setUser,logout,checking,notice}=useAdminAccess('مدیریت اعضای تیم')
 const [rows,setRows]=useState<TeamMember[]>([]),[draft,setDraft]=useState<TeamMember|null>(null)
 const [query,setQuery]=useState(''),[busy,setBusy]=useState(false),[dirty,setDirty]=useState(false)
 const [error,setError]=useState(''),[message,setMessage]=useState(''),[picker,setPicker]=useState(false)
 const filtered=useMemo(()=>rows.filter(r=>(r.name+' '+r.role_title+' '+r.slug).toLowerCase().includes(query.toLowerCase().trim())),[rows,query])
 const canLeave=()=>!busy&&(!dirty||window.confirm('تغییرات ذخیره نشده‌اند. از این پرونده خارج شوید؟'))
 function clear(){setError('');setMessage('')}
 async function reload(){
  setBusy(true);clear();setPicker(false)
  try{const data=await listTeamMembers();setRows(data);setDraft(data[0]??null);setDirty(false)}
  catch(e){setError(e instanceof Error?e.message:'دریافت اعضا ناموفق بود.')}
  finally{setBusy(false)}
 }
 useEffect(()=>{if(user)void reload()},[user])
 useEffect(()=>{if(!dirty&&!busy)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[dirty,busy])
 function select(t:TeamMember){if(canLeave()){setDraft({...t});setPicker(false);setDirty(false);clear()}}
 function create(){if(canLeave()){setDraft(emptyTeamMember());setPicker(false);setDirty(true);clear()}}
 function field<K extends keyof TeamMember>(key:K,value:TeamMember[K]){setDraft(t=>t?{...t,[key]:value}:t);setDirty(true);clear()}
 async function persist(status:EditorialStatus){
  if(!draft||busy)return
  const next={...draft,status},problem=validateTeamMember(next)
  if(problem){setError(problem);setMessage('');return}
  setBusy(true);clear();setPicker(false)
  try{const saved=await saveTeamMember(next);setRows(r=>[saved,...r.filter(x=>x.id!==saved.id)]);setDraft(saved);setDirty(false);setMessage(status==='published'?'پرونده منتشر شد.':status==='archived'?'پرونده بایگانی شد.':'پیش‌نویس ذخیره شد.')}
  catch(e){setError(e instanceof Error?e.message:'ذخیره ناموفق بود.')}
  finally{setBusy(false)}
 }
 async function remove(){
  if(!draft?.id||busy||!window.confirm('پرونده عضو تیم حذف شود؟'))return
  setBusy(true);clear();setPicker(false)
  try{await deleteTeamMember(draft);const remaining=rows.filter(t=>t.id!==draft.id);setRows(remaining);setDraft(remaining[0]??null);setDirty(false);setMessage('پرونده حذف شد.')}
  catch(e){setError(e instanceof Error?e.message:'حذف ناموفق بود.')}
  finally{setBusy(false)}
 }
 if(checking)return <AdminSessionCheck/>
  if(!user)return <AdminLogin onLogin={setUser} notice={notice}/>
 const locale=editorialLocales.find(l=>l.id===draft?.locale)??editorialLocales[0]
 return <AdminWorkspace section="team" user={user} onLogout={()=>{if(canLeave())logout()}} count={rows.length}>
  <div className="admin-content"><div className="admin-heading"><div><span className="admin-kicker">PEOPLE / STUDIO</span><h1>اعضای تیم</h1><p>فقط اطلاعات حرفه‌ای تأییدشده برای معرفی عمومی؛ نه پرونده پرسنلی یا اطلاعات تماس خصوصی.</p></div><div className="admin-heading-actions"><button className="admin-secondary-button" type="button" disabled={busy} onClick={()=>{if(canLeave())void reload()}}><RefreshCw size={15}/> بازخوانی</button><button className="admin-primary-button" type="button" disabled={busy} onClick={create}><FilePlus2 size={15}/> عضو جدید</button></div></div>
  {error&&<p className="admin-error" role="alert">{error}</p>}{message&&<p role="status" className="admin-success">{message}</p>}
  <div className="admin-editor-layout"><section className="admin-project-list" aria-label="فهرست تیم"><div className="admin-list-heading"><div><h2>فهرست تیم</h2><span>{filtered.length} پرونده</span></div><Users size={16}/></div><label className="admin-search"><Search size={15}/><input aria-label="جست‌وجوی تیم" value={query} onChange={e=>setQuery(e.target.value)}/></label>
  <div className="admin-list-items">{filtered.map(t=><button type="button" key={t.id} disabled={busy} className={'admin-project-item '+(t.id===draft?.id?'selected':'')} onClick={()=>select(t)}><span className="admin-project-name"><b dir="auto">{t.name||t.slug}</b><small>{editorialStatuses[t.status]} · {t.locale.toUpperCase()}</small></span><i className={t.status==='published'?'published':''}/></button>)}{!filtered.length&&<p className="admin-empty">پرونده‌ای وجود ندارد.</p>}</div></section>
  <section className="admin-form-panel">{draft?<><div className="admin-form-top"><div><span className="admin-kicker">TEAM PROFILE</span><h2 dir="auto">{draft.name||'پرونده جدید'}</h2></div><span className="admin-draft-label">{editorialStatuses[draft.status]}</span></div>
  <fieldset className="admin-project-fields" disabled={busy}><legend className="admin-project-visually-hidden">ویرایش عضو تیم</legend>
   <div className="admin-form-section"><div className="admin-section-heading"><span>01</span><div><h3>هویت حرفه‌ای</h3><p>هر زبان پرونده انتشار مستقل دارد؛ شناسه و زبان پس از ذخیره ثابت هستند.</p></div></div>
   <div className="admin-fields-grid"><label>نام نمایشی<input dir={locale.dir} value={draft.name} maxLength={160} onChange={e=>field('name',e.target.value)}/></label><label>سمت اجرایی<input dir={locale.dir} value={draft.role_title} maxLength={160} onChange={e=>field('role_title',e.target.value)}/></label><label>شناسه (slug)<input dir="ltr" value={draft.slug} disabled={!!draft.id} onChange={e=>field('slug',e.target.value.toLowerCase())}/></label><label>زبان<select value={draft.locale} disabled={!!draft.id} onChange={e=>field('locale',e.target.value as EditorialLocale)}>{editorialLocales.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label><label>ترتیب نمایش<input type="number" value={draft.sort_order} onChange={e=>field('sort_order',Number(e.target.value))}/></label><label className="full">معرفی حرفه‌ای<textarea rows={5} dir={locale.dir} maxLength={3000} value={draft.bio} onChange={e=>field('bio',e.target.value)}/></label></div></div>
   <div className="admin-form-section"><div className="admin-section-heading"><span>02</span><div><h3>تصویر حرفه‌ای</h3><p>فقط تصویر تأییدشده برای انتشار عمومی.</p></div></div>
   {draft.portrait_path&&<div className="media-preview"><ProjectMediaImage path={draft.portrait_path} alt={draft.portrait_alt||'تصویر عضو'} admin/></div>}
   <div className="admin-heading-actions"><button type="button" className="admin-secondary-button" onClick={()=>setPicker(p=>!p)}>انتخاب تصویر از کتابخانه</button>{draft.portrait_path&&<button type="button" className="admin-secondary-button" onClick={()=>{field('portrait_path',null);field('portrait_alt','')}}>حذف تصویر</button>}</div>
   {picker&&<MediaBrowser excluded={draft.portrait_path?[draft.portrait_path]:[]} onSelect={path=>{field('portrait_path',path);field('portrait_alt','');setPicker(false)}}/>}
   {draft.portrait_path&&<div className="admin-fields-grid"><label className="full">توضیح جایگزین تصویر<input dir={locale.dir} value={draft.portrait_alt} maxLength={300} onChange={e=>field('portrait_alt',e.target.value)}/></label></div>}</div>
  </fieldset><div className="admin-form-actions"><span>{busy?'در حال ذخیره…':dirty?'تغییرات ذخیره نشده':'نسخه ذخیره‌شده'}</span><div><button type="button" className="admin-secondary-button" disabled={busy||!draft.id} onClick={()=>void remove()}><Trash2 size={14}/> حذف</button><button type="button" className="admin-secondary-button" disabled={busy||!draft.id||draft.status==='archived'} onClick={()=>void persist('archived')}><Archive size={14}/> بایگانی</button><button className="admin-secondary-button" type="button" disabled={busy} onClick={()=>void persist('draft')}>{draft.status==='published'?'لغو انتشار':'ذخیره پیش‌نویس'}</button><button type="button" className="admin-primary-button" disabled={busy} onClick={()=>void persist('published')}><Check size={14}/> {draft.status==='published'?'به‌روزرسانی انتشار':'انتشار'}</button></div></div></>:<div className="admin-empty">برای شروع یک پرونده بسازید.</div>}</section></div></div>
 </AdminWorkspace>
}

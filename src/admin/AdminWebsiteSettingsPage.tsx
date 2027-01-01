import { useEffect, useState, type FormEvent } from 'react'
import { AdminLogin, AdminSessionCheck, AdminWorkspace, useAdminAccess } from './AdminWorkspace'
import { editorialLocales } from '../lib/editorial'
import { listWebsiteVersions, restoreAdminSession, publishWebsiteVersion, removeWebsiteVersion, saveWebsiteDraft, settingsConflict,
  type VersionedWebsiteEntry, type WebsiteEntry } from '../lib/supabase'
import { contactChannels, contactOwners, readWebsiteContact, readWebsiteSettings,
  type SettingsLocale, type WebsiteContact, type WebsiteSettings } from '../lib/website-settings'

const ownerLabel = {brand:'برند',ardalan:'اردلان',erfan:'عرفان'}
const channelLabel = {email:'ایمیل',phone:'تلفن',social:'شبکهٔ اجتماعی'}

function entryKey(row:WebsiteEntry) {
  return 'owner_key' in row ? row.owner_key+'/'+row.contact_key : 'brand-settings'
}
function emptySettings(locale:SettingsLocale):WebsiteSettings {
  return {locale,status:'draft',brand_name:'',brand_copy:'',seo_title:'',seo_description:''}
}
function emptyContact(locale:SettingsLocale):WebsiteContact {
  return {locale,status:'draft',owner_key:'brand',contact_key:'',label:'',channel:'email',destination:''}
}

function Editor({initial,draft,published,busy,direction,onAction,onDirty}:{
  initial:WebsiteEntry
  draft?:VersionedWebsiteEntry
  published?:VersionedWebsiteEntry
  busy:boolean
  direction:'ltr'|'rtl'
  onAction:(action:'save'|'publish'|'withdraw'|'delete',value:WebsiteEntry)=>Promise<boolean>
  onDirty:(dirty:boolean)=>void
}) {
  const [fields,setFields]=useState<WebsiteEntry>(initial)
  const [dirty,setDirty]=useState(false)
  const [invalid,setInvalid]=useState(false)
  function change(next:WebsiteEntry) {
    setFields(next)
    setDirty(true)
    onDirty(true)
    setInvalid(false)
  }
  async function save(event:FormEvent) {
    event.preventDefault()
    const value='owner_key' in fields ? readWebsiteContact(fields,'draft') : readWebsiteSettings(fields,'draft')
    if(!value){setInvalid(true);return}
    if(await onAction('save',value)){setDirty(false);onDirty(false)}
  }
  const contact='owner_key' in fields ? fields : null
  return <form className="admin-form-panel" onSubmit={event=>void save(event)}>
    <div className="admin-form-top"><h2>{contact?'اطلاعات تماس':'هویت و سئوی برند'}</h2>
      <span className="admin-draft-label">{published?'نسخهٔ منتشرشده دارد':'منتشر نشده'}</span></div>
    <fieldset className="admin-project-fields" disabled={busy}>
      <legend className="admin-project-visually-hidden">ویرایش پیش‌نویس</legend>
      <div className="admin-form-section"><div className="admin-fields-grid">
      {'owner_key' in fields ? <>
        <label>مالک تماس<select value={fields.owner_key} disabled={!!draft||!!published}
          onChange={e=>change({...fields,owner_key:e.target.value as WebsiteContact['owner_key']})}>
          {contactOwners.map(owner=><option key={owner} value={owner}>{ownerLabel[owner]}</option>)}</select></label>
        <label>شناسهٔ تماس<input dir="ltr" required maxLength={64} value={fields.contact_key} disabled={!!draft||!!published}
          onChange={e=>change({...fields,contact_key:e.target.value.toLowerCase()})}/></label>
        <label>عنوان تماس<input dir={direction} required maxLength={120} value={fields.label}
          onChange={e=>change({...fields,label:e.target.value})}/></label>
        <label>نوع تماس<select value={fields.channel}
          onChange={e=>change({...fields,channel:e.target.value as WebsiteContact['channel']})}>
          {contactChannels.map(channel=><option key={channel} value={channel}>{channelLabel[channel]}</option>)}</select></label>
        <label className="full">نشانی تماس<input dir="ltr" required maxLength={512} value={fields.destination}
          onChange={e=>change({...fields,destination:e.target.value})}/></label>
      </> : <>
        <label>نام برند<input dir={direction} required maxLength={160} value={fields.brand_name}
          onChange={e=>change({...fields,brand_name:e.target.value})}/></label>
        <label className="full">معرفی برند<textarea dir={direction} rows={4} maxLength={3000} value={fields.brand_copy}
          onChange={e=>change({...fields,brand_copy:e.target.value})}/></label>
        <label>عنوان سئو<input dir={direction} maxLength={160} value={fields.seo_title}
          onChange={e=>change({...fields,seo_title:e.target.value})}/></label>
        <label>توضیح سئو<textarea dir={direction} maxLength={320} value={fields.seo_description}
          onChange={e=>change({...fields,seo_description:e.target.value})}/></label>
      </>}
      </div></div>
    </fieldset>
    {invalid&&<p className="admin-error" role="alert">شناسه، متن یا نشانی تماس معتبر نیست. نشانی باید با نوع تماس سازگار باشد.</p>}
    <div className="admin-form-actions">
      <span>{busy?'در حال انجام…':dirty?'تغییرات ذخیره نشده':'پیش‌نویس'}</span>
      <div>
        {draft&&<button type="button" className="admin-secondary-button" disabled={busy||dirty}
          onClick={()=>{if(window.confirm('پیش‌نویس حذف شود؟'))void onAction('delete',fields)}}>حذف پیش‌نویس</button>}
        {published&&<button type="button" className="admin-secondary-button" disabled={busy||dirty}
          onClick={()=>{if(window.confirm('انتشار این نسخه لغو شود؟'))void onAction('withdraw',fields)}}>لغو انتشار</button>}
        <button type="submit" className="admin-secondary-button" disabled={busy}>ذخیره پیش‌نویس</button>
        <button type="button" className="admin-primary-button" disabled={busy||dirty||!draft}
          onClick={()=>{if(window.confirm('همین نسخهٔ ذخیره‌شده منتشر شود؟'))void onAction('publish',fields)}}>انتشار نسخهٔ ذخیره‌شده</button>
      </div>
    </div>
  </form>
}

function SettingsScreen() {
  const [locale,setLocale]=useState<SettingsLocale>('fa')
  const [selected,setSelected]=useState('brand-settings')
  const [rows,setRows]=useState<VersionedWebsiteEntry[]>([])
  const [ready,setReady]=useState(false)
  const [busy,setBusy]=useState(false)
  const [dirty,setDirty]=useState(false)
  const [revision,refresh]=useState(0)
  const [error,setError]=useState('')
  const [message,setMessage]=useState('')
  const [preview,setPreview]=useState<VersionedWebsiteEntry[]|null>(null)
  const canLeave=()=>!busy&&(!dirty||window.confirm('تغییرات ذخیره نشده‌اند. ادامه می‌دهید؟'))
  useEffect(()=>{
    const controller=new AbortController()
    setRows([]);setReady(false);setError('');setMessage('');setPreview(null)
    listWebsiteVersions(locale,controller.signal).then(data=>{
      if(!controller.signal.aborted){setRows(data);setReady(true)}
    }).catch(()=>{
      if(!controller.signal.aborted)setError('بارگیری تنظیمات ناموفق بود. اتصال و دسترسی مدیر را بررسی کنید.')
    })
    return ()=>controller.abort()
  },[locale,revision])
  useEffect(()=>{
    if(!dirty&&!busy)return
    const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=''}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[dirty,busy])
  const draft=rows.find(row=>entryKey(row)===selected&&row.status==='draft')
  const published=rows.find(row=>entryKey(row)===selected&&row.status==='published')
  const initial:WebsiteEntry=draft??(published ? {...published,status:'draft'} :
    selected==='brand-settings' ? emptySettings(locale) : emptyContact(locale))
  const contacts=new Map(rows.filter(row=>'owner_key' in row).map(row=>[entryKey(row),row as WebsiteContact]))

  function pick(key:string) {
    if(canLeave()){setSelected(key);setDirty(false);setMessage('');setError('')}
  }
  async function action(kind:'save'|'publish'|'withdraw'|'delete',value:WebsiteEntry) {
    if(busy||!ready)return false
    setBusy(true);setError('');setMessage('');setPreview(null)
    try {
      if(kind==='save'&&!draft&&rows.some(row=>row.status==='draft'&&entryKey(row)===entryKey(value))) {
        throw new Error(settingsConflict)
      }
      const result=kind==='save' ? await saveWebsiteDraft(value,draft?.updated_at??null)
        : kind==='publish'&&draft ? await publishWebsiteVersion(draft,published??null)
        : kind==='withdraw'&&published ? await removeWebsiteVersion(published)
        : kind==='delete'&&draft ? await removeWebsiteVersion(draft) : null
      if(!result)return false
      if('published' in result){
        setRows(current=>[...current.filter(row=>entryKey(row)!==entryKey(result.published)),result.draft,result.published])
      } else setRows(current=>{
        const remaining=current.filter(row=>entryKey(row)!==entryKey(result)||row.status!==result.status)
        return kind==='delete'||kind==='withdraw' ? remaining : [...remaining,result]
      })
      if(kind==='save'&&!('published' in result))setSelected(entryKey(result))
      if(kind==='delete'&&!published && selected!=='brand-settings')setSelected('new-contact')
      setDirty(false)
      setMessage({save:'پیش‌نویس ذخیره شد.',publish:'نسخهٔ ذخیره‌شده منتشر شد.',withdraw:'انتشار لغو شد.',delete:'پیش‌نویس حذف شد.'}[kind])
      return true
    } catch(cause) {
      setError(cause instanceof Error&&cause.message===settingsConflict ? settingsConflict :
        'تغییر ثبت نشد. اتصال، نشست مدیر و مقدار فیلدها را بررسی کنید.')
      return false
    } finally{setBusy(false)}
  }

  async function openPreview() {
    if(busy)return
    setBusy(true);setError('');setMessage('');setPreview(null)
    try {
      if(!await restoreAdminSession())throw new Error('Invalid session')
      const versions=await listWebsiteVersions(locale,undefined,'draft')
      setPreview(versions.filter(row=>row.status==='draft'&&row.locale===locale))
    } catch {
      setError('پیش‌نمایش در دسترس نیست. نشست مدیر و اتصال را بررسی کنید.')
    } finally{setBusy(false)}
  }

  return <div className="admin-content">
    <div className="admin-heading"><div><h1>تنظیمات وب‌سایت</h1><p>فقط راه‌های تماس حرفه‌ای تأییدشده را برای انتشار وارد کنید.</p></div>
      <div className="admin-heading-actions"><button type="button" className="admin-secondary-button"
        disabled={busy} onClick={()=>{if(canLeave()){setDirty(false);refresh(n=>n+1)}}}>بازخوانی تنظیمات</button>
        <button type="button" className="admin-secondary-button" disabled={busy||!ready}
          onClick={()=>void openPreview()}>پیش‌نمایش پیش‌نویس</button></div></div>
    <div className="admin-project-fields"><div className="admin-fields-grid"><label>زبان تنظیمات<select value={locale} disabled={busy}
      onChange={e=>{if(canLeave()){setReady(false);setLocale(e.target.value as SettingsLocale);setSelected('brand-settings');setDirty(false)}}}>
      {editorialLocales.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div></div>
    {error&&<p role="alert" className="admin-error">{error}</p>}
    {message&&<p role="status" className="admin-success">{message}</p>}
    {!ready&&!error&&<p role="status">در حال دریافت تنظیمات…</p>}
    {preview&&<section className="admin-form-panel" aria-labelledby="settings-preview-heading">
      <div className="admin-form-top"><h2 id="settings-preview-heading">پیش‌نمایش خصوصی پیش‌نویس</h2>
        <button type="button" className="admin-secondary-button" onClick={()=>setPreview(null)}>بستن پیش‌نمایش</button></div>
      <div className="admin-form-section" lang={locale} dir={editorialLocales.find(item=>item.id===locale)?.dir??'rtl'}>
        {preview.length===0&&<p>پیش‌نویسی برای این زبان پیدا نشد.</p>}
        {preview.map(row=>'owner_key' in row ?
          <p key={entryKey(row)}>{ownerLabel[row.owner_key]} · {row.label} <bdi>{row.destination}</bdi></p> :
          <div key={entryKey(row)}><h3>{row.brand_name}</h3><p>{row.brand_copy}</p>
            <p>{row.seo_title}</p><p>{row.seo_description}</p></div>)}
      </div>
    </section>}
    {ready&&<div className="admin-editor-layout">
      <section className="admin-project-list" aria-label="بخش‌های تنظیمات">
        <div className="admin-list-heading"><h2>بخش‌ها</h2></div>
        <div className="admin-list-items">
          <button type="button" className="admin-project-item" aria-pressed={selected==='brand-settings'} onClick={()=>pick('brand-settings')}>تنظیمات برند</button>
          {[...contacts].map(([key,row])=><button key={key} type="button" className="admin-project-item" aria-pressed={selected===key}
            onClick={()=>pick(key)}>{ownerLabel[row.owner_key]} · {row.label}</button>)}
          <button type="button" className="admin-project-item" aria-pressed={selected==='new-contact'} onClick={()=>pick('new-contact')}>افزودن راه تماس</button>
        </div>
      </section>
      <Editor key={locale+'/'+selected+'/'+revision+'/'+(draft?.updated_at??'new')} initial={initial} draft={draft} published={published}
        busy={busy} direction={editorialLocales.find(item=>item.id===locale)?.dir??'rtl'} onAction={action} onDirty={setDirty}/>
    </div>}
  </div>
}

export default function AdminWebsiteSettingsPage() {
  const {user,setUser,logout,checking,notice}=useAdminAccess('تنظیمات وب‌سایت')
  if(checking)return <AdminSessionCheck/>
  if(!user)return <AdminLogin onLogin={setUser} notice={notice}/>
  return <AdminWorkspace section="settings" user={user} onLogout={logout}><SettingsScreen/></AdminWorkspace>
}

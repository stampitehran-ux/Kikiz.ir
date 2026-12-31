import { ProjectMediaImage, ProjectMediaLink } from './lib/ProjectMedia'
import {MediaBrowser} from './admin/MediaLibrary'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Archive, Check, FilePlus2, ImagePlus, Search, Settings2, Trash2, UploadCloud } from 'lucide-react'
import { getProjects, ProjectRecord, removeProject, saveProject, uploadProjectImage } from './lib/supabase'
import { AdminLogin, AdminSessionCheck, AdminWorkspace, useAdminAccess } from './admin/AdminWorkspace'
import { MAX_PROJECT_IMAGES,projectImageCount,validateImageFile,validateProjectMedia } from './lib/project-media'

const emptyRecord = (sort_order: number): ProjectRecord => ({
  slug: '', name: '', category: '', status: 'draft', intro: '', challenge: '', approach: '',
  services: [], outcomes: [], hero_media_path: null, gallery: [], quote: null,
  seo_title: '', seo_description: '', sort_order,
})
const splitLines = (value: string) => value.split('\n').map(item => item.trim()).filter(Boolean)

export default function AdminProjectsPage() {
  const { user, setUser, logout,checking,notice } = useAdminAccess('مدیریت پروژه‌ها')
  const [records, setRecords] = useState<ProjectRecord[]>([])
  const savedRecords = useRef<ProjectRecord[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeNew, setActiveNew] = useState(false)
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [showSettings, setShowSettings] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [mediaPicker,setMediaPicker]=useState<'cover'|'gallery'|null>(null)
  useEffect(()=>setMediaPicker(null),[activeId,activeNew])
  const uploading = useRef(false)
  const active = activeNew ? records.find(item => item.id === '__new__') ?? emptyRecord(records.length * 10 + 10) : records.find(item => item.id === activeId) ?? records[0]
  const filtered = useMemo(() => records.filter(record => record.name.toLowerCase().includes(query.toLowerCase())), [records, query])
  const filledCount = records.filter(record => [record.intro, record.challenge, record.approach, record.hero_media_path, ...record.services, ...record.outcomes].some(Boolean)).length

  async function load() {
    setBusy(true); setError('')
    try {
      const rows = await getProjects(true)
      savedRecords.current=rows
      setRecords(rows)
      setActiveId(current => current && rows.some(row => row.id === current) ? current : rows[0]?.id ?? null)
      setActiveNew(false)
      setDirty(false)
    } catch (e) { setError(e instanceof Error ? e.message : 'بارگذاری پروژه‌ها ناموفق بود.') }
    finally { setBusy(false) }
  }
  useEffect(() => { if (user) void load() }, [user])

  useEffect(()=>{
    if(!dirty&&!busy)return
    const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=''}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[dirty,busy])
  const canLeave=()=>!busy&&!uploading.current&&(!dirty||window.confirm('تغییرات ذخیره نشده‌اند. از پرونده خارج شوید؟'))
  const mediaCount=active?projectImageCount(active):0

  function update<K extends keyof ProjectRecord>(key: K, value: ProjectRecord[K]) {
    if (!active || busy || uploading.current) return
    if (activeNew) setRecords(current => current.map(item => item.id === '__new__' ? { ...item, [key]: value } : item))
    else setRecords(current => current.map(item => item.id === active.id ? { ...item, [key]: value } : item))
    setDirty(true); setMessage('')
  }
  function newProject() {
    if(!canLeave())return
    const next = emptyRecord((records.length + 1) * 10)
    next.id = '__new__'
    next.name = 'پروژه جدید'
    next.slug = 'new-project-' + (records.length + 1)
    setRecords([...savedRecords.current, next])
    setActiveId('__new__'); setActiveNew(true); setDirty(true); setMessage('')
  }
  async function persist(status?: ProjectRecord['status']) {
    if (!active||busy||uploading.current) return
    const mediaError=validateProjectMedia(active)
    if(mediaError){setError(mediaError);return}
    if (!active.name.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(active.slug)) {
      setError('نام پروژه و شناسه‌ی معتبر انگلیسی (slug) الزامی است.'); return
    }
    if (status === 'published' && !active.intro.trim()) {
      setError('برای انتشار، ابتدا معرفی کوتاه و واقعی پروژه را وارد کنید.'); return
    }
    setBusy(true); setError(''); setMessage('')
    try {
      const saved = await saveProject({ ...active, status: status ?? active.status, published_at: status === 'published' ? active.status==='published'?(active.published_at??new Date().toISOString()):new Date().toISOString() : status==='draft'||status==='archived'?null:active.published_at })
      const next=[...savedRecords.current.filter(item=>item.id!==saved.id),saved].sort((a,b)=>a.sort_order-b.sort_order)
      savedRecords.current=next;setRecords(next)
      setActiveId(saved.id ?? null); setActiveNew(false); setDirty(false)
      setMessage(status === 'published' ? 'پروژه منتشر شد و در سایت قابل مشاهده است.' : status === 'archived' ? 'پرونده بایگانی شد.' : status === 'draft' && active.status === 'published' ? 'پروژه از انتشار خارج شد.' : 'پیش‌نویس در دیتابیس ذخیره شد.')
    } catch (e) { setError(e instanceof Error ? e.message : 'ذخیره‌سازی ناموفق بود.') }
    finally { setBusy(false) }
  }
  async function uploadImages(files: File[], gallery=false) {
    if(!files.length||!active||busy||uploading.current)return
    const selected=active
    const allowed=MAX_PROJECT_IMAGES-projectImageCount(selected)+(gallery?0:selected.hero_media_path?1:0)
    if(files.length>allowed||(!gallery&&files.length!==1)){
      setError('هر پروژه حداکثر ۳ تصویر (مجموع تصویر اصلی و گالری) دارد. تعداد فایل‌ها را کمتر کنید.')
      setMessage('');return
    }
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(selected.slug)){
      setError('پیش از آپلود، شناسه معتبر پروژه را وارد کنید.');return
    }
    uploading.current=true;setBusy(true);setError('');setMessage('')
    const successful:string[]=[]
    try {
      // Check the entire selection before uploading any file.
      await Promise.all(files.map(validateImageFile))
      for(const file of files)successful.push(await uploadProjectImage(file,selected.slug))
      setMessage(successful.length+' تصویر در کتابخانه رسانه ذخیره شد. برای ثبت ارتباط با پرونده، تغییرات را ذخیره کنید.')
    }catch(e){
      setError((e instanceof Error?e.message:'آپلود تصویر ناموفق بود.')+(successful.length?'؛ '+successful.length+' تصویر موفق بود و به پرونده اضافه شد.':''))
    }finally{
      if(successful.length){
        setRecords(current=>current.map(record=>record.id===selected.id
          ?gallery?{...record,gallery:[...record.gallery,...successful.map(path=>({path,alt:selected.name+' — تصویر پروژه'}))]}
          :{...record,hero_media_path:successful[0]}
          :record))
        setDirty(true)
      }
      uploading.current=false;setBusy(false)
    }
  }
  function selectRecord(record:ProjectRecord){
    if(record.id===active?.id||!canLeave())return
    if(dirty)setRecords([...savedRecords.current])
    setActiveId(record.id??null);setActiveNew(false);setDirty(false);setMessage('');setError('')
  }
  async function deleteActive() {
    if (busy || uploading.current || !active?.id || active.id === '__new__' || !window.confirm('این پرونده برای همیشه حذف شود؟')) return
    setBusy(true)
    try { await removeProject(active.id,active.updated_at); await load(); setMessage('پرونده حذف شد.') }
    catch (e) { setError(e instanceof Error ? e.message : 'حذف پروژه ناموفق بود.') }
    finally { setBusy(false) }
  }

  if(checking)return <AdminSessionCheck/>
  if (!user) return <AdminLogin onLogin={setUser} notice={notice}/>

  return <AdminWorkspace section="projects" user={user} onLogout={()=>{if(canLeave())logout()}} count={records.length} onSettings={() => setShowSettings(value => !value)}>
      <div className="admin-content">
        <div className="admin-heading"><div><span className="admin-kicker">CONTENT WORKSPACE / 01</span><h1>پروژه‌ها</h1><p>پرونده‌ها مستقیماً در دیتابیس ذخیره می‌شوند و فقط با انتشار مدیر در سایت نمایش داده می‌شوند.</p></div><div className="admin-heading-actions"><button className="admin-secondary-button" type="button" onClick={() => setShowSettings(value => !value)}><Settings2 size={15} /> تنظیمات</button><button className="admin-primary-button" type="button" disabled={busy} onClick={newProject}><FilePlus2 size={15} /> پروژه جدید</button></div></div>
        <div className="admin-notice"><span className="admin-notice-mark">i</span><p><b>مدیریت محتوا از طریق Supabase انجام می‌شود.</b> ذخیره‌سازی، وضعیت انتشار و آپلود رسانه با سطح دسترسی مدیر انجام می‌شود.</p><span className="admin-notice-code" dir="ltr">LIVE DATABASE</span></div>
        {error && <p className="admin-error" role="alert">{error}</p>}
        {message && <p className="admin-success" role="status"><Check size={15} /> {message}</p>}
        <div className="admin-stat-strip"><div><span>کل پروژه‌ها</span><strong>{records.length.toString().padStart(2,'0')}</strong></div><div><span>دارای محتوا</span><strong>{filledCount.toString().padStart(2,'0')}</strong></div><div><span>پیش‌نویس</span><strong>{records.filter(r=>r.status==='draft').length.toString().padStart(2,'0')}</strong></div><div><span>منتشرشده</span><strong>{records.filter(r=>r.status==='published').length.toString().padStart(2,'0')}</strong></div></div>
        <div className="admin-editor-layout">
          <section className="admin-project-list" aria-label="فهرست پروژه‌ها"><div className="admin-list-heading"><div><h2>فهرست پروژه‌ها</h2><span>{filtered.length} پرونده</span></div><button type="button" aria-label="افزودن پروژه" disabled={busy} onClick={newProject}><FilePlus2 size={16}/></button></div><label className="admin-search"><Search size={15}/><input aria-label="جست‌وجوی پروژه" value={query} onChange={event=>setQuery(event.target.value)} placeholder="جست‌وجوی پروژه..."/></label><div className="admin-list-items">{filtered.map((record,index)=><button type="button" key={record.id} className={'admin-project-item '+(active?.id===record.id?'selected':'')} disabled={busy} onClick={()=>selectRecord(record)}><span className="admin-project-number">{String(index+1).padStart(2,'0')}</span><span className="admin-project-name"><b dir="ltr">{record.name}</b><small>{record.category||'بدون دسته‌بندی'}</small></span><i className={record.status==='published'?'published':''}/></button>)}</div><div className="admin-list-foot">PROJECT DIRECTORY / LIVE</div></section>
          <section className="admin-form-panel">
            {active ? <>
              <div className="admin-form-top"><div><span className="admin-kicker">PROJECT FILE / {String(records.findIndex(r=>r.id===active.id)+1).padStart(3,'0')}</span><h2 dir="ltr">{active.name}</h2><p>ویرایش پرونده‌ی متصل به دیتابیس</p></div><span className={'admin-draft-label '+(active.status==='published'?'is-published':'')}><i/>{active.status==='published'?'منتشرشده':active.status==='archived'?'بایگانی':'پیش‌نویس'}</span></div>
              <fieldset disabled={busy} className="admin-project-fields"><legend className="admin-project-visually-hidden">ویرایش پرونده</legend><div className="admin-form-section"><div className="admin-section-heading"><span>01</span><div><h3>اطلاعات پایه</h3><p>شناسه‌ی URL پس از ایجاد، ثابت نگه داشته شود.</p></div></div><div className="admin-fields-grid"><label>نام پروژه<input value={active.name} onChange={e=>update('name',e.target.value)}/></label><label>دسته‌بندی<input value={active.category} onChange={e=>update('category',e.target.value)}/></label><label>شناسه صفحه (slug)<input dir="ltr" value={active.slug} disabled={!!active.id&&active.id!=="__new__"} onChange={e=>update('slug',e.target.value)}/></label><label>ترتیب نمایش<input type="number" value={active.sort_order} onChange={e=>update('sort_order',Number(e.target.value))}/></label></div></div>
              <div className="admin-form-section"><div className="admin-section-heading"><span>02</span><div><h3>روایت پروژه</h3><p>محتوای خالی منتشر نمی‌شود.</p></div></div><div className="admin-fields-grid"><label className="full">معرفی کوتاه<textarea rows={3} value={active.intro} onChange={e=>update('intro',e.target.value)}/></label><label className="full">مسئله و زمینه<textarea rows={3} value={active.challenge} onChange={e=>update('challenge',e.target.value)}/></label><label className="full">رویکرد کیکیز<textarea rows={3} value={active.approach} onChange={e=>update('approach',e.target.value)}/></label><label>حوزه‌های همکاری <small>هر مورد در یک خط</small><textarea rows={4} value={active.services.join('\n')} onChange={e=>update('services',splitLines(e.target.value))}/></label><label>نتایج و دستاوردها <small>هر مورد در یک خط</small><textarea rows={4} value={active.outcomes.join('\n')} onChange={e=>update('outcomes',splitLines(e.target.value))}/></label></div></div>
              <div className="admin-form-section"><div className="admin-section-heading"><span>03</span><div><h3>تصاویر پروژه</h3><p>حداکثر ۳ تصویر، شامل تصویر اصلی و گالری؛ هر فایل حداکثر ۱۰ مگابایت.</p></div></div>
                <p className="admin-media-count" aria-live="polite">{mediaCount} از {MAX_PROJECT_IMAGES} تصویر</p>
                <div className="admin-heading-actions"><button type="button" className="admin-secondary-button" disabled={busy||(!active.hero_media_path&&mediaCount>=MAX_PROJECT_IMAGES)} onClick={()=>setMediaPicker(mediaPicker==='cover'?null:'cover')}>انتخاب تصویر اصلی از کتابخانه</button><button type="button" className="admin-secondary-button" disabled={busy||mediaCount>=MAX_PROJECT_IMAGES} onClick={()=>setMediaPicker(mediaPicker==='gallery'?null:'gallery')}>افزودن از کتابخانه</button></div>
                {mediaPicker&&<MediaBrowser disabled={busy||(mediaPicker==='gallery'?mediaCount>=MAX_PROJECT_IMAGES:!active.hero_media_path&&mediaCount>=MAX_PROJECT_IMAGES)} excluded={[...(active.hero_media_path?[active.hero_media_path]:[]),...active.gallery.map(item=>item.path)]} onSelect={path=>{if(mediaPicker==='cover')update('hero_media_path',path);else if(mediaCount<MAX_PROJECT_IMAGES)update('gallery',[...active.gallery,{path,alt:active.name+' — تصویر پروژه'}]);setMediaPicker(null)}}/>}
                <p className="admin-media-warning">فقط تصاویر غیرمحرمانه و تأییدشده برای انتشار را انتخاب کنید. تا تأیید عملی دسترسی فایل در محیط مورد استفاده، تصاویر محرمانه اضافه نکنید. حذف از پرونده، پیوند تصویر را حذف می‌کند نه خود فایل.</p>
                <div className="admin-media-upload">
                  <div>{active.hero_media_path?<ProjectMediaImage path={active.hero_media_path} alt="تصویر اصلی پروژه" admin/>:<span>تصویر اصلی انتخاب نشده</span>}
                    <label className="admin-secondary-button" aria-disabled={busy||(!active.hero_media_path&&mediaCount>=MAX_PROJECT_IMAGES)}><UploadCloud size={15}/> انتخاب تصویر اصلی<input aria-label="انتخاب تصویر اصلی" type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy||(!active.hero_media_path&&mediaCount>=MAX_PROJECT_IMAGES)} onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value='';void uploadImages(files)}}/></label>
                    {active.hero_media_path&&<button type="button" className="admin-secondary-button" onClick={()=>update('hero_media_path',null)}>حذف تصویر اصلی</button>}
                  </div>
                  <div><label className="admin-secondary-button" aria-disabled={busy||mediaCount>=MAX_PROJECT_IMAGES}><ImagePlus size={15}/> افزودن به گالری<input aria-label="افزودن به گالری" type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple disabled={busy||mediaCount>=MAX_PROJECT_IMAGES} onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value='';void uploadImages(files,true)}}/></label>
                    <ul>{active.gallery.map((item,index)=><li key={item.path}><ProjectMediaLink path={item.path}/><button type="button" aria-label={'حذف تصویر گالری '+(index+1)} onClick={()=>update('gallery',active.gallery.filter((_,i)=>i!==index))}>حذف</button></li>)}</ul>
                  </div>
                </div>
              </div>
              <div className="admin-form-section"><div className="admin-section-heading"><span>04</span><div><h3>بهینه‌سازی جست‌وجو</h3><p>عنوان و توضیح اختصاصی برای موتورهای جست‌وجو</p></div></div><div className="admin-fields-grid"><label className="full">SEO title<input value={active.seo_title} onChange={e=>update('seo_title',e.target.value)}/></label><label className="full">Meta description<textarea rows={2} value={active.seo_description} onChange={e=>update('seo_description',e.target.value)}/></label></div></div>
              </fieldset>
              <div className="admin-form-actions"><span>{busy?'در حال ارتباط با سرور…':dirty?'تغییرات ذخیره‌نشده':message||'همگام با دیتابیس'}</span><div><button type="button" className="admin-secondary-button" disabled={busy||!active.id||active.id==='__new__'} onClick={()=>void deleteActive()}><Trash2 size={14}/> حذف</button><button type="button" className="admin-secondary-button" disabled={busy||!active.id||active.id==='__new__'||active.status==='archived'} onClick={()=>void persist('archived')}><Archive size={14}/> بایگانی</button><button type="button" className="admin-secondary-button" disabled={busy} onClick={()=>void persist('draft')}>{active.status==='published'?'لغو انتشار':'ذخیره پیش‌نویس'}</button><button type="button" className="admin-primary-button" disabled={busy} onClick={()=>void persist('published')}><Check size={14}/> {active.status==='published'?'به‌روزرسانی انتشار':'انتشار'}</button></div></div>
            </> : <div className="admin-empty">برای شروع یک پروژه انتخاب کنید.</div>}
          </section>
        </div>
        {showSettings&&<div className="admin-settings-panel"><b>تنظیمات انتشار و دسترسی</b><p>دسترسی مدیر از طریق نقش امن Supabase کنترل می‌شود. ثبت‌نام عمومی در رابط مدیریت وجود ندارد.</p></div>}
      </div>
  </AdminWorkspace>
}

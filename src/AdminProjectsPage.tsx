import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Check, ChevronDown, FilePlus2, ImagePlus, LayoutDashboard, LockKeyhole, LogOut, Save, Search, Settings2, Trash2, UploadCloud } from 'lucide-react'
import { getProjects, ProjectRecord, readSession, removeProject, saveProject, signIn, signOut, uploadProjectImage, publicMediaUrl } from './lib/supabase'
import './admin-projects.css'

const emptyRecord = (sort_order: number): ProjectRecord => ({
  slug: '', name: '', category: '', status: 'draft', intro: '', challenge: '', approach: '',
  services: [], outcomes: [], hero_media_path: null, gallery: [], quote: null,
  seo_title: '', seo_description: '', sort_order,
})
const splitLines = (value: string) => value.split('\n').map(item => item.trim()).filter(Boolean)

export default function AdminProjectsPage() {
  const [user, setUser] = useState(readSession()?.user ?? null)
  const [records, setRecords] = useState<ProjectRecord[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeNew, setActiveNew] = useState(false)
  const [query, setQuery] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [showSettings, setShowSettings] = useState(false)
  const [dirty, setDirty] = useState(false)
  const active = activeNew ? records.find(item => item.id === '__new__') ?? emptyRecord(records.length * 10 + 10) : records.find(item => item.id === activeId) ?? records[0]
  const filtered = useMemo(() => records.filter(record => record.name.toLowerCase().includes(query.toLowerCase())), [records, query])
  const filledCount = records.filter(record => [record.intro, record.challenge, record.approach, record.hero_media_path, ...record.services, ...record.outcomes].some(Boolean)).length

  useEffect(() => {
    document.documentElement.lang = 'fa'
    document.documentElement.dir = 'rtl'
    document.title = 'مدیریت پروژه‌ها | KIKIZ Studio'
  }, [])

  async function load() {
    setBusy(true); setError('')
    try {
      const rows = await getProjects(true)
      setRecords(rows)
      setActiveId(current => current && rows.some(row => row.id === current) ? current : rows[0]?.id ?? null)
      setActiveNew(false)
    } catch (e) { setError(e instanceof Error ? e.message : 'بارگذاری پروژه‌ها ناموفق بود.') }
    finally { setBusy(false) }
  }
  useEffect(() => { if (user) void load() }, [user])

  function update<K extends keyof ProjectRecord>(key: K, value: ProjectRecord[K]) {
    if (!active) return
    if (activeNew) setRecords(current => current.map(item => item.id === '__new__' ? { ...item, [key]: value } : item))
    else setRecords(current => current.map(item => item.id === active.id ? { ...item, [key]: value } : item))
    setDirty(true); setMessage('')
  }
  function newProject() {
    const next = emptyRecord((records.length + 1) * 10)
    next.id = '__new__'
    next.name = 'پروژه جدید'
    next.slug = 'new-project-' + (records.length + 1)
    setRecords(current => [...current, next])
    setActiveId('__new__'); setActiveNew(true); setDirty(true); setMessage('')
  }
  async function persist(status?: ProjectRecord['status']) {
    if (!active) return
    if (!active.name.trim() || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(active.slug)) {
      setError('نام پروژه و شناسه‌ی معتبر انگلیسی (slug) الزامی است.'); return
    }
    if (status === 'published' && !active.intro.trim()) {
      setError('برای انتشار، ابتدا معرفی کوتاه و واقعی پروژه را وارد کنید.'); return
    }
    setBusy(true); setError(''); setMessage('')
    try {
      const saved = await saveProject({ ...active, status: status ?? active.status, published_at: status === 'published' ? new Date().toISOString() : active.published_at })
      setRecords(current => [...current.filter(item => item.id !== '__new__' && item.id !== saved.id), saved].sort((a,b) => a.sort_order - b.sort_order))
      setActiveId(saved.id ?? null); setActiveNew(false); setDirty(false)
      setMessage(status === 'published' ? 'پروژه منتشر شد و در سایت قابل مشاهده است.' : status === 'draft' && active.status === 'published' ? 'پروژه از انتشار خارج شد.' : 'پیش‌نویس در دیتابیس ذخیره شد.')
    } catch (e) { setError(e instanceof Error ? e.message : 'ذخیره‌سازی ناموفق بود.') }
    finally { setBusy(false) }
  }
  async function upload(file: File | undefined, gallery = false) {
    if (!file || !active) return
    setBusy(true); setError('')
    try {
      const path = await uploadProjectImage(file, active.slug || 'new-project')
      if (gallery) {
        setRecords(current => current.map(record => record.id === active.id ? { ...record, gallery: [...record.gallery, { path, alt: active.name + ' — تصویر پروژه' }] } : record))
        setDirty(true)
      } else update('hero_media_path', path)
      setMessage('تصویر در کتابخانه رسانه ذخیره شد. برای ثبت ارتباط آن با پرونده، تغییرات را ذخیره کنید.')
    } catch (e) { setError(e instanceof Error ? e.message : 'آپلود تصویر ناموفق بود.') }
    finally { setBusy(false) }
  }
  async function deleteActive() {
    if (!active?.id || active.id === '__new__' || !window.confirm('این پرونده برای همیشه حذف شود؟')) return
    setBusy(true)
    try { await removeProject(active.id); await load(); setMessage('پرونده حذف شد.') }
    catch (e) { setError(e instanceof Error ? e.message : 'حذف پروژه ناموفق بود.') }
    finally { setBusy(false) }
  }

  if (!user) return <main className="admin-projects admin-login-shell" dir="rtl">
    <section className="admin-login-card">
      <a className="admin-brand" href="/" dir="ltr"><span className="admin-brand-mark">K</span><span>KIKIZ <small>STUDIO</small></span></a>
      <span className="admin-kicker">PRIVATE WORKSPACE / AUTHENTICATED ACCESS</span>
      <h1>ورود به مدیریت کیکیز</h1>
      <p>این بخش فقط برای اعضای مجاز تیم مدیریت در دسترس است.</p>
      <form onSubmit={async event => { event.preventDefault(); setBusy(true); setError(''); try { const account = await signIn(email, password); setUser(account) } catch (e) { setError(e instanceof Error ? e.message : 'ورود ناموفق بود.') } finally { setBusy(false) } }}>
        <label>ایمیل کاری<input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} /></label>
        <label>رمز عبور<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /></label>
        {error && <p className="admin-error">{error}</p>}
        <button className="admin-primary-button" disabled={busy}>{busy ? 'در حال بررسی…' : 'ورود امن'} <ArrowRight size={15} /></button>
      </form>
      <span className="admin-login-foot"><LockKeyhole size={14} /> ثبت‌نام عمومی غیرفعال است؛ حساب مدیر باید از پنل امن Supabase ساخته و نقش مدیریتی دریافت کند.</span>
    </section>
  </main>

  return <main className="admin-projects" dir="rtl">
    <aside className="admin-sidebar">
      <a className="admin-brand" href="/" dir="ltr"><span className="admin-brand-mark">K</span><span>KIKIZ <small>STUDIO</small></span></a>
      <div className="admin-workspace"><span className="admin-workspace-dot" /> فضای مدیریت کیکیز <ChevronDown size={14} /></div>
      <span className="admin-nav-label">مدیریت محتوا</span>
      <span className="admin-nav-item is-muted"><LayoutDashboard size={17} /> نمای کلی</span>
      <a className="admin-nav-item active" href="/admin/projects"><FilePlus2 size={17} /> پروژه‌ها <span>{records.length}</span></a>
      <span className="admin-nav-item is-muted"><ImagePlus size={17} /> کتابخانه رسانه</span>
      <a className="admin-nav-item" href="#settings" onClick={event => { event.preventDefault(); setShowSettings(value => !value) }}><Settings2 size={17} /> تنظیمات محتوا</a>
      <div className="admin-sidebar-bottom"><LockKeyhole size={15} /><span>{user.email}<br /><b>دسترسی احراز هویت‌شده</b></span></div>
    </aside>
    <section className="admin-main">
      <header className="admin-topbar"><div><span className="admin-breadcrumb">محتوا /</span> پروژه‌ها</div><div className="admin-topbar-right"><span className="admin-mode"><i /> اتصال زنده</span><a href="/projects">مشاهده سایت <ArrowRight size={14} /></a><button type="button" className="admin-signout" onClick={() => { signOut(); setUser(null) }}><LogOut size={14} /> خروج</button></div></header>
      <div className="admin-content">
        <div className="admin-heading"><div><span className="admin-kicker">CONTENT WORKSPACE / 01</span><h1>پروژه‌ها</h1><p>پرونده‌ها مستقیماً در دیتابیس ذخیره می‌شوند و فقط با انتشار مدیر در سایت نمایش داده می‌شوند.</p></div><div className="admin-heading-actions"><button className="admin-secondary-button" type="button" onClick={() => setShowSettings(value => !value)}><Settings2 size={15} /> تنظیمات</button><button className="admin-primary-button" type="button" onClick={newProject}><FilePlus2 size={15} /> پروژه جدید</button></div></div>
        <div className="admin-notice"><span className="admin-notice-mark">i</span><p><b>اتصال زنده به Supabase فعال است.</b> ذخیره‌سازی، وضعیت انتشار و آپلود رسانه با سطح دسترسی مدیر انجام می‌شود.</p><span className="admin-notice-code" dir="ltr">LIVE DATABASE</span></div>
        {error && <p className="admin-error" role="alert">{error}</p>}
        {message && <p className="admin-success" role="status"><Check size={15} /> {message}</p>}
        <div className="admin-stat-strip"><div><span>کل پروژه‌ها</span><strong>{records.length.toString().padStart(2,'0')}</strong></div><div><span>دارای محتوا</span><strong>{filledCount.toString().padStart(2,'0')}</strong></div><div><span>پیش‌نویس</span><strong>{records.filter(r=>r.status==='draft').length.toString().padStart(2,'0')}</strong></div><div><span>منتشرشده</span><strong>{records.filter(r=>r.status==='published').length.toString().padStart(2,'0')}</strong></div></div>
        <div className="admin-editor-layout">
          <aside className="admin-project-list"><div className="admin-list-heading"><div><h2>فهرست پروژه‌ها</h2><span>{filtered.length} پرونده</span></div><button type="button" aria-label="افزودن پروژه" onClick={newProject}><FilePlus2 size={16}/></button></div><label className="admin-search"><Search size={15}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="جست‌وجوی پروژه..."/></label><div className="admin-list-items">{filtered.map((record,index)=><button type="button" key={record.id} className={'admin-project-item '+(active?.id===record.id?'selected':'')} onClick={()=>{setActiveId(record.id??null);setActiveNew(false);setDirty(false);setMessage('')}}><span className="admin-project-number">{String(index+1).padStart(2,'0')}</span><span className="admin-project-name"><b dir="ltr">{record.name}</b><small>{record.category||'بدون دسته‌بندی'}</small></span><i className={record.status==='published'?'published':''}/></button>)}</div><div className="admin-list-foot">PROJECT DIRECTORY / LIVE</div></aside>
          <section className="admin-form-panel">
            {active ? <>
              <div className="admin-form-top"><div><span className="admin-kicker">PROJECT FILE / {String(records.findIndex(r=>r.id===active.id)+1).padStart(3,'0')}</span><h2 dir="ltr">{active.name}</h2><p>ویرایش پرونده‌ی متصل به دیتابیس</p></div><span className={'admin-draft-label '+(active.status==='published'?'is-published':'')}><i/>{active.status==='published'?'منتشرشده':active.status==='archived'?'بایگانی':'پیش‌نویس'}</span></div>
              <div className="admin-form-section"><div className="admin-section-heading"><span>01</span><div><h3>اطلاعات پایه</h3><p>شناسه‌ی URL پس از ایجاد، ثابت نگه داشته شود.</p></div></div><div className="admin-fields-grid"><label>نام پروژه<input value={active.name} onChange={e=>update('name',e.target.value)}/></label><label>دسته‌بندی<input value={active.category} onChange={e=>update('category',e.target.value)}/></label><label>شناسه صفحه (slug)<input dir="ltr" value={active.slug} onChange={e=>update('slug',e.target.value)}/></label><label>ترتیب نمایش<input type="number" value={active.sort_order} onChange={e=>update('sort_order',Number(e.target.value))}/></label></div></div>
              <div className="admin-form-section"><div className="admin-section-heading"><span>02</span><div><h3>روایت پروژه</h3><p>محتوای خالی منتشر نمی‌شود.</p></div></div><div className="admin-fields-grid"><label className="full">معرفی کوتاه<textarea rows={3} value={active.intro} onChange={e=>update('intro',e.target.value)}/></label><label className="full">مسئله و زمینه<textarea rows={3} value={active.challenge} onChange={e=>update('challenge',e.target.value)}/></label><label className="full">رویکرد کیکیز<textarea rows={3} value={active.approach} onChange={e=>update('approach',e.target.value)}/></label><label>حوزه‌های همکاری <small>هر مورد در یک خط</small><textarea rows={4} value={active.services.join('\n')} onChange={e=>update('services',splitLines(e.target.value))}/></label><label>نتایج و دستاوردها <small>هر مورد در یک خط</small><textarea rows={4} value={active.outcomes.join('\n')} onChange={e=>update('outcomes',splitLines(e.target.value))}/></label></div></div>
              <div className="admin-form-section"><div className="admin-section-heading"><span>03</span><div><h3>کتابخانه رسانه</h3><p>فایل‌ها در Storage آپلود و مسیرشان در پرونده ثبت می‌شود.</p></div></div><div className="admin-media-upload"><div>{active.hero_media_path?<img src={publicMediaUrl(active.hero_media_path)} alt="تصویر اصلی پروژه"/>:<span>تصویر اصلی انتخاب نشده</span>}<label className="admin-secondary-button"><UploadCloud size={15}/> انتخاب تصویر اصلی<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={e=>void upload(e.target.files?.[0])}/></label></div><div><label className="admin-secondary-button"><ImagePlus size={15}/> افزودن به گالری<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={async e=>{for(const file of Array.from(e.target.files??[])) await upload(file,true)}}/></label><ul>{active.gallery.map((item,index)=><li key={item.path}><a href={publicMediaUrl(item.path)} target="_blank" rel="noreferrer">{item.path.split('/').pop()}</a><button type="button" onClick={()=>update('gallery',active.gallery.filter((_,i)=>i!==index))}>حذف</button></li>)}</ul></div></div></div>
              <div className="admin-form-section"><div className="admin-section-heading"><span>04</span><div><h3>بهینه‌سازی جست‌وجو</h3><p>عنوان و توضیح اختصاصی برای موتورهای جست‌وجو</p></div></div><div className="admin-fields-grid"><label className="full">SEO title<input value={active.seo_title} onChange={e=>update('seo_title',e.target.value)}/></label><label className="full">Meta description<textarea rows={2} value={active.seo_description} onChange={e=>update('seo_description',e.target.value)}/></label></div></div>
              <div className="admin-form-actions"><span>{busy?'در حال ارتباط با سرور…':dirty?'تغییرات ذخیره‌نشده':message||'همگام با دیتابیس'}</span><div><button type="button" className="admin-secondary-button" disabled={busy||!active.id||active.id==='__new__'} onClick={()=>void deleteActive()}><Trash2 size={14}/> حذف</button><button type="button" className="admin-secondary-button" disabled={busy} onClick={()=>void persist('draft')}>ذخیره پیش‌نویس</button>{active.status==='published'?<button type="button" className="admin-secondary-button" disabled={busy} onClick={()=>void persist('draft')}>لغو انتشار</button>:<button type="button" className="admin-primary-button" disabled={busy} onClick={()=>void persist('published')}><Check size={14}/> انتشار</button>}</div></div>
            </> : <div className="admin-empty">برای شروع یک پروژه انتخاب کنید.</div>}
          </section>
        </div>
        {showSettings&&<div className="admin-settings-panel"><b>تنظیمات انتشار و دسترسی</b><p>دسترسی مدیر از طریق نقش امن Supabase کنترل می‌شود. ثبت‌نام عمومی در رابط مدیریت وجود ندارد.</p></div>}
      </div>
    </section>
  </main>
}

import {MediaBrowser} from './MediaLibrary'
import {ProjectMediaImage} from '../lib/ProjectMedia'
import { useEffect, useMemo, useState } from 'react'
import { Archive, BookOpen, Check, FilePlus2, Languages, RefreshCw, Search, Trash2 } from 'lucide-react'
import { AdminLogin, AdminSessionCheck, AdminWorkspace, useAdminAccess } from './AdminWorkspace'
import { deleteEditorialEntry, listAdminEditorial, saveEditorialEntry } from '../lib/supabase'
import { editorialLocales, editorialPillars, editorialStatuses, editorialModules, emptyEditorialEntry, validateEditorial, fromLocalDateInput, toLocalDateInput, type EditorialEntry, type EditorialKind, type EditorialLocale, type EditorialPillar, type EditorialStatus } from '../lib/editorial'
import './admin-thinks.css'

const text = (error: unknown) => error instanceof Error ? error.message : 'ارتباط با مدیریت محتوا ناموفق بود.'

export default function AdminThinksPage(){return <AdminEditorialPage kind="thinks"/>}
export function AdminEditorialPage({kind}:{kind:EditorialKind}) {
  const module=editorialModules[kind]
  const isThinks=kind==='thinks'
  const { user, setUser, logout,checking,notice } = useAdminAccess('مدیریت '+module.label)
  const [records, setRecords] = useState<EditorialEntry[]>([])
  const [draft, setDraft] = useState<EditorialEntry | null>(null)
  const [query, setQuery] = useState('')
  const [pillar, setPillar] = useState<EditorialPillar | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState<EditorialStatus | 'all'>('all')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [dirty, setDirty] = useState(false)
  const [mediaPicker,setMediaPicker]=useState(false)
  useEffect(()=>setMediaPicker(false),[draft?.id,draft?.locale])
  const busy = loading || saving
  const currentLocale = editorialLocales.find(item => item.id === draft?.locale) ?? editorialLocales[0]

  async function reload() {
    setLoading(true); setError(''); setMessage('')
    try {
      const rows = await listAdminEditorial(kind)
      setRecords(rows)
      setDraft(rows[0] ?? null)
      setDirty(false)
    } catch (e) { setError(text(e)) }
    finally { setLoading(false) }
  }
  useEffect(() => {
    if (user) void reload()
    else { setRecords([]); setDraft(null); setDirty(false); setError(''); setMessage('') }
  }, [user,kind])
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const filtered = useMemo(() => records.filter(record =>
    (pillar === 'all' || record.pillar === pillar) &&
    (statusFilter === 'all' || record.status === statusFilter) &&
    (record.title + ' ' + record.slug).toLowerCase().includes(query.toLowerCase().trim())
  ), [records, pillar, statusFilter, query])
  const existingLocales = new Set(records.filter(r => draft?.translation_group && r.translation_group === draft.translation_group).map(r => r.locale))
  const availableLocales = editorialLocales.filter(l => !existingLocales.has(l.id))
  const canLeave = () => !dirty || window.confirm('تغییرات ذخیره نشده‌اند. از این نوشته خارج شوید؟')

  function clearFeedback() { setError(''); setMessage('') }
  function selectRecord(record: EditorialEntry) {
    if (busy || draft?.id === record.id || !canLeave()) return
    setMediaPicker(false);setDraft({ ...record }); setDirty(false); clearFeedback()
  }
  function newEntry() {
    if (busy || !canLeave()) return
    setMediaPicker(false);setDraft(emptyEditorialEntry(kind,pillar === 'all' ? 'perspective' : pillar))
    setDirty(true); clearFeedback()
  }
  function newTranslation() {
    if (!draft?.translation_group || !availableLocales.length || !canLeave()) return
    setMediaPicker(false);setDraft({
      ...emptyEditorialEntry(kind,draft.pillar ?? 'perspective', availableLocales[0].id),
      translation_group: draft.translation_group, slug: draft.slug,event_starts_at:draft.event_starts_at,
    })
    setDirty(true); clearFeedback()
  }
  function field<K extends keyof EditorialEntry>(key: K, value: EditorialEntry[K]) {
    setDraft(previous => previous ? { ...previous, [key]: value } : previous)
    setDirty(true); clearFeedback()
  }
  async function persist(status: EditorialStatus) {
    if (!draft || busy) return
    const next = { ...draft, status }
    const invalid = validateEditorial(next)
    if (invalid) { setError(invalid); setMessage(''); return }
    setSaving(true); clearFeedback()
    try {
      const saved = await saveEditorialEntry(next)
      setRecords(previous => [saved, ...previous.filter(record => record.id !== saved.id)])
      setDraft(saved); setDirty(false)
      setMessage(status === 'published' ? 'وضعیت انتشار نوشته ذخیره شد.' : status === 'archived' ? 'نوشته بایگانی شد.' : 'پیش‌نویس ذخیره شد.')
    } catch (e) { setError(text(e)) }
    finally { setSaving(false) }
  }
  async function remove() {
    if (!draft?.id || busy || !window.confirm('این نوشته برای همیشه حذف شود؟')) return
    setSaving(true); clearFeedback()
    try {
      await deleteEditorialEntry(draft)
      const remaining = records.filter(record => record.id !== draft.id)
      setRecords(remaining); setDraft(remaining[0] ?? null); setDirty(false)
      setMessage('نوشته حذف شد.')
    } catch (e) { setError(text(e)) }
    finally { setSaving(false) }
  }
  function leave() { if (canLeave()) logout() }

  if(checking)return <AdminSessionCheck/>
  if (!user) return <AdminLogin onLogin={setUser} notice={notice}/>
  return <AdminWorkspace section={kind} user={user} onLogout={leave} count={records.length}>
    <div className="admin-content admin-thinks">
      <div className="admin-heading thinks-admin-heading">
        <div><span className="admin-kicker">{module.marker} / CONTENT WORKSPACE</span><h1 dir={isThinks?'ltr':'rtl'}>{module.label}<span>.</span></h1>
          <p>{isThinks?'میز تحریریه کیکیز؛ از ایده‌ی اولیه تا نوشته‌ی آماده انتشار.':'مدیریت '+module.label+'؛ ایجاد، ویرایش و انتشار محتوای تأییدشده.'}</p></div>
        <div className="admin-heading-actions">
          <button type="button" className="admin-secondary-button" disabled={busy} onClick={() => { if (canLeave()) void reload() }}><RefreshCw size={15}/> بارگیری دوباره</button>
          <button type="button" className="admin-primary-button" disabled={busy} onClick={newEntry}><FilePlus2 size={16}/> {module.title} جدید</button>
        </div>
      </div>
      {isThinks&&<div className="thinks-admin-pillar-strip" aria-label="دسته‌بندی نوشته‌ها">
        <button type="button" aria-pressed={pillar === 'all'} onClick={() => setPillar('all')}>همه <span>{records.length}</span></button>
        {editorialPillars.map((p, index) => <button key={p.id} type="button" aria-pressed={pillar === p.id} onClick={() => setPillar(p.id)}>
          <span className="thinks-pillar-number">0{index + 1}</span><b dir="ltr">{p.name}</b><small>{p.fa}</small>
          <span>{records.filter(record => record.pillar === p.id).length}</span>
        </button>)}
      </div>}
      {error && <p className="admin-error" role="alert">{error}</p>}
      {message && <p className="admin-success" role="status"><Check size={15}/> {message}</p>}
      <div className="admin-editor-layout thinks-editor-layout" aria-busy={busy}>
        <section className="admin-project-list" aria-label="فهرست نوشته‌ها">
          <div className="admin-list-heading"><div><h2>{isThinks?'نوشته‌ها':module.label}</h2><span>{filtered.length}</span></div><BookOpen size={16}/></div>
          <label className="admin-search"><Search size={15}/><input aria-label="جست‌وجوی نوشته" value={query} onChange={event => setQuery(event.target.value)} placeholder="عنوان یا شناسه..."/></label>
          <label className="thinks-filter-label">وضعیت
            <select aria-label="وضعیت" value={statusFilter} onChange={event => setStatusFilter(event.target.value as EditorialStatus | 'all')}>
              <option value="all">همه وضعیت‌ها</option>{Object.entries(editorialStatuses).map(([id,label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          <div className="admin-list-items thinks-admin-list">
            {!loading && filtered.length === 0 && <p className="thinks-admin-empty-list">{error ? 'فهرست در دسترس نیست.' : 'نوشته‌ای در این فهرست وجود ندارد.'}</p>}
            {loading && <p className="thinks-admin-empty-list" role="status">در حال بارگیری…</p>}
            {filtered.map((record, index) => <button key={record.id} type="button" disabled={busy} className={'admin-project-item thinks-admin-item' + (draft?.id === record.id ? ' selected' : '')} onClick={() => selectRecord(record)}>
              <span className="admin-project-number">{String(index+1).padStart(2,'0')}</span>
              <span className="admin-project-name"><b dir="auto">{record.title || record.slug}</b><small>{editorialStatuses[record.status]} · {editorialLocales.find(l => l.id === record.locale)?.name}</small></span><i className={record.status === 'published' ? 'published' : record.status === 'archived' ? 'archived' : ''}/>
            </button>)}
          </div>
          <div className="admin-list-foot">EDITORIAL DIRECTORY</div>
        </section>

        <section className="admin-form-panel thinks-editor-panel">
          {draft ? <>
            <div className="admin-form-top thinks-editor-top">
              <div><span className="admin-kicker">EDITORIAL FILE / {draft.id ? 'EDIT' : 'NEW'}</span><h2 dir="auto">{draft.title || 'نوشته بدون عنوان'}</h2><p>{dirty ? 'تغییرات ذخیره نشده' : 'نسخه ذخیره‌شده'}</p></div>
              <span className={'admin-draft-label ' + (draft.status === 'published' ? 'is-published' : draft.status === 'archived' ? 'is-archived' : '')}><i/>{editorialStatuses[draft.status]}</span>
            </div>
            <fieldset disabled={busy} className="thinks-fields">
              <legend className="thinks-visually-hidden">ویرایش نوشته</legend>
              <section className="admin-form-section">
                <div className="admin-section-heading"><span>01</span><div><h3>هویت نوشته</h3><p>شناسه URL و زبان پس از ذخیره ثابت می‌مانند.</p></div></div>
                <div className="admin-fields-grid">
                  {isThinks&&<label>دسته<select aria-label="دسته" value={draft.pillar ?? 'perspective'} onChange={e => field('pillar',e.target.value as EditorialPillar)}>{editorialPillars.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
                  <label className={isThinks?undefined:"full"}>زبان<select aria-label="زبان" value={draft.locale} disabled={!!draft.id} onChange={e => field('locale',e.target.value as EditorialLocale)}>{editorialLocales.filter(l => !draft.translation_group || draft.id || !existingLocales.has(l.id)).map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
                  <label className="full">شناسه صفحه (slug)<input dir="ltr" maxLength={120} value={draft.slug} disabled={!!draft.id} onChange={e => field('slug',e.target.value.toLowerCase())} placeholder="article-slug"/></label>
                  {kind==='event'&&<label className="full">زمان شروع رویداد<input type="datetime-local" dir="ltr" value={toLocalDateInput(draft.event_starts_at)} onChange={e=>field('event_starts_at',fromLocalDateInput(e.target.value))}/><small>به وقت دستگاه شما ({Intl.DateTimeFormat().resolvedOptions().timeZone})؛ در سایت به وقت تهران نمایش داده می‌شود.</small></label>}
                </div>
                {draft.id && draft.translation_group && availableLocales.length > 0 && <button className="admin-secondary-button thinks-translation-button" type="button" onClick={newTranslation}><Languages size={15}/> افزودن نسخه زبانی</button>}
                {draft.id && draft.translation_group && <p className="thinks-translation-links">نسخه‌های مرتبط: {records.filter(r => r.translation_group === draft.translation_group).map(r => <button key={r.id} type="button" disabled={r.id === draft.id} onClick={() => selectRecord(r)}>{editorialLocales.find(l => l.id === r.locale)?.name}</button>)}</p>}
              </section>
              <section className="admin-form-section">
                <div className="admin-section-heading"><span>02</span><div><h3>متن نوشته</h3><p>فعلاً متن ساده؛ فقط محتوای تأییدشده منتشر شود.</p></div></div>
                <div className="admin-fields-grid">
                  <label className="full">عنوان<input lang={draft.locale} dir={currentLocale.dir} value={draft.title} maxLength={200} onChange={e => field('title',e.target.value)}/></label>
                  <label className="full">خلاصه<textarea lang={draft.locale} dir={currentLocale.dir} rows={3} maxLength={600} value={draft.summary} onChange={e => field('summary',e.target.value)}/></label>
                  <label className="full">متن نوشته<textarea lang={draft.locale} dir={currentLocale.dir} rows={12} maxLength={100000} value={draft.body} onChange={e => field('body',e.target.value)}/></label>
                </div>
              </section>
              <section className="admin-form-section">
                <div className="admin-section-heading"><span>03</span><div><h3>تصویر شاخص</h3><p>از کتابخانه مشترک؛ توضیح جایگزین به زبان همین نوشته.</p></div></div>
                {draft.cover_media_path&&<div className="media-preview"><ProjectMediaImage path={draft.cover_media_path} alt={draft.cover_alt||'تصویر شاخص'} admin/></div>}
                <div className="admin-heading-actions"><button type="button" className="admin-secondary-button" onClick={()=>setMediaPicker(v=>!v)}>انتخاب تصویر شاخص از کتابخانه</button>{draft.cover_media_path&&<button type="button" className="admin-secondary-button" onClick={()=>{field('cover_media_path',null);field('cover_alt','')}}>حذف تصویر شاخص</button>}</div>
                {mediaPicker&&<MediaBrowser excluded={draft.cover_media_path?[draft.cover_media_path]:[]} onSelect={path=>{field('cover_media_path',path);field('cover_alt','');setMediaPicker(false)}}/>}
                {draft.cover_media_path&&<div className="admin-fields-grid"><label className="full">توضیح جایگزین تصویر<input value={draft.cover_alt??''} dir={currentLocale.dir} lang={draft.locale} maxLength={300} onChange={e=>field('cover_alt',e.target.value)}/></label></div>}
              </section>
              <section className="admin-form-section">
                <div className="admin-section-heading"><span>04</span><div><h3>جست‌وجو و معرفی</h3><p>عنوان و توضیح اختیاری برای موتورهای جست‌وجو.</p></div></div>
                <div className="admin-fields-grid">
                  <label className="full">عنوان SEO<input dir={currentLocale.dir} value={draft.seo_title} maxLength={200} onChange={e => field('seo_title',e.target.value)}/></label>
                  <label className="full">توضیحات SEO<textarea dir={currentLocale.dir} rows={2} maxLength={320} value={draft.seo_description} onChange={e => field('seo_description',e.target.value)}/></label>
                </div>
              </section>
            </fieldset>
            <div className="admin-form-actions thinks-editor-actions">
              <span>{saving ? 'در حال ذخیره…' : dirty ? 'تغییرات ذخیره نشده' : 'نسخه ذخیره‌شده'}</span>
              <div>
                <button type="button" className="admin-secondary-button" disabled={busy || !draft.id} onClick={() => void remove()}><Trash2 size={14}/> حذف</button>
                <button type="button" className="admin-secondary-button" disabled={busy || !draft.id || draft.status === 'archived'} onClick={() => void persist('archived')}><Archive size={14}/> بایگانی</button>
                <button type="button" className="admin-secondary-button" disabled={busy} onClick={() => void persist('draft')}>{draft.status === 'published' ? 'لغو انتشار' : 'ذخیره پیش‌نویس'}</button>
                <button type="button" className="admin-primary-button" disabled={busy} onClick={() => void persist('published')}><Check size={14}/> {draft.status === 'published' ? 'به‌روزرسانی انتشار' : isThinks?'انتشار نوشته':'انتشار '+module.title}</button>
              </div>
            </div>
          </> : <div className="thinks-editor-empty"><span className="admin-kicker">THE KIKIZ NOTEBOOK / 01</span><BookOpen size={43} strokeWidth={1.2}/><h2>صفحه‌ای برای یک فکر تازه.</h2><p>نوشته‌ای انتخاب کنید یا یک پیش‌نویس جدید بسازید.</p><button className="admin-primary-button" type="button" disabled={busy} onClick={newEntry}><FilePlus2 size={15}/> {module.title} جدید</button></div>}
        </section>
      </div>
      <p className="thinks-admin-footer">محتوا در داشبورد مدیریت می‌شود؛ نمایش عمومی به اتصال واقعی دیتابیس و وضعیت انتشار بستگی دارد.</p>
    </div>
  </AdminWorkspace>
}

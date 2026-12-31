import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Check, ChevronDown, FilePlus2, ImagePlus, LayoutDashboard, LockKeyhole, Save, Search, Settings2, X } from 'lucide-react'
import './admin-projects.css'

type ProjectRecord = {
  slug: string
  name: string
  category: string
  status: 'draft' | 'published'
  intro: string
  challenge: string
  approach: string
  services: string
  outcomes: string
  heroImage: string
  gallery: string
  seoTitle: string
  seoDescription: string
}

const directory = [
  ['huqqa-lounge', 'Huqqa Lounge', 'Hospitality'],
  ['clap-farmanieh', 'Clap Farmanieh', 'Restaurant'],
  ['azulik', 'Azulik', 'Restaurant'],
  ['interney', 'Interney', 'Restaurant'],
  ['mayfair-niyavaran', 'Mayfair Niyavaran', 'Restaurant'],
  ['tissa', 'Tissa', 'Restaurant'],
  ['tomo', 'Tomo', 'Restaurant'],
  ['neptune', 'Neptune', 'Restaurant'],
  ['violab', 'Violab', 'Food & Beverage'],
  ['zouzou', 'Zouzou', 'Food & Beverage'],
  ['indochine', 'Indochine', 'Restaurant'],
  ['munchi', 'Munchi', 'Food brand'],
  ['puffy-patty', 'Puffy Patty', 'Food brand'],
] as const

const emptyRecord = (slug: string, name: string, category: string): ProjectRecord => ({
  slug, name, category, status: 'draft', intro: '', challenge: '', approach: '',
  services: '', outcomes: '', heroImage: '', gallery: '', seoTitle: '', seoDescription: '',
})

const storageKey = 'kikiz-admin-project-drafts-v1'

export default function AdminProjectsPage() {
  const [records, setRecords] = useState<ProjectRecord[]>(() => {
    const initial = directory.map(([slug, name, category]) => emptyRecord(slug, name, category))
    try {
      const saved = window.localStorage.getItem(storageKey)
      if (!saved) return initial
      const parsed = JSON.parse(saved) as ProjectRecord[]
      return [...initial.map(item => parsed.find(record => record.slug === item.slug) ?? item), ...parsed.filter(record => !initial.some(item => item.slug === record.slug))]
    } catch { return initial }
  })
  const [activeSlug, setActiveSlug] = useState(directory[0][0])
  const [query, setQuery] = useState('')
  const [saved, setSaved] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const active = records.find(record => record.slug === activeSlug) ?? records[0]
  const filtered = useMemo(() => records.filter(record => record.name.toLowerCase().includes(query.toLowerCase())), [records, query])
  const filledCount = records.filter(record => [record.intro, record.challenge, record.approach, record.services, record.outcomes, record.heroImage, record.gallery].some(Boolean)).length

  useEffect(() => {
    document.documentElement.lang = 'fa'
    document.documentElement.dir = 'rtl'
    document.title = 'مدیریت پروژه‌ها | KIKIZ Studio'
  }, [])

  function update<K extends keyof ProjectRecord>(key: K, value: ProjectRecord[K]) {
    setRecords(current => current.map(record => record.slug === activeSlug ? { ...record, [key]: value } : record))
    setSaved(false)
  }

  function addProject() {
    let index = 1
    while (records.some(record => record.slug === 'new-project-' + index)) index += 1
    const record = emptyRecord('new-project-' + index, 'پروژه جدید ' + index, 'دسته‌بندی نشده')
    setRecords(current => [...current, record])
    setActiveSlug(record.slug)
    setQuery('')
    setSaved(false)
  }

  function saveDraft() {
    window.localStorage.setItem(storageKey, JSON.stringify(records))
    setSaved(true)
  }

  return <main className="admin-projects" dir="rtl">
    <aside className="admin-sidebar">
      <a className="admin-brand" href="/" dir="ltr"><span className="admin-brand-mark">K</span><span>KIKIZ <small>STUDIO</small></span></a>
      <div className="admin-workspace"><span className="admin-workspace-dot" /> فضای مدیریت کیکیز <ChevronDown size={14} /></div>
      <span className="admin-nav-label">مدیریت محتوا</span>
      <span className="admin-nav-item is-muted" aria-disabled="true"><LayoutDashboard size={17} /> نمای کلی</span>
      <a className="admin-nav-item active" href="/admin/projects"><FilePlus2 size={17} /> پروژه‌ها <span>{records.length}</span></a>
      <span className="admin-nav-item is-muted" aria-disabled="true"><ImagePlus size={17} /> کتابخانه رسانه</span>
      <a className="admin-nav-item" href="#settings" onClick={event => { event.preventDefault(); setShowSettings(value => !value) }}><Settings2 size={17} /> تنظیمات محتوا</a>
      <div className="admin-sidebar-bottom"><LockKeyhole size={15} /><span>محیط طراحی رابط مدیریت<br /><b>اتصال امن در مرحله‌ی بک‌اند</b></span></div>
    </aside>

    <section className="admin-main">
      <header className="admin-topbar">
        <div><span className="admin-breadcrumb">محتوا /</span> پروژه‌ها</div>
        <div className="admin-topbar-right"><span className="admin-mode"><i /> حالت طراحی</span><a href="/projects">مشاهده سایت <ArrowRight size={14} /></a></div>
      </header>

      <div className="admin-content">
        <div className="admin-heading">
          <div><span className="admin-kicker">CONTENT WORKSPACE / 01</span><h1>پروژه‌ها</h1><p>پرونده‌های پروژه را از یک محل مدیریت کن؛ هر پروژه با همان قالب عمومی کیکیز منتشر می‌شود.</p></div>
          <div className="admin-heading-actions"><button className="admin-secondary-button" type="button" onClick={() => setShowSettings(value => !value)}><Settings2 size={15} /> تنظیمات</button><button className="admin-primary-button" type="button" onClick={saveDraft}><Save size={15} /> ذخیره پیش‌نویس</button></div>
        </div>

        <div className="admin-notice"><span className="admin-notice-mark">i</span><p><b>این نسخه، پیش‌نمایش رابط داشبورد است.</b> پیش‌نویس‌ها فعلاً فقط در همین مرورگر ذخیره می‌شوند؛ احراز هویت، دیتابیس و انتشار عمومی پس از اتصال بک‌اند فعال خواهند شد.</p><span className="admin-notice-code" dir="ltr">LOCAL PREVIEW</span></div>

        <div className="admin-stat-strip">
          <div><span>کل پروژه‌ها</span><strong>{records.length.toString().padStart(2, '0')}</strong></div>
          <div><span>دارای محتوا</span><strong>{filledCount.toString().padStart(2, '0')}</strong></div>
          <div><span>پیش‌نویس</span><strong>{records.filter(record => record.status === 'draft').length.toString().padStart(2, '0')}</strong></div>
          <div><span>منتشرشده</span><strong>{records.filter(record => record.status === 'published').length.toString().padStart(2, '0')}</strong></div>
        </div>

        <div className="admin-editor-layout">
          <aside className="admin-project-list">
            <div className="admin-list-heading"><div><h2>فهرست پروژه‌ها</h2><span>{filtered.length} پرونده</span></div><button type="button" aria-label="افزودن پروژه" title="افزودن پروژه" onClick={addProject}><FilePlus2 size={16} /></button></div>
            <label className="admin-search"><Search size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="جست‌وجوی پروژه..." /></label>
            <div className="admin-list-items">
              {filtered.map((record, index) => <button type="button" key={record.slug} className={'admin-project-item ' + (activeSlug === record.slug ? 'selected' : '')} onClick={() => { setActiveSlug(record.slug); setSaved(false) }}>
                <span className="admin-project-number">{String(index + 1).padStart(2, '0')}</span><span className="admin-project-name"><b dir="ltr">{record.name}</b><small>{record.category}</small></span><i className={record.status === 'published' ? 'published' : ''} />
              </button>)}
              {filtered.length === 0 && <p className="admin-no-results">پروژه‌ای پیدا نشد.</p>}
            </div>
            <div className="admin-list-foot">PROJECT DIRECTORY / 13 RECORDS</div>
          </aside>

          <section className="admin-form-panel">
            <div className="admin-form-top"><div><span className="admin-kicker">PROJECT FILE / {String(records.findIndex(record => record.slug === activeSlug) + 1).padStart(3, '0')}</span><h2 dir="ltr">{active.name}</h2><p>محتوای این پرونده هنوز می‌تواند خالی بماند.</p></div><span className="admin-draft-label"><i /> پیش‌نویس</span></div>

            <div className="admin-form-section"><div className="admin-section-heading"><span>01</span><div><h3>اطلاعات پایه</h3><p>شناسه و مشخصات اصلی پرونده</p></div></div>
              <div className="admin-fields-grid">
                <label>نام پروژه<input value={active.name} onChange={event => update('name', event.target.value)} /></label>
                <label>دسته‌بندی<input value={active.category} onChange={event => update('category', event.target.value)} /></label>
                <label className="full">آدرس صفحه <div className="admin-slug-input" dir="ltr"><span>/projects/</span><input value={active.slug} readOnly /></div></label>
              </div>
            </div>

            <div className="admin-form-section"><div className="admin-section-heading"><span>02</span><div><h3>روایت پروژه</h3><p>هر قسمت اختیاری است؛ فقط محتوای واردشده نمایش داده می‌شود.</p></div></div>
              <div className="admin-fields-grid">
                <label className="full">معرفی کوتاه<textarea rows={3} value={active.intro} onChange={event => update('intro', event.target.value)} placeholder="پروژه را در چند جمله معرفی کن..." /></label>
                <label className="full">مسئله و زمینه<textarea rows={3} value={active.challenge} onChange={event => update('challenge', event.target.value)} placeholder="مسئله‌ی اصلی یا شرایط شروع همکاری..." /></label>
                <label className="full">رویکرد کیکیز<textarea rows={3} value={active.approach} onChange={event => update('approach', event.target.value)} placeholder="مسیر فکری و اجرایی تیم..." /></label>
                <label>حوزه‌های همکاری <small>هر مورد در یک خط</small><textarea rows={4} value={active.services} onChange={event => update('services', event.target.value)} placeholder="Brand strategy&#10;Menu engineering" /></label>
                <label>نتایج و دستاوردها <small>هر مورد در یک خط</small><textarea rows={4} value={active.outcomes} onChange={event => update('outcomes', event.target.value)} placeholder="نتیجه‌ی تأییدشده اول&#10;نتیجه‌ی تأییدشده دوم" /></label>
              </div>
            </div>

            <div className="admin-form-section"><div className="admin-section-heading"><span>03</span><div><h3>رسانه و تصاویر</h3><p>فعلاً فیلدهای آماده برای اتصال به کتابخانه رسانه</p></div></div>
              <div className="admin-fields-grid">
                <label className="full">آدرس تصویر اصلی<input dir="ltr" value={active.heroImage} onChange={event => update('heroImage', event.target.value)} placeholder="https://..." /></label>
                <label className="full">آدرس تصاویر گالری <small>هر آدرس در یک خط؛ بارگذاری فایل در مرحله‌ی اتصال رسانه</small><textarea rows={3} dir="ltr" value={active.gallery} onChange={event => update('gallery', event.target.value)} placeholder="https://..." /></label>
              </div>
            </div>

            <div className="admin-form-section"><div className="admin-section-heading"><span>04</span><div><h3>بهینه‌سازی جست‌وجو</h3><p>عنوان و توضیح اختصاصی برای موتورهای جست‌وجو</p></div></div>
              <div className="admin-fields-grid"><label className="full">SEO title<input value={active.seoTitle} onChange={event => update('seoTitle', event.target.value)} /></label><label className="full">Meta description<textarea rows={2} value={active.seoDescription} onChange={event => update('seoDescription', event.target.value)} /></label></div>
            </div>

            <div className="admin-form-actions"><span>{saved ? <><Check size={15} /> پیش‌نویس در همین مرورگر ذخیره شد</> : 'تغییرات ذخیره‌نشده'}</span><button type="button" className="admin-primary-button" onClick={saveDraft}><Save size={15} /> ذخیره پیش‌نویس</button></div>
          </section>
        </div>
        {showSettings && <div className="admin-settings-panel"><button type="button" aria-label="بستن تنظیمات" onClick={() => setShowSettings(false)}><X size={16} /></button><b>تنظیمات انتشار و دسترسی</b><p>قواعد انتشار، نقش‌های کاربری، تاریخچه تغییرات و مدیریت ریدایرکت‌ها پس از راه‌اندازی احراز هویت و بک‌اند به این بخش متصل می‌شوند.</p></div>}
      </div>
    </section>
  </main>
}

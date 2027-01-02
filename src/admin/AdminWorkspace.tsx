import {SkipLink} from '../lib/SkipLink'
import {ThemeSwitch,ThemeRail} from '../lib/ThemeSwitch'
import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, BookOpen, Calendar, ChevronDown, FilePlus2, ImagePlus, Newspaper, ScrollText, LockKeyhole, LogOut, Settings2, Users, Inbox, Briefcase, BarChart3, Languages } from 'lucide-react'
import { readSession, restoreAdminSession, SESSION_KEY, SESSION_INVALID_EVENT, signIn, signOut, type AuthUser } from '../lib/supabase'
import { editorialModules, type EditorialKind } from '../lib/editorial'
import '../admin-projects.css'
import './admin-recovery.css'

export function useAdminAccess(title: string) {
  const [user,setUser]=useState<AuthUser|null>(null)
  const [checking,setChecking]=useState(()=>!!readSession())
  const [notice,setNotice]=useState('')
  useEffect(()=>{
    let controller:AbortController|undefined
    let timer:number|undefined
    const stop=()=>{controller?.abort();window.clearTimeout(timer)}
    const verify=()=>{
      stop()
      if(!readSession()){setUser(null);setChecking(false);return}
      controller=new AbortController()
      const current=controller
      setChecking(true);setUser(null)
      timer=window.setTimeout(()=>{if(!current.signal.aborted){current.abort();setUser(null);setChecking(false);setNotice('ارتباط با سرور احراز هویت برقرار نشد؛ دوباره امتحان کنید.')}},15000)
      restoreAdminSession(current.signal).then(result=>{
        if(current.signal.aborted)return
        window.clearTimeout(timer);setUser(result);setChecking(false)
        if(!result)setNotice('نشست مدیریت معتبر نیست یا دسترسی به سرور ممکن نیست؛ دوباره وارد شوید.')
      }).catch(()=>{if(!current.signal.aborted){window.clearTimeout(timer);setUser(null);setChecking(false);setNotice('بررسی نشست ناموفق بود.')}})
    }
    const changed=(event:StorageEvent)=>{if(event.key===SESSION_KEY||event.key===null)verify()}
    verify()
    window.addEventListener('storage',changed)
    const invalid=()=>{setUser(null);setChecking(false)}
    window.addEventListener(SESSION_INVALID_EVENT,invalid)
    return ()=>{stop();window.removeEventListener('storage',changed);window.removeEventListener(SESSION_INVALID_EVENT,invalid)}
  },[])
  useEffect(() => {
    document.documentElement.lang = 'fa'
    document.documentElement.dir = 'rtl'
    document.title = title + ' | KIKIZ Studio'
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
    if (!robots) {
      robots = document.createElement('meta')
      robots.name = 'robots'
      document.head.appendChild(robots)
    }
    robots.content = 'noindex, nofollow'
  }, [title])
  function logout() {
    setUser(null);setNotice('')
    void signOut().then(ok=>{if(!ok)setNotice('نشست این دستگاه پاک شد، ولی تأیید خروج از سرور دریافت نشد.')})
  }
  return { user, setUser, logout,checking,notice }
}

function AdminBrand() {
  return <a className="admin-brand" href="/" dir="ltr"><span className="admin-brand-mark">K</span><span>KIKIZ <small>STUDIO</small></span></a>
}

export function AdminSessionCheck(){return <main className="admin-projects admin-login-shell" dir="rtl"><section className="admin-login-card"><AdminBrand/><ThemeSwitch locale="fa"/><h1>بررسی نشست مدیریت</h1><p role="status">در حال تأیید دسترسی با سرور…</p></section></main>}

export function AdminLogin({ onLogin,notice='' }: { onLogin: (user: AuthUser) => void;notice?:string }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return <main className="admin-projects admin-login-shell" dir="rtl">
    <section className="admin-login-card">
      <AdminBrand />
      <ThemeSwitch locale="fa"/>
      <span className="admin-kicker">PRIVATE WORKSPACE / AUTHENTICATED ACCESS</span>
      <h1>ورود به مدیریت کیکیز</h1>
      <p>این بخش فقط برای اعضای مجاز تیم مدیریت در دسترس است.</p>
      {notice&&<p role="status" className="admin-notice">{notice}</p>}
      <form onSubmit={async event => {
        event.preventDefault()
        setBusy(true); setError('')
        try { onLogin(await signIn(email, password)) }
        catch (e) { setError(e instanceof Error ? e.message : 'ورود ناموفق بود.') }
        finally { setBusy(false); setPassword('') }
      }}>
        <label>ایمیل کاری<input type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} /></label>
        <label>رمز عبور<input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /></label>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <button className="admin-primary-button" disabled={busy}>{busy ? 'در حال بررسی…' : 'ورود امن'} <ArrowRight size={15} /></button>
      </form>
      <a className="admin-recovery-link" href="/admin/recover/">رمز عبور را فراموش کرده‌ام</a>
      <span className="admin-login-foot"><LockKeyhole size={14} /> ثبت‌نام از این پنل ممکن نیست؛ حساب مدیر باید از پنل امن Supabase ساخته و نقش مدیریتی دریافت کند.</span>
    </section>
  </main>
}

type Module = 'projects' | 'project-translations' | 'media' | 'team' | 'inquiries' | 'recruitment' | 'analytics' | 'settings' | EditorialKind
export function AdminWorkspace({ section, user, onLogout, children, count, onSettings }: {
  section: Module; user: AuthUser; onLogout: () => void; children: ReactNode; count?: number; onSettings?: () => void
}) {
  const [desktopNav, setDesktopNav] = useState(() => window.matchMedia('(min-width: 761px)').matches)
  useEffect(() => {
    const media = window.matchMedia('(min-width: 761px)')
    const update = () => setDesktopNav(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const modules = [
    { id: 'projects' as const, label: 'پروژه‌ها', route: '/admin/projects', Icon: FilePlus2 },
    { id: 'project-translations' as const, label: 'ترجمه پروژه‌ها', route: '/admin/project-translations', Icon: Languages },
    { id: 'thinks' as const, label: 'KIKIZ THINKS', route: '/admin/thinks', Icon: BookOpen },
    { id: 'article' as const, label: 'مقالات', route: '/admin/articles', Icon: ScrollText },
    { id: 'news' as const, label: 'اخبار', route: '/admin/news', Icon: Newspaper },
    { id: 'event' as const, label: 'رویدادها', route: '/admin/events', Icon: Calendar },
    { id: 'team' as const, label: 'اعضای تیم', route: '/admin/team', Icon: Users },
    { id: 'inquiries' as const, label: 'درخواست همکاری', route: '/admin/inquiries', Icon: Inbox },
    { id: 'recruitment' as const, label: 'درخواست استخدام', route: '/admin/recruitment', Icon: Briefcase },
    { id: 'analytics' as const, label: 'آمار و تحلیل', route: '/admin/analytics', Icon: BarChart3 },
    { id: 'settings' as const, label: 'تنظیمات وب‌سایت', route: '/admin/settings', Icon: Settings2 },
    { id: 'media' as const, label: 'کتابخانه رسانه', route: '/admin/media', Icon: ImagePlus },
  ]
  const current = modules.find(module => module.id === section)!
  return <div className="admin-projects" dir="rtl">
    <SkipLink locale="fa" target="admin-content"/><aside className="admin-sidebar" aria-label="ناوبری مدیریت">
      <AdminBrand />
      <div className="admin-workspace"><span className="admin-workspace-dot" /> فضای مدیریت کیکیز <ChevronDown size={14} /></div>
      <span className="admin-nav-label">مدیریت محتوا</span>
      <details key={desktopNav ? "desktop" : "mobile"} open={desktopNav} className="admin-mobile-nav"><summary>بخش‌ها · {current.label}</summary><nav className="admin-module-nav" aria-label="ماژول‌های مدیریت">
        {modules.map(({ id, label, route, Icon }) =>
          <a key={id} className={'admin-nav-item' + (id === section ? ' active' : '')} href={route} aria-current={id === section ? 'page' : undefined}>
            <Icon size={17} /> {label}{id === section && count !== undefined && <span>{count}</span>}
          </a>)}
      </nav></details>

      {onSettings && <button className="admin-nav-item admin-nav-button" type="button" onClick={onSettings}><Settings2 size={17} /> تنظیمات محتوا</button>}
      <div className="admin-sidebar-bottom"><LockKeyhole size={15} /><span>{user.email}<br /><b>حساب مدیریت</b></span></div>
    </aside>
    <main id="admin-content" tabIndex={-1} className="admin-main">
      <header className="admin-topbar"><div><span className="admin-breadcrumb">محتوا /</span> {current.label}</div>
        <div className="admin-topbar-right">
          <span className="admin-mode"><i /> فضای مدیریت</span>
          <a href={(section === 'projects' || section === 'project-translations') ? '/projects' : (section === 'media' || section === 'analytics' || section === 'settings') ? '/' : section === 'team' ? '/team' : section === 'inquiries' ? '/collaborate' : section === 'recruitment' ? '/apply' : editorialModules[section].route}>مشاهده سایت <ArrowRight size={14} /></a>
          <button type="button" className="admin-signout" onClick={onLogout}><LogOut size={14} /> خروج</button>
        </div>
      </header><ThemeRail locale="fa"/>
      {children}
    </main>
  </div>
}

import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, BookOpen, Calendar, ChevronDown, FilePlus2, ImagePlus, Newspaper, ScrollText, LockKeyhole, LogOut, Settings2, Users } from 'lucide-react'
import { readSession, signIn, signOut, type AuthUser } from '../lib/supabase'
import { editorialModules, type EditorialKind } from '../lib/editorial'
import '../admin-projects.css'

export function useAdminAccess(title: string) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    const session = readSession()
    return session?.user?.app_metadata?.role === 'kikiz_admin' ? session.user : null
  })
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
    signOut()
    setUser(null)
  }
  return { user, setUser, logout }
}

function AdminBrand() {
  return <a className="admin-brand" href="/" dir="ltr"><span className="admin-brand-mark">K</span><span>KIKIZ <small>STUDIO</small></span></a>
}

export function AdminLogin({ onLogin }: { onLogin: (user: AuthUser) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return <main className="admin-projects admin-login-shell" dir="rtl">
    <section className="admin-login-card">
      <AdminBrand />
      <span className="admin-kicker">PRIVATE WORKSPACE / AUTHENTICATED ACCESS</span>
      <h1>ورود به مدیریت کیکیز</h1>
      <p>این بخش فقط برای اعضای مجاز تیم مدیریت در دسترس است.</p>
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
      <span className="admin-login-foot"><LockKeyhole size={14} /> ثبت‌نام عمومی غیرفعال است؛ حساب مدیر باید از پنل امن Supabase ساخته و نقش مدیریتی دریافت کند.</span>
    </section>
  </main>
}

type Module = 'projects' | 'media' | 'team' | EditorialKind
export function AdminWorkspace({ section, user, onLogout, children, count, onSettings }: {
  section: Module; user: AuthUser; onLogout: () => void; children: ReactNode; count?: number; onSettings?: () => void
}) {
  const modules = [
    { id: 'projects' as const, label: 'پروژه‌ها', route: '/admin/projects', Icon: FilePlus2 },
    { id: 'thinks' as const, label: 'KIKIZ THINKS', route: '/admin/thinks', Icon: BookOpen },
    { id: 'article' as const, label: 'مقالات', route: '/admin/articles', Icon: ScrollText },
    { id: 'news' as const, label: 'اخبار', route: '/admin/news', Icon: Newspaper },
    { id: 'event' as const, label: 'رویدادها', route: '/admin/events', Icon: Calendar },
    { id: 'team' as const, label: 'اعضای تیم', route: '/admin/team', Icon: Users },
    { id: 'media' as const, label: 'کتابخانه رسانه', route: '/admin/media', Icon: ImagePlus },
  ]
  const current = modules.find(module => module.id === section)!
  return <main className="admin-projects" dir="rtl">
    <aside className="admin-sidebar">
      <AdminBrand />
      <div className="admin-workspace"><span className="admin-workspace-dot" /> فضای مدیریت کیکیز <ChevronDown size={14} /></div>
      <span className="admin-nav-label">مدیریت محتوا</span>
      <nav className="admin-module-nav" aria-label="ماژول‌های مدیریت">
        {modules.map(({ id, label, route, Icon }) =>
          <a key={id} className={'admin-nav-item' + (id === section ? ' active' : '')} href={route} aria-current={id === section ? 'page' : undefined}>
            <Icon size={17} /> {label}{id === section && count !== undefined && <span>{count}</span>}
          </a>)}
      </nav>

      {onSettings && <button className="admin-nav-item admin-nav-button" type="button" onClick={onSettings}><Settings2 size={17} /> تنظیمات محتوا</button>}
      <div className="admin-sidebar-bottom"><LockKeyhole size={15} /><span>{user.email}<br /><b>حساب مدیریت</b></span></div>
    </aside>
    <section className="admin-main">
      <header className="admin-topbar"><div><span className="admin-breadcrumb">محتوا /</span> {current.label}</div>
        <div className="admin-topbar-right">
          <span className="admin-mode"><i /> فضای مدیریت</span>
          <a href={section === 'projects' ? '/projects' : section === 'media' ? '/' : section === 'team' ? '/team' : editorialModules[section].route}>مشاهده سایت <ArrowRight size={14} /></a>
          <button type="button" className="admin-signout" onClick={onLogout}><LogOut size={14} /> خروج</button>
        </div>
      </header>
      {children}
    </section>
  </main>
}

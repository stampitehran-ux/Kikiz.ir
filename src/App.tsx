import { motion, useScroll, useSpring, useTransform, useReducedMotion } from 'framer-motion'
import { ArrowDownLeft, ArrowUpLeft, MoveUpRight } from 'lucide-react'
import { useRef, useState, useEffect, lazy, Suspense } from 'react'
import AboutPage from './AboutPage'
import ServicesPage from './ServicesPage'
import ProjectsPage from './ProjectsPage'
import ProjectDetailPage from './ProjectDetailPage'
import PeoplePage,{usePublishedTeam} from './PeoplePage'
import ThinksPage from './editorial/ThinksPage'
import V8ProjectSequence from './V8ProjectSequence'
import { isProjectReviewPreview } from './lib/project-public'
import './styles.css'
import {homeMeta,setSeo} from './lib/seo'

const AdminProjectsPage=lazy(()=>import('./AdminProjectsPage'))
const AdminMediaLibrary=lazy(()=>import('./admin/MediaLibrary'))
const AdminTeamPage=lazy(()=>import('./admin/AdminTeamPage'))
const AdminThinksPage=lazy(()=>import('./admin/AdminThinksPage'))
const AdminEditorialPage=lazy(()=>import('./admin/AdminThinksPage').then(m=>({default:m.AdminEditorialPage})))
const adminLoading=<main dir="rtl" style={{minHeight:'60vh',display:'grid',placeItems:'center'}}><p role="status">در حال بارگیری مدیریت…</p></main>
const AdminRecoveryPage=lazy(()=>import('./admin/AdminRecoveryPage'))
const AdminAnalyticsPage=lazy(()=>import('./admin/AdminAnalyticsPage'))
const AdminSubmissionPage=lazy(()=>import('./admin/AdminSubmissionPage'))
const SubmissionPage=lazy(()=>import('./SubmissionPage'))

const services = [
  { n: '01', title: 'Concept & launch', fa: 'از شکل‌گیری ایده و مدل کسب‌وکار تا طراحی تجربه و روز افتتاح.' },
  { n: '02', title: 'Brand direction', fa: 'استراتژی، جایگاه‌یابی، نام‌گذاری و ساخت هویت متمایز.' },
  { n: '03', title: 'Menu intelligence', fa: 'طراحی و مهندسی منو، قیمت‌گذاری و تصمیم‌گیری بر پایه عدد.' },
  { n: '04', title: 'Marketing & growth', fa: 'محتوا، ارتباط با مشتری، کمپین و رشد قابل‌اندازه‌گیری.' },
  { n: '05', title: 'People & operations', fa: 'استانداردها، آموزش، جذب نیرو و ساختن سیستم اجرایی.' },
  { n: '06', title: 'Cost & performance control', fa: 'کنترل بهای تمام‌شده، هزینه‌ها، موجودی و شاخص‌های عملکرد.' },
]

const projects = [
  { n: '01', name: 'Huqqa Lounge', tag: 'Hospitality' },
  { n: '02', name: 'Munchi', tag: 'Food brand' },
  { n: '03', name: 'Puffy Patty', tag: 'Food brand' },
]

const thinkingPillars = ['KIKIZ Perspective', 'The Why Behind', 'Trend Radar', 'Interactive Insights']

export default function App() {
  const currentPath = window.location.pathname.replace(/\/+$/, '') || '/'
  const isAboutRoute = currentPath === '/about'
  const isServicesRoute = currentPath === '/services'
  const isProjectsRoute = currentPath === '/projects'
  const isProjectDetailRoute = currentPath.startsWith('/projects/') && currentPath.split('/').filter(Boolean).length === 2
  const isAdminProjectsRoute = currentPath === '/admin/projects' || currentPath === '/admin'
  const isAdminThinksRoute = currentPath === '/admin/thinks'
  const isThinksRoute = currentPath === '/thinks' || currentPath.startsWith('/thinks/')
  const editorialKind = ([['/articles','article'],['/news','news'],['/events','event']] as const).find(([route]) => currentPath === route || currentPath.startsWith(route+'/'))?.[1]
  const adminEditorialKind = ({'/admin/articles':'article','/admin/news':'news','/admin/events':'event'} as const)[currentPath as '/admin/articles'|'/admin/news'|'/admin/events']
  useEffect(()=>{if(currentPath==='/')setSeo(homeMeta)},[currentPath])
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 })

  if (isAboutRoute) return <AboutPage />
  if (isServicesRoute) return <ServicesPage />
  if (isProjectsRoute) return <ProjectsPage />
  if (isProjectDetailRoute) return <ProjectDetailPage />
  if(currentPath==='/admin/recover') return <Suspense fallback={<main className="admin-projects admin-login-shell" dir="rtl"><p role="status">در حال آماده‌سازی بازیابی…</p></main>}><AdminRecoveryPage/></Suspense>
  if(currentPath==='/collaborate'||currentPath.startsWith('/collaborate/')||currentPath==='/apply'||currentPath.startsWith('/apply/'))return <Suspense fallback={<main className="people-content" dir="rtl"><p role="status">در حال بارگیری…</p></main>}><SubmissionPage kind={currentPath.startsWith('/collaborate')?'collaboration':'recruitment'}/></Suspense>
  if(currentPath==='/admin/inquiries'||currentPath==='/admin/recruitment')return <Suspense fallback={<main className="admin-projects admin-login-shell" dir="rtl"><p role="status">در حال بارگیری مدیریت…</p></main>}><AdminSubmissionPage kind={currentPath==='/admin/inquiries'?'collaboration':'recruitment'}/></Suspense>
  if(currentPath==='/admin/analytics') return <Suspense fallback={adminLoading}><AdminAnalyticsPage/></Suspense>
  if(currentPath==='/admin/team') return <Suspense fallback={adminLoading}><AdminTeamPage/></Suspense>
  if(currentPath==='/team'||currentPath.startsWith('/team/')) return <PeoplePage kind="team"/>
  if(currentPath==='/talent'||currentPath.startsWith('/talent/')) return <PeoplePage kind="talent"/>
  if (currentPath === '/admin/media') return <Suspense fallback={adminLoading}><AdminMediaLibrary/></Suspense>
  if (isAdminProjectsRoute) return <Suspense fallback={adminLoading}><AdminProjectsPage/></Suspense>
  if (isAdminThinksRoute) return <Suspense fallback={adminLoading}><AdminThinksPage/></Suspense>
  if (isThinksRoute) return <ThinksPage />
  if (editorialKind) return <ThinksPage kind={editorialKind}/>
  if (adminEditorialKind) return <Suspense fallback={adminLoading}><AdminEditorialPage kind={adminEditorialKind}/></Suspense>

  if(currentPath!=='/')return <NotFound/>
  return (
    <main className="site-shell">
      <motion.div className="reading-progress" style={{ scaleX: progress }} />
      <SiteHeader />
      <Hero />
      <About />
      <Services />
      <Projects />
      <Process />
      <Thinks />
      <Talent />
      <Team />
      <Contact />
    </main>
  )
}

function BrandSymbol() {
  return (
    <svg className="brand-symbol" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path className="brand-frame" d="M6.5 8 C17 5.5 30.5 5.5 41.5 8 M6.5 40 C17 42.5 30.5 42.5 41.5 40" />
      <path className="brand-monogram" d="M15 7.5 C14.5 17 15.5 31 15 40.5 M16 24 C22.5 18.5 29.5 12 38 8.5 M16 24 C23 29.5 29.5 36 38.5 40" />
      <circle className="brand-accent" cx="39" cy="40" r="2.2" />
    </svg>
  )
}

function NotFound(){
 useEffect(()=>setSeo({title:'صفحه پیدا نشد | KIKIZ',description:'این صفحه در سایت کیکیز موجود نیست.',indexable:false}),[])
 return <main className="people-content" dir="rtl"><h1>این صفحه پیدا نشد.</h1><p>برای ادامه به صفحه اصلی کیکیز برگردید.</p><a href="/">بازگشت به صفحه اصلی</a></main>
}

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const links = [
    ['درباره ما', '/about'],
    ['خدمات', '/services'],
    ['پروژه‌ها', '/projects'],
    ['KIKIZ THINKS', '/thinks'],
    ['شبکه استعداد', '#talent'],
    ['تیم', '#team'],
  ]
  return (
    <header className="site-header" dir="rtl">
      <a className="brand-lockup" href="#home" aria-label="KIKIZ home" onClick={() => setMenuOpen(false)}>
        <BrandSymbol />
        <span className="brand-name">KIKIZ</span>
      </a>
      <nav className="main-nav" aria-label="ناوبری اصلی">
        {links.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
      </nav>
      <a className="header-contact" href="#contact">
        <span>شروع گفتگو</span><ArrowUpLeft size={15} strokeWidth={1.7} />
      </a>
      <div className="mobile-header-actions">
        <a className="mobile-contact" href="#contact" aria-label="شروع گفتگو"><ArrowUpLeft size={19} /></a>
        <button className={`mobile-menu-button ${menuOpen ? 'is-open' : ''}`} type="button" aria-label={menuOpen ? 'بستن منو' : 'باز کردن منو'} aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => setMenuOpen(value => !value)}>
          <span /><span />
        </button>
      </div>
      {menuOpen && (
        <nav id="mobile-navigation" className="mobile-nav" aria-label="ناوبری موبایل">
          {links.map(([label, href], index) => (
            <a key={href} href={href} onClick={() => setMenuOpen(false)}>
              <span>0{index + 1}</span>{label}<ArrowUpLeft size={15} />
            </a>
          ))}
        </nav>
      )}
    </header>
  )
}
function Hero() {
  const reduceMotion = useReducedMotion()
  const ref = useRef<HTMLElement | null>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const sketchProgress = useSpring(useTransform(scrollYProgress, [0.02, 0.88], reduceMotion ? [1, 1] : [0, 1]), { stiffness: 75, damping: 24 })

  return (
    <section ref={ref} id="home" className="hero-section">
      <div className="hero-topline">
        <span className="eyebrow"><i /> FOOD BRAND ARCHITECTS</span>
        <span className="hero-edition" dir="ltr">FIELD NOTES — 001 / TEHRAN</span>
      </div>

      <div className="hero-grid">
        <div className="hero-copy" dir="ltr">
          <p className="hero-pretitle" dir="rtl">ما فقط به ظاهر برند فکر نمی‌کنیم؛ به سیستمی فکر می‌کنیم که هر روز آن را زنده نگه می‌دارد.</p>
          <h1 className="hero-title" lang="en">
            <span className="title-line title-line-one">WE <span className="care-word">CARE
              <svg className="care-circle" viewBox="0 0 260 112" aria-hidden="true">
                <motion.path d="M17 56 C20 15 79 5 139 13 C207 17 251 31 246 62 C240 99 167 105 93 98 C43 96 10 82 17 56" style={{ pathLength: sketchProgress }} />
              </svg>
            </span></span>
            <span className="title-line title-line-two">ABOUT YOUR</span>
            <span className="title-line title-line-three">BUSINESS<span className="title-period">.</span></span>
          </h1>
          <div className="hero-margin-note" dir="rtl">
            <span>از ایده تا روزهای واقعی اجرا</span>
            <svg viewBox="0 0 170 42" aria-hidden="true">
              <motion.path d="M5 10 C43 2 88 4 120 18 S150 28 163 19" style={{ pathLength: sketchProgress }} />
              <motion.path d="M150 11 L164 19 L151 27" style={{ pathLength: sketchProgress }} />
            </svg>
          </div>
          <div className="hero-bottom-copy" dir="rtl">
            <p>از ایده تا افتتاح، از هویت تا عملیات و رشد. کنار کسب‌وکارهای غذایی می‌ایستیم؛ با فکر دقیق، دست‌های درگیر و توجه به جزئیات واقعی.</p>
            <a className="text-link" href="/about">بیشتر درباره نگاه ما <ArrowUpLeft size={16} /></a>
          </div>
        </div>

        <div className="hero-art" aria-label="ترسیم دستی نقشه‌ی یک تجربه‌ی رستورانی" role="img">
          <div className="art-index">A BUSINESS IS<br />MORE THAN A LOGO</div>
          <div className="sketch-sheet">
            <svg className="floor-sketch" viewBox="0 0 520 520" fill="none" aria-hidden="true">
              <g className="sketch-base">
                <path d="M92 80 C155 65 219 76 279 72 C341 70 396 82 428 111 L426 389 C382 416 324 407 270 417 C207 424 145 416 91 394 Z" />
                <path d="M111 103 L406 106 L407 370 C345 390 176 391 111 374 Z" />
                <path d="M160 112 C156 151 158 181 161 213 M246 108 C239 158 244 189 241 216 M332 108 C325 154 332 185 328 215" />
                <path d="M110 267 C179 257 238 267 294 264 C345 260 377 269 407 263" />
                <path d="M110 324 C156 319 204 328 248 325 C305 321 356 327 407 318" />
                <path d="M147 130 C168 120 190 125 193 145 C195 164 180 177 160 173 C143 169 135 145 147 130Z" />
                <path d="M232 129 C251 119 273 126 276 145 C280 164 264 177 245 174 C226 169 220 145 232 129Z" />
                <path d="M319 131 C337 119 359 127 361 145 C364 164 349 177 329 173 C312 169 306 145 319 131Z" />
                <path d="M142 282 C163 269 187 278 189 299 C191 319 174 331 155 326 C135 322 128 296 142 282Z" />
                <path d="M230 282 C250 271 273 279 276 298 C279 318 263 330 244 326 C225 322 218 297 230 282Z" />
                <path d="M318 281 C337 269 360 278 363 298 C366 318 348 330 330 326 C311 321 304 296 318 281Z" />
                <path d="M123 223 C158 212 182 216 201 231 C223 247 249 248 274 230 C301 211 328 212 365 227" />
                <path d="M117 353 C170 344 209 355 254 352 C311 348 362 355 398 344" />
              </g>
              <g className="sketch-ghost" transform="translate(2 -1)">
                <path d="M92 80 C155 65 219 76 279 72 C341 70 396 82 428 111 L426 389 C382 416 324 407 270 417 C207 424 145 416 91 394" />
                <path d="M110 267 C179 257 238 267 294 264 C345 260 377 269 407 263" />
              </g>
              <g className="sketch-route">
                <motion.path d="M53 213 C78 199 92 207 116 219 C145 234 172 246 201 235 C224 226 240 211 263 217 C292 225 308 245 337 242 C365 239 383 219 421 226" style={{ pathLength: sketchProgress }} />
                <motion.path d="M408 214 L422 226 L408 235" style={{ pathLength: sketchProgress }} />
                <circle cx="53" cy="213" r="4" />
                <text x="54" y="197">ENTRY</text>
                <text x="360" y="262">GUEST FLOW</text>
              </g>
              <g className="sketch-accent">
                <motion.path d="M56 433 C112 454 145 450 177 434 C212 417 224 393 246 379 C274 360 300 369 324 385 C353 404 381 411 426 397" style={{ pathLength: sketchProgress }} />
                <motion.path d="M398 82 C433 59 455 49 478 53" style={{ pathLength: sketchProgress }} />
                <motion.path d="M464 44 L481 53 L465 66" style={{ pathLength: sketchProgress }} />
                <motion.path d="M58 103 C42 126 40 148 49 170" style={{ pathLength: sketchProgress }} />
              </g>
              <g className="sketch-details">
                <path d="M73 198 L98 199 M82 188 L81 211" />
                <path d="M420 286 L448 280 M435 271 L437 293" />
                <path d="M211 457 C231 461 256 461 276 454" />
              </g>
            </svg>
            <span className="sheet-label label-top">GUEST JOURNEY</span>
            <span className="sheet-label label-bottom">THE FLOOR / THE FEELING / THE FLOW</span>
            <span className="sheet-stamp">K—01</span>
          </div>
          <div className="art-note art-note-one"><span className="note-star">✳</span> every detail<br />has a job</div>
          <div className="art-note art-note-two">NOT JUST<br />A FIRST IMPRESSION.</div>
          <span className="art-caption">A SMALL STUDY OF HOW THINGS WORK.</span>
        </div>
      </div>

      <div className="hero-footer">
        <span className="hero-scroll"><ArrowDownLeft size={15} /> اسکرول کن، بیشتر ببین</span>
        <span className="hero-services" dir="ltr">STRATEGY <b>·</b> BRAND <b>·</b> OPERATIONS <b>·</b> GROWTH</span>
        <span className="hero-coordinate" dir="ltr">35° 41' N / 51° 25' E</span>
      </div>
    </section>
  )
}

function About() {
  return (
    <section id="about" className="about-section section-pad">
      <SectionLabel number="01" label="THE WAY WE SEE IT" fa="نگاه کیکیز" />
      <div className="about-editorial">
        <aside className="about-editorial-margin" aria-label="یادداشت کیکیز">
          <span className="about-margin-index">FIELD NOTE / 01</span>
          <span className="about-margin-star">✳</span>
          <p>THE SMALL<br />THINGS ARE<br />THE BIG THING.</p>
          <svg viewBox="0 0 170 44" aria-hidden="true">
            <path d="M5 25 C37 7 78 7 112 18 S151 29 166 14" />
            <path d="M155 8 L167 14 L158 25" />
          </svg>
          <small>OBSERVED, NOT ASSUMED.</small>
        </aside>

        <div className="about-editorial-main">
          <div className="about-editorial-heading">
            <span className="about-editorial-kicker">A RESTAURANT IS NEVER JUST ONE THING.</span>
            <h2 dir="rtl">از بیرون، یک برند.<br /><em>از نزدیک، هزار جزئیات.</em></h2>
          </div>
          <div className="about-editorial-lower">
            <p className="statement-copy" dir="rtl">برای ما، برند از لوگو و رنگ شروع نمی‌شود و به یک افتتاحیه هم ختم نمی‌شود. به آدم‌ها، تصمیم‌ها، عددها، تجربه‌ی مشتری و جزئیاتی فکر می‌کنیم که هر روز یک کسب‌وکار را سرپا نگه می‌دارند.</p>
            <div className="about-system-sketch" aria-label="ارتباط میان محصول، آدم‌ها، تجربه و عملکرد" role="img">
              <svg viewBox="0 0 440 210" aria-hidden="true">
                <path className="system-thread" d="M75 82 C125 24 181 27 221 82 S319 138 367 74" />
                <path className="system-thread system-thread-two" d="M75 82 C112 143 164 160 221 112 S319 33 367 74" />
                <path className="system-node" d="M48 77 C54 53 89 49 103 72 C117 96 91 119 68 108 C50 101 43 90 48 77Z" />
                <path className="system-node" d="M190 78 C201 55 232 56 246 77 C258 99 235 123 213 114 C192 108 181 95 190 78Z" />
                <path className="system-node" d="M337 69 C350 46 384 50 397 72 C407 91 390 112 366 108 C345 104 329 89 337 69Z" />
                <circle className="system-dot" cx="76" cy="82" r="4" />
                <circle className="system-dot" cx="220" cy="87" r="4" />
                <circle className="system-dot" cx="368" cy="78" r="4" />
                <path className="system-note-line" d="M78 127 C107 143 132 147 158 142 M281 45 C300 35 319 34 335 39" />
                <text x="43" y="158">PRODUCT</text>
                <text x="190" y="145">PEOPLE</text>
                <text x="341" y="137">GUEST</text>
                <text x="282" y="23">NUMBERS / FLOW / FEELING</text>
              </svg>
              <span className="about-sketch-caption">THE PARTS TALK TO EACH OTHER.</span>
            </div>
          </div>
          <div className="about-editorial-foot">
            <span>GOOD DESIGN SHOULD MAKE GOOD BUSINESS.</span>
            <span className="about-footnote-arrow">↙</span>
          </div>
        </div>
      </div>
    </section>
  )
}

function ServiceSketch({ index }: { index: number }) {
  const drawings = [
    <><path d="M18 72 C39 35 61 34 82 48 C101 61 117 54 136 24" /><path d="M127 25 L138 22 L135 35" /><path d="M48 49 C51 35 68 32 77 44 C86 55 77 68 63 67 C51 66 44 59 48 49Z" /><path d="M94 61 L107 75 L121 61" /></>,
    <><path d="M26 29 C60 17 111 22 133 37 C113 51 59 56 27 42 C39 32 62 29 87 32" /><path d="M46 81 C69 63 102 66 119 81 M61 94 C77 85 94 87 106 94" /><circle cx="119" cy="28" r="4" /></>,
    <><path d="M24 28 L119 24 L125 102 L30 107 Z" /><path d="M36 42 C60 36 83 39 108 35 M37 55 C60 50 84 54 107 49 M38 72 C58 66 81 70 104 65" /><path d="M90 87 C103 80 114 83 120 93" /></>,
    <><path d="M20 75 C42 27 67 22 86 47 S120 88 140 38" /><path d="M129 38 L142 31 L143 46" /><circle cx="27" cy="68" r="5" /><circle cx="85" cy="47" r="5" /><circle cx="137" cy="43" r="5" /><path d="M27 89 C58 108 98 108 129 88" /></>,
    <><path d="M22 35 C47 17 62 57 82 40 S113 18 138 42" /><path d="M22 76 C48 58 67 91 88 72 S117 54 138 76" /><path d="M28 103 L28 88 M77 103 L77 88 M129 103 L129 88" /></>,
    <><path d="M24 96 L24 55 L52 64 L78 36 L103 48 L137 20" /><path d="M128 19 L139 17 L137 29" /><path d="M22 107 L142 107" /><circle cx="52" cy="64" r="4" /><circle cx="78" cy="36" r="4" /><circle cx="103" cy="48" r="4" /></>,
  ]
  return (
    <svg className="service-sketch" viewBox="0 0 160 125" aria-hidden="true">
      <g>{drawings[index % drawings.length]}</g>
    </svg>
  )
}

function Services() {
  return (
    <section id="services" className="services-section section-pad">
      <SectionLabel number="02" label="WHAT WE DO" fa="حوزه‌های کار" />
      <div className="services-intro services-intro-human">
        <div>
          <span className="services-intro-note">NO TWO BUSINESSES NEED THE SAME START.</span>
          <h2 dir="rtl">از همان‌جایی شروع می‌شویم<br /><em>که مسئله هست.</em></h2>
        </div>
        <p dir="rtl">همه‌ی این تخصص‌ها برای یک هدف کنار هم قرار می‌گیرند: پیدا کردن مسئله‌ی واقعی و ساختن راه‌حلی که در کار روزمره‌ی مجموعه جواب بدهد.</p>
      </div>
      <div className="services-list services-list-human">
        {services.map((service, index) => (
          <Reveal key={service.n} delay={index * 0.025}>
            <article className={'service-row service-row-' + service.n}>
              <span className="service-number">{service.n}</span>
              <div className="service-row-art"><ServiceSketch index={index} /></div>
              <div className="service-row-copy">
                <h3 dir="ltr">{service.title}</h3>
                <p dir="rtl">{service.fa}</p>
              </div>
              <span className="service-row-note" dir="ltr">{['FIND THE RIGHT START', 'MAKE IT MEAN SOMETHING', 'MAKE THE PRODUCT WORK', 'STAY CLOSE TO THE GUEST', 'CARE FOR THE DAILY DETAILS', 'KEEP THE NUMBERS HONEST'][index]}</span>
              <span className="service-arrow" aria-hidden="true"><ArrowUpLeft size={18} /></span>
            </article>
          </Reveal>
        ))}
      </div>
      <a className="services-view-all" href="/services" dir="rtl">جزئیات حوزه‌های همکاری را ببینید <ArrowUpLeft size={17} /></a>
      <div className="services-margin-note">NO ONE-SIZE-FITS-ALL<br />SOLUTIONS HERE.</div>
    </section>
  )
}

function Projects() {
  return (
    <section id="projects" className="projects-section section-pad">
      <SectionLabel number="03" label="SELECTED WORK" fa="پروژه‌های منتخب" />
      <div className="projects-intro-human">
        <div>
          <span className="projects-note">WORK NOTES / A FEW OPEN FILES</span>
          <h2 dir="rtl">هر پروژه،<br /><em>یک مسئله‌ی متفاوت.</em></h2>
        </div>
        <p dir="rtl">به‌جای وعده‌دادن با چند تصویر زیبا، درباره‌ی مسئله، تصمیم‌ها و نتیجه‌ی هر همکاری با جزئیات و اطلاعات تأییدشده حرف می‌زنیم.</p>
      </div>
      <V8ProjectSequence />
      {isProjectReviewPreview&&<p className="project-disclaimer" dir="rtl">این ترسیم‌ها صرفاً طرح‌های شماتیک هستند، نه عکس پروژه‌ها. محتوای واقعی هر پرونده پس از ثبت و تأیید از داشبورد منتشر می‌شود.</p>}
      <a className="projects-view-all" href="/projects" dir="rtl">مرور پرونده‌های پروژه‌ها <ArrowUpLeft size={17} /></a>
    </section>
  )
}

function Process() {
  const reduceMotion = useReducedMotion()
  const ref = useRef<HTMLElement | null>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.78', 'end 0.3'] })
  const line = useSpring(useTransform(scrollYProgress, [0, 1], reduceMotion ? [1, 1] : [0, 1]), { stiffness: 65, damping: 30 })
  const steps = [
    { n: '01', title: 'THINK', fa: 'اول گوش می‌دهیم، سؤال می‌پرسیم و مسئله‌ی واقعی را پیدا می‌کنیم.' },
    { n: '02', title: 'BUILD', fa: 'فکر را به تصمیم، طراحی، تجربه و سیستم قابل اجرا تبدیل می‌کنیم.' },
    { n: '03', title: 'GROW', fa: 'نتیجه را می‌سنجیم، یاد می‌گیریم و برای رشد بهتر اصلاح می‌کنیم.' },
  ]
  return (
    <section ref={ref} className="process-section section-pad">
      <SectionLabel number="04" label="HOW WE MOVE" fa="روش کار" />
      <div className="process-editorial">
        <div className="process-opening">
          <span className="process-pencil-note">NO TWO BRIEFS START IN THE SAME PLACE.</span>
          <h2 dir="rtl">اول خوب می‌فهمیم.<br /><em>بعد دست به کار می‌شویم.</em></h2>
          <p dir="rtl">یک مسیر از پیش‌تعیین‌شده نداریم. اول گوش می‌دهیم، بعد تصمیم می‌گیریم کدام بخش باید تغییر کند و با چه ترتیبی.</p>
        </div>
        <div className="process-working-note">
          <span>THE WORKING RULE</span>
          <p>LISTEN FIRST.<br /><em>CHANGE WHAT MATTERS.</em></p>
          <svg viewBox="0 0 170 62" aria-hidden="true"><path d="M5 43 C46 7 93 9 166 27" /><path d="M153 18 L167 27 L151 34" /></svg>
        </div>
      </div>
      <div className="process-track" aria-hidden="true">
        <svg viewBox="0 0 1000 130" preserveAspectRatio="none">
          <path className="process-track-base" d="M20 88 C180 24 245 120 388 71 S640 25 760 78 S910 105 980 34" />
          <motion.path className="process-track-draw" d="M20 88 C180 24 245 120 388 71 S640 25 760 78 S910 105 980 34" style={{ pathLength: line }} />
          <circle className="process-track-pin" cx="20" cy="88" r="5" />
          <circle className="process-track-pin" cx="388" cy="71" r="5" />
          <circle className="process-track-pin" cx="980" cy="34" r="5" />
        </svg>
      </div>
      <div className="process-steps process-steps-human">
        {steps.map((step, index) => (
          <Reveal key={step.n} delay={index * 0.08}>
            <article className="process-step process-step-human">
              <span className="step-number">{step.n}</span>
              <h3 dir="ltr">{step.title}</h3>
              <p dir="rtl">{step.fa}</p>
              <span className="step-margin-note">{['ASK / OBSERVE', 'MAKE / TEST', 'MEASURE / REFINE'][index]}</span>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function Thinks() {
  return (
    <section id="thinks" className="thinks-section section-pad">
      <SectionLabel number="05" label="KIKIZ THINKS" fa="فکرهایی فراتر از پروژه" />
      <div className="thinks-editorial">
        <div className="thinks-editorial-opening">
          <span className="thinks-kicker">NOTES FROM THE FOOD BUSINESS</span>
          <h2 dir="rtl">چیزهایی که<br /><em>در کار واقعی</em><br />یاد می‌گیریم.</h2>
          <p dir="rtl">همه‌چیز به یک پروژه ختم نمی‌شود. بعضی تجربه‌ها ارزش دارند نوشته شوند، بررسی شوند و دوباره به کار گرفته شوند.</p>
          <span className="thinks-hand-note">READ. QUESTION. USE.</span>
          <a className="thinks-home-cta" href="/thinks">همه‌ی نوشته‌ها <ArrowUpLeft size={16}/></a>
          <nav className="home-publication-links" aria-label="نشریه کیکیز"><a href="/articles">مقالات <ArrowUpLeft size={12}/></a><a href="/news">اخبار و رویدادها <ArrowUpLeft size={12}/></a></nav>
        </div>
        <div className="thinks-editorial-index">
          {thinkingPillars.map((pillar, i) => (
            <a className={'thinks-topic thinks-topic-' + (i + 1)} key={pillar} href={'/thinks?pillar=' + ['perspective','the-why-behind','trend-radar','interactive-insights'][i]}>
              <span>0{i + 1}</span>
              <div><h3 dir="ltr">{pillar}</h3><p dir="rtl">{['زاویه‌ی دید کیکیز درباره‌ی تصمیم‌های مهم کسب‌وکار غذایی.', 'پشت‌صحنه‌ی چرایی انتخاب‌ها و راه‌حل‌ها.', 'ردیابی تغییرات بازار و رفتار مهمان.', 'ایده‌ها و ابزارهایی برای فکرکردن و تصمیم‌گرفتن.'][i]}</p></div>
              <i aria-hidden="true">↗</i>
            </a>
          ))}
          <span className="thinks-index-stamp">AN OPEN NOTEBOOK / 001</span>
        </div>
      </div>
      <div className="thinks-bottom-rule"><span>KIKIZ THINKS</span><span>IDEAS ARE MEANT TO BE USED.</span></div>
    </section>
  )
}

function Talent() {
  const roles = ['Kitchen & Culinary', 'Service & FOH', 'Beverage & Bar', 'Management & Operations', 'Marketing & Creative', 'HR / Finance / Support']
  return (
    <section id="talent" className="talent-section talent-section-human">
      <div className="talent-human-intro">
        <span className="talent-eyebrow">KIKIZ TALENT NETWORK / 06</span>
        <h2 dir="rtl">مهمان‌نوازی،<br /><em>با آدم‌ها معنا پیدا می‌کند.</em></h2>
        <p dir="rtl">پشت هر تجربه‌ی خوب، آدم‌هایی هستند که کارشان را بلدند و به جزئیات اهمیت می‌دهند. شبکه‌ی استعداد کیکیز برای ارتباط حرفه‌ای با نیروهای حوزه‌ی رستوران و مهمان‌نوازی شکل گرفته است.</p>
        <a href="/talent" className="talent-link">آشنایی با شبکه استعداد <ArrowUpLeft size={17} /></a>
      </div>
      <div className="talent-roles-note">
        <span className="talent-roles-heading">THE PEOPLE & DISCIPLINES WE CONNECT</span>
        <div className="talent-role-list">
          {roles.map((role, index) => <span key={role}><b>0{index + 1}</b>{role}</span>)}
        </div>
        <small>برای متخصصان و جویندگان فرصت شغلی؛ ثبت‌نام به‌معنای تضمین استخدام نیست.</small>
        <span className="talent-pencil-note" dir="rtl">آدم درست، می‌تواند حال‌وهوای یک مجموعه را عوض کند.</span>
      </div>
    </section>
  )
}

function Team() {
  const {rows,state}=usePublishedTeam('fa')
  return (
    <section id="team" className="team-section section-pad">
      <SectionLabel number="07" label="THE PEOPLE BEHIND KIKIZ" fa="آدم‌های پشت کیکیز" />
      <div className="team-editorial-heading">
        <span className="team-margin-note">A SMALL TEAM.<br />A CLOSE EYE.</span>
        <h2 dir="rtl">کار را<br /><em>آدم‌ها</em> می‌سازند.</h2>
        <p dir="rtl">کیکیـز حاصل همکاری آدم‌هایی است که به جزئیات اهمیت می‌دهند و کسب‌وکار را از نزدیک می‌شناسند.</p>
      </div>
      <div className="founders-list founders-list-human">
        {isProjectReviewPreview&&!rows.length?<><div className="founder-row">
          <span className="founder-index">01</span>
          <div className="founder-name"><strong>Ardalan Azimian</strong><small>FOUNDER</small></div>
          <span className="founder-mark">↗</span>
        </div>
        <div className="founder-row">
          <span className="founder-index">02</span>
          <div className="founder-name"><strong>Erfan Momenzadeh</strong><small>CO-FOUNDER</small></div>
          <span className="founder-mark">↗</span>
        </div></>:state==='ready'&&rows.length?rows.slice(0,6).map((t,index)=><div className="founder-row" key={t.id}><span className="founder-index">{String(index+1).padStart(2,'0')}</span><div className="founder-name"><strong dir="auto">{t.name}</strong><small>{t.role_title}</small></div></div>):<p className="team-note">{state==='error'?'فهرست تیم در دسترس نیست.':state==='loading'?'در حال دریافت فهرست…':'هنوز معرفی تیم منتشر نشده است.'}</p>}
      </div>
      <a href="/team" className="team-directory-link">آشنایی با تیم <ArrowUpLeft size={16}/></a>
      <p className="team-note" dir="rtl">معرفی کامل‌تر تیم و سوابق حرفه‌ای پس از تأیید متن و تصاویر هر فرد منتشر می‌شود.</p>
    </section>
  )
}

function Contact() {
  return (
    <section id="contact" className="contact-section contact-section-human">
      <div className="contact-topline"><span>08 / THE NEXT GOOD THING</span><span>A GOOD CONVERSATION IS A GOOD START.</span></div>
      <div className="contact-conversation">
        <div className="contact-conversation-main">
          <p dir="rtl">لازم نیست از قبل جواب همه‌چیز را بدانید.</p>
          <h2 dir="rtl">از یک گفت‌وگوی خوب<br /><em>شروع کنیم.</em></h2>
          <a href="https://www.instagram.com/kikiz.fam/" target="_blank" rel="noreferrer" className="contact-cta">شروع گفتگو در اینستاگرام <ArrowUpLeft size={18} /></a>
          <a href="/collaborate" className="team-directory-link">فرم درخواست همکاری <ArrowUpLeft size={16}/></a>
        </div>
        <aside className="contact-hand-note">
          <span>NO FORMULA.<br />NO BIG PROMISES.</span>
          <svg viewBox="0 0 220 100" aria-hidden="true"><path d="M8 57 C53 17 119 18 208 38" /><path d="M190 26 L210 38 L190 49" /><path d="M30 80 C76 90 127 89 169 79" /></svg>
          <p dir="rtl">فقط یک مسئله‌ی واقعی<br />و فرصتی برای فکرکردن به آن.</p>
        </aside>
      </div>
      <footer className="site-footer" dir="rtl">
        <a className="footer-brand" href="#home"><BrandSymbol /> KIKIZ</a>
        <span>طراحی، ساخت و رشد برندهای غذایی</span>
        <span dir="ltr">© KIKIZ — ARDALAN AZIMIAN / ERFAN MOMENZADEH</span>
        <a href="#home" className="back-top">بازگشت به بالا <ArrowUpLeft size={14} /></a>
      </footer>
    </section>
  )
}

function SectionLabel({ number, label, fa }: { number: string; label: string; fa: string }) {
  const reduceMotion = useReducedMotion()
  const transition = { duration: reduceMotion ? 0.01 : 0.72, ease: [0.22, 1, 0.36, 1] as const }

  return (
    <motion.div
      className="section-label"
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={transition}
    >
      <span className="section-index">{number} /</span>
      <span className="section-label-en">{label}</span>
      <span className="section-label-fa" dir="rtl">{fa}</span>
      <motion.span
        className="label-rule"
        initial={reduceMotion ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ ...transition, delay: reduceMotion ? 0 : 0.12 }}
        style={{ transformOrigin: 'right' }}
      />
    </motion.div>
  )
}

function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduceMotion = useReducedMotion()
  return (
    <motion.div
      className={`reveal-item ${className}`}
      initial={reduceMotion ? false : { opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: reduceMotion ? 0.01 : 0.72, delay: reduceMotion ? 0 : delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

import { useEffect, useState } from 'react'
import { ArrowDownLeft, ArrowUpLeft } from 'lucide-react'
import './projects.css'

const projects = [
  { n: '01', slug: 'huqqa-lounge', name: 'Huqqa Lounge', tag: 'HOSPITALITY', featured: true },
  { n: '02', slug: 'clap-farmanieh', name: 'Clap Farmanieh', tag: 'ASIAN RESTAURANT' },
  { n: '03', slug: 'azulik', name: 'Azulik', tag: 'MEXICAN RESTAURANT' },
  { n: '04', slug: 'interney', name: 'Interney', tag: 'MEDITERRANEAN' },
  { n: '05', slug: 'mayfair-niyavaran', name: 'Mayfair Niyavaran', tag: 'RESTAURANT' },
  { n: '06', slug: 'tissa', name: 'Tissa', tag: 'FOOD & HOSPITALITY' },
  { n: '07', slug: 'tomo', name: 'Tomo', tag: 'FOOD & HOSPITALITY' },
  { n: '08', slug: 'neptune', name: 'Neptune', tag: 'FOOD & HOSPITALITY' },
  { n: '09', slug: 'violab', name: 'Violab', tag: 'FOOD & HOSPITALITY' },
  { n: '10', slug: 'zouzou', name: 'Zouzou', tag: 'FOOD & HOSPITALITY' },
  { n: '11', slug: 'indochine', name: 'Indochine', tag: 'FOOD & HOSPITALITY' },
  { n: '12', slug: 'munchi', name: 'Munchi', tag: 'FOOD BRAND' },
  { n: '13', slug: 'puffy-patty', name: 'Puffy Patty', tag: 'FOOD BRAND' },
]

function BrandSymbol() {
  return <svg className="brand-symbol" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path className="brand-frame" d="M6.5 8 C17 5.5 30.5 5.5 41.5 8 M6.5 40 C17 42.5 30.5 42.5 41.5 40" />
    <path className="brand-monogram" d="M15 7.5 C14.5 17 15.5 31 15 40.5 M16 24 C22.5 18.5 29.5 12 38 8.5 M16 24 C23 29.5 29.5 36 38.5 40" />
    <circle className="brand-accent" cx="39" cy="40" r="2.2" />
  </svg>
}

function ProjectsHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const links = [
    ['خانه', '/'],
    ['درباره ما', '/about'],
    ['خدمات', '/services'],
    ['KIKIZ THINKS', '/#thinks'],
    ['شبکه استعداد', '/#talent'],
    ['تماس', '/#contact'],
  ]
  return <header className="site-header projects-header" dir="rtl">
    <a className="brand-lockup" href="/" aria-label="KIKIZ home" onClick={() => setMenuOpen(false)}><BrandSymbol /><span className="brand-name">KIKIZ</span></a>
    <nav className="main-nav" aria-label="ناوبری اصلی">
      <a className="is-current" href="/projects" aria-current="page">پروژه‌ها</a>
      {links.slice(1).map(([label, href]) => <a key={href} href={href}>{label}</a>)}
    </nav>
    <a className="header-contact" href="/#contact"><span>شروع گفتگو</span><ArrowUpLeft size={15} strokeWidth={1.7} /></a>
    <div className="mobile-header-actions">
      <a className="mobile-contact" href="/#contact" aria-label="شروع گفتگو"><ArrowUpLeft size={19} /></a>
      <button className={menuOpen ? 'mobile-menu-button is-open' : 'mobile-menu-button'} type="button" aria-label={menuOpen ? 'بستن منو' : 'باز کردن منو'} aria-expanded={menuOpen} aria-controls="projects-mobile-navigation" onClick={() => setMenuOpen(value => !value)}><span /><span /></button>
    </div>
    {menuOpen && <nav id="projects-mobile-navigation" className="mobile-nav" aria-label="ناوبری موبایل">
      <a href="/projects" aria-current="page" onClick={() => setMenuOpen(false)}><span>01</span>پروژه‌ها<ArrowUpLeft size={15} /></a>
      {links.map(([label, href], index) => <a key={href} href={href} onClick={() => setMenuOpen(false)}><span>0{index + 2}</span>{label}<ArrowUpLeft size={15} /></a>)}
    </nav>}
  </header>
}

function ProjectsHero() {
  return <section className="projects-page-hero">
    <div className="projects-page-meta"><span><i /> SELECTED WORK / FIELD ARCHIVE</span><span dir="ltr">THE WORK, IN CONTEXT — 003</span></div>
    <div className="projects-page-hero-grid">
      <div className="projects-page-copy">
        <p className="projects-page-kicker" dir="rtl">پروژه‌ها / پرونده‌هایی از کار واقعی</p>
        <h1 dir="ltr"><span>WORK,</span><span className="projects-title-second">IN CONTEXT<span>.</span></span></h1>
        <h2 dir="rtl">کار، در بستر واقعی خودش.</h2>
        <p className="projects-page-description" dir="rtl">هر کسب‌وکار، مسئله و شرایط خودش را دارد. اینجا به‌جای نمایش چند تصویر بی‌توضیح، پرونده‌ی همکاری‌ها را با زمینه، تصمیم‌ها، دامنه‌ی کار و اطلاعات تأییدشده روایت می‌کنیم.</p>
        <a href="#project-index" className="projects-page-scroll" dir="rtl">رفتن به فهرست پروژه‌ها <ArrowDownLeft size={16} /></a>
      </div>
      <div className="projects-page-study" role="img" aria-label="طرح دست‌کشیده‌ی یک پرونده‌ی پروژه و ارتباط بخش‌های آن">
        <span className="projects-study-index">WORK STUDY / K—04</span>
        <svg viewBox="0 0 520 430" fill="none" aria-hidden="true">
          <path className="project-study-paper" d="M58 54 C119 38 192 48 252 43 C332 39 402 50 456 72 L449 348 C386 368 324 357 256 367 C183 374 112 362 58 342Z" />
          <path className="project-study-inner" d="M86 82 C153 69 207 79 260 74 C330 68 387 82 426 96 L421 322 C357 340 311 332 255 341 C187 345 133 335 87 316Z" />
          <path className="project-study-route" d="M32 211 C79 179 110 190 146 207 C184 226 211 248 251 227 C292 205 302 176 343 189 C379 200 390 229 450 203" />
          <path className="project-study-route project-study-route-ghost" d="M32 216 C79 184 110 195 146 212 C184 231 211 253 251 232 C292 210 302 181 343 194 C379 205 390 234 450 208" />
          <path className="project-study-arrow" d="M435 188 L453 203 L435 218" />
          <path className="project-study-branch" d="M146 207 C141 160 164 132 202 118 M251 227 C251 274 278 292 318 300 M343 189 C357 143 386 130 411 133" />
          <circle className="project-study-pin" cx="146" cy="207" r="6" /><circle className="project-study-pin" cx="251" cy="227" r="6" /><circle className="project-study-pin" cx="343" cy="189" r="6" />
          <path className="project-study-tick" d="M115 111 L129 102 M397 284 L411 276 M62 286 L75 278" />
          <text x="95" y="95">CONTEXT</text><text x="224" y="265">DECISIONS</text><text x="355" y="164">OUTCOME</text>
          <path className="project-study-margin" d="M72 390 C128 405 170 400 210 386 M330 26 C372 12 411 15 448 28" />
        </svg>
        <span className="projects-study-note projects-study-note-one">NO SHORTCUTS.<br />NO MADE-UP NUMBERS.</span>
        <span className="projects-study-note projects-study-note-two">THE DETAILS<br />ARE THE STORY.</span>
        <span className="projects-study-caption">A PROJECT IS MORE THAN ITS PHOTOGRAPH.</span>
      </div>
    </div>
    <div className="projects-page-footer"><span dir="ltr">13 SELECTED PROJECT NAMES</span><span>TEHRAN · FOOD · HOSPITALITY</span><span>SCROLL TO EXPLORE ↘</span></div>
  </section>
}

function FeaturedCase() {
  return <section className="projects-featured-section">
    <div className="projects-page-marker"><span>01 /</span><span>FEATURED CASE FILE</span><span dir="rtl">پرونده‌ی منتخب</span><i /></div>
    <div className="projects-featured-layout">
      <div className="projects-featured-heading">
        <span className="projects-featured-kicker">HOSPITALITY / TEHRAN</span>
        <h2 dir="ltr">Huqqa<br /><em>Lounge.</em></h2>
        <p dir="rtl">یک پروژه‌ی مهمان‌نوازی با دامنه‌ای چندبخشی؛ از مشاوره‌ی راه‌اندازی و مدیریت پروژه تا هویت، مهندسی فروش منو، تیم و بازاریابی.</p>
        <span className="projects-file-status" dir="rtl"><i /> پرونده‌ی تصویری و شرح تفصیلی در حال آماده‌سازی</span>
      </div>
      <div className="projects-featured-drawing" role="img" aria-label="نقشه‌ی شماتیک فضای مهمان‌نوازی و مسیر تجربه‌ی مهمان">
        <svg viewBox="0 0 620 420" fill="none" aria-hidden="true">
          <path d="M66 54 C140 34 219 49 297 43 C390 36 482 55 548 82 L539 335 C464 359 389 348 305 360 C214 367 129 354 65 329Z" />
          <path d="M96 84 L514 90 L505 305 C425 328 373 317 302 330 C215 335 149 322 97 302Z" />
          <path d="M175 88 C169 139 175 168 177 200 M296 91 C287 142 295 173 292 207 M418 94 C409 143 415 172 413 205" />
          <path d="M97 216 C175 202 231 216 301 209 C377 202 442 218 507 207 M99 267 C169 256 235 270 301 264 C379 257 443 270 505 259" />
          <path d="M139 119 C159 102 189 110 193 134 C197 157 177 173 154 166 C133 160 125 135 139 119Z M258 120 C279 103 310 112 314 135 C318 159 298 174 275 167 C254 161 245 136 258 120Z M380 122 C401 105 430 114 434 137 C438 160 418 176 395 168 C375 162 366 138 380 122Z" />
          <path d="M124 234 C164 219 190 225 220 243 C251 261 277 258 305 239 C335 219 365 222 405 238" />
          <path className="projects-featured-route" d="M38 196 C71 174 94 185 122 199 C159 218 184 244 222 228 C259 212 267 188 300 193 C337 199 351 233 385 229 C426 224 447 193 566 211" />
          <path className="projects-featured-arrow" d="M548 195 L568 211 L549 226" />
          <circle className="projects-featured-pin" cx="38" cy="196" r="5" /><circle className="projects-featured-pin" cx="300" cy="193" r="5" /><circle className="projects-featured-pin" cx="566" cy="211" r="5" />
          <text x="31" y="176">ENTRY</text><text x="440" y="247">GUEST FLOW</text>
          <path className="projects-featured-margin" d="M80 381 C145 396 198 388 251 372 M425 34 C468 19 512 24 548 40" />
        </svg>
        <span>SPACE / SERVICE / PEOPLE / PERFORMANCE</span>
      </div>
    </div>
    <div className="projects-featured-workstreams" dir="rtl">
      <span>مشاوره‌ی راه‌اندازی و اجرا</span>
      <span>هویت و تجربه‌ی برند</span>
      <span>مهندسی منو و فروش</span>
      <span>تیم، آموزش و بازاریابی</span>
    </div>
    <div className="projects-featured-foot"><span>CASE FILE / 001</span><span>DETAILS PENDING OWNER REVIEW</span><span>HUQQA LOUNGE — TEHRAN</span></div>
  </section>
}

function ProjectIndex() {
  return <section id="project-index" className="projects-index-section">
    <div className="projects-page-marker"><span>02 /</span><span>THE PROJECT INDEX</span><span dir="rtl">فهرست پروژه‌ها</span><i /></div>
    <div className="projects-index-intro">
      <h2 dir="rtl">هر اسم،<br /><em>یک مسیر مستقل.</em></h2>
      <p dir="rtl">این فهرست، نقطه‌ی شروع مرور تجربه‌هاست. پرونده‌ی هر پروژه با اطلاعات، تصاویر و جزئیاتی تکمیل می‌شود که برای انتشار بررسی و تأیید شده باشند.</p>
    </div>
    <div className="projects-index-list">
      {projects.map(project => <a className={project.featured ? 'projects-index-row is-featured' : 'projects-index-row'} key={project.n} href={`/projects/${project.slug}`} aria-label={`مشاهده قالب پرونده ${project.name}`}>
        <span className="projects-index-number">{project.n}</span>
        <h3 dir="ltr">{project.name}</h3>
        <span className="projects-index-tag">{project.tag}</span>
        <span className="projects-index-status" dir="rtl">قالب پرونده آماده است</span>
        <span className="projects-index-mark" aria-hidden="true">↗</span>
      </a>)}
    </div>
    <p className="projects-index-footnote" dir="rtl">این فهرست، همه‌ی پروژه‌های کیکیز را نشان نمی‌دهد؛ فقط نام‌هایی را نمایش می‌دهد که برای این مرحله انتخاب شده‌اند.</p>
  </section>
}

function ProjectsCTA() {
  return <section className="projects-page-cta">
    <div className="projects-page-marker"><span>03 /</span><span>YOUR PROJECT, NEXT</span><span dir="rtl">گفت‌وگو را شروع کنیم</span><i /></div>
    <div className="projects-cta-layout">
      <div><span className="projects-cta-note">EVERY GOOD PROJECT STARTS WITH A CONVERSATION.</span><h2 dir="rtl">پرونده‌ی بعدی،<br /><em>شاید برای شما باشد.</em></h2></div>
      <div className="projects-cta-copy"><p dir="rtl">اگر در حال ساختن، بازتعریف یا رشد یک کسب‌وکار غذایی هستید، از مسئله‌ی واقعی شروع کنیم.</p><a href="/#contact" dir="rtl">شروع یک گفت‌وگوی تازه <ArrowUpLeft size={17} /></a></div>
    </div>
    <div className="projects-page-bottom"><a href="/" dir="ltr">KIKIZ ↗</a><span>WE CARE ABOUT YOUR BUSINESS.</span><a href="/#contact" dir="rtl">تماس با کیکیز</a></div>
  </section>
}

export default function ProjectsPage() {
  useEffect(() => {
    document.title = 'پروژه‌های کیکیز | KIKIZ — پرونده‌های همکاری'
    document.documentElement.lang = 'fa'
    document.documentElement.dir = 'rtl'
    document.querySelector('meta[name="description"]')?.setAttribute('content', 'مرور پرونده‌های منتخب KIKIZ در طراحی، راه‌اندازی، تجربه، عملیات و رشد کسب‌وکارهای غذایی؛ با اطلاعات و تصاویر تأییدشده.')
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', 'پروژه‌های کیکیز | KIKIZ — Food Brand Architects')
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', 'پرونده‌هایی از کار واقعی؛ هر پروژه در بستر و شرایط خودش روایت می‌شود.')
  }, [])
  return <main id="top" className="projects-page">
    <ProjectsHeader />
    <ProjectsHero />
    <FeaturedCase />
    <ProjectIndex />
    <ProjectsCTA />
  </main>
}

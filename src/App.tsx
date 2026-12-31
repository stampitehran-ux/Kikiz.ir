import { motion, useScroll, useSpring, useTransform, useReducedMotion } from 'framer-motion'
import { ArrowDownLeft, ArrowUpLeft, MoveUpRight } from 'lucide-react'
import { useRef, useState } from 'react'
import AboutPage from './AboutPage'
import ServicesPage from './ServicesPage'
import './styles.css'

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
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 })

  if (isAboutRoute) return <AboutPage />
  if (isServicesRoute) return <ServicesPage />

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

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const links = [
    ['درباره ما', '/about'],
    ['خدمات', '/services'],
    ['پروژه‌ها', '#projects'],
    ['KIKIZ THINKS', '#thinks'],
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
          <p className="hero-pretitle" dir="rtl">ما فقط به ظاهر برند فکر نمی‌کنیم؛ به تمام چیزی فکر می‌کنیم که آن را زنده نگه می‌دارد.</p>
          <h1 className="hero-title" lang="en">
            <span className="title-line title-line-one">WE <span className="care-word">CARE
              <svg className="care-circle" viewBox="0 0 260 112" aria-hidden="true">
                <motion.path d="M17 56 C20 15 79 5 139 13 C207 17 251 31 246 62 C240 99 167 105 93 98 C43 96 10 82 17 56" style={{ pathLength: sketchProgress }} />
              </svg>
            </span></span>
            <span className="title-line title-line-two">ABOUT YOUR</span>
            <span className="title-line title-line-three">BUSINESS<span className="title-period">.</span></span>
          </h1>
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
          <div className="art-note art-note-two">NOT JUST<br />A PRETTY ROOM.</div>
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
      <div className="about-layout">
        <div className="about-aside">
          <span className="scribble-star">✳</span>
          <p>THE WORK<br />IS NEVER JUST<br />THE WORK.</p>
          <svg viewBox="0 0 170 40" aria-hidden="true"><path d="M4 23 C45 3 98 7 164 18" /></svg>
        </div>
        <div className="about-main">
          <Reveal>
            <h2 className="statement-title" dir="ltr">WE CARE <em>BEYOND</em><br />THE BRAND.</h2>
          </Reveal>
          <Reveal delay={0.12}>
            <p className="statement-copy" dir="rtl">برای ما، برند از لوگو و رنگ شروع نمی‌شود و به یک افتتاحیه هم ختم نمی‌شود. به آدم‌ها، تصمیم‌ها، عددها، تجربه‌ی مشتری و جزئیاتی فکر می‌کنیم که هر روز یک کسب‌وکار را سرپا نگه می‌دارند.</p>
          </Reveal>
          <div className="about-footnote">
            <span>GOOD DESIGN SHOULD<br />MAKE GOOD BUSINESS.</span>
            <span className="footnote-arrow">↙</span>
          </div>
        </div>
      </div>
    </section>
  )
}

function Services() {
  return (
    <section id="services" className="services-section section-pad">
      <SectionLabel number="02" label="WHAT WE DO" fa="حوزه‌های کار" />
      <div className="services-intro">
        <h2 dir="ltr">THOUGHTFUL<br /><span>BY DESIGN.</span></h2>
        <p dir="rtl">مسئله‌ها همیشه از یک نقطه شروع نمی‌شوند. ما از همان‌جایی وارد می‌شویم که کسب‌وکار واقعاً به ما نیاز دارد.</p>
      </div>
      <div className="services-list">
        {services.map((service, index) => (
          <Reveal key={service.n} delay={index * 0.035}>
            <article className="service-row">
              <span className="service-number">{service.n}</span>
              <h3 dir="ltr">{service.title}</h3>
              <p dir="rtl">{service.fa}</p>
              <span className="service-arrow"><ArrowUpLeft size={19} /></span>
            </article>
          </Reveal>
        ))}
      </div>
      <a className="services-view-all" href="/services" dir="rtl">همه‌ی حوزه‌های همکاری را ببینید <ArrowUpLeft size={17} /></a>
      <div className="services-margin-note">NO ONE-SIZE-FITS-ALL<br />SOLUTIONS HERE.</div>
    </section>
  )
}

function Projects() {
  return (
    <section id="projects" className="projects-section section-pad">
      <SectionLabel number="03" label="SELECTED WORK" fa="پروژه‌های منتخب" />
      <div className="projects-heading">
        <h2 dir="ltr">A FEW<br /><span>GOOD STORIES.</span></h2>
        <p dir="rtl">هر پروژه مسئله‌ی خودش را دارد. روایت و جزئیات هرکدام را با اطلاعات و تصاویر تأییدشده منتشر می‌کنیم.</p>
      </div>
      <div className="project-list">
        {projects.map((project, index) => (
          <Reveal key={project.n} delay={index * 0.07}>
            <article className="project-row">
              <span className="project-number">{project.n}</span>
              <div className="project-name-wrap">
                <h3 dir="ltr">{project.name}</h3>
                <span>{project.tag}</span>
              </div>
              <span className="project-status">CASE NOTES<br />IN PREPARATION</span>
              <span className="project-arrow"><MoveUpRight size={20} /></span>
            </article>
          </Reveal>
        ))}
      </div>
      <p className="project-disclaimer" dir="rtl">تصاویر و شرح تفصیلی پروژه‌ها پس از انتخاب و تأیید نهایی اضافه خواهند شد.</p>
    </section>
  )
}

function Process() {
  const reduceMotion = useReducedMotion()
  const ref = useRef<HTMLElement | null>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.78', 'end 0.3'] })
  const line = useSpring(useTransform(scrollYProgress, [0, 1], reduceMotion ? [1, 1] : [0, 1]), { stiffness: 65, damping: 22 })
  const steps = [
    { n: '01', title: 'THINK', fa: 'اول گوش می‌دهیم، سؤال می‌پرسیم و مسئله‌ی واقعی را پیدا می‌کنیم.' },
    { n: '02', title: 'BUILD', fa: 'فکر را به تصمیم، طراحی، تجربه و سیستم قابل اجرا تبدیل می‌کنیم.' },
    { n: '03', title: 'GROW', fa: 'نتیجه را می‌سنجیم، یاد می‌گیریم و برای رشد بهتر اصلاح می‌کنیم.' },
  ]
  return (
    <section ref={ref} className="process-section section-pad">
      <SectionLabel number="04" label="HOW WE MOVE" fa="روش کار" />
      <div className="process-head">
        <h2 dir="ltr">THINK.<br />BUILD.<br /><span>GROW.</span></h2>
        <p dir="rtl">یک مسیر خطی و از پیش‌تعیین‌شده نداریم. اما هر همکاری باید از فهم درست شروع شود و به نتیجه‌ای قابل لمس برسد.</p>
      </div>
      <div className="process-track" aria-hidden="true">
        <svg viewBox="0 0 1000 130" preserveAspectRatio="none">
          <path className="process-track-base" d="M20 88 C180 24 245 120 388 71 S640 25 760 78 S910 105 980 34" />
          <motion.path className="process-track-draw" d="M20 88 C180 24 245 120 388 71 S640 25 760 78 S910 105 980 34" style={{ pathLength: line }} />
        </svg>
      </div>
      <div className="process-steps">
        {steps.map((step, index) => (
          <Reveal key={step.n} delay={index * 0.12}>
            <article className="process-step">
              <span className="step-number">{step.n}</span>
              <h3 dir="ltr">{step.title}</h3>
              <p dir="rtl">{step.fa}</p>
            </article>
          </Reveal>
        ))}
      </div>
      <span className="process-margin-note">A LITTLE LESS GUESSWORK.<br />A LOT MORE INTENTION.</span>
    </section>
  )
}

function Thinks() {
  return (
    <section id="thinks" className="thinks-section section-pad">
      <SectionLabel number="05" label="KIKIZ THINKS" fa="فکرهایی فراتر از پروژه" />
      <div className="thinks-layout">
        <div>
          <p className="thinks-kicker">AN OPEN NOTEBOOK FOR THE FOOD BUSINESS.</p>
          <h2 dir="ltr">THINKING<br />IS PART OF<br /><em>THE WORK.</em></h2>
        </div>
        <div className="thinks-copy">
          <p dir="rtl">اینجا درباره چرایی تصمیم‌ها، تغییرات بازار، تجربه‌ی مهمان و چیزهایی می‌نویسیم که آینده‌ی کسب‌وکارهای غذایی را شکل می‌دهند.</p>
          <div className="thinking-pills">
            {thinkingPillars.map((pillar, i) => <span key={pillar}><b>0{i + 1}</b>{pillar}</span>)}
          </div>
          <span className="coming-note">EDITORIAL SERIES / COMING INTO FOCUS</span>
        </div>
      </div>
      <div className="thinks-bottom-rule"><span>KIKIZ THINKS</span><span>IDEAS ARE MEANT TO BE USED.</span></div>
    </section>
  )
}

function Talent() {
  return (
    <section id="talent" className="talent-section">
      <div className="talent-scribble" aria-hidden="true">
        <svg viewBox="0 0 420 240"><path d="M14 144 C53 67 141 24 231 42 C322 58 392 122 382 176 C372 231 268 230 177 209 C86 188 3 203 14 144Z" /></svg>
        <span>PEOPLE MAKE<br />THE PLACE.</span>
      </div>
      <div className="talent-content">
        <span className="talent-eyebrow">KIKIZ TALENT NETWORK / 06</span>
        <h2 dir="ltr">GOOD PEOPLE.<br /><em>GOOD HOSPITALITY.</em></h2>
        <p dir="rtl">فرصت‌ها با آدم‌های درست ساخته می‌شوند. شبکه‌ی استعداد کیکیز برای معرفی و ارتباط حرفه‌ای با نیروهای حوزه‌ی رستوران و مهمان‌نوازی شکل گرفته است.</p>
        <a href="#contact" className="talent-link">آشنایی با شبکه استعداد <ArrowUpLeft size={17} /></a>
        <small>برای متخصصان و جویندگان فرصت شغلی؛ ثبت‌نام به‌معنای تضمین استخدام نیست.</small>
      </div>
    </section>
  )
}

function Team() {
  return (
    <section id="team" className="team-section section-pad">
      <SectionLabel number="07" label="THE PEOPLE BEHIND KIKIZ" fa="آدم‌های پشت کیکیز" />
      <div className="team-head">
        <h2 dir="ltr">BUILT BY<br /><em>PEOPLE.</em></h2>
        <p dir="rtl">کیکیـز حاصل همکاری آدم‌هایی است که به جزئیات اهمیت می‌دهند و کسب‌وکار را از نزدیک می‌شناسند.</p>
      </div>
      <div className="founders-list">
        <div className="founder-row"><span>01</span><strong>Ardalan Azimian</strong><small>FOUNDER</small><span className="founder-mark">↗</span></div>
        <div className="founder-row"><span>02</span><strong>Erfan Momenzadeh</strong><small>CO-FOUNDER</small><span className="founder-mark">↗</span></div>
      </div>
    </section>
  )
}

function Contact() {
  return (
    <section id="contact" className="contact-section">
      <div className="contact-topline"><span>08 / THE NEXT GOOD THING</span><span>LET'S MAKE IT MATTER.</span></div>
      <div className="contact-main">
        <p dir="rtl">یک ایده، یک چالش یا یک کسب‌وکار در حال رشد دارید؟</p>
        <h2 dir="ltr">LET'S MAKE<br /><em>IT WORK.</em></h2>
        <a href="https://www.instagram.com/kikiz.fam/" target="_blank" rel="noreferrer" className="contact-cta">شروع گفتگو در اینستاگرام <ArrowUpLeft size={18} /></a>
        <span className="contact-side-note">NO BIG PROMISES.<br />JUST GOOD WORK.</span>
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
  return (
    <div className="section-label">
      <span className="section-index">{number} /</span>
      <span className="section-label-en">{label}</span>
      <span className="section-label-fa" dir="rtl">{fa}</span>
      <span className="label-rule" />
    </div>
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

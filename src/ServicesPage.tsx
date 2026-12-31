import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { ArrowDownLeft, ArrowUpLeft, MoveUpRight } from 'lucide-react'
import './services.css'

const services = [
  {
    n: '01',
    id: 'concept',
    en: 'Concept & business direction',
    fa: 'پیش از ساختن، باید بدانیم دقیقاً چه چیزی را برای چه کسی و با چه منطق اقتصادی می‌سازیم.',
    work: ['تعریف کانسپت و جایگاه برند', 'شناخت مخاطب و فرصت بازار', 'مدل کسب‌وکار و طرح تجاری', 'نقشه راه راه‌اندازی و افتتاح'],
    note: 'START WITH THE RIGHT QUESTION',
  },
  {
    n: '02',
    id: 'brand',
    en: 'Brand strategy & experience',
    fa: 'هویت فقط چیزی نیست که دیده می‌شود؛ مجموعه‌ای از برداشت‌ها و تجربه‌هایی است که در ذهن مخاطب شکل می‌گیرد.',
    work: ['استراتژی، جایگاه‌یابی و نام‌گذاری', 'جهت‌دهی هویت بصری و کلامی', 'طراحی مسیر و تجربه مهمان', 'استانداردهای حضور و ارتباط برند'],
    note: 'MAKE THE PROMISE FEEL REAL',
  },
  {
    n: '03',
    id: 'menu',
    en: 'Menu & product intelligence',
    fa: 'منو باید هم برای مهمان خواستنی باشد و هم برای کسب‌وکار قابل‌اجرا و از نظر اقتصادی معنادار.',
    work: ['معماری و توسعه منو', 'توسعه غذا، نوشیدنی و برنامه‌ی بار بدون الکل', 'مهندسی منو و قیمت‌گذاری', 'رسپی، بهای تمام‌شده و کنترل کیفیت'],
    note: 'DESIGN FOR TASTE AND MARGIN',
  },
  {
    n: '04',
    id: 'marketing',
    en: 'Marketing & customer growth',
    fa: 'بازاریابی زمانی اثرگذار است که از شناخت برند و رفتار مشتری شروع شود و به ارتباطی پیوسته برسد.',
    work: ['استراتژی بازاریابی و محتوا', 'مدیریت شبکه‌های اجتماعی و کمپین', 'ارتباط، وفاداری و بازگشت مشتری', 'اندازه‌گیری و بهینه‌سازی عملکرد'],
    note: 'EARN ATTENTION. BUILD RELATIONSHIPS.',
  },
  {
    n: '05',
    id: 'operations',
    en: 'Operations & people',
    fa: 'تجربه‌ای که مهمان می‌بیند، به کیفیت تصمیم‌ها و هماهنگی آدم‌ها و فرآیندهای پشت صحنه وابسته است.',
    work: ['طراحی فرآیند و استانداردهای اجرایی', 'ساختار تیم و برنامه‌ریزی نیروی انسانی', 'استخدام، آنبوردینگ و آموزش', 'استاندارد سرویس و آمادگی افتتاح'],
    note: 'GOOD SERVICE NEEDS A GOOD SYSTEM',
  },
  {
    n: '06',
    id: 'performance',
    en: 'Cost & performance control',
    fa: 'برای بهتر تصمیم‌گرفتن، باید تصویر روشنی از هزینه‌ها، فروش، موجودی و عملکرد روزانه داشته باشیم.',
    work: ['مدل هزینه و بودجه‌ریزی عملیاتی', 'کنترل بهای مواد و ضایعات', 'موجودی، خرید و کنترل مصرف', 'شاخص‌های کلیدی و گزارش عملکرد'],
    note: 'MAKE THE NUMBERS USEFUL',
  },
]

const stages = [
  { n: '01', en: 'IDEA', fa: 'هنوز در حال شکل‌دادن به ایده و مدل هستید.' },
  { n: '02', en: 'OPENING', fa: 'برای ساختن تیم، محصول و تجربه‌ی افتتاح آماده می‌شوید.' },
  { n: '03', en: 'OPERATING', fa: 'کسب‌وکار فعال است و می‌خواهید کیفیت و عملکردش را بهتر کنید.' },
  { n: '04', en: 'GROWING', fa: 'برای توسعه، بازتعریف یا رشد پایدار برنامه دارید.' },
]

const method = [
  { n: '01', title: 'Understand', fa: 'گوش می‌دهیم، مشاهده می‌کنیم و مسئله را با واقعیت کسب‌وکار تطبیق می‌دهیم.' },
  { n: '02', title: 'Prioritise', fa: 'مشخص می‌کنیم چه چیزی بیشترین اثر را دارد و دامنه‌ی همکاری کجا باید شروع شود.' },
  { n: '03', title: 'Build together', fa: 'راه‌حل را با تیم و شرایط واقعی مجموعه به برنامه‌ی قابل اجرا تبدیل می‌کنیم.' },
  { n: '04', title: 'Learn & refine', fa: 'بازخورد و داده را می‌سنجیم و بر اساس آن مسیر را اصلاح می‌کنیم.' },
]

function BrandSymbol() {
  return <svg className="brand-symbol" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path className="brand-frame" d="M6.5 8 C17 5.5 30.5 5.5 41.5 8 M6.5 40 C17 42.5 30.5 42.5 41.5 40" />
    <path className="brand-monogram" d="M15 7.5 C14.5 17 15.5 31 15 40.5 M16 24 C22.5 18.5 29.5 12 38 8.5 M16 24 C23 29.5 29.5 36 38.5 40" />
    <circle className="brand-accent" cx="39" cy="40" r="2.2" />
  </svg>
}

function ServicesHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const links = [['خانه', '/'], ['درباره ما', '/about'], ['پروژه‌ها', '/#projects'], ['KIKIZ THINKS', '/#thinks'], ['شبکه استعداد', '/#talent'], ['تماس', '/#contact']]
  return <header className="site-header services-header" dir="rtl">
    <a className="brand-lockup" href="/" aria-label="KIKIZ home" onClick={() => setMenuOpen(false)}><BrandSymbol /><span className="brand-name">KIKIZ</span></a>
    <nav className="main-nav" aria-label="ناوبری اصلی">
      <a className="is-current" href="/services" aria-current="page">خدمات</a>
      {links.slice(1).map(([label, href]) => <a key={href} href={href}>{label}</a>)}
    </nav>
    <a className="header-contact" href="/#contact"><span>شروع گفتگو</span><ArrowUpLeft size={15} strokeWidth={1.7} /></a>
    <div className="mobile-header-actions">
      <a className="mobile-contact" href="/#contact" aria-label="شروع گفتگو"><ArrowUpLeft size={19} /></a>
      <button className={menuOpen ? 'mobile-menu-button is-open' : 'mobile-menu-button'} type="button" aria-label={menuOpen ? 'بستن منو' : 'باز کردن منو'} aria-expanded={menuOpen} aria-controls="services-mobile-navigation" onClick={() => setMenuOpen(value => !value)}><span /><span /></button>
    </div>
    {menuOpen && <nav id="services-mobile-navigation" className="mobile-nav" aria-label="ناوبری موبایل">
      <a href="/services" aria-current="page" onClick={() => setMenuOpen(false)}><span>01</span>خدمات<ArrowUpLeft size={15} /></a>
      {links.map(([label, href], index) => <a key={href} href={href} onClick={() => setMenuOpen(false)}><span>0{index + 2}</span>{label}<ArrowUpLeft size={15} /></a>)}
    </nav>}
  </header>
}

function Marker({ n, en, fa }: { n: string; en: string; fa: string }) {
  return <div className="services-marker"><span>{n} /</span><span dir="ltr">{en}</span><span className="services-marker-fa" dir="rtl">{fa}</span><i /></div>
}

function ServicesHero() {
  const ref = useRef<HTMLElement | null>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const drawing = useSpring(useTransform(scrollYProgress, [0, .9], reduced ? [1, 1] : [0, 1]), { stiffness: 68, damping: 23 })
  return <section ref={ref} className="services-hero">
    <div className="services-hero-meta"><span><i /> OUR SERVICES / FIELD GUIDE</span><span dir="ltr">THE WORK, CONNECTED — 002</span></div>
    <div className="services-hero-grid">
      <div className="services-hero-copy">
        <p className="services-kicker" dir="rtl">خدمات کیکیز / از فکر تا اجرا</p>
        <h1 dir="ltr"><span>MAKE THE</span><span>WHOLE THING</span><span className="services-hero-mark">WORK<em>.</em><svg viewBox="0 0 330 90" aria-hidden="true"><motion.path d="M14 49 C39 13 103 11 166 20 C231 28 294 24 316 48 C293 76 230 76 163 68 C91 61 34 80 14 49Z" style={{ pathLength: drawing }} /></svg></span></h1>
        <p className="services-hero-fa" dir="rtl">یک کسب‌وکار خوب، از تصمیم‌های درست و هماهنگ ساخته می‌شود.</p>
        <p className="services-hero-description" dir="rtl">از شکل‌گیری کانسپت و ساخت هویت تا منو، بازاریابی، تیم، عملیات و کنترل عملکرد؛ کنار کسب‌وکارهای غذایی کار می‌کنیم تا اجزای مهم، در یک مسیر روشن به هم وصل شوند.</p>
        <a className="services-scroll-link" href="#service-map" dir="rtl">حوزه‌های همکاری را ببین <ArrowDownLeft size={16} /></a>
      </div>
      <div className="services-hero-art" role="img" aria-label="نقشه‌ی دستی اتصال استراتژی، برند، منو، بازاریابی، عملیات و عملکرد">
        <span className="services-art-index">A CONNECTED PRACTICE / K—03</span>
        <div className="services-map">
          <svg viewBox="0 0 560 520" fill="none" aria-hidden="true">
            <g className="services-map-paper">
              <path d="M62 88 C127 67 184 82 247 73 C322 62 412 76 486 99 L477 418 C412 437 333 426 271 437 C194 444 116 429 61 405 Z" />
              <path d="M87 116 C156 99 205 113 270 105 C348 96 412 109 458 127 L453 386 C385 404 329 397 270 407 C195 413 136 400 88 381 Z" />
              <path d="M112 203 C173 191 232 205 280 199 C346 192 394 204 437 195 M111 304 C175 294 222 307 280 301 C348 295 397 307 438 298" />
              <path d="M173 113 C164 150 171 170 174 190 M280 105 C273 144 280 168 276 191 M385 111 C376 151 382 172 379 190" />
              <path d="M144 137 C164 122 190 130 194 151 C198 174 179 188 159 181 C139 175 130 151 144 137Z M250 132 C269 119 298 127 302 149 C306 170 287 185 266 180 C245 175 236 148 250 132Z M356 139 C375 124 403 132 407 153 C411 174 393 188 372 183 C351 177 342 152 356 139Z" />
              <path d="M144 239 C164 224 190 232 194 253 C198 275 179 290 159 283 C139 277 130 253 144 239Z M250 235 C269 221 298 229 302 251 C306 273 287 288 266 283 C245 278 236 251 250 235Z M356 239 C375 225 403 233 407 254 C411 275 393 290 372 283 C351 278 342 253 356 239Z" />
              <path d="M120 346 C171 334 218 349 271 343 C331 337 383 349 431 337" />
            </g>
            <g className="services-map-ghost"><path d="M60 91 C128 70 184 85 246 76 C323 65 411 79 489 102 L481 414" /><path d="M111 204 C174 194 232 208 281 202 C345 195 398 207 439 199" /></g>
            <g className="services-map-route">
              <motion.path d="M34 257 C70 229 94 224 126 237 C161 252 182 276 218 264 C247 254 259 224 289 223 C328 221 342 258 374 263 C410 269 434 237 491 244" style={{ pathLength: drawing }} />
              <motion.path d="M475 231 L493 244 L476 258" style={{ pathLength: drawing }} />
              <circle cx="34" cy="257" r="5" /><text x="29" y="239">START</text><text x="422" y="283">VALUE</text>
            </g>
            <g className="services-map-pins">
              <circle cx="173" cy="153" r="7" /><circle cx="280" cy="148" r="7" /><circle cx="385" cy="155" r="7" />
              <circle cx="173" cy="255" r="7" /><circle cx="280" cy="251" r="7" /><circle cx="385" cy="255" r="7" />
              <motion.path d="M67 454 C123 469 170 455 216 439 C260 422 291 407 332 417 C369 426 402 449 475 422" style={{ pathLength: drawing }} />
              <motion.path d="M424 76 C454 56 478 53 509 60" style={{ pathLength: drawing }} />
              <motion.path d="M495 49 L512 60 L495 71" style={{ pathLength: drawing }} />
            </g>
          </svg>
          <span className="services-map-top">ONE BUSINESS / MANY MOVING PARTS</span>
          <span className="services-map-bottom">STRATEGY · BRAND · PRODUCT · PEOPLE · PERFORMANCE</span>
        </div>
        <span className="services-art-note services-art-note-one">NOT SILOS.<br />A CONNECTED SYSTEM.</span>
        <span className="services-art-note services-art-note-two">EVERY DECISION<br />LEAVES A TRACE.</span>
        <span className="services-art-caption">WORKING MAP / KIKIZ</span>
      </div>
    </div>
    <div className="services-hero-footer"><span>01 — UNDERSTAND</span><span>02 — CONNECT</span><span>03 — MAKE IT WORK</span></div>
  </section>
}

function ConnectedThinking() {
  return <section className="services-connect services-pad">
    <Marker n="01" en="A CONNECTED PRACTICE" fa="نگاه یکپارچه" />
    <div className="services-connect-grid">
      <aside className="services-connect-note"><span>✳</span><p>ONE GOOD DECISION<br />CAN CHANGE THE FLOW.</p><svg viewBox="0 0 170 38" aria-hidden="true"><path d="M4 23 C45 4 105 8 165 17" /></svg></aside>
      <div className="services-connect-main">
        <h2 dir="ltr">ONE DECISION<br /><em>NEVER</em> STAYS<br />IN ONE PLACE.</h2>
        <p dir="rtl">قیمت یک آیتم منو فقط یک عدد نیست؛ بر انتخاب مهمان، حاشیه‌ی سود، خرید مواد و جریان کار آشپزخانه اثر می‌گذارد. آموزش تیم هم فقط یک جلسه نیست؛ روی سرعت، کیفیت سرویس و تجربه‌ی مشتری دیده می‌شود.</p>
        <p dir="rtl">برای همین، خدمات کیکیز را جزیره‌های جدا از هم نمی‌بینیم. هر پروژه به ترکیب متفاوتی از تخصص‌ها نیاز دارد و دامنه‌ی کار را با توجه به مسئله‌ی واقعی همان مجموعه تعریف می‌کنیم.</p>
        <div className="services-connect-foot"><span>THINK IN SYSTEMS. WORK IN DETAILS.</span><b>↙</b></div>
      </div>
    </div>
  </section>
}

function ServiceIndex() {
  return <section id="service-map" className="services-index services-pad">
    <Marker n="02" en="WHERE WE GET INVOLVED" fa="حوزه‌های همکاری" />
    <div className="services-index-heading">
      <h2 dir="ltr">SIX PRACTICES.<br /><em>ONE POINT OF VIEW.</em></h2>
      <p dir="rtl">هر حوزه یک تخصص مستقل است؛ اما ارزش واقعی زمانی شکل می‌گیرد که ارتباط آن با بقیه‌ی بخش‌های کسب‌وکار درست فهمیده شود.</p>
    </div>
    <nav className="services-quick-index" aria-label="فهرست حوزه‌های خدمات">
      {services.map(item => <a key={item.id} href={'#' + item.id}><span>{item.n}</span>{item.en}<ArrowDownLeft size={14} /></a>)}
    </nav>
    <div className="services-detail-list">
      {services.map(item => <article id={item.id} className="services-detail" key={item.id}>
        <div className="services-detail-top"><span>{item.n} / KIKIZ PRACTICE</span><span>{item.note}</span></div>
        <div className="services-detail-body">
          <h3 dir="ltr">{item.en}</h3>
          <div className="services-detail-copy"><p dir="rtl">{item.fa}</p><span>WHAT WE WORK ON</span><ul>{item.work.map(work => <li key={work} dir="rtl">{work}</li>)}</ul></div>
        </div>
        <a className="services-detail-back" href="#service-map">بازگشت به فهرست <ArrowUpLeft size={13} /></a>
      </article>)}
    </div>
    <p className="services-index-note" dir="rtl">این فهرست، نقشه‌ی توانمندی‌های ماست؛ نه یک پکیج ثابت. دامنه‌ی هر همکاری پس از شناخت مسئله و توافق دوطرفه مشخص می‌شود.</p>
  </section>
}

function BusinessStages() {
  return <section className="services-stages services-pad">
    <Marker n="03" en="WHEN TO BRING US IN" fa="در چه مرحله‌ای کنار شما هستیم" />
    <div className="services-stages-heading"><h2 dir="ltr">RIGHT HELP.<br /><em>RIGHT MOMENT.</em></h2><p dir="rtl">لازم نیست از روز اول همه‌چیز آماده باشد. می‌توانیم از مرحله‌ای وارد شویم که بیشترین نیاز به شفافیت، تخصص یا همراهی اجرایی وجود دارد.</p></div>
    <div className="services-stage-path" aria-hidden="true"><svg viewBox="0 0 1000 100" preserveAspectRatio="none"><path d="M18 56 C137 18 204 80 324 53 S521 20 640 55 S836 78 982 35" /></svg></div>
    <div className="services-stage-list">{stages.map(stage => <article key={stage.n}>
      <span>{stage.n}</span><h3 dir="ltr">{stage.en}</h3><p dir="rtl">{stage.fa}</p>
    </article>)}</div>
  </section>
}

function WorkingMethod() {
  const ref = useRef<HTMLElement | null>(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.8', 'end 0.25'] })
  const route = useSpring(useTransform(scrollYProgress, [0, 1], reduced ? [1, 1] : [0, 1]), { stiffness: 62, damping: 22 })
  return <section ref={ref} className="services-method services-pad">
    <Marker n="04" en="HOW WE WORK" fa="روش همکاری" />
    <div className="services-method-heading"><h2 dir="ltr">LESS GUESSWORK.<br /><em>MORE INTENTION.</em></h2><p dir="rtl">یک نسخه‌ی یکسان برای همه نداریم. اما هر همکاری باید با فهم دقیق مسئله آغاز شود و به کاری برسد که بتوان آن را در دنیای واقعی اجرا و ارزیابی کرد.</p></div>
    <div className="services-method-drawing" aria-hidden="true"><svg viewBox="0 0 1000 110" preserveAspectRatio="none">
      <path className="services-method-track" d="M17 76 C155 13 259 100 387 58 S630 15 756 66 S905 83 983 27" />
      <motion.path className="services-method-draw" d="M17 76 C155 13 259 100 387 58 S630 15 756 66 S905 83 983 27" style={{ pathLength: route }} />
    </svg></div>
    <div className="services-method-list">{method.map(item => <article key={item.n}>
      <span>{item.n}</span><h3 dir="ltr">{item.title}</h3><p dir="rtl">{item.fa}</p>
    </article>)}</div>
  </section>
}

function ServicesContact() {
  return <section className="services-contact">
    <div className="services-contact-meta"><span>05 / THE NEXT STEP</span><span>START WITH A CONVERSATION.</span></div>
    <p dir="rtl">هنوز مطمئن نیستید از کجا باید شروع کرد؟</p>
    <h2 dir="ltr">LET'S FIND<br /><em>THE START.</em></h2>
    <div className="services-contact-bottom"><a href="https://www.instagram.com/kikiz.fam/" target="_blank" rel="noreferrer">درباره مسئله‌تان گفتگو کنیم <MoveUpRight size={17} /></a><span dir="rtl">اول مسئله را می‌فهمیم؛ بعد درباره‌ی مسیر همکاری تصمیم می‌گیریم.</span></div>
    <footer className="services-footer" dir="rtl">
      <a className="footer-brand" href="/"><BrandSymbol /> KIKIZ</a><span>طراحی، ساخت و رشد برندهای غذایی</span>
      <span dir="ltr">© KIKIZ — ARDALAN AZIMIAN / ERFAN MOMENZADEH</span>
      <a href="#top" className="services-back-top">بازگشت به بالا <ArrowUpLeft size={14} /></a>
    </footer>
  </section>
}

export default function ServicesPage() {
  useEffect(() => {
    document.title = 'خدمات کیکیز | KIKIZ — طراحی، ساخت و رشد برندهای غذایی'
    document.documentElement.lang = 'fa'
    document.documentElement.dir = 'rtl'
    document.querySelector('meta[name="description"]')?.setAttribute('content', 'حوزه‌های همکاری KIKIZ در طراحی، ساخت و رشد کسب‌وکارهای غذایی: استراتژی و کانسپت، برند، منو، بازاریابی، عملیات، منابع انسانی و کنترل عملکرد.')
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', 'خدمات کیکیز | KIKIZ — Food Brand Architects')
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', 'از کانسپت تا عملیات و رشد؛ خدمات یکپارچه برای کسب‌وکارهای غذایی.')
  }, [])
  return <main id="top" className="services-page"><ServicesHeader /><ServicesHero /><ConnectedThinking /><ServiceIndex /><BusinessStages /><WorkingMethod /><ServicesContact /></main>
}

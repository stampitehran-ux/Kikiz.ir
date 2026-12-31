import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { ArrowDownLeft, ArrowUpLeft, MoveUpRight } from 'lucide-react'
import './about.css'

const capabilities = [
  {
    n: '01', id: 'concept', en: 'Concept & direction',
    fa: 'از شکل‌دادن ایده و شناخت بازار تا روشن‌کردن جایگاه، مدل کسب‌وکار و قدم اول.',
    focus: 'THE FIRST QUESTION', note: 'اول، سؤال درست.',
  },
  {
    n: '02', id: 'brand', en: 'Brand & experience',
    fa: 'از هویت و لحن برند تا تجربه‌ای که مهمان لمس می‌کند و دلیلی که دوباره برمی‌گردد.',
    focus: 'MAKE IT FEEL REAL', note: 'هویت باید حس شود.',
  },
  {
    n: '03', id: 'menu', en: 'Menu & numbers',
    fa: 'منو فقط فهرست آیتم‌ها نیست؛ محصول، قیمت و عددها باید در کار روزانه کنار هم جواب بدهند.',
    focus: 'TASTE MEETS THE NUMBERS', note: 'طعم، اجرا و عددها.',
  },
  {
    n: '04', id: 'marketing', en: 'Marketing & growth',
    fa: 'کمک می‌کنیم برند صدای خودش را پیدا کند و رابطه‌اش با مشتری را ادامه‌دار نگه دارد.',
    focus: 'FROM ATTENTION TO RELATIONSHIP', note: 'رابطه، نه فقط دیده‌شدن.',
  },
  {
    n: '05', id: 'people', en: 'People & operations',
    fa: 'از نقش‌ها و فرآیندها تا آموزش و استانداردهایی که تیم بتواند در روزهای شلوغ هم به آن‌ها تکیه کند.',
    focus: 'MAKE THE DAILY WORK FLOW', note: 'آدم‌ها، قلبِ اجرا هستند.',
  },
]
const principles = [
  { n: '01', title: 'Look closer.', fa: 'قبل از پیشنهاد راه‌حل، جزئیات را می‌بینیم؛ آدم‌ها، فضا، محصول، عددها و محدودیت‌های واقعی.' },
  { n: '02', title: 'Connect the dots.', fa: 'برند، منو، تجربه، عملیات و بازاریابی بخش‌های جدا از هم نیستند. تصمیم خوب، ارتباط میان آن‌ها را می‌فهمد.' },
  { n: '03', title: 'Make it work.', fa: 'ایده وقتی ارزش دارد که بتوان آن را اجرا کرد، سنجید و با یادگیری بهترش کرد.' },
]

function BrandSymbol() {
  return <svg className="brand-symbol" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path className="brand-frame" d="M6.5 8 C17 5.5 30.5 5.5 41.5 8 M6.5 40 C17 42.5 30.5 42.5 41.5 40" />
    <path className="brand-monogram" d="M15 7.5 C14.5 17 15.5 31 15 40.5 M16 24 C22.5 18.5 29.5 12 38 8.5 M16 24 C23 29.5 29.5 36 38.5 40" />
    <circle className="brand-accent" cx="39" cy="40" r="2.2" />
  </svg>
}

function AboutHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const links = [['خانه', '/'], ['خدمات', '/services'], ['پروژه‌ها', '/#projects'], ['KIKIZ THINKS', '/#thinks'], ['شبکه استعداد', '/#talent'], ['تماس', '/#contact']]
  return <header className="site-header about-header" dir="rtl">
    <a className="brand-lockup" href="/" aria-label="KIKIZ home" onClick={() => setMenuOpen(false)}><BrandSymbol /><span className="brand-name">KIKIZ</span></a>
    <nav className="main-nav" aria-label="ناوبری اصلی">
      <a className="is-current" href="/about" aria-current="page">درباره ما</a>
      {links.slice(1).map(([label, href]) => <a key={href} href={href}>{label}</a>)}
    </nav>
    <a className="header-contact" href="/#contact"><span>شروع گفتگو</span><ArrowUpLeft size={15} strokeWidth={1.7} /></a>
    <div className="mobile-header-actions">
      <a className="mobile-contact" href="/#contact" aria-label="شروع گفتگو"><ArrowUpLeft size={19} /></a>
      <button className={menuOpen ? 'mobile-menu-button is-open' : 'mobile-menu-button'} type="button" aria-label={menuOpen ? 'بستن منو' : 'باز کردن منو'} aria-expanded={menuOpen} aria-controls="about-mobile-navigation" onClick={() => setMenuOpen(value => !value)}><span /><span /></button>
    </div>
    {menuOpen && <nav id="about-mobile-navigation" className="mobile-nav" aria-label="ناوبری موبایل">
      <a href="/about" aria-current="page" onClick={() => setMenuOpen(false)}><span>01</span>درباره ما<ArrowUpLeft size={15} /></a>
      {links.map(([label, href], index) => <a key={href} href={href} onClick={() => setMenuOpen(false)}><span>0{index + 2}</span>{label}<ArrowUpLeft size={15} /></a>)}
    </nav>}
  </header>
}

function SectionMarker({ number, en, fa }: { number: string; en: string; fa: string }) {
  return <div className="about-section-marker"><span>{number} /</span><span dir="ltr">{en}</span><span className="about-marker-fa" dir="rtl">{fa}</span><i /></div>
}

function AboutHero() {
  const ref = useRef<HTMLElement | null>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const drawing = useSpring(useTransform(scrollYProgress, [0, .9], reduceMotion ? [1, 1] : [0, 1]), { stiffness: 72, damping: 24 })
  return <section ref={ref} className="about-hero">
    <div className="about-hero-meta"><span><i /> FOOD BRAND ARCHITECTS</span><span dir="ltr">OUR POINT OF VIEW — 001</span></div>
    <div className="about-hero-grid">
      <div className="about-hero-copy">
        <p className="about-kicker" dir="rtl">درباره کیکیز / یک نگاه از نزدیک</p>
        <h1 dir="ltr"><span>WE CARE</span><span className="about-title-marked">BEYOND<svg viewBox="0 0 420 90" aria-hidden="true"><motion.path d="M15 48 C47 13 130 12 215 24 C298 35 378 25 405 48 C377 77 284 75 201 67 C112 59 44 82 15 48Z" style={{ pathLength: drawing }} /></svg></span><span>THE BRAND<span className="about-title-period">.</span></span></h1>
        <p className="about-hero-fa" dir="rtl">کسب‌وکار فقط یک برند نیست.</p>
        <p className="about-hero-description" dir="rtl">ما به تمام چیزی فکر می‌کنیم که یک کسب‌وکار غذایی را می‌سازد و زنده نگه می‌دارد؛ از ایده و هویت تا محصول، آدم‌ها، تجربه‌ی مشتری و سیستم اجرایی.</p>
        <a href="#our-thinking" className="about-scroll-link" dir="rtl">با نگاه ما آشنا شو <ArrowDownLeft size={16} /></a>
      </div>
      <div className="about-hero-art" role="img" aria-label="نقشه‌ی دست‌کشیده‌ی ارتباط میان بخش‌های مختلف یک کسب‌وکار غذایی">
        <span className="about-art-index">A BUSINESS / IN RELATIONSHIPS</span>
        <div className="about-map-sheet">
          <svg viewBox="0 0 560 520" fill="none" aria-hidden="true">
            <g className="about-map-structure">
              <path d="M77 81 C128 65 192 76 254 70 C326 65 420 75 474 101 L468 413 C410 435 339 425 275 434 C201 440 124 429 78 407 Z" />
              <path d="M111 111 C162 100 213 108 272 101 C338 96 404 107 441 123 L436 382 C379 401 333 394 272 404 C211 410 151 400 112 384 Z" />
              <path d="M175 114 C163 150 170 183 177 210 M276 106 C270 147 275 179 271 212 M375 111 C366 149 371 184 368 211" />
              <path d="M113 257 C171 245 222 256 279 252 C341 248 392 255 438 248 M115 319 C171 310 224 321 278 317 C344 312 395 320 437 311" />
              <path d="M146 137 C169 121 198 127 203 151 C207 174 189 191 165 186 C143 181 132 154 146 137Z M245 136 C268 122 298 130 302 153 C306 175 289 190 265 186 C243 182 231 153 245 136Z M344 137 C367 123 396 131 400 153 C404 176 386 191 363 186 C341 181 330 154 344 137Z" />
              <path d="M148 273 C170 258 198 264 203 287 C207 310 190 326 166 321 C145 316 134 290 148 273Z M245 272 C267 259 296 266 300 288 C305 311 287 327 264 321 C242 316 231 290 245 272Z M344 272 C366 259 394 266 399 289 C403 311 386 326 362 321 C341 316 330 290 344 272Z" />
              <path d="M125 222 C166 207 195 215 224 232 C251 248 283 246 309 228 C342 205 373 210 416 225 M120 356 C168 348 220 359 274 354 C337 348 386 357 427 346" />
            </g>
            <g className="about-map-ghost"><path d="M76 84 C131 69 192 79 252 73 C326 69 419 78 477 105 L472 409" /><path d="M114 257 C173 249 222 260 280 255 C341 251 395 258 441 251" /></g>
            <g className="about-map-route">
              <motion.path d="M37 219 C66 204 91 206 116 220 C144 236 163 247 195 238 C228 228 242 210 273 217 C307 225 321 246 350 241 C382 236 404 214 455 224" style={{ pathLength: drawing }} />
              <motion.path d="M441 211 L457 224 L440 237" style={{ pathLength: drawing }} />
              <circle cx="37" cy="219" r="5" /><text x="35" y="199">IDEA</text><text x="390" y="258">EXPERIENCE</text>
            </g>
            <g className="about-map-notes">
              <motion.path d="M86 454 C134 469 179 461 219 444 C257 426 281 407 314 411 C353 416 382 444 437 423" style={{ pathLength: drawing }} />
              <motion.path d="M419 83 C448 61 474 55 501 60" style={{ pathLength: drawing }} />
              <motion.path d="M488 49 L504 60 L487 70" style={{ pathLength: drawing }} />
              <path d="M52 112 L34 132 L43 158 M462 294 L493 287 M479 279 L481 303" />
            </g>
          </svg>
          <span className="about-sheet-top">SYSTEM STUDY / K—02</span><span className="about-sheet-bottom">ONE BUSINESS / MANY CONNECTED DECISIONS</span>
        </div>
        <span className="about-art-note about-art-note-one">NOT A LOGO.<br />A LIVING SYSTEM.</span>
        <span className="about-art-note about-art-note-two">EVERY PART<br />AFFECTS THE WHOLE.</span>
        <span className="about-art-caption">FIELD OBSERVATION / KIKIZ</span>
      </div>
    </div>
  </section>
}

function Thinking() {
  return <section id="our-thinking" className="about-thinking about-pad">
    <SectionMarker number="01" en="WHAT WE BELIEVE" fa="باور ما" />
    <div className="about-thinking-layout">
      <aside className="about-margin-note"><span>✳</span><p>یک تصمیم،<br />چند پیامد.</p><svg viewBox="0 0 170 36" aria-hidden="true"><path d="M5 22 C52 4 104 8 164 17" /></svg></aside>
      <div className="about-thinking-main">
        <h2 dir="rtl">بخش‌ها<br /><em>جدا از هم</em><br />کار نمی‌کنند.</h2>
        <p dir="rtl">یک نام خوب و هویت بصری قوی مهم‌اند؛ اما به‌تنهایی تجربه‌ی خوب نمی‌سازند. آن تجربه از هماهنگی میان محصول، قیمت، فضا، سرویس، تیم، ارتباطات و کیفیت اجرا به‌وجود می‌آید.</p>
        <p dir="rtl">برای همین، به جای نگاه‌کردن به هر بخش به‌صورت جداگانه، رابطه‌ی میان آن‌ها را بررسی می‌کنیم. گاهی مسئله در منو است، گاهی در مسیر مهمان، گاهی در فرآیندهای پشت صحنه و گاهی در تعریفی که برند از خودش دارد.</p>
        <div className="about-hand-note"><span dir="rtl">همه‌چیز به هم وصل است.</span><b>↙</b></div>
      </div>
    </div>
  </section>
}

function CapabilitySketch({ kind }: { kind: string }) {
  return (
    <svg className={`about-capability-sketch about-capability-sketch-${kind}`} viewBox="0 0 150 112" aria-hidden="true" focusable="false">
      {kind === 'concept' && <g>
        <path d="M24 78 C40 38 68 24 96 33 C117 40 127 61 119 82 C105 104 70 101 49 85 C29 69 37 45 58 38 C79 30 98 43 99 60" />
        <path d="M86 20 C104 12 119 13 132 22 M122 12 L134 22 L119 26" />
        <circle cx="60" cy="68" r="4" /><path d="M65 68 C82 65 93 57 112 43" />
      </g>}
      {kind === 'brand' && <g>
        <path d="M22 51 C31 20 70 15 91 37 C109 57 91 83 63 81 C37 79 25 61 37 44 C49 28 76 31 84 47" />
        <path d="M63 27 C77 12 105 13 120 30 C135 48 124 72 106 79" />
        <path d="M38 91 C58 100 91 100 113 88" />
        <circle cx="119" cy="30" r="3" />
      </g>}
      {kind === 'menu' && <g>
        <path d="M30 16 C54 11 94 15 119 12 L123 93 C91 99 61 93 29 99 Z" />
        <path d="M44 34 C65 29 88 34 107 29 M43 49 C66 44 87 49 107 44 M43 65 C61 61 83 65 103 60" />
        <path d="M81 81 C91 74 105 75 113 84" />
        <circle cx="42" cy="81" r="3" />
      </g>}
      {kind === 'marketing' && <g>
        <path d="M17 76 C32 73 34 42 54 42 C73 42 73 68 91 66 C110 64 111 27 133 22" />
        <path d="M119 20 L136 19 L131 35" />
        <circle cx="26" cy="72" r="5" /><circle cx="54" cy="42" r="5" /><circle cx="91" cy="66" r="5" />
        <path d="M23 92 C50 105 96 104 127 84" />
      </g>}
      {kind === 'people' && <g>
        <circle cx="43" cy="33" r="10" /><circle cx="77" cy="25" r="11" /><circle cx="111" cy="35" r="9" />
        <path d="M23 80 C24 58 34 50 45 51 C58 51 64 63 64 80 M54 83 C56 55 68 45 79 45 C94 45 101 60 101 83 M92 81 C94 59 103 52 114 53 C127 54 132 66 132 82" />
        <path d="M18 94 C54 104 99 102 135 91" />
      </g>}
    </svg>
  );
}

function CapabilityMap() {
  return <section className="about-capabilities about-pad">
    <SectionMarker number="02" en="WHERE WE GET INVOLVED" fa="کجا وارد عمل می‌شویم" />
    <div className="about-capabilities-heading">
      <h2 dir="rtl">جایی که فکر،<br /><em>به کار روزانه می‌رسد.</em></h2>
      <p dir="rtl">گاهی از یک ایده شروع می‌کنیم؛ گاهی از منویی که خوب کار نمی‌کند، تجربه‌ای که یکدست نیست یا تیمی که به روش روشن‌تری نیاز دارد. نقطه‌ی شروع هر بار فرق می‌کند. ما از همان‌جا وارد می‌شویم و ارتباطش را با بقیه‌ی کسب‌وکار می‌بینیم.</p>
    </div>
    <div className="about-capability-field-intro" dir="rtl">
      <span>پنج حوزه، نه پنج جزیره.</span>
      <p>هر کدام یک نقطه‌ی ورود است؛ هیچ‌کدام جدا از بقیه‌ی کار نمی‌ماند.</p>
      <svg viewBox="0 0 190 30" aria-hidden="true"><path d="M5 18 C46 3 105 6 184 14" /><path d="M168 5 L185 14 L167 23" /></svg>
    </div>
    <div className="about-capability-list about-capability-list-fieldnotes">
      {capabilities.map(item => (
        <article className={`about-capability-row about-capability-note about-capability-note-${item.id}`} key={item.n} data-capability={item.id}>
          <div className="about-capability-note-meta">
            <span className="about-capability-number" dir="ltr">{item.n}<i> / 05</i></span>
            <span className="about-capability-focus" dir="ltr">{item.focus}</span>
          </div>
          <div className="about-capability-note-copy">
            <h3 dir="ltr">{item.en}</h3>
            <p dir="rtl">{item.fa}</p>
          </div>
          <div className="about-capability-note-art"><CapabilitySketch kind={item.id} /></div>
          <span className="about-capability-note-hand" dir="rtl">{item.note}</span>
        </article>
      ))}
    </div>
    <p className="about-capability-foot" dir="rtl">قرار نیست در هر پروژه همه‌ی این کارها را انجام بدهیم. اول مسئله را می‌شناسیم و بعد، با هم، محدوده‌ی همکاری را مشخص می‌کنیم.</p>
  </section>
}

function Process() {
  const ref = useRef<HTMLElement | null>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.8', 'end 0.25'] })
  const route = useSpring(useTransform(scrollYProgress, [0, 1], reduceMotion ? [1, 1] : [0, 1]), { stiffness: 65, damping: 22 })
  return <section ref={ref} className="about-process about-pad">
    <SectionMarker number="03" en="HOW WE WORK" fa="چطور کار می‌کنیم" />
    <div className="about-process-intro">
      <h2 dir="rtl">اول می‌شنویم.<br /><em>بعد باهم می‌سازیم.</em></h2>
      <div><p dir="rtl">روش ما نسخه‌ی ثابت و ازپیش‌نوشته‌شده ندارد. اول گوش می‌دهیم و مسئله را روشن می‌کنیم؛ بعد راه‌حل را می‌سازیم و در اجرا یاد می‌گیریم.</p><span className="about-process-note" dir="rtl">روش ما فرمول نیست؛ یک همکاری واقعی است.</span></div>
    </div>
    <div className="about-process-drawing" aria-hidden="true"><svg viewBox="0 0 1000 130" preserveAspectRatio="none">
      <path className="about-process-track" d="M18 88 C166 24 247 118 389 70 S640 25 759 78 S910 104 982 34" />
      <motion.path className="about-process-draw" d="M18 88 C166 24 247 118 389 70 S640 25 759 78 S910 104 982 34" style={{ pathLength: route }} />
    </svg></div>
    <div className="about-principles">{principles.map(item => <article key={item.n}>
      <span>{item.n}</span><h3 dir="ltr">{item.title}</h3><p dir="rtl">{item.fa}</p>
    </article>)}</div>
  </section>
}

function Founders() {
  return <section className="about-founders about-pad">
    <SectionMarker number="04" en="THE PEOPLE BEHIND KIKIZ" fa="آدم‌های پشت کیکیز" />
    <div className="about-founders-heading">
      <h2 dir="rtl">آدم‌هایی که<br /><em>پشت کار هستند.</em></h2>
      <p dir="rtl">کیکیـز را اردلان عظیمیان و عرفان مومن‌زاده بنیان گذاشته‌اند. باور ما این است که کار خوب از همکاری نزدیک، مسئولیت‌پذیری و شناخت واقعی جزئیات به‌وجود می‌آید.</p>
    </div>
    <div className="about-founder-list">
      <div><span>01</span><strong>Ardalan Azimian</strong><small>FOUNDER</small><i>↗</i></div>
      <div><span>02</span><strong>Erfan Momenzadeh</strong><small>CO-FOUNDER</small><i>↗</i></div>
    </div>
    <p className="about-founder-note" dir="rtl">معرفی حرفه‌ای و سوابق هر یک از اعضا پس از بازبینی و تأیید متن نهایی تکمیل می‌شود.</p>
  </section>
}

function AboutContact() {
  return <section className="about-contact">
    <div className="about-contact-meta"><span>05 / WHAT'S NEXT</span><span>GOOD WORK STARTS WITH A GOOD CONVERSATION.</span></div>
    <p dir="rtl">هر کسب‌وکار از یک سؤال درست شروع می‌شود.</p>
    <h2 dir="rtl">از یک گفت‌وگوی خوب<br /><em>شروع کنیم.</em></h2>
    <div className="about-contact-bottom">
      <a href="https://www.instagram.com/kikiz.fam/" target="_blank" rel="noreferrer">شروع گفتگو با کیکیز <MoveUpRight size={17} /></a>
      <span dir="rtl">نه وعده‌ی بزرگ؛ یک گفت‌وگوی دقیق درباره‌ی مسئله‌ی واقعی.</span>
    </div>
    <footer className="about-footer" dir="rtl">
      <a className="footer-brand" href="/"><BrandSymbol /> KIKIZ</a><span>طراحی، ساخت و رشد برندهای غذایی</span>
      <span dir="ltr">© KIKIZ — ARDALAN AZIMIAN / ERFAN MOMENZADEH</span>
      <a className="about-back-top" href="#top">بازگشت به بالا <ArrowUpLeft size={14} /></a>
    </footer>
  </section>
}

export default function AboutPage() {
  useEffect(() => {
    document.title = 'درباره کیکیز | KIKIZ — Food Brand Architects'
    document.documentElement.lang = 'fa'
    document.documentElement.dir = 'rtl'
    document.querySelector('meta[name="description"]')?.setAttribute('content', 'با نگاه، رویکرد و روش کار KIKIZ آشنا شوید؛ همراه کسب‌وکارهای غذایی از ایده و هویت تا تجربه، عملیات و رشد.')
  }, [])
  return <main id="top" className="about-page"><AboutHeader /><AboutHero /><Thinking /><CapabilityMap /><Process /><Founders /><AboutContact /></main>
}

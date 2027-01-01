import {coreMetaFor,setSeo} from './lib/seo'
import { defaultSocial, primarySocial, type PublicWebsite } from './lib/public-website'
import { WebsiteContactLinks } from './lib/WebsiteContactLinks'
import {CoreHeader,useCoreLocale} from './lib/CoreLocale'
import './core-locales.css'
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
const processSteps = [
  { n: '01', en: 'LISTEN', title: 'اول می‌شنویم.', fa: 'قبل از هر راه‌حل، آدم‌ها، مهمان‌ها و واقعیت روزمره‌ی کسب‌وکار را می‌فهمیم.', note: 'از نزدیک، نه از دور.' },
  { n: '02', en: 'CLARIFY', title: 'مسئله را روشن می‌کنیم.', fa: 'نشانه‌ها را کنار هم می‌گذاریم، گره اصلی را پیدا می‌کنیم و مهم‌ترین اولویت‌ها را مشخص می‌کنیم.', note: 'همه‌چیز را هم‌زمان حل نمی‌کنیم.' },
  { n: '03', en: 'BUILD', title: 'باهم می‌سازیم.', fa: 'استراتژی را به تصمیم، تجربه و کار روزانه تبدیل می‌کنیم؛ در کنار تیم، نه فقط روی کاغذ.', note: 'ایده باید در عمل جواب بدهد.' },
  { n: '04', en: 'LEARN', title: 'می‌سنجیم و بهتر می‌کنیم.', fa: 'بازخورد واقعی و عملکرد را می‌بینیم، یاد می‌گیریم و مسیر را با دقت اصلاح می‌کنیم.', note: 'پایان کار، شروع یادگیری است.' },
]

function BrandSymbol() {
  return <svg className="brand-symbol" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path className="brand-frame" d="M6.5 8 C17 5.5 30.5 5.5 41.5 8 M6.5 40 C17 42.5 30.5 42.5 41.5 40" />
    <path className="brand-monogram" d="M15 7.5 C14.5 17 15.5 31 15 40.5 M16 24 C22.5 18.5 29.5 12 38 8.5 M16 24 C23 29.5 29.5 36 38.5 40" />
    <circle className="brand-accent" cx="39" cy="40" r="2.2" />
  </svg>
}

function AboutHeader(){return <CoreHeader page="about" brand={<BrandSymbol/>}/>}

function SectionMarker({ number, en, fa }: { number: string; en: string; fa: string }) {
  const {dir}=useCoreLocale()
  return <div className="about-section-marker"><span>{number} /</span><span dir="ltr" lang="en">{en}</span><span className="about-marker-fa" dir={dir}>{fa}</span><i /></div>
}

function AboutHero() {
  const {locale,dir,home,tr}=useCoreLocale()
  const ref = useRef<HTMLElement | null>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const drawing = useSpring(useTransform(scrollYProgress, [0, .9], reduceMotion ? [1, 1] : [0, 1]), { stiffness: 72, damping: 24 })
  return <section ref={ref} id="page-content" tabIndex={-1} className="about-hero">
    <div className="about-hero-meta"><span><i /> FOOD BRAND ARCHITECTS</span><span dir="ltr">OUR POINT OF VIEW — 001</span></div>
    <div className="about-hero-grid">
      <div className="about-hero-copy">
        <p className="about-kicker" dir={dir}>{tr("درباره کیکیز / یک نگاه از نزدیک")}</p>
        <h1 dir="ltr" lang="en"><span>WE CARE</span><span className="about-title-marked">BEYOND<svg viewBox="0 0 420 90" aria-hidden="true"><motion.path d="M15 48 C47 13 130 12 215 24 C298 35 378 25 405 48 C377 77 284 75 201 67 C112 59 44 82 15 48Z" style={{ pathLength: drawing }} /></svg></span><span>THE BRAND<span className="about-title-period">.</span></span></h1>
        <p className="about-hero-fa" dir={dir}>{tr("کسب‌وکار فقط یک برند نیست.")}</p>
        <p className="about-hero-description" dir={dir}>{tr("ما به تمام چیزی فکر می‌کنیم که یک کسب‌وکار غذایی را می‌سازد و زنده نگه می‌دارد؛ از ایده و هویت تا محصول، آدم‌ها، تجربه‌ی مشتری و سیستم اجرایی.")}</p>
        <a href="#our-thinking" className="about-scroll-link" dir={dir}>{tr("با نگاه ما آشنا شو")} <ArrowDownLeft size={16} /></a>
      </div>
      <div className="about-hero-art" role="img" aria-label={tr("نقشه‌ی دست‌کشیده‌ی ارتباط میان بخش‌های مختلف یک کسب‌وکار غذایی")}>
        <span className="about-art-index" lang="en">A BUSINESS / IN RELATIONSHIPS</span>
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
          <span className="about-sheet-top" lang="en">SYSTEM STUDY / K—02</span><span className="about-sheet-bottom" lang="en">ONE BUSINESS / MANY CONNECTED DECISIONS</span>
        </div>
        <span className="about-art-note about-art-note-one" lang="en">NOT A LOGO.<br />A LIVING SYSTEM.</span>
        <span className="about-art-note about-art-note-two" lang="en">EVERY PART<br />AFFECTS THE WHOLE.</span>
        <span className="about-art-caption" lang="en">FIELD OBSERVATION / KIKIZ</span>
      </div>
    </div>
  </section>
}

function Thinking() {
  const {locale,dir,home,tr}=useCoreLocale()
  return <section id="our-thinking" className="about-thinking about-pad">
    <SectionMarker number="01" en="WHAT WE BELIEVE" fa={tr("باور ما")} />
    <div className="about-thinking-layout">
      <div role="note" className="about-margin-note"><span>✳</span><p>{tr("یک تصمیم،")}<br />{tr("چند پیامد.")}</p><svg viewBox="0 0 170 36" aria-hidden="true"><path d="M5 22 C52 4 104 8 164 17" /></svg></div>
      <div className="about-thinking-main">
        <h2 dir={dir}>{tr("بخش‌ها")}<br /><em>{tr("جدا از هم")}</em><br />{tr("کار نمی‌کنند.")}</h2>
        <p dir={dir}>{tr("یک نام خوب و هویت بصری قوی مهم‌اند؛ اما به‌تنهایی تجربه‌ی خوب نمی‌سازند. آن تجربه از هماهنگی میان محصول، قیمت، فضا، سرویس، تیم، ارتباطات و کیفیت اجرا به‌وجود می‌آید.")}</p>
        <p dir={dir}>{tr("برای همین، به جای نگاه‌کردن به هر بخش به‌صورت جداگانه، رابطه‌ی میان آن‌ها را بررسی می‌کنیم. گاهی مسئله در منو است، گاهی در مسیر مهمان، گاهی در فرآیندهای پشت صحنه و گاهی در تعریفی که برند از خودش دارد.")}</p>
        <div className="about-hand-note"><span dir={dir}>{tr("همه‌چیز به هم وصل است.")}</span><b>↙</b></div>
      </div>
    </div>
  </section>
}

function CapabilitySketch({ kind }: { kind: string }) {
  const ref = useRef<HTMLDivElement | null>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 88%', 'end 38%'],
  })
  const progress = useSpring(
    useTransform(scrollYProgress, [0, 0.82], [0, 1]),
    { stiffness: 112, damping: 27, mass: 0.38 },
  )
  const draw = progress
  const reveal = useTransform(scrollYProgress, [0, 0.2], reduceMotion ? [1, 1] : [0.35, 1])
  const dotScale = useTransform(scrollYProgress, [0.08, 0.34], reduceMotion ? [1, 1] : [0.55, 1])
  const pathStyle = { pathLength: draw }

  return (
    <div ref={ref} className="about-capability-sketch-wrap">
      <motion.svg
        className={`about-capability-sketch about-capability-sketch-${kind}`}
        viewBox="0 0 180 132"
        aria-hidden="true"
        focusable="false"
        whileHover={reduceMotion ? undefined : { rotate: kind === 'brand' ? 1.5 : -1.5, scale: 1.035 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      >
        <g className="cap-sketch-pencil">
          {kind === 'concept' && <>
            <motion.path d="M22 88 C30 56 48 30 77 25 C107 19 139 40 143 69 C147 99 118 116 87 108 C55 100 39 80 49 57 C59 35 91 33 108 51 C120 64 115 79 103 85" style={pathStyle} />
            <motion.path d="M86 14 C111 4 141 11 158 29 M145 14 L160 30 L139 34" style={pathStyle} />
            <motion.path d="M28 103 C48 111 63 108 77 96 C92 84 106 65 132 51" style={pathStyle} />
            <motion.path d="M43 48 C34 38 29 30 31 19 M26 23 L31 17 L37 23" style={pathStyle} />
            <motion.circle cx="77" cy="73" r="5" style={{ scale: dotScale, opacity: reveal, transformOrigin: '77px 73px' }} />
            <motion.circle cx="77" cy="73" r="10" style={{ scale: dotScale, opacity: reveal, fill: 'none', stroke: '#F4C928', strokeWidth: 1.2 }} />
            <path d="M15 43 L20 39 M151 91 L159 95 M117 113 L123 118" className="cap-sketch-ticks" />
          </>}
          {kind === 'brand' && <>
            <motion.path d="M27 67 C25 38 44 17 70 18 C93 18 105 35 102 56 C99 77 82 88 61 84 C44 81 37 66 44 52 C51 38 72 35 82 48" style={pathStyle} />
            <motion.path d="M75 26 C95 7 126 10 143 31 C159 51 149 77 130 88" style={pathStyle} />
            <motion.path d="M32 98 C62 108 111 108 145 91" style={pathStyle} />
            <motion.path d="M116 22 L151 19 L154 44" style={pathStyle} />
            <motion.path d="M20 24 L28 19 L34 25 M135 105 L151 111" style={pathStyle} />
            <motion.circle cx="143" cy="31" r="4" style={{ scale: dotScale, opacity: reveal, transformOrigin: '143px 31px' }} />
            <path d="M28 112 L47 116 M54 13 L62 10" className="cap-sketch-ticks" />
          </>}
          {kind === 'menu' && <>
            <motion.path d="M34 14 C67 10 112 15 145 10 L149 108 C111 113 73 107 31 113 Z" style={pathStyle} />
            <motion.path d="M46 35 C69 30 98 35 132 29 M44 54 C70 49 100 54 133 48 M43 73 C68 69 98 72 128 67" style={pathStyle} />
            <motion.path d="M45 91 C64 84 83 91 101 86 C117 82 128 84 140 89" style={pathStyle} />
            <motion.path d="M111 17 C120 22 127 25 139 25 M137 20 L141 25 L135 29" style={pathStyle} />
            <motion.circle cx="48" cy="35" r="3" style={{ scale: dotScale, opacity: reveal, transformOrigin: '48px 35px' }} />
            <path d="M22 32 L27 27 M153 75 L162 71 M20 91 L25 95" className="cap-sketch-ticks" />
          </>}
          {kind === 'marketing' && <>
            <motion.path d="M17 86 C34 84 34 47 57 45 C78 43 79 77 101 73 C124 69 123 31 158 23" style={pathStyle} />
            <motion.path d="M145 19 L161 21 L154 37" style={pathStyle} />
            <motion.path d="M25 105 C51 120 93 118 123 103 C144 93 151 78 151 64" style={pathStyle} />
            <motion.path d="M141 73 L151 61 L160 73" style={pathStyle} />
            <motion.circle cx="25" cy="85" r="5" style={{ scale: dotScale, opacity: reveal, transformOrigin: '25px 85px' }} />
            <motion.circle cx="57" cy="45" r="5" style={{ scale: dotScale, opacity: reveal, transformOrigin: '57px 45px' }} />
            <motion.circle cx="101" cy="73" r="5" style={{ scale: dotScale, opacity: reveal, transformOrigin: '101px 73px' }} />
            <path d="M13 57 L18 53 M83 27 L88 22 M130 113 L136 117" className="cap-sketch-ticks" />
          </>}
          {kind === 'people' && <>
            <motion.path d="M23 91 C23 70 31 59 45 58 C60 58 67 72 67 91 M56 91 C56 64 68 49 83 49 C99 49 108 65 108 92 M97 91 C98 69 108 59 122 60 C137 61 145 73 145 92" style={pathStyle} />
            <motion.path d="M35 42 C29 36 30 23 40 18 C49 13 59 20 59 31 C59 42 48 48 39 43 M73 34 C67 25 73 12 84 11 C97 10 103 23 98 33 C93 43 80 43 73 34 M112 43 C106 35 110 23 120 20 C130 17 139 25 137 36 C135 46 120 51 112 43" style={pathStyle} />
            <motion.path d="M16 107 C51 116 111 116 154 102" style={pathStyle} />
            <motion.path d="M60 75 C69 69 75 68 84 70 M103 70 C112 66 120 67 128 72" style={pathStyle} />
            <motion.circle cx="83" cy="11" r="3" style={{ scale: dotScale, opacity: reveal, transformOrigin: '83px 11px' }} />
            <path d="M13 73 L18 69 M151 51 L160 48 M76 121 L82 124" className="cap-sketch-ticks" />
          </>}
        </g>
        <g className="cap-sketch-margin">
          <path d="M8 10 C12 8 15 8 19 9 M163 119 C168 118 171 116 174 112" />
          <circle cx="10" cy="119" r="1.7" />
          <circle cx="169" cy="12" r="1.7" />
        </g>
      </motion.svg>
    </div>
  )
}

function CapabilityMap() {
  const {locale,dir,home,tr}=useCoreLocale()
  return <section className="about-capabilities about-pad">
    <SectionMarker number="02" en="WHERE WE GET INVOLVED" fa={tr("کجا وارد عمل می‌شویم")} />
    <div className="about-capabilities-heading">
      <h2 dir={dir}>{tr("جایی که فکر،")}<br /><em>{tr("به کار روزانه می‌رسد.")}</em></h2>
      <p dir={dir}>{tr("گاهی از یک ایده شروع می‌کنیم؛ گاهی از منویی که خوب کار نمی‌کند، تجربه‌ای که یکدست نیست یا تیمی که به روش روشن‌تری نیاز دارد. نقطه‌ی شروع هر بار فرق می‌کند. ما از همان‌جا وارد می‌شویم و ارتباطش را با بقیه‌ی کسب‌وکار می‌بینیم.")}</p>
    </div>
    <div className="about-capability-field-intro" dir={dir}>
      <span>{tr("پنج حوزه، نه پنج جزیره.")}</span>
      <p>{tr("هر کدام یک نقطه‌ی ورود است؛ هیچ‌کدام جدا از بقیه‌ی کار نمی‌ماند.")}</p>
      <svg viewBox="0 0 190 30" aria-hidden="true"><path d="M5 18 C46 3 105 6 184 14" /><path d="M168 5 L185 14 L167 23" /></svg>
    </div>
    <div className="about-capability-list about-capability-list-fieldnotes">
      {capabilities.map(item => (
        <article className={`about-capability-row about-capability-note about-capability-note-${item.id}`} key={item.n} data-capability={item.id}>
          <div className="about-capability-note-meta">
            <span className="about-capability-number" dir="ltr">{item.n}<i> / 05</i></span>
            <span className="about-capability-focus" lang="en" dir="ltr">{item.focus}</span>
          </div>
          <div className="about-capability-note-copy">
            <h3 dir={locale==='fa'?'ltr':dir} lang={locale==='fa'?'en':locale}>{tr(item.en)}</h3>
            <p dir={dir}>{tr(item.fa)}</p>
          </div>
          <div className="about-capability-note-art"><CapabilitySketch kind={item.id} /></div>
          <span className="about-capability-note-hand" dir={dir}>{tr(item.note)}</span>
        </article>
      ))}
    </div>
    <p className="about-capability-foot" dir={dir}>{tr("قرار نیست در هر پروژه همه‌ی این کارها را انجام بدهیم. اول مسئله را می‌شناسیم و بعد، با هم، محدوده‌ی همکاری را مشخص می‌کنیم.")}</p>
  </section>
}
function Process() {
  const {locale,dir,home,tr}=useCoreLocale()
  const ref = useRef<HTMLElement | null>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.82', 'end 0.22'] })
  const route = useSpring(useTransform(scrollYProgress, [0, 1], reduceMotion ? [1, 1] : [0, 1]), { stiffness: 72, damping: 25, mass: 0.42 })
  const markerOne = useTransform(route, [0.04, 0.16], reduceMotion ? [1, 1] : [0.45, 1])
  const markerTwo = useTransform(route, [0.28, 0.4], reduceMotion ? [1, 1] : [0.45, 1])
  const markerThree = useTransform(route, [0.56, 0.68], reduceMotion ? [1, 1] : [0.45, 1])
  const markerFour = useTransform(route, [0.84, 0.96], reduceMotion ? [1, 1] : [0.45, 1])
  return <section ref={ref} className="about-process about-pad">
    <SectionMarker number="03" en="HOW WE WORK" fa={tr("چطور کار می‌کنیم")} />
    <div className="about-process-intro">
      <h2 dir={dir}>{tr("اول خوب می‌فهمیم.")}<br /><em>{tr("بعد باهم می‌سازیم.")}</em></h2>
      <div><p dir={dir}>{tr("روش ما یک فرمول ازپیش‌نوشته‌شده نیست. از شنیدن و شناختن شروع می‌شود، به یک مسیر روشن می‌رسد و در اجرا، با یادگیری و اصلاح ادامه پیدا می‌کند.")}</p><span className="about-process-note" dir={dir}>{tr("چهار قدم؛ یک همکاری زنده و پیوسته.")}</span></div>
    </div>
    <div className="about-process-drawing" aria-hidden="true">
      <svg viewBox="0 0 1000 220" preserveAspectRatio="none">
        <path className="about-process-track" d="M944 116 C866 28 784 32 704 112 C628 188 557 185 500 106 C443 28 362 30 292 112 C224 190 139 185 56 94" />
        <motion.path className="about-process-draw" d="M944 116 C866 28 784 32 704 112 C628 188 557 185 500 106 C443 28 362 30 292 112 C224 190 139 185 56 94" style={{ pathLength: route }} />
        <motion.circle className="about-process-marker" cx="944" cy="116" r="9" style={{ scale: markerOne, transformOrigin: '944px 116px' }} />
        <motion.circle className="about-process-marker" cx="704" cy="112" r="9" style={{ scale: markerTwo, transformOrigin: '704px 112px' }} />
        <motion.circle className="about-process-marker" cx="500" cy="106" r="9" style={{ scale: markerThree, transformOrigin: '500px 106px' }} />
        <motion.circle className="about-process-marker" cx="56" cy="94" r="9" style={{ scale: markerFour, transformOrigin: '56px 94px' }} />
        <path className="about-process-tick" d="M938 95 l-7 -8 M698 91 l-8 -8 M494 85 l-8 -8 M50 73 l-8 -8" />
      </svg>
    </div>
    <div className="about-process-steps" dir={dir}>{processSteps.map(item => <article className="about-process-step" key={item.n}>
      <div className="about-process-step-meta"><span>{item.n}</span><i lang="en">{item.en}</i></div>
      <h3 dir={dir}>{tr(item.title)}</h3>
      <p dir={dir}>{tr(item.fa)}</p>
      <small dir={dir}>{tr(item.note)}</small>
    </article>)}</div>
  </section>
}

function Founders({website}:{website:PublicWebsite}) {
  const {locale,dir,home,tr}=useCoreLocale()
  return <section className="about-founders about-pad">
    <SectionMarker number="04" en="THE PEOPLE BEHIND KIKIZ" fa={tr("آدم‌های پشت کیکیز")} />
    <div className="about-founders-heading">
      <h2 dir={dir}>{tr("آدم‌هایی که")}<br /><em>{tr("پشت کار هستند.")}</em></h2>
      <p dir={dir}>{tr("کیکیـز را اردلان عظیمیان و عرفان مومن‌زاده بنیان گذاشته‌اند. باور ما این است که کار خوب از همکاری نزدیک، مسئولیت‌پذیری و شناخت واقعی جزئیات به‌وجود می‌آید.")}</p>
    </div>
    <div className="about-founder-list">
      <div><span>01</span><strong>Ardalan Azimian</strong><small>{tr("FOUNDER")}</small><i>↗</i></div>
      <div><span>02</span><strong>Erfan Momenzadeh</strong><small>{tr("CO-FOUNDER")}</small><i>↗</i></div>
    </div>
    {website.contacts.some(row=>row.owner_key==='ardalan')&&<section aria-label="Ardalan Azimian"><p>Ardalan Azimian</p><WebsiteContactLinks contacts={website.contacts} owner="ardalan"/></section>}
    {website.contacts.some(row=>row.owner_key==='erfan')&&<section aria-label="Erfan Momenzadeh"><p>Erfan Momenzadeh</p><WebsiteContactLinks contacts={website.contacts} owner="erfan"/></section>}
    <p className="about-founder-note" dir={dir}>{tr("معرفی حرفه‌ای و سوابق هر یک از اعضا پس از بازبینی و تأیید متن نهایی تکمیل می‌شود.")}</p>
  </section>
}

function AboutContact({website}:{website:PublicWebsite}) {
  const {locale,dir,home,tr}=useCoreLocale()
  const social=primarySocial(website)
  return <section className="about-contact">
    <div className="about-contact-meta"><span>05 / WHAT'S NEXT</span><span>GOOD WORK STARTS WITH A GOOD CONVERSATION.</span></div>
    <p dir={dir}>{tr("هر کسب‌وکار از یک سؤال درست شروع می‌شود.")}</p>
    <h2 dir={dir}>{tr("از یک گفت‌وگوی خوب")}<br /><em>{tr("شروع کنیم.")}</em></h2>
    <div className="about-contact-bottom">
      <a href={social?.destination??defaultSocial} target="_blank" rel="noreferrer">{social?.label??tr("شروع گفتگو با کیکیز")} <MoveUpRight size={17} /></a>
      <span dir={dir}>{tr("نه وعده‌ی بزرگ؛ یک گفت‌وگوی دقیق درباره‌ی مسئله‌ی واقعی.")}</span>
    </div>
    <WebsiteContactLinks contacts={website.contacts} owner="brand" exclude={social?.contact_key}/>
    <footer className="about-footer" dir={dir}>
      <a className="footer-brand" href={home}><BrandSymbol /> {website.settings?.brand_name??'KIKIZ'}</a><span>{website.settings?.brand_copy.trim()||tr("طراحی، ساخت و رشد برندهای غذایی")}</span>
      <span dir="ltr">© KIKIZ — ARDALAN AZIMIAN / ERFAN MOMENZADEH</span>
      <a className="about-back-top" href="#top">{tr("بازگشت به بالا")} <ArrowUpLeft size={14} /></a>
    </footer>
  </section>
}

export default function AboutPage({website}:{website:PublicWebsite}) {
  const {locale,dir,home,tr}=useCoreLocale()
  useEffect(()=>setSeo(coreMetaFor('about',locale)),[locale])
  return <main id="top" className="about-page core-localized" data-locale={locale} lang={locale} dir={dir}><AboutHeader /><AboutHero /><Thinking /><CapabilityMap /><Process /><Founders website={website}/><AboutContact website={website}/></main>
}

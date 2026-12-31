import { ProjectMediaImage } from './lib/ProjectMedia'
import { useEffect, useState } from 'react'
import { ArrowDownLeft, ArrowUpLeft } from 'lucide-react'
import { isProjectReviewPreview,usePublishedProjects } from './lib/project-public'
import {type LocalizedSummary} from './lib/project-translations'
import {projectPath} from './lib/locales'
import './projects.css'
import './project-locales.css'
import {CoreHeader} from './lib/CoreLocale'
import {useProjectLocale} from './lib/ProjectLocale'
import {setSeo} from './lib/seo'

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

function ProjectsHeader(){return <CoreHeader page="projects" brand={<BrandSymbol/>}/>}

function ProjectsHero({count}:{count:number}) {
  const {locale,dir,home,tr,path}=useProjectLocale()
  return <section id="page-content" tabIndex={-1} className="projects-page-hero">
    <div className="projects-page-meta"><span><i /> SELECTED WORK / FIELD ARCHIVE</span><span dir="ltr">THE WORK, IN CONTEXT — 003</span></div>
    <div className="projects-page-hero-grid">
      <div className="projects-page-copy">
        <p className="projects-page-kicker" dir={dir}>{tr("پروژه‌ها / پرونده‌هایی از کار واقعی")}</p>
        <h1 dir="ltr"><span>WORK,</span><span className="projects-title-second">IN CONTEXT<span>.</span></span></h1>
        <h2 dir={dir}>{tr("کار، در بستر واقعی خودش.")}</h2>
        <p className="projects-page-description" dir={dir}>{tr("هر کسب‌وکار، مسئله و شرایط خودش را دارد. اینجا به‌جای نمایش چند تصویر بی‌توضیح، پرونده‌ی همکاری‌ها را با زمینه، تصمیم‌ها، دامنه‌ی کار و اطلاعات تأییدشده روایت می‌کنیم.")}</p>
        <a href="#project-index" className="projects-page-scroll" dir={dir}>{tr("رفتن به فهرست پروژه‌ها")} <ArrowDownLeft size={16} /></a>
      </div>
      <div className="projects-page-study" role="img" aria-label={tr("طرح دست‌کشیده‌ی یک پرونده‌ی پروژه و ارتباط بخش‌های آن")}>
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
    <div className="projects-page-footer"><span dir="ltr">{count} SELECTED PROJECT NAMES</span><span>TEHRAN · FOOD · HOSPITALITY</span><span>SCROLL TO EXPLORE ↘</span></div>
  </section>
}

function FeaturedCase() {
  const {locale,dir,home,tr,path}=useProjectLocale()
  return <section className="projects-featured-section">
    <div className="projects-page-marker"><span>01 /</span><span>FEATURED CASE FILE</span><span dir={dir}>{tr("پرونده‌ی منتخب")}</span><i /></div>
    <div className="projects-featured-layout">
      <div className="projects-featured-heading">
        <span className="projects-featured-kicker">PROJECT FILE / 001</span>
        <h2 dir="ltr">Huqqa<br /><em>Lounge.</em></h2>
        <p dir={dir}>{tr("قالب پرونده‌ی این پروژه آماده است. روایت، تصاویر و جزئیات همکاری بعداً از داشبورد وارد و منتشر می‌شوند.")}</p>
        <span className="projects-file-status" dir={dir}><i /> {tr("منتظر ثبت محتوا از داشبورد")}</span>
      </div>
      <div className="projects-featured-drawing" role="img" aria-label={tr("نقشه‌ی شماتیک فضای مهمان‌نوازی و مسیر تجربه‌ی مهمان")}>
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
    <div className="projects-featured-foot"><span>CASE FILE / 001</span><span>CONTENT PENDING DASHBOARD ENTRY</span><span>HUQQA LOUNGE — TEHRAN</span></div>
  </section>
}

function ProjectIndex({records,state,refresh}:{records:LocalizedSummary[];state:'loading'|'ready'|'error';refresh:()=>void}) {
  const {locale,dir,home,tr,path}=useProjectLocale()
  const actual=records.map((p,index)=>({n:String(index+1).padStart(2,'0'),slug:p.slug,name:p.name,tag:p.category,featured:index===0,published:true,translated:!!p.translated}))
  const preview=isProjectReviewPreview?projects.filter(p=>!records.some(r=>r.slug===p.slug)).map((p,index)=>({...p,n:String(actual.length+index+1).padStart(2,'0'),published:false,translated:false})):[]
  const rows=[...actual,...preview]
  return <section id="project-index" className="projects-index-section">
    <div className="projects-page-marker"><span>02 /</span><span>THE PROJECT INDEX</span><span dir={dir}>{tr("فهرست پروژه‌ها")}</span><i /></div>
    <div className="projects-index-intro">
      <h2 dir={dir}>{tr("هر اسم،")}<br /><em>{tr("یک مسیر مستقل.")}</em></h2>
      <p dir={dir}>{tr("این فهرست، نقطه‌ی شروع مرور تجربه‌هاست. پرونده‌ی هر پروژه با اطلاعات، تصاویر و جزئیاتی تکمیل می‌شود که برای انتشار بررسی و تأیید شده باشند.")}</p>
    </div>
    {!isProjectReviewPreview&&state!=='ready'&&<div className="projects-public-state" role={state==='error'?'alert':'status'}>{state==='loading'?tr('در حال دریافت پروژه‌ها…'):<>{tr("در حال حاضر پروژه‌ها در دسترس نیستند.")} <button type="button" onClick={refresh}>{tr("تلاش دوباره")}</button></>}</div>}
    {!isProjectReviewPreview&&state==='ready'&&rows.length===0&&<div className="projects-public-state" role="status">{tr("هنوز پرونده‌ای برای نمایش عمومی منتشر نشده است.")}</div>}
    <div className="projects-index-list">
      {rows.map(project => <a className={project.featured ? 'projects-index-row is-featured' : 'projects-index-row'} key={project.slug} href={path(project.slug)} aria-label={tr(project.published?'مشاهده پرونده':'مشاهده قالب پرونده')+' '+project.name}>
        <span className="projects-index-number">{project.n}</span>
        <h3 dir="auto">{project.name}</h3>
        <span className="projects-index-tag">{project.tag}</span>
        <span className={'projects-index-status'+(project.published&&locale!=='fa'&&!project.translated?' is-original-fallback':'')} dir={dir}>{project.published?tr('پرونده منتشرشده'):tr('قالب پرونده آماده است')}{project.published&&locale!=='fa'&&!project.translated&&<small className="home-original-note">{tr('متن اصلی CMS')}</small>}</span>
        <span className="projects-index-mark" aria-hidden="true">↗</span>
      </a>)}
    </div>
    <p className="projects-index-footnote" dir={dir}>{isProjectReviewPreview?tr('این فهرست، همه‌ی پروژه‌های کیکیز را نشان نمی‌دهد؛ قالب‌های پیش‌نمایش فقط برای بازبینی طراحی هستند.'):tr('ترتیب و محتوای پرونده‌ها بر اساس انتشار در داشبورد کیکیز است.')}</p>
  </section>
}
function PublishedFeaturedCase({project}:{project:LocalizedSummary}){
  const {locale,dir,home,tr,path}=useProjectLocale()
  return <section className="projects-featured-section">
    <div className="projects-page-marker"><span>01 /</span><span>FEATURED CASE FILE</span><span dir={dir}>{tr("پرونده‌ی منتخب")}</span><i /></div>
    <div className="projects-featured-layout">
      <div className="projects-featured-heading"><span className="projects-featured-kicker">PROJECT FILE / 001</span>
        <h2 dir="auto">{project.name}</h2>{locale!=='fa'&&!project.translated&&<small className="home-original-note">{tr("متن اصلی CMS")}</small>}<p dir="auto" lang={project.translated?locale:'und'}>{project.intro}</p>
        <a className="projects-featured-link" href={path(project.slug)}>{tr("خواندن پرونده")} <ArrowUpLeft size={16}/></a>
      </div>
      {project.hero_media_path?<div className="projects-featured-picture"><ProjectMediaImage path={project.hero_media_path} alt={project.heroAlt||project.name} locale={locale}/>{project.heroCaption&&<p dir={dir} lang={locale}>{project.heroCaption}</p>}</div>:<div className="projects-public-state">{tr("تصویری برای این پرونده ثبت نشده است.")}</div>}
    </div>
  </section>
}
function ProjectsCTA() {
  const {locale,dir,home,tr,path}=useProjectLocale()
  return <section className="projects-page-cta">
    <div className="projects-page-marker"><span>03 /</span><span>YOUR PROJECT, NEXT</span><span dir={dir}>{tr("گفت‌وگو را شروع کنیم")}</span><i /></div>
    <div className="projects-cta-layout">
      <div><span className="projects-cta-note">EVERY GOOD PROJECT STARTS WITH A CONVERSATION.</span><h2 dir={dir}>{tr("پرونده‌ی بعدی،")}<br /><em>{tr("شاید برای شما باشد.")}</em></h2></div>
      <div className="projects-cta-copy"><p dir={dir}>{tr("اگر در حال ساختن، بازتعریف یا رشد یک کسب‌وکار غذایی هستید، از مسئله‌ی واقعی شروع کنیم.")}</p><a href={home+'#contact'} dir={dir}>{tr("شروع یک گفت‌وگوی تازه")} <ArrowUpLeft size={17} /></a></div>
    </div>
    <div className="projects-page-bottom"><a href={home} dir="ltr">KIKIZ ↗</a><span>WE CARE ABOUT YOUR BUSINESS.</span><a href={home+'#contact'} dir={dir}>{tr("تماس با کیکیز")}</a></div>
  </section>
}

export default function ProjectsPage() {
  const {locale,dir,home,tr,path}=useProjectLocale()
  const {records,state,reload,availableLocales,translationError}=usePublishedProjects(locale)
  const count=isProjectReviewPreview?records.length+projects.filter(p=>!records.some(r=>r.slug===p.slug)).length:records.length
  useEffect(()=>{
    const title={fa:'پروژه‌های کیکیز | KIKIZ — پرونده‌های همکاری',en:'KIKIZ Projects | Case files',ar:'مشاريع كيكيز | ملفات التعاون',zh:'KIKIZ 项目 | 合作案例'}[locale]
    const description={fa:'مرور پرونده‌های منتخب KIKIZ در طراحی، راه‌اندازی، تجربه، عملیات و رشد کسب‌وکارهای غذایی؛ با اطلاعات و تصاویر تأییدشده.',en:'Explore published KIKIZ case files from food and hospitality projects, with verified collaboration details.',ar:'تصفّح ملفات مشاريع كيكيز المنشورة في قطاع الأغذية والضيافة، مع تفاصيل التعاون المعتمدة.',zh:'浏览 KIKIZ 已发布的餐饮与酒店服务项目档案及经审核的合作详情。'}[locale]
    setSeo({locale,title,description,path:availableLocales.includes(locale)?projectPath(locale):'/projects',indexable:!isProjectReviewPreview&&state==='ready'&&availableLocales.includes(locale),alternates:availableLocales.map(l=>({locale:l,path:projectPath(l)}))})
  },[locale,state,availableLocales])
  return <main id="top" className="projects-page project-localized" lang={locale} dir={dir} data-locale={locale}>
    <ProjectsHeader />
    <ProjectsHero count={count}/>
    {records[0]?<PublishedFeaturedCase project={records[0]}/>:isProjectReviewPreview?<FeaturedCase/>:null}
    {translationError&&locale!=='fa'&&<p className="projects-public-state" role="status">{tr('دریافت ترجمه‌ها ممکن نیست؛ متن اصلی نمایش داده می‌شود.')} <button type="button" onClick={reload}>{tr('تلاش دوباره')}</button></p>}
    <ProjectIndex records={records} state={state} refresh={reload}/>
    <ProjectsCTA />
  </main>
}

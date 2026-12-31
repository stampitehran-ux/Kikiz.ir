import { ProjectMediaImage } from './lib/ProjectMedia'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { ArrowUpLeft } from 'lucide-react'
import { useRef } from 'react'
import { isProjectReviewPreview,usePublishedProjects } from './lib/project-public'
import './v8-project-sequence.css'
import {useHomeLocale} from './lib/HomeLocale'
import type {HomeKey} from './lib/home-copy'
import {projectPath} from './lib/locales'

const cases = [
  {
    number: '01',
    slug: 'huqqa-lounge',
    name: 'Huqqa Lounge',
    category: 'HOSPITALITY',
    note: 'یک پروژه‌ی مهمان‌نوازی؛ پرونده‌ی کامل همکاری پس از ورود و تأیید اطلاعات از داشبورد منتشر می‌شود.',
    caption: 'SPACE / SERVICE / PEOPLE',
    diagram: 'floor',
  },
  {
    number: '02',
    slug: 'clap-farmanieh',
    name: 'Clap Farmanieh',
    category: 'ASIAN RESTAURANT',
    note: 'یک برند رستورانی با شرایط و مسئله‌های مستقل؛ جزئیات این همکاری در پرونده‌ی اختصاصی آن تکمیل خواهد شد.',
    caption: 'IDENTITY / PRODUCT / EXPERIENCE',
    diagram: 'menu',
  },
  {
    number: '03',
    slug: 'azulik',
    name: 'Azulik',
    category: 'MEXICAN RESTAURANT',
    note: 'پروژه‌ای در حوزه‌ی رستوران مکزیکی؛ روایت دقیق همکاری و تصاویر تأییدشده در مرحله‌ی بعد اضافه می‌شوند.',
    caption: 'CONCEPT / GUEST JOURNEY / DETAIL',
    diagram: 'journey',
  },
]

function ProjectDrawing({ type }: { type: string }) {
  const {t}=useHomeLocale()
  if (type === 'menu') {
    return (
      <svg viewBox="0 0 520 360" role="img" aria-label={t('drawingMenu')}>
        <path d="M92 48 C170 32 337 37 420 55 L410 309 C317 327 185 322 98 304Z" />
        <path d="M122 82 C203 71 313 74 387 87 M119 127 C202 115 308 120 387 132 M117 176 C200 164 312 170 383 180 M115 224 C196 214 302 219 380 230" />
        <path d="M138 96 C165 88 191 91 205 105 C188 119 161 120 139 110Z M282 142 C308 130 340 135 352 150 C333 163 306 164 283 154Z M164 238 C189 226 218 231 231 246 C212 260 184 261 164 250Z" />
        <path className="v8-drawing-accent" d="M54 120 C76 99 90 91 112 89 M396 259 C428 269 450 284 466 305" />
        <circle cx="112" cy="89" r="5" /><circle cx="396" cy="259" r="5" />
        <text x="92" y="28">MENU / STRUCTURE</text>
        <text x="324" y="344">EDIT / TEST / REFINE</text>
      </svg>
    )
  }
  if (type === 'journey') {
    return (
      <svg viewBox="0 0 520 360" role="img" aria-label={t('drawingJourney')}>
        <path d="M52 180 C91 126 134 125 174 169 C214 214 250 235 294 185 C335 139 369 104 416 133 C451 154 464 190 482 221" />
        <path className="v8-drawing-ghost" d="M52 188 C91 134 134 133 174 177 C214 222 250 243 294 193 C335 147 369 112 416 141 C451 162 464 198 482 229" />
        <path d="M83 96 C115 68 152 67 179 92 M329 266 C365 289 405 286 438 260" />
        <circle cx="52" cy="180" r="8" /><circle cx="174" cy="169" r="8" /><circle cx="294" cy="185" r="8" /><circle cx="416" cy="133" r="8" />
        <path className="v8-drawing-accent" d="M462 203 L483 222 L458 233 M163 78 L181 91 L159 103" />
        <text x="35" y="157">ARRIVE</text>
        <text x="143" y="143">DISCOVER</text>
        <text x="272" y="158">EXPERIENCE</text>
        <text x="394" y="111">RETURN</text>
        <text x="184" y="330">A JOURNEY, NOT A SINGLE MOMENT.</text>
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 520 360" role="img" aria-label={t('drawingFloor')}>
      <path d="M73 55 C150 38 223 50 287 45 C354 40 416 52 447 78 L440 286 C378 309 310 300 257 310 C181 315 122 305 70 282Z" />
      <path d="M100 84 L419 88 L414 263 C350 280 183 282 102 262Z" />
      <path d="M169 91 C163 137 168 166 169 196 M260 89 C255 134 260 165 258 199 M349 91 C345 136 350 166 348 197" />
      <path d="M100 205 C170 194 228 205 264 201 C327 195 370 207 415 199" />
      <path d="M125 117 C145 101 170 108 174 128 C178 149 159 163 139 157 C121 151 113 130 125 117Z M229 116 C249 101 274 108 278 129 C282 149 263 163 243 157 C225 151 217 130 229 116Z M326 117 C346 102 371 109 375 130 C379 150 360 164 340 158 C322 152 314 131 326 117Z" />
      <path className="v8-drawing-route" d="M35 173 C76 150 102 162 134 181 C173 205 207 223 248 203 C285 184 300 162 334 170 C369 179 387 204 462 177" />
      <path className="v8-drawing-accent" d="M444 162 L464 177 L444 192" />
      <circle cx="35" cy="173" r="5" /><circle cx="248" cy="203" r="5" /><circle cx="462" cy="177" r="5" />
      <text x="29" y="151">ENTRY</text>
      <text x="371" y="226">GUEST FLOW</text>
      <text x="95" y="339">SPACE / SERVICE / PEOPLE</text>
    </svg>
  )
}

function ProjectStackCard({ project, index,total,preview }: { project: typeof cases[number] & { photo?:string|null;translated?:boolean;heroAlt?:string }; index: number;total:number;preview:boolean }) {
  const {locale,dir,t}=useHomeLocale()
  const ref = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const scale = useSpring(
    useTransform(scrollYProgress, [0, 0.72, 1], reduceMotion ? [1, 1, 1] : [1, 1, 0.965]),
    { stiffness: 90, damping: 26, restDelta: 0.001 },
  )
  const lift = useTransform(scrollYProgress, [0, 1], reduceMotion ? [0, 0] : [0, -9])

  return (
    <div ref={ref} className="v8-project-stage">
      <motion.article
        className={'v8-project-card v8-project-card-' + project.diagram}
        style={{ scale, y: lift, top: 'calc(86px + ' + (index * 13) + 'px)', zIndex: index + 1 }}
        aria-label={project.name + (preview?' project preview':' published project')}
      >
        <div className="v8-project-card-head">
          <span className="v8-project-index">{project.number} / {String(total).padStart(2,'0')}</span>
          <span className="v8-project-category">{project.category}</span>
          <span className="v8-project-open">SELECTED WORK · KIKIZ</span>
        </div>
        <div className="v8-project-card-body">
          <div className="v8-project-copy">
            <span className="v8-project-kicker">PROJECT FILE / {project.number}</span>
            <h3 dir={preview?'ltr':'auto'}>{project.name}<i>.</i></h3>
            {!preview&&locale!=='fa'&&!project.translated&&<small className="home-original-note">{t('originalContent')}</small>}<p dir={preview?dir:'auto'} lang={preview||project.translated?locale:'und'}>{preview?t(('previewProject'+index) as HomeKey):project.note}</p>
            <a href={projectPath(locale,project.slug)} hrefLang={locale} dir={dir}>{preview?t('projectPreviewLink'):t('projectRead')} <ArrowUpLeft size={16} /></a>
          </div>
          {preview?<div className="v8-project-drawing">
            <ProjectDrawing type={project.diagram} />
            <span>{project.caption}</span>
            <small>ILLUSTRATIVE STUDY / NOT A PROJECT PHOTOGRAPH</small>
          </div>:<div className="v8-project-real-media">{project.photo?<ProjectMediaImage path={project.photo} alt={project.heroAlt||project.name} locale={locale}/>:<span>{t('noImage')}</span>}</div>}
        </div>
        <div className="v8-project-card-foot">
          <span>WE CARE ABOUT YOUR BUSINESS.</span>
          <span>{preview?'DETAILS ADDED THROUGH THE KIKIZ DASHBOARD':'PUBLISHED THROUGH KIKIZ CMS'}</span>
          <span dir="ltr">0{index + 1} — {String(total).padStart(2,'0')}</span>
        </div>
      </motion.article>
    </div>
  )
}

function ReviewProjectSequence(){
  return <div className="v8-project-sequence" aria-label="Selected KIKIZ project files">{cases.map((project,index)=><ProjectStackCard key={project.slug} project={project} index={index} preview total={cases.length}/>)}</div>
}
function PublishedProjectSequence(){
  const {t,locale}=useHomeLocale()
  const {records,state,reload,translationError}=usePublishedProjects(locale,true)
  const selected=records.slice(0,3).map((record,index)=>({number:String(index+1).padStart(2,'0'),slug:record.slug,name:record.name,category:record.category,note:record.intro,caption:'',diagram:'real',photo:record.hero_media_path,translated:record.translated,heroAlt:record.heroAlt}))
  if(state!=='ready'||selected.length===0)return <div className="v8-project-public-state" role={state==='error'?'alert':'status'}>{state==='loading'?t('projectLoading'):state==='error'?<>{t('projectError')} <button onClick={reload}>{t('retry')}</button></>:t('projectEmpty')}</div>
  return <div className="v8-project-sequence" aria-label="Selected published KIKIZ projects">{translationError&&locale!=='fa'&&<p className="v8-project-public-state" role="status">{t('projectTranslationError')} <button onClick={reload}>{t('retry')}</button></p>}{selected.map((project,index)=><ProjectStackCard key={project.slug} project={project} index={index} total={selected.length} preview={false}/>)}</div>
}
export default function V8ProjectSequence() {
  return isProjectReviewPreview?<ReviewProjectSequence/>:<PublishedProjectSequence/>
}

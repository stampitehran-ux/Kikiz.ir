import { useEffect, useMemo, useState } from 'react'
import { ArrowDownLeft, ArrowUpLeft, ArrowUpRight, RefreshCw } from 'lucide-react'
import { editorialLocales, editorialPillars, isEditorialLocale, isEditorialPillar, thinksEntryPath, thinksIndexPath, type EditorialEntry, type EditorialLocale, type EditorialPillar, type EditorialSummary, type EditorialTranslation } from '../lib/editorial'
import { getPublishedEditorial, listPublishedEditorial, listPublishedTranslations } from '../lib/supabase'
import { thinksCopy } from './thinks-copy'
import './thinks-public.css'

type Route = { locale: EditorialLocale; slug?: string; invalid: boolean }
function parseRoute(): Route {
  const segments = window.location.pathname.replace(/\/+$/, '').split('/').filter(Boolean)
  const lang = segments[1] || 'fa'
  if (segments.length > 3 || !isEditorialLocale(lang)) return {locale:'fa', invalid:true}
  const slug = segments[2]
  return {locale:lang, slug, invalid: !!slug && (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 120)}
}
const localeFormats = {fa:'fa-IR', en:'en-GB', ar:'ar', zh:'zh-CN'} as const
function formatDate(value: string | null | undefined, locale: EditorialLocale) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(localeFormats[locale],{dateStyle:'long',timeZone:'UTC'}).format(date)
}
function setMeta(name: string, value: string, property = false) {
  const attr = property ? 'property' : 'name'
  let element = document.head.querySelector<HTMLMetaElement>('meta['+attr+'="'+name+'"]')
  if (!element) { element = document.createElement('meta'); element.setAttribute(attr,name); document.head.appendChild(element) }
  element.content = value
}
function setCanonical(path: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel=canonical]')
  if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link) }
  link.href = 'https://kikiz.ir'+path
}
function usePageMeta(locale: EditorialLocale, title: string, description: string, canonical: string, indexable: boolean, article = false) {
  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = locale === 'fa' || locale === 'ar' ? 'rtl' : 'ltr'
    document.title = title
    setMeta('description', description)
    setMeta('robots', indexable ? 'index, follow' : 'noindex, follow')
    setMeta('og:title', title, true)
    setMeta('og:description', description, true)
    setMeta('og:type', article ? 'article' : 'website', true)
    setMeta('og:url', 'https://kikiz.ir'+canonical, true)
    setCanonical(canonical)
  }, [locale,title,description,canonical,indexable,article])
}
function BrandMark() {
  return <svg className="brand-symbol" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path className="brand-frame" d="M6.5 8 C17 5.5 30.5 5.5 41.5 8 M6.5 40 C17 42.5 30.5 42.5 41.5 40" />
    <path className="brand-monogram" d="M15 7.5 C14.5 17 15.5 31 15 40.5 M16 24 C22.5 18.5 30.5 12 38 8.5 M16 24 C23 29.5 31 36 38.5 40" />
    <circle className="brand-accent" cx="39" cy="40" r="2.2"/>
  </svg>
}
function Header({locale}:{locale:EditorialLocale}) {
  const copy = thinksCopy[locale]
  return <>
    <a className="thinks-skip-link" href="#thinks-reading">{copy.skip}</a>
    <header className="thinks-public-header">
      <a className="brand-lockup" href="/" aria-label={'KIKIZ '+copy.home}><BrandMark/><span className="brand-name">KIKIZ</span></a>
      <nav className="thinks-public-nav" aria-label="KIKIZ THINKS">
        <a href={thinksIndexPath(locale)} aria-current="page">KIKIZ THINKS</a><a href="/#contact">{copy.contact}</a>
      </nav>
      <nav className="thinks-lang-nav" aria-label={copy.lang}>
        {editorialLocales.map(lang=><a key={lang.id} lang={lang.id} href={thinksIndexPath(lang.id)} aria-current={lang.id===locale?'true':undefined} aria-label={lang.name}>{lang.id.toUpperCase()}</a>)}
      </nav>
    </header>
  </>
}
function Footer({locale}:{locale:EditorialLocale}) {
  return <footer className="thinks-public-footer"><span dir="ltr">KIKIZ <b>THINKS.</b></span><p>{thinksCopy[locale].footer}</p><a href="/#contact">{thinksCopy[locale].contact} <ArrowUpLeft size={16} aria-hidden="true"/></a></footer>
}
function JournalSketch() {
  return <svg className="thinks-field-sketch" viewBox="0 0 320 210" fill="none" aria-hidden="true" focusable="false">
    <path d="M34 38 Q104 27 161 39 Q228 28 284 40 L278 172 Q226 160 161 174 Q104 160 39 173 Z" className="think-sketch-paper"/>
    <path d="M161 39 Q156 102 161 174" className="think-sketch-paper"/>
    <path d="M52 56 L136 56 M50 70 L142 68 M51 98 L112 96 M50 112 L130 110 M50 126 L96 126" className="think-sketch-notes"/>
    <path d="M185 78 C201 64 216 67 229 84 S259 103 273 87 M194 131 Q215 117 232 130 T268 129" className="think-sketch-notes"/>
    <path d="M112 149 Q132 150 148 140 Q166 127 180 104 Q210 74 243 60" className="think-sketch-arrow"/>
    <path d="M232 60 L246 59 L242 72" className="think-sketch-arrow"/><circle cx="181" cy="104" r="5" className="think-sketch-dot"/>
    <path d="M22 182 Q82 192 137 185 M182 188 Q238 192 291 180" className="think-sketch-notes"/>
  </svg>
}
function Status({locale,kind,onRetry}:{locale:EditorialLocale;kind:'loading'|'empty'|'error'|'missing';onRetry?:()=>void}) {
  const c=thinksCopy[locale]
  return <div className={'thinks-public-state '+kind} role={kind==='error'?'alert':'status'}>
    {kind!=='loading' && <span className="thinks-state-mark" aria-hidden="true">{kind==='missing'?'?':'—'}</span>}
    <p>{c[kind]}</p>
    {kind==='error' && <button type="button" onClick={onRetry}><RefreshCw size={16}/> {c.retry}</button>}
    {kind==='missing' && <a href={thinksIndexPath(locale)}>{c.back}</a>}
  </div>
}
function ArticleRow({entry, locale, first}:{entry:EditorialSummary;locale:EditorialLocale;first:boolean}) {
  const Arrow=locale==='fa'||locale==='ar'?ArrowUpLeft:ArrowUpRight
  const pillar=editorialPillars.find(p=>p.id===entry.pillar)
  const date=formatDate(entry.published_at,locale)
  return <article className={'thinks-story'+(first?' thinks-lead-story':'')}>
    <a href={thinksEntryPath(locale,entry.slug)}>
      <div className="thinks-story-meta"><span dir="ltr">{pillar?.name ?? 'KIKIZ THINKS'}</span>{date && <time dateTime={entry.published_at??undefined}>{date}</time>}</div>
      <div className="thinks-story-copy"><h3>{entry.title}</h3><p>{entry.summary}</p></div>
      <span className="thinks-story-read">{thinksCopy[locale].read}<Arrow size={19} aria-hidden="true"/></span>
    </a>
  </article>
}
function IndexPage({locale}:{locale:EditorialLocale}) {
  const copy = thinksCopy[locale]
  const [entries,setEntries] = useState<EditorialSummary[]>([])
  const [state,setState]=useState<'loading'|'error'|'ready'>('loading')
  const [retry,setRetry]=useState(0)
  const initial=new URLSearchParams(window.location.search).get('pillar')??''
  const [pillar,setPillar]=useState<EditorialPillar|'all'>(isEditorialPillar(initial)?initial:'all')
  useEffect(()=>{
    const controller=new AbortController()
    setState('loading')
    listPublishedEditorial('thinks',locale,controller.signal).then(result=>{
      if(!controller.signal.aborted){setEntries(result);setState('ready')}
    }).catch(()=>{if(!controller.signal.aborted)setState('error')})
    return ()=>controller.abort()
  },[locale,retry])
  usePageMeta(locale,'KIKIZ THINKS | '+copy.journal,copy.meta,thinksIndexPath(locale),state==='ready'&&entries.length>0&&pillar==='all')
  const filtered=useMemo(()=>pillar==='all'?entries:entries.filter(entry=>entry.pillar===pillar),[entries,pillar])
  function choosePillar(next:EditorialPillar|'all'){
    setPillar(next)
    const url=new URL(window.location.href)
    if(next==='all')url.searchParams.delete('pillar')
    else url.searchParams.set('pillar',next)
    window.history.replaceState(null,'',url.pathname+url.search+url.hash)
  }
  return <main className="thinks-public-page" dir={locale==='fa'||locale==='ar'?'rtl':'ltr'} lang={locale}>
    <Header locale={locale}/>
    <section className="thinks-public-hero">
      <div className="thinks-public-issue" dir="ltr"><i/> KIKIZ EDITORIAL <span>FIELD NOTES / OPEN JOURNAL</span></div>
      <div className="thinks-hero-composition">
        <div><h1 dir="ltr">KIKIZ<br/><em>THINKS<span>.</span></em></h1><h2>{copy.headline}</h2><p>{copy.introduction}</p></div>
        <div className="thinks-sketch-wrap"><span className="thinks-sketch-label" dir="ltr">STUDY 01 — THE IDEA</span><JournalSketch/><span className="thinks-hero-margin">{copy.margin}</span><a className="thinks-hero-cta" href="#thinks-reading">{copy.latest} <ArrowDownLeft size={19} aria-hidden="true"/></a></div>
      </div>
    </section>
    <section className="thinks-public-directory" id="thinks-reading" tabIndex={-1}>
      <div className="thinks-section-marker"><span dir="ltr">01 / THE INDEX</span><span>{copy.filter}</span><i/></div>
      <nav className="thinks-public-pillars" aria-label={copy.filter}>
        <button type="button" className="thinks-pillar-all" aria-pressed={pillar==='all'} onClick={()=>choosePillar('all')}>{copy.all}</button>
        {editorialPillars.map((item,index)=><button type="button" key={item.id} aria-pressed={pillar===item.id} onClick={()=>choosePillar(item.id)}>
          <span dir="ltr">0{index+1}</span><b dir="ltr">{item.name}</b><small>{copy.pillars[item.id]}</small>
        </button>)}
      </nav>
      <div className="thinks-list-heading"><div><span dir="ltr">02 / PUBLISHED ONLY</span><h2>{pillar==='all'?copy.latest:editorialPillars.find(p=>p.id===pillar)?.name}</h2></div>{state==='ready'&&<p aria-live="polite">{filtered.length} {copy.count}</p>}</div>
      {state==='loading'?<Status locale={locale} kind="loading"/>:state==='error'?<Status locale={locale} kind="error" onRetry={()=>setRetry(n=>n+1)}/>:filtered.length===0?<Status locale={locale} kind="empty"/>:
        <div className="thinks-story-list">{filtered.map((entry,index)=><ArticleRow key={entry.id??entry.slug} entry={entry} locale={locale} first={index===0}/>)}</div>}
    </section>
    <Footer locale={locale}/>
  </main>
}
function DetailPage({locale,slug,invalid}:{locale:EditorialLocale;slug:string;invalid:boolean}) {
  const copy=thinksCopy[locale]
  const [entry,setEntry]=useState<EditorialEntry|null>(null)
  const [translations,setTranslations]=useState<EditorialTranslation[]>([])
  const [state,setState]=useState<'loading'|'error'|'missing'|'ready'>(invalid?'missing':'loading')
  const [retry,setRetry]=useState(0)
  useEffect(()=>{
    if(invalid)return
    const controller=new AbortController()
    setState('loading')
    getPublishedEditorial('thinks',locale,slug,controller.signal).then(result=>{
      if(controller.signal.aborted)return
      setEntry(result);setState(result?'ready':'missing')
      if(result?.translation_group){
        void listPublishedTranslations('thinks',result.translation_group,controller.signal).then(rows=>{
          if(!controller.signal.aborted)setTranslations(rows.filter(row=>isEditorialLocale(row.locale)))
        }).catch(()=>{/* Optional translations never block a valid story. */})
      }
    }).catch(()=>{if(!controller.signal.aborted)setState('error')})
    return ()=>controller.abort()
  },[locale,slug,invalid,retry])
  const ready=state==='ready'&&entry!==null
  usePageMeta(locale,ready?(entry.seo_title||entry.title)+' | KIKIZ THINKS':'KIKIZ THINKS | '+copy.journal,ready?(entry.seo_description||entry.summary):copy.meta,invalid?thinksIndexPath(locale):thinksEntryPath(locale,slug),ready,ready)
  const date=ready?formatDate(entry.published_at,locale):''
  const pillar=ready?editorialPillars.find(p=>p.id===entry.pillar):null
  const Arrow=locale==='fa'||locale==='ar'?ArrowUpLeft:ArrowUpRight
  return <main className="thinks-public-page thinks-detail-page" lang={locale} dir={locale==='fa'||locale==='ar'?'rtl':'ltr'}>
    <Header locale={locale}/>
    <div className="thinks-detail-back"><a href={thinksIndexPath(locale)}>{copy.back}<Arrow size={16} aria-hidden="true"/></a><span dir="ltr">KIKIZ / THE JOURNAL</span></div>
    <div id="thinks-reading" className="thinks-detail-reading" tabIndex={-1}>
      {ready?<article className="thinks-detail-article">
        <header className="thinks-detail-head">
          <div className="thinks-section-marker"><span dir="ltr">{pillar?.name??'KIKIZ THINKS'}</span><i/>{date&&<time dateTime={entry.published_at??undefined}>{date}</time>}</div>
          <h1>{entry.title}<span aria-hidden="true">.</span></h1><p>{entry.summary}</p>
        </header>
        <div className="thinks-detail-body">{entry.body}</div>
        {translations.length>1&&<nav className="thinks-translation-links-public" aria-label={copy.related}><h2>{copy.related}</h2>{translations.map(t=><a key={t.locale} lang={t.locale} href={thinksEntryPath(t.locale,t.slug)} aria-current={t.locale===locale?'page':undefined}>{editorialLocales.find(l=>l.id===t.locale)?.name}</a>)}</nav>}
        <div className="thinks-detail-end"><span dir="ltr">KIKIZ THINKS — FIELD NOTES</span><a href={thinksIndexPath(locale)}>{copy.back} <Arrow size={16}/></a></div>
      </article>: <Status locale={locale} kind={state==='ready'?'missing':state} onRetry={()=>setRetry(n=>n+1)}/>}
    </div>
    <Footer locale={locale}/>
  </main>
}
export default function ThinksPage() {
  const route=parseRoute()
  if(route.invalid||route.slug)return <DetailPage locale={route.locale} slug={route.slug??''} invalid={route.invalid}/>
  return <IndexPage locale={route.locale}/>
}

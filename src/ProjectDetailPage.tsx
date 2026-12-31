import { ProjectMediaImage } from './lib/ProjectMedia'
import { useEffect, useMemo, useState } from 'react'
import { ArrowUpLeft } from 'lucide-react'
import { getProjectBySlug, ProjectRecord } from './lib/supabase'
import { isProjectReviewPreview } from './lib/project-public'
import './project-detail.css'
import './project-locales.css'
import {useProjectLocale,ProjectLanguageRail} from './lib/ProjectLocale'
import {setSeo} from './lib/seo'

const projectDirectory = [
  { slug: 'huqqa-lounge', name: 'Huqqa Lounge' }, { slug: 'clap-farmanieh', name: 'Clap Farmanieh' },
  { slug: 'azulik', name: 'Azulik' }, { slug: 'interney', name: 'Interney' },
  { slug: 'mayfair-niyavaran', name: 'Mayfair Niyavaran' }, { slug: 'tissa', name: 'Tissa' },
  { slug: 'tomo', name: 'Tomo' }, { slug: 'neptune', name: 'Neptune' },
  { slug: 'violab', name: 'Violab' }, { slug: 'zouzou', name: 'Zouzou' },
  { slug: 'indochine', name: 'Indochine' }, { slug: 'munchi', name: 'Munchi' },
  { slug: 'puffy-patty', name: 'Puffy Patty' },
]

export default function ProjectDetailPage({slug}:{slug:string}) {
  const {locale,dir,home,tr,path}=useProjectLocale()
  const directoryProject = useMemo(() => isProjectReviewPreview ? projectDirectory.find(item => item.slug === slug) : undefined, [slug])
  const [project, setProject] = useState<ProjectRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    const controller=new AbortController()
    setSeo({locale,title:tr('پرونده پروژه')+' | KIKIZ',description:tr('پرونده‌ی همکاری کیکیز'),path:'/projects/'+encodeURIComponent(slug),indexable:false})
    getProjectBySlug(slug,controller.signal).then(record => {
      if(controller.signal.aborted)return
      setProject(record)
      setSeo({locale,title:locale==='fa'?(record?.seo_title||((record?.name||directoryProject?.name||tr('پرونده پروژه'))+' | KIKIZ — پرونده پروژه')):(record?.name||directoryProject?.name||tr('پرونده پروژه'))+' | KIKIZ',description:locale==='fa'?(record?.seo_description||record?.intro||tr('پرونده‌ی همکاری کیکیز')):tr('متن اصلی پرونده؛ ترجمه تأییدشده این زبان هنوز منتشر نشده است.'),path:'/projects/'+encodeURIComponent(slug),indexable:locale==='fa'&&!!record&&!isProjectReviewPreview})
    }).catch(()=>{if(!controller.signal.aborted)setLoadError(tr('در حال حاضر دریافت پرونده ممکن نیست.'))})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false)})
    return ()=>controller.abort()
  },[slug,directoryProject,locale])

  if(!loading&&!project&&!directoryProject)return <main className="project-detail-page project-localized" dir={dir} lang={locale} data-locale={locale}><header className="project-detail-header"><a href={path()}>KIKIZ <span> {tr("/ پروژه‌ها")}</span></a></header><ProjectLanguageRail slug={slug}/><section className="project-detail-empty project-detail-not-found"><span className="project-detail-index">PROJECT FILE / {loadError?'UNAVAILABLE':'404'}</span><h1>{loadError||tr('این پرونده پیدا نشد.')}</h1><a href={path()}>{tr("بازگشت به فهرست پروژه‌ها")} <ArrowUpLeft size={16}/></a></section></main>
  const hasContent = Boolean(project && (project.intro || project.challenge || project.approach || project.services.length || project.outcomes.length || project.hero_media_path || project.gallery.length || project.quote))
  return <main className="project-detail-page project-localized" dir={dir} lang={locale} data-locale={locale}>
    <header className="project-detail-header"><a href={home} className="project-detail-brand" dir="ltr">KIKIZ<span> / WORK ARCHIVE</span></a><a href={path()} className="project-detail-back">{tr("بازگشت به پروژه‌ها")} <ArrowUpLeft size={15}/></a></header>
    <ProjectLanguageRail slug={slug}/>
    <section className="project-detail-hero">
      <div className="project-detail-overline"><span dir="ltr">PROJECT FILE / {directoryProject?String(projectDirectory.indexOf(directoryProject)+1).padStart(3,'0'):'PUBLISHED'}</span><span>{project?'CASE STUDY / PUBLISHED CONTENT':'CASE STUDY / REVIEW'}</span></div>
      <div className="project-detail-title-wrap"><p>{tr("پرونده‌ی پروژه")}</p><h1 dir="auto">{project?.name || directoryProject?.name || tr('پرونده پروژه')}<span>.</span></h1><span className="project-detail-rule" aria-hidden="true"/></div>
      {project&&locale!=='fa'&&<p className="project-original-disclosure" role="note">{tr("متن اصلی پرونده؛ ترجمه تأییدشده این زبان هنوز منتشر نشده است.")}</p>}
      {loading ? <div className="project-detail-empty"><div className="project-detail-empty-copy"><h2>{tr("در حال دریافت")}<br/><em>{tr("پرونده‌ی پروژه…")}</em></h2></div></div> :
      !hasContent ? <div className="project-detail-empty">
        <div className="project-detail-empty-mark" aria-hidden="true"><svg viewBox="0 0 240 180" fill="none"><path d="M37 24 C72 17 111 25 145 21 C174 18 201 27 205 44 L201 143 C166 155 79 151 38 139Z"/><path d="M55 48 C93 40 147 47 186 43 M54 67 C88 62 142 68 185 63 M55 87 C91 82 141 88 184 83"/><path d="M55 119 C83 110 103 116 122 121 C143 127 164 119 185 111"/></svg><span>CONTENT WILL BE PUBLISHED<br/>THROUGH THE KIKIZ DASHBOARD</span></div>
        <div className="project-detail-empty-copy"><span className="project-detail-empty-kicker">A SPACE FOR THE REAL STORY</span><h2>{tr("این پرونده هنوز")}<br/><em>{tr("روایت نشده است.")}</em></h2><p>{loadError || tr('ساختار صفحه آماده است. اطلاعات و تصاویر پس از ثبت و انتشار توسط تیم کیکیز در همین قالب نمایش داده می‌شوند.')}</p><span className="project-detail-status"><i/> {tr("محتوایی برای انتشار ثبت نشده")}</span></div>
      </div> : <div className="project-detail-content">
        {project?.hero_media_path && <figure className="project-detail-cover"><ProjectMediaImage path={project.hero_media_path} alt={project.name} loading="eager" locale={locale}/></figure>}
        {project?.intro && <section className="project-detail-story"><h2>{tr("پروژه در یک نگاه")}</h2><p dir="auto" lang="und">{project.intro}</p></section>}
        {project?.challenge && <section className="project-detail-story"><h2>{tr("مسئله و زمینه")}</h2><p dir="auto" lang="und">{project.challenge}</p></section>}
        {project?.approach && <section className="project-detail-story"><h2>{tr("رویکرد کیکیز")}</h2><p dir="auto" lang="und">{project.approach}</p></section>}
        {project && project.services.length > 0 && <section className="project-detail-services"><h2>{tr("حوزه‌های همکاری")}</h2><ul>{project.services.map(item=><li key={item} dir="auto" lang="und">{item}</li>)}</ul></section>}
        {project && project.outcomes.length > 0 && <section className="project-detail-outcomes"><h2>{tr("نتایج و دستاوردها")}</h2><ul>{project.outcomes.map(item=><li key={item} dir="auto" lang="und">{item}</li>)}</ul></section>}
        {project && project.gallery.length > 0 && <section className="project-detail-gallery"><h2>{tr("تصاویر پروژه")}</h2><div>{project.gallery.map(item=><figure key={item.path}><ProjectMediaImage path={item.path} alt={item.alt || project.name} locale={locale}/>{item.caption&&<figcaption dir="auto" lang="und">{item.caption}</figcaption>}</figure>)}</div></section>}
        {project?.quote && <blockquote className="project-detail-quote"><p dir="auto" lang="und">{project.quote.text}</p><cite>{project.quote.attribution}{project.quote.role?' — '+project.quote.role:''}</cite></blockquote>}
      </div>}
      <div className="project-detail-bottomline"><span>NO PLACEHOLDERS. NO ASSUMPTIONS.</span><span>CONTENT CONTROLLED BY KIKIZ</span></div>
    </section>
    <footer className="project-detail-footer"><a href={path()}>{tr("همه‌ی پروژه‌ها")} <ArrowUpLeft size={15}/></a><span dir="ltr">WE CARE ABOUT YOUR BUSINESS.</span><a href={home+'#contact'}>{tr("شروع گفتگو")} <ArrowUpLeft size={15}/></a></footer>
  </main>
}

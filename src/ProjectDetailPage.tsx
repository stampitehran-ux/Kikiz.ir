import { useEffect, useMemo } from 'react'
import { ArrowUpLeft } from 'lucide-react'
import './project-detail.css'

type ProjectCaseStudy = {\n  eyebrow?: string\n  intro?: string\n  challenge?: string\n  approach?: string\n  services?: string[]\n  outcomes?: string[]\n  heroImage?: { src: string; alt: string }\n  gallery?: { src: string; alt: string; caption?: string }[]\n  quote?: { text: string; attribution: string; role?: string }\n}\n\nconst projectDirectory = [
  { slug: 'huqqa-lounge', name: 'Huqqa Lounge' },
  { slug: 'clap-farmanieh', name: 'Clap Farmanieh' },
  { slug: 'azulik', name: 'Azulik' },
  { slug: 'interney', name: 'Interney' },
  { slug: 'mayfair-niyavaran', name: 'Mayfair Niyavaran' },
  { slug: 'tissa', name: 'Tissa' },
  { slug: 'tomo', name: 'Tomo' },
  { slug: 'neptune', name: 'Neptune' },
  { slug: 'violab', name: 'Violab' },
  { slug: 'zouzou', name: 'Zouzou' },
  { slug: 'indochine', name: 'Indochine' },
  { slug: 'munchi', name: 'Munchi' },
  { slug: 'puffy-patty', name: 'Puffy Patty' },
]

export default function ProjectDetailPage() {
  const slug = window.location.pathname.replace(/\\/+$/, '').split('/').pop() || ''
  const project = useMemo(() => projectDirectory.find(item => item.slug === slug), [slug])\n  // Deliberately empty until the dashboard-backed CMS is connected.\n  const caseStudy: ProjectCaseStudy = {}\n  const hasCaseStudyContent = Boolean(caseStudy.eyebrow || caseStudy.intro || caseStudy.challenge || caseStudy.approach || caseStudy.services?.length || caseStudy.outcomes?.length || caseStudy.heroImage || caseStudy.gallery?.length || caseStudy.quote)

  useEffect(() => {
    document.documentElement.lang = 'fa'
    document.documentElement.dir = 'rtl'
    document.title = project ? `${project.name} | KIKIZ — پرونده پروژه` : 'پرونده پروژه پیدا نشد | KIKIZ'
    document.querySelector('meta[name="description"]')?.setAttribute('content',
      project ? `پرونده پروژه ${project.name} در آرشیو KIKIZ.` : 'پرونده پروژه در آرشیو KIKIZ پیدا نشد.')
  }, [project])

  if (!project) {
    return <main className="project-detail-page" dir="rtl">
      <header className="project-detail-header"><a href="/projects">KIKIZ <span> / پروژه‌ها</span></a></header>
      <section className="project-detail-empty project-detail-not-found">
        <span className="project-detail-index">PROJECT FILE / 404</span>
        <h1>این پرونده پیدا نشد.</h1>
        <a href="/projects">بازگشت به فهرست پروژه‌ها <ArrowUpLeft size={16} /></a>
      </section>
    </main>
  }

  return <main className="project-detail-page" dir="rtl">
    <header className="project-detail-header">
      <a href="/" className="project-detail-brand" dir="ltr">KIKIZ<span> / WORK ARCHIVE</span></a>
      <a href="/projects" className="project-detail-back">بازگشت به پروژه‌ها <ArrowUpLeft size={15} /></a>
    </header>

    <section className="project-detail-hero">
      <div className="project-detail-overline"><span>PROJECT FILE / {String(projectDirectory.indexOf(project) + 1).padStart(3, '0')}</span><span>CASE STUDY TEMPLATE</span></div>
      <div className="project-detail-title-wrap">
        <p>پرونده‌ی پروژه</p>
        <h1 dir="ltr">{project.name}<span>.</span></h1>
        <span className="project-detail-rule" aria-hidden="true" />
      </div>
      {!hasCaseStudyContent ? <div className="project-detail-empty">
        <div className="project-detail-empty-mark" aria-hidden="true">
          <svg viewBox="0 0 240 180" fill="none">
            <path d="M37 24 C72 17 111 25 145 21 C174 18 201 27 205 44 L201 143 C166 155 79 151 38 139Z" />
            <path d="M55 48 C93 40 147 47 186 43 M54 67 C88 62 142 68 185 63 M55 87 C91 82 141 88 184 83" />
            <path d="M55 119 C83 110 103 116 122 121 C143 127 164 119 185 111" />
            <path d="M18 91 C25 84 32 84 41 90 M198 90 C211 82 220 84 228 91" />
            <circle cx="120" cy="121" r="4" />
          </svg>
          <span>CONTENT WILL BE ADDED<br />THROUGH THE KIKIZ DASHBOARD</span>
        </div>
        <div className="project-detail-empty-copy">
          <span className="project-detail-empty-kicker">A SPACE FOR THE REAL STORY</span>
          <h2>این پرونده هنوز<br /><em>روایت نشده است.</em></h2>
          <p>ساختار صفحه آماده است. اطلاعات، تصاویر و جزئیات این پروژه پس از ورود و تأیید از طریق داشبورد، در همین قالب نمایش داده می‌شوند.</p>
          <span className="project-detail-status"><i /> محتوایی برای انتشار ثبت نشده</span>
        </div>
      </div> : <div className="project-detail-content">
        {caseStudy.heroImage && <figure className="project-detail-cover"><img src={caseStudy.heroImage.src} alt={caseStudy.heroImage.alt} /></figure>}
        {caseStudy.eyebrow && <p className="project-detail-content-eyebrow">{caseStudy.eyebrow}</p>}
        {caseStudy.intro && <section className="project-detail-story"><h2>پروژه در یک نگاه</h2><p>{caseStudy.intro}</p></section>}
        {caseStudy.challenge && <section className="project-detail-story"><h2>مسئله و زمینه</h2><p>{caseStudy.challenge}</p></section>}
        {caseStudy.approach && <section className="project-detail-story"><h2>رویکرد کیکیز</h2><p>{caseStudy.approach}</p></section>}
        {caseStudy.services?.length ? <section className="project-detail-services"><h2>حوزه‌های همکاری</h2><ul>{caseStudy.services.map(item => <li key={item}>{item}</li>)}</ul></section> : null}
        {caseStudy.outcomes?.length ? <section className="project-detail-outcomes"><h2>نتایج و دستاوردها</h2><ul>{caseStudy.outcomes.map(item => <li key={item}>{item}</li>)}</ul></section> : null}
        {caseStudy.gallery?.length ? <section className="project-detail-gallery"><h2>تصاویر پروژه</h2><div>{caseStudy.gallery.map((item, index) => <figure key={item.src}><img src={item.src} alt={item.alt} />{item.caption && <figcaption>{item.caption}</figcaption>}</figure>)}</div></section> : null}
        {caseStudy.quote && <blockquote className="project-detail-quote"><p>{caseStudy.quote.text}</p><cite>{caseStudy.quote.attribution}{caseStudy.quote.role ? ` — ${caseStudy.quote.role}` : ''}</cite></blockquote>}
      </div>}
      <div className="project-detail-bottomline"><span>NO PLACEHOLDERS. NO ASSUMPTIONS.</span><span>CONTENT CONTROLLED BY KIKIZ</span></div>
    </section>

    <footer className="project-detail-footer">
      <a href="/projects">همه‌ی پروژه‌ها <ArrowUpLeft size={15} /></a>
      <span dir="ltr">WE CARE ABOUT YOUR BUSINESS.</span>
      <a href="/#contact">شروع گفتگو <ArrowUpLeft size={15} /></a>
    </footer>
  </main>
}

import { motion, useScroll, useTransform } from 'framer-motion'
import { ArrowDown, ArrowUpLeft } from 'lucide-react'
import { useRef } from 'react'
import { projects, services } from './data/content'
import { FadeIn } from './components/FadeIn'
import { ContactButton } from './components/ContactButton'
import { Cursor } from './components/Cursor'
import { AnimatedText } from './components/AnimatedText'
import { Marquee } from './components/Marquee'
import './styles.css'

export default function App() {
  const { scrollYProgress } = useScroll()
  const progress = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])
  return <div className="min-h-screen overflow-x-clip bg-ink text-white">
    <Cursor />
    <motion.div className="fixed left-0 top-0 z-[80] h-[2px] bg-kikiz" style={{ width: progress }} />
    <Hero /><Marquee /><About /><Services /><Projects /><Contact />
  </div>
}
function Hero() {
  return <section className="relative flex min-h-screen flex-col overflow-hidden px-5 sm:px-8 md:px-10">
    <nav className="relative z-30 flex items-center justify-between pt-6 sm:pt-8">
      <a href="#" className="flex items-center gap-3"><img src="/assets/brand/kikiz-logo-blue.png" className="h-9 w-auto" alt="Kikiz"/><span className="hidden text-xs font-bold uppercase tracking-[0.25em] text-fog/60 sm:block">Food Brand Architects</span></a>
      <div className="hidden items-center gap-10 text-xs font-semibold uppercase tracking-[0.22em] text-fog/80 md:flex"><a href="#about">About</a><a href="#services">Services</a><a href="#projects">Projects</a><a href="#contact">Contact</a></div>
      <a href="#contact" className="text-xs uppercase tracking-widest md:hidden">Let's talk ↗</a>
    </nav>
    <div className="relative z-20 flex flex-1 flex-col justify-between pb-7 pt-8 sm:pt-10">
      <div><motion.p initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:.1,duration:.7}} className="mb-5 text-[10px] font-bold uppercase tracking-[0.3em] text-kikiz sm:text-xs">Tehran / Iran · Since 2014</motion.p>
        <motion.h1 initial={{opacity:0,y:70}} animate={{opacity:1,y:0}} transition={{delay:.15,duration:.9}} className="hero-heading select-none text-[19vw] font-black uppercase leading-[.78] tracking-[-.06em] sm:text-[17vw] md:text-[16vw] lg:text-[15.5vw]">WE BUILD</motion.h1>
        <motion.h1 initial={{opacity:0,y:70}} animate={{opacity:1,y:0}} transition={{delay:.23,duration:.9}} className="hero-heading -mt-1 select-none text-[19vw] font-black uppercase leading-[.78] tracking-[-.06em] sm:text-[17vw] md:text-[16vw] lg:text-[15.5vw]">FOOD BRANDS</motion.h1>
      </div>
      <div className="relative z-30 flex items-end justify-between gap-6"><motion.p initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:.35}} className="max-w-[360px] text-sm font-light leading-7 text-fog/80 sm:text-base">از ایده تا افتتاح، از برند تا رشد. کیکیز کنار کسب‌وکارهای غذایی می‌ایستد تا ماندگار و قابل رشد شوند.</motion.p><ContactButton/></div>
    </div>
    <div className="pointer-events-none absolute left-1/2 top-[49%] z-10 hidden -translate-x-1/2 -translate-y-1/2 md:block"><div className="relative grid size-[300px] place-items-center rounded-full border border-white/10 sm:size-[390px] lg:size-[470px]"><div className="absolute inset-[13%] rounded-full border border-kikiz/30"/><div className="absolute inset-[28%] rounded-full border border-white/10"/><div className="absolute -right-2 top-1/2 size-4 -translate-y-1/2 rounded-full bg-kikiz"/><img src="/assets/brand/kikiz-logo-blue.png" alt="" className="relative h-28 w-auto opacity-90"/></div></div>
    <div className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 md:block"><motion.div animate={{y:[0,8,0]}} transition={{repeat:Infinity,duration:1.6}} className="text-white/30"><ArrowDown size={18}/></motion.div></div>
  </section>
}
function About() {
 return <section id="about" className="relative flex min-h-screen items-center px-5 py-24 sm:px-8 md:px-10 md:py-32"><div className="absolute left-[4%] top-[12%] hidden text-[10px] font-bold uppercase tracking-[.25em] text-white/25 md:block">01 / ABOUT KIKIZ</div><div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-12 text-center"><FadeIn><h2 className="hero-heading text-[18vw] font-black uppercase leading-[.78] tracking-[-.06em] sm:text-[14vw] md:text-[12vw]">ABOUT US</h2></FadeIn><AnimatedText text="کیکیـز از سال ۲۰۱۴ روی طراحی، ساخت و رشد برندهای غذایی کار می‌کند؛ از کانسپت و هویت برند تا منو، عملیات، مارکتینگ و تجربه مشتری. هدف ما ساخت کسب‌وکارهایی است که هم زیبا باشند، هم قابل اجرا و هم قابل رشد."/><FadeIn delay={.2}><ContactButton/></FadeIn></div><div className="pointer-events-none absolute bottom-[8%] right-[4%] hidden text-right text-[10px] font-bold uppercase tracking-[.25em] text-white/25 md:block">FOOD / BRAND / GROWTH</div></section>
}
function Services() {
 return <section id="services" className="rounded-t-[40px] bg-white px-5 py-20 text-ink sm:rounded-t-[55px] sm:px-8 sm:py-28 md:rounded-t-[70px] md:px-10 md:py-36"><div className="mx-auto max-w-6xl"><FadeIn><div className="mb-16 flex items-end justify-between border-b border-black/10 pb-5"><span className="text-[10px] font-bold uppercase tracking-[.25em] opacity-40">02 / CAPABILITIES</span><span className="hidden text-[10px] font-bold uppercase tracking-[.25em] opacity-40 sm:block">DESIGN → BUILD → GROW</span></div></FadeIn><FadeIn><h2 className="mb-16 text-[20vw] font-black uppercase leading-[.78] tracking-[-.07em] sm:text-[15vw] md:mb-24 md:text-[12vw]">SERVICES</h2></FadeIn><div className="mx-auto max-w-5xl">{services.map(([num,title,desc],i)=><FadeIn key={num} delay={i*.08}><div className="group grid grid-cols-[52px_1fr_auto] items-start gap-4 border-t border-black/15 py-8 sm:grid-cols-[120px_1fr_auto] sm:gap-8 sm:py-11 md:grid-cols-[170px_1fr_auto]"><div className="text-[48px] font-black leading-none tracking-[-.06em] sm:text-[90px] md:text-[120px]">{num}</div><div><h3 className="mb-3 text-xl font-semibold uppercase tracking-tight sm:text-2xl md:text-3xl">{title}</h3><p className="max-w-2xl text-sm leading-7 opacity-55 sm:text-base md:text-lg">{desc}</p></div><div className="mt-1 grid size-9 place-items-center rounded-full border border-black/15 transition group-hover:bg-kikiz group-hover:text-white"><ArrowUpLeft size={15}/></div></div></FadeIn>)}</div></div></section>
}
function Projects() {
 return <section id="projects" className="-mt-8 rounded-t-[40px] bg-ink px-5 pb-24 pt-20 sm:-mt-12 sm:rounded-t-[55px] sm:px-8 sm:pt-28 md:-mt-16 md:rounded-t-[70px] md:px-10 md:pt-36"><div className="mx-auto max-w-6xl"><FadeIn><div className="mb-16 flex items-end justify-between border-b border-white/10 pb-5"><span className="text-[10px] font-bold uppercase tracking-[.25em] text-white/35">03 / SELECTED WORK</span><span className="hidden text-[10px] font-bold uppercase tracking-[.25em] text-white/35 sm:block">CASE STUDIES</span></div></FadeIn><FadeIn><h2 className="mb-16 text-[20vw] font-black uppercase leading-[.78] tracking-[-.07em] sm:text-[15vw] md:mb-24 md:text-[12vw]">PROJECTS</h2></FadeIn><div className="space-y-5">{projects.map((p,i)=><ProjectCard key={p.id} project={p} index={i}/>)}</div></div></section>
}
function ProjectCard({project,index}:{project:typeof projects[number];index:number}) {
 const ref=useRef<HTMLDivElement>(null),{scrollYProgress}=useScroll({target:ref,offset:['start end','end start']})
 const scale=useTransform(scrollYProgress,[0,1],[1,.94-index*.015])
 return <div ref={ref} className="h-[82vh] min-h-[620px]"><motion.article style={{scale}} className="sticky top-20 flex h-[78vh] min-h-[580px] flex-col overflow-hidden rounded-[34px] border border-white/15 bg-[#101010] p-4 sm:rounded-[46px] sm:p-6 md:top-24 md:rounded-[58px] md:p-8"><div className="flex items-start justify-between gap-4 pb-5 sm:pb-7"><div><p className="mb-2 text-[10px] uppercase tracking-[.25em] text-white/40">{project.type}</p><h3 className="text-3xl font-bold sm:text-5xl">{project.name}</h3><p className="mt-2 text-xs text-white/45">{project.meta}</p></div><span className="text-xs text-white/35">0{index+1} / 0{projects.length}</span></div><div className="relative flex-1 overflow-hidden rounded-[24px] bg-[#20242a]"><img src={project.image} alt="" loading="lazy" className="h-full w-full object-cover opacity-65"/><div className="absolute inset-0 grid place-items-center"><span className="text-5xl font-black uppercase tracking-tight text-white/80 sm:text-8xl">{project.name}</span></div></div></motion.article></div>
}
function Contact() {
 return <section id="contact" className="bg-white px-5 py-28 text-ink sm:px-8 md:px-10 md:py-40"><div className="mx-auto max-w-6xl"><p className="mb-8 text-xs font-bold uppercase tracking-[.25em] opacity-40">04 / NEXT CHAPTER</p><h2 className="mb-12 text-[17vw] font-black uppercase leading-[.82] tracking-[-.07em] sm:text-[13vw] md:text-[11vw]">LET'S BUILD<br/>SOMETHING.</h2><div className="flex flex-col items-start justify-between gap-10 border-t border-black/15 pt-8 sm:flex-row sm:items-end"><p className="max-w-md text-lg leading-8 opacity-65">یک ایده، یک چالش یا یک کسب‌وکار در حال رشد دارید؟ بیایید درباره قدم بعدی صحبت کنیم.</p><a href="mailto:hello@kikiz.ir" className="inline-flex items-center gap-4 rounded-full bg-kikiz px-7 py-4 text-sm font-bold text-white">Start a conversation <ArrowUpLeft size={18}/></a></div><footer className="mt-24 flex flex-col justify-between gap-4 border-t border-black/10 pt-6 text-xs opacity-50 sm:flex-row"><span>KIKIZ — FOOD BRAND ARCHITECTS</span><span>© KIKIZ · ARDALAN AZIMIAN / ERFAN MOMENZADEH</span></footer></div></section>
}

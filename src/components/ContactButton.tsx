import { ArrowUpLeft } from 'lucide-react'
import { Magnet } from './Magnet'
export function ContactButton({ dark = false }: { dark?: boolean }) {
  return <Magnet strength={4}><a href="#contact" className={`group inline-flex items-center gap-4 rounded-full px-6 py-3.5 text-xs font-bold uppercase tracking-[0.18em] transition-transform duration-300 sm:px-8 sm:py-4 sm:text-sm ${dark ? 'bg-ink text-white' : 'bg-white text-ink'}`}>
    Start a project <span className="grid size-8 place-items-center rounded-full bg-kikiz text-white transition-transform duration-300 group-hover:-translate-x-1"><ArrowUpLeft size={15} /></span>
  </a></Magnet>
}

import { useRef } from 'react'
export function Magnet({ children, strength = 5 }: { children: React.ReactNode; strength?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  return <div ref={ref} className="will-change-transform" onMouseMove={(e) => {
    const el = ref.current; if (!el) return
    const r = el.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2)
    el.style.transform = `translate3d(${x / strength}px, ${y / strength}px, 0)`
  }} onMouseLeave={() => { if (ref.current) ref.current.style.transform = 'translate3d(0,0,0)' }} style={{ transition: 'transform .45s cubic-bezier(.2,.8,.2,1)' }}>{children}</div>
}

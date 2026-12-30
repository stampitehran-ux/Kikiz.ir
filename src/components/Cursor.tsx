import { useEffect, useState } from 'react'
import { motion, useMotionValue, useSpring } from 'framer-motion'
export function Cursor() {
  const [enabled, setEnabled] = useState(false)
  const x = useMotionValue(-100), y = useMotionValue(-100)
  const sx = useSpring(x, { stiffness: 500, damping: 35, mass: 0.35 })
  const sy = useSpring(y, { stiffness: 500, damping: 35, mass: 0.35 })
  useEffect(() => {
    const onMove = (e: MouseEvent) => { setEnabled(true); x.set(e.clientX); y.set(e.clientY) }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [x, y])
  if (!enabled) return null
  return <><motion.div className="pointer-events-none fixed z-[100] hidden size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white mix-blend-difference md:block" style={{ left: sx, top: sy }} /><motion.div className="pointer-events-none fixed z-[99] hidden size-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/40 mix-blend-difference md:block" style={{ left: sx, top: sy }} /></>
}

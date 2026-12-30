import { motion, useScroll, useTransform } from 'framer-motion'
import { useRef } from 'react'
export function AnimatedText({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.82', 'end 0.25'] })
  return <p ref={ref} className="relative mx-auto max-w-2xl text-center text-lg font-medium leading-[1.9] text-fog/90 sm:text-xl md:text-2xl">
    {text.split('').map((char, i) => <Char key={i} char={char} progress={scrollYProgress} start={i / text.length} end={Math.min(1, i / text.length + 0.12)} />)}
  </p>
}
function Char({ char, progress, start, end }: { char: string; progress: any; start: number; end: number }) {
  const opacity = useTransform(progress, [start, end], [0.18, 1])
  return <motion.span style={{ opacity }}>{char === ' ' ? '\u00A0' : char}</motion.span>
}

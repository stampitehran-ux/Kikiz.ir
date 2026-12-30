import { motion, useReducedMotion } from 'framer-motion'

const words = ['STRATEGY', 'IDENTITY', 'MENU ENGINEERING', 'OPERATIONS', 'MARKETING', 'GROWTH']

export function Marquee() {
  const reduceMotion = useReducedMotion()
  const items = [...words, ...words]
  return (
    <section aria-label="KIKIZ capabilities" className="overflow-hidden border-y border-white/10 bg-ink py-7 sm:py-9">
      <motion.div
        className="flex w-max items-center gap-8 sm:gap-12"
        animate={reduceMotion ? undefined : { x: ['0%', '-50%'] }}
        transition={reduceMotion ? undefined : { duration: 32, repeat: Infinity, ease: 'linear' }}
      >
        {items.map((word, i) => (
          <span key={i} className="flex items-center gap-8 whitespace-nowrap text-xs font-bold uppercase tracking-[.25em] text-fog/60 sm:gap-12 sm:text-sm">
            {word}<span aria-hidden="true" className="size-2 rounded-full bg-kikiz" />
          </span>
        ))}
      </motion.div>
    </section>
  )
}

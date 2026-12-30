import { motion } from 'framer-motion'
export function FadeIn({ children, delay = 0, y = 30, x = 0, className = '' }: { children: React.ReactNode; delay?: number; y?: number; x?: number; className?: string }) {
  return <motion.div className={className} initial={{ opacity: 0, y, x }} whileInView={{ opacity: 1, y: 0, x: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.8, delay, ease: [0.25, 0.1, 0.25, 1] }}>{children}</motion.div>
}

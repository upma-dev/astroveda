import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { LogoEmblem } from './Logo'
import { cn } from '@/shared/utils/cn'

/** Branded spinner: a gold ring turning around the emblem, with three orbiting dots. */
export function BrandLoader({ size = 64, label, className, tone = 'light' }) {
  return (
    <div role="status" aria-live="polite" className={cn('flex flex-col items-center gap-3', className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <motion.span aria-hidden animate={{ rotate: 360 }} transition={{ duration: 6, repeat: Infinity, ease: 'linear' }} className="absolute -inset-[14%] rounded-full" style={{ background: 'repeating-conic-gradient(rgba(245,158,11,.55) 0deg 9deg, transparent 9deg 30deg)', maskImage: 'radial-gradient(circle, transparent 52%, black 56%, transparent 72%)', WebkitMaskImage: 'radial-gradient(circle, transparent 52%, black 56%, transparent 72%)' }} />
        <motion.div animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} className="absolute inset-[8%] overflow-hidden rounded-full bg-white ring-2 ring-amber-300">
          <LogoEmblem size={size} className="!h-full !w-full !rounded-full !shadow-none !ring-0" />
        </motion.div>
      </div>
      {label !== null && (
        <p className={cn('flex items-center gap-1 text-xs font-semibold tracking-wide', tone === 'dark' ? 'text-white/70' : 'text-slate-500')}>
          {label || 'Loading'}
          {[0, 1, 2].map((i) => <motion.span key={i} animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}>.</motion.span>)}
        </p>
      )}
    </div>
  )
}

/** Fills the space it is given and shows the loader. Appears after a short delay so quick loads do not flash. */
export function PageLoader({ full = false, className, label, tone }) {
  const [show, setShow] = useState(false)
  useEffect(() => { const t = setTimeout(() => setShow(true), 150); return () => clearTimeout(t) }, [])
  return (
    <div className={cn('flex items-center justify-center', full ? 'h-screen' : 'min-h-[260px] py-10', className)}>
      {show && <BrandLoader label={label} tone={tone} />}
    </div>
  )
}

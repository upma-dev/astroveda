import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { LogoEmblem } from './Logo'

const KEY = 'as_splash_seen'
const SHOW_MS = 2400

/** Opening screen: shown once each time the app is opened (per browser tab), never inside the admin panel. */
export default function Splash() {
  const [show, setShow] = useState(() => {
    try { return !sessionStorage.getItem(KEY) && !window.location.pathname.startsWith('/admin') } catch { return false }
  })
  useEffect(() => {
    if (!show) return undefined
    const t = setTimeout(() => { try { sessionStorage.setItem(KEY, '1') } catch { /* private mode */ } setShow(false) }, SHOW_MS)
    return () => clearTimeout(t)
  }, [show])

  return (
    <AnimatePresence>
      {show && (
        <motion.div key="splash" role="presentation" initial={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.55, ease: 'easeInOut' }} className="fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-brand-950 via-brand-900 to-brand-800">
          <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle at 50% 38%, rgba(240,180,64,.22), transparent 45%)' }} />
          {[...Array(14)].map((_, i) => (
            <motion.span key={i} aria-hidden className="absolute h-1 w-1 rounded-full bg-amber-200" style={{ left: `${(i * 37 + 11) % 100}%`, top: `${(i * 53 + 7) % 100}%` }} animate={{ opacity: [0, 1, 0], scale: [0.6, 1.4, 0.6] }} transition={{ duration: 2.4, repeat: Infinity, delay: (i % 7) * 0.3 }} />
          ))}

          <div className="relative h-44 w-44">
            <motion.span aria-hidden initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1, rotate: 360 }} transition={{ opacity: { duration: 0.6 }, scale: { duration: 0.8 }, rotate: { duration: 16, repeat: Infinity, ease: 'linear' } }} className="absolute inset-0 rounded-full border border-dashed border-amber-300/60" />
            <motion.span aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1, rotate: -360 }} transition={{ opacity: { delay: 0.3, duration: 0.6 }, rotate: { duration: 24, repeat: Infinity, ease: 'linear' } }} className="absolute inset-[9%] rounded-full border border-amber-200/30" />
            <motion.div initial={{ opacity: 0, scale: 0.4, rotate: -90 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.15 }} className="absolute inset-[16%] overflow-hidden rounded-full shadow-[0_0_60px_rgba(240,180,64,.45)] ring-2 ring-amber-300/70">
              <LogoEmblem size={160} className="!h-full !w-full !rounded-full !shadow-none !ring-0" />
            </motion.div>
          </div>

          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.6 }} className="mt-7 text-center font-[Cormorant_Garamond] text-4xl font-bold leading-none text-cream">
            Astrology <span className="text-gold">Samadhan</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1, duration: 0.6 }} className="mt-2 text-[11px] font-medium uppercase tracking-[0.25em] text-cream/60">Consult • Explore • Find Your Solution</motion.p>

          <div className="mt-9 h-1 w-40 overflow-hidden rounded-full bg-white/10">
            <motion.div initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: SHOW_MS / 1000 - 0.2, ease: 'easeInOut' }} className="h-full rounded-full bg-gradient-to-r from-amber-300 to-amber-500" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

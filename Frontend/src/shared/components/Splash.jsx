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
        <motion.div key="splash" role="presentation" initial={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.55, ease: 'easeInOut' }} className="fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#fffdf6] via-[#fff3d6] to-[#ffdca8]">
          {/* petals drifting up */}
          {[...Array(12)].map((_, i) => (
            <motion.span key={i} aria-hidden className="absolute h-2.5 w-2 rounded-[60%_40%_60%_40%] bg-orange-300/70" style={{ left: `${(i * 37 + 9) % 96}%`, bottom: -12 }} animate={{ y: [0, -520 - (i % 4) * 90], x: [0, i % 2 ? 26 : -26], rotate: [0, 220], opacity: [0, 1, 0] }} transition={{ duration: 3.4 + (i % 3) * 0.6, repeat: Infinity, delay: (i % 6) * 0.35, ease: 'easeOut' }} />
          ))}

          <div className="relative h-56 w-56">
            {/* sun rays */}
            <motion.span aria-hidden initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1, rotate: 360 }} transition={{ opacity: { duration: 0.6 }, scale: { duration: 0.9 }, rotate: { duration: 30, repeat: Infinity, ease: 'linear' } }} className="absolute inset-0 rounded-full" style={{ background: 'repeating-conic-gradient(rgba(245,158,11,.38) 0deg 8deg, transparent 8deg 20deg)', maskImage: 'radial-gradient(circle, black 45%, transparent 70%)', WebkitMaskImage: 'radial-gradient(circle, black 45%, transparent 70%)' }} />
            <motion.div initial={{ opacity: 0, y: 40, scale: 0.7 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 110, damping: 14, delay: 0.15 }} className="absolute inset-[22%] overflow-hidden rounded-full bg-white shadow-[0_14px_34px_-10px_rgba(180,83,9,.45)] ring-4 ring-white">
              <LogoEmblem size={160} className="!h-full !w-full !rounded-full !shadow-none !ring-0" />
            </motion.div>
          </div>

          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.6 }} className="mt-6 text-center font-[Cormorant_Garamond] text-4xl font-bold leading-none text-[#4a2a0a]">
            Astro <span className="text-orange-600">Samadhan</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1, duration: 0.6 }} className="mt-2 text-[13px] font-semibold text-amber-800">Shubh aarambh ✨ Aapka din mangalmay ho</motion.p>

          <div className="mt-8 h-1.5 w-40 overflow-hidden rounded-full bg-amber-900/10">
            <motion.div initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: SHOW_MS / 1000 - 0.2, ease: 'easeInOut' }} className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

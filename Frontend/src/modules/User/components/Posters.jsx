import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import useAppConfig from '@/modules/auth/useAppConfig'

/** "Discover Your Life Path": the last two words get the gold accent. A "|" in the title forces the split. */
function Headline({ text }) {
  const [plain, accent] = text.includes('|') ? text.split('|').map((x) => x.trim()) : (() => {
    const w = text.trim().split(/\s+/)
    const n = w.length > 2 ? 2 : w.length > 1 ? 1 : 0
    return [w.slice(0, w.length - n).join(' '), w.slice(w.length - n).join(' ')]
  })()
  return (
    <h3 className="font-[Cormorant_Garamond] text-[26px] font-bold leading-[1.05] text-indigo-950 dark:text-cream">
      {plain}{plain && accent && <br />}
      <span className="text-[#8f1d1d] dark:bg-gradient-to-b dark:from-amber-200 dark:to-amber-400 dark:bg-clip-text dark:text-transparent">{accent}</span>
    </h3>
  )
}

/** Home hero slider. Everything (title, text, button, image, order, link) comes from Admin > Banners. */
export default function Posters({ banners = [] }) {
  const navigate = useNavigate()
  const [i, setI] = useState(0)
  const count = banners.length
  const { slider } = useAppConfig() // autoplay on/off and seconds per slide: Admin > Global > App customization > Slider

  useEffect(() => {
    if (count < 2 || slider?.autoplay === false) return undefined
    const t = setInterval(() => setI((n) => (n + 1) % count), (slider?.autoplaySeconds || 4.5) * 1000)
    return () => clearInterval(t)
  }, [count, i, slider?.autoplay, slider?.autoplaySeconds])

  if (!count) return null
  const b = banners[i % count]
  const go = () => { if (!b.link) return; /^https?:/.test(b.link) ? window.open(b.link, '_blank', 'noopener') : navigate(b.link) }

  return (
    <div className="px-4">
      <div className="relative h-[184px] overflow-hidden rounded-[22px] bg-gradient-to-br from-[#fffaf0] via-[#f5f2fb] to-[#d9e6f8] shadow-[0_12px_30px_-14px_rgba(60,70,130,.45)] ring-1 ring-amber-300/60 dark:from-brand-900 dark:via-brand-900 dark:to-brand-800 dark:shadow-[0_14px_34px_-12px_rgba(74,47,150,.65)] dark:ring-amber-400/50">
        <AnimatePresence mode="wait" initial={false}>
          <motion.article
            key={b._id}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.35 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.3}
            onDragEnd={(_, info) => { if (info.offset.x < -50) setI((n) => (n + 1) % count); else if (info.offset.x > 50) setI((n) => (n - 1 + count) % count) }}
            className="absolute inset-0 flex items-center p-5"
          >
            {b.imageUrl
              ? <img src={b.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
              : <span aria-hidden className="absolute -right-10 top-1/2 h-48 w-48 -translate-y-1/2 rounded-full border-[10px] border-amber-400/30 " />}
            {/* keeps the text readable on any uploaded photo */}
            <span className="absolute inset-0 bg-gradient-to-r from-[#fffaf0] via-[#fffaf0]/75 to-transparent dark:from-brand-950/85 dark:via-brand-950/35" />
            <div className="relative max-w-[62%]">
              <Headline text={b.title} />
              {b.subtitle && <p className="mt-1.5 line-clamp-3 text-[12px] leading-snug text-slate-600 dark:text-white/80">{b.subtitle}</p>}
              {b.cta && (
                <button onClick={go} className="mt-3 inline-flex items-center gap-1 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 px-4 py-2 text-[12px] font-semibold text-indigo-950 shadow-md shadow-amber-600/30">
                  {b.cta}<ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </motion.article>
        </AnimatePresence>
      </div>
      {count > 1 && (
        <div className="mt-2.5 flex justify-center gap-1.5">
          {banners.map((x, n) => (
            <button key={x._id} onClick={() => setI(n)} aria-label={`Banner ${n + 1}`} className={cn('h-1.5 rounded-full transition-all duration-300', n === i % count ? 'w-5 bg-amber-500' : 'w-1.5 bg-indigo-200 dark:bg-white/25')} />
          ))}
        </div>
      )}
    </div>
  )
}

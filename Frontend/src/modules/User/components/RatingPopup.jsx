import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Loader2, Send, Sparkles, Star, X } from 'lucide-react'
import { toast } from 'sonner'
import { apiError } from '@/services/api'
import { cn } from '@/shared/utils/cn'

// what each number of stars means, shown the moment it is tapped
const MOODS = [
  ['✨', 'Tap a star to rate', 'text-slate-400'],
  ['😞', 'We are sorry', 'text-rose-500'],
  ['😕', 'Could be better', 'text-orange-500'],
  ['🙂', 'It was okay', 'text-amber-500'],
  ['😄', 'Really good!', 'text-emerald-500'],
  ['🤩', 'Loved it!', 'text-emerald-500'],
]
const SPARKS = [[8, 14, 0], [86, 10, 0.4], [18, 62, 0.8], [78, 58, 1.2], [50, 6, 1.6]]

/**
 * A rating pop-up: a bright header with a face that changes with the stars, tags to tap, a few words, and a thank-you.
 * `onSubmit({ rating, comment, tags })` saves it (throw to show the error). `onClose(done)` is called when it is closed.
 */
export default function RatingPopup({ title, subtitle, avatar, tags = [], placeholder = 'Tell us more (optional)', submitLabel = 'Submit', thanks = 'Thank you!', thanksText = 'Your feedback helps us get better.', onSubmit, onClose }) {
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [picked, setPicked] = useState([])
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const shown = hover || rating
  const [emoji, words, tone] = MOODS[shown]

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose(false)
    window.addEventListener('keydown', onKey)
    const keep = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = keep }
  }, [onClose])
  useEffect(() => { if (!done) return undefined; const t = setTimeout(() => onClose(true), 2200); return () => clearTimeout(t) }, [done, onClose])

  const toggle = (t) => setPicked((l) => (l.includes(t) ? l.filter((x) => x !== t) : [...l, t]))
  const submit = async () => {
    setBusy(true)
    try { await onSubmit({ rating, comment: comment.trim(), tags: picked }); setDone(true) } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }

  // drawn on the page itself, so no moving or clipped parent can hide it
  return createPortal(
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[200] flex items-end justify-center bg-indigo-950/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose(done)}>
      <motion.div role="dialog" aria-modal="true" aria-label={title} initial={{ y: 80, opacity: 0, scale: 0.96 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 28 }} className="relative w-full max-w-md overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:rounded-[28px]">
        <button onClick={() => onClose(done)} aria-label="Close" className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur hover:bg-white/30"><X className="h-4 w-4" /></button>

        {/* header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-800 to-violet-700 px-6 pb-14 pt-7 text-center text-white">
          <span className="pointer-events-none absolute -left-10 -top-10 h-36 w-36 rounded-full bg-amber-300/20 blur-2xl" />
          <span className="pointer-events-none absolute -bottom-12 -right-8 h-40 w-40 rounded-full bg-fuchsia-400/20 blur-2xl" />
          {SPARKS.map(([x, y, d], i) => (
            <motion.span key={i} className="pointer-events-none absolute text-amber-300" style={{ left: `${x}%`, top: `${y}%` }} animate={{ opacity: [0.2, 1, 0.2], scale: [0.7, 1.15, 0.7] }} transition={{ duration: 2.6, repeat: Infinity, delay: d }}><Sparkles className="h-3.5 w-3.5" /></motion.span>
          ))}
          {avatar && <div className="relative mx-auto mb-2 h-14 w-14 overflow-hidden rounded-full ring-2 ring-amber-300/80">{avatar}</div>}
          <h2 className="relative font-[Cormorant_Garamond] text-[26px] font-bold leading-tight">{title}</h2>
          {subtitle && <p className="relative mx-auto mt-1 max-w-[17rem] text-[12.5px] text-indigo-100">{subtitle}</p>}
        </div>

        {/* the face sits half over the header */}
        <div className="relative -mt-10 flex justify-center" aria-hidden>
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-[0_10px_30px_-10px_rgba(30,27,75,.6)] ring-4 ring-amber-200">
            <AnimatePresence mode="wait">
              <motion.span key={shown} initial={{ scale: 0.2, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} exit={{ scale: 0.2, opacity: 0 }} transition={{ type: 'spring', stiffness: 520, damping: 17 }} className="text-[42px] leading-none">{emoji}</motion.span>
            </AnimatePresence>
          </span>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {done ? (
            <motion.div key="done" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="px-6 pb-9 pt-4 text-center">
              <motion.div initial={{ scale: 0 }} animate={{ scale: [0, 1.25, 1] }} transition={{ duration: 0.5 }} className="mx-auto flex justify-center gap-1">
                {Array.from({ length: rating }, (_, i) => <Star key={i} className="h-7 w-7 fill-amber-400 text-amber-400" />)}
              </motion.div>
              <p className="mt-3 font-[Cormorant_Garamond] text-[26px] font-bold text-indigo-950">{thanks}</p>
              <p className="mt-1 text-[13px] text-slate-500">{thanksText}</p>
            </motion.div>
          ) : (
            <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="px-5 pb-5 pt-2">
              <p aria-live="polite" className={cn('text-center text-[15px] font-bold', tone)}>{words}</p>
              <div className="mt-2 flex justify-center gap-1.5" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <motion.button key={n} type="button" whileTap={{ scale: 1.35 }} whileHover={{ scale: 1.15 }} onMouseEnter={() => setHover(n)} onClick={() => setRating(n)} aria-label={`${n} star${n > 1 ? 's' : ''}`} aria-pressed={rating === n} className="p-0.5">
                    <Star className={cn('h-10 w-10 transition-colors duration-150', n <= shown ? 'fill-amber-400 text-amber-400 drop-shadow-[0_2px_6px_rgba(251,191,36,.6)]' : 'text-slate-200')} />
                  </motion.button>
                ))}
              </div>

              {tags.length > 0 && rating > 0 && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-4 flex flex-wrap justify-center gap-1.5">
                  {tags.map((t) => (
                    <button key={t} type="button" aria-pressed={picked.includes(t)} onClick={() => toggle(t)} className={cn('rounded-full px-3 py-1.5 text-[12px] font-semibold ring-1 transition', picked.includes(t) ? 'bg-amber-400 text-indigo-950 ring-amber-400' : 'bg-white text-slate-600 ring-slate-200 hover:ring-amber-300')}>{t}</button>
                  ))}
                </motion.div>
              )}

              <div className="relative mt-4">
                <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} maxLength={500} placeholder={placeholder} className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-300/60" />
                <span className="pointer-events-none absolute bottom-2 right-3 text-[10px] text-slate-400">{comment.length}/500</span>
              </div>

              <motion.button whileTap={{ scale: 0.97 }} disabled={!rating || busy} onClick={submit} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 py-3.5 text-[15px] font-bold text-indigo-950 shadow-[0_10px_24px_-10px_rgba(217,119,6,.9)] disabled:opacity-50 disabled:shadow-none">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{busy ? 'Sending…' : submitLabel}
              </motion.button>
              <button onClick={() => onClose(false)} className="mt-1 w-full py-2.5 text-[13px] font-medium text-slate-500 hover:text-slate-700">Maybe later</button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>,
    document.body,
  )
}

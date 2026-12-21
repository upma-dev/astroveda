import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { appAPI } from '@/services/api'
import RatingPopup from '@user/components/RatingPopup'
import { Star } from 'lucide-react'
import { LogoEmblem } from '@/shared/components/Logo'

const RATED = 'as_app_rated'
const SKIPPED = 'as_app_rate_skip'
const WEEK = 7 * 86_400_000
const TAGS = ['Accurate', 'Easy to use', 'Beautiful design', 'Fast', 'Helpful astrologers', 'Good value']

/** Ask the user to rate the app a moment from now, unless they already rated it or said "maybe later" in the last week. */
export const askAppRating = (source = 'kundli', delay = 1800) => window.dispatchEvent(new CustomEvent('app-rate', { detail: { source, delay, ask: true } }))
/** Open the rating pop-up now, from a button (the person chose to rate). */
export const openAppRating = (source = 'menu') => window.dispatchEvent(new CustomEvent('app-rate', { detail: { source, delay: 0, ask: false } }))

/** A small "Rate this app" button for the end of a service screen. */
export function RateAppButton({ source = 'service', className = '' }) {
  return (
    <button onClick={() => openAppRating(source)} className={`flex w-full items-center justify-center gap-2 rounded-xl bg-amber-50 py-2.5 text-[13px] font-semibold text-amber-800 ring-1 ring-amber-300 ${className}`}><Star className="h-4 w-4 fill-amber-400 text-amber-400" />Rate this app</button>
  )
}

/** Lives once in the user layout, so the pop-up is never inside a page that moves or clips it. */
export default function AppRatingHost() {
  const [source, setSource] = useState('')
  const [open, setOpen] = useState(false)
  const timer = useRef(null)

  useEffect(() => {
    const on = async (e) => {
      const { source: from, delay, ask } = e.detail || {}
      if (ask) {
        // after any service, but only once per visit so it never nags
        if (sessionStorage.getItem('as_app_rate_shown') || localStorage.getItem(RATED) || Date.now() - Number(localStorage.getItem(SKIPPED) || 0) < WEEK) return
        try { if (await appAPI.get('/user/app-feedback')) { localStorage.setItem(RATED, '1'); return } } catch { /* ask anyway */ }
      }
      setSource(from || 'kundli')
      clearTimeout(timer.current)
      timer.current = setTimeout(() => { if (ask) sessionStorage.setItem('as_app_rate_shown', '1'); setOpen(true) }, delay || 0)
    }
    window.addEventListener('app-rate', on)
    return () => { window.removeEventListener('app-rate', on); clearTimeout(timer.current) }
  }, [])

  const close = useCallback((done) => { setOpen(false); if (!done) localStorage.setItem(SKIPPED, String(Date.now())) }, [])
  return (
    <AnimatePresence>
      {open && (
        <RatingPopup
          title="Enjoying Astrology Samadhan?"
          subtitle="Tell us how we did. It takes ten seconds."
          avatar={<LogoEmblem size={56} className="!rounded-none !shadow-none !ring-0" />}
          tags={TAGS}
          placeholder="What did you like, or what can we do better?"
          submitLabel="Send my rating"
          thanks="Thank you!"
          thanksText="Your rating helps thousands of people find us."
          onSubmit={async ({ rating, comment, tags }) => { await appAPI.post('/user/app-feedback', { rating, comment, tags, source }); localStorage.setItem(RATED, '1') }}
          onClose={close}
        />
      )}
    </AnimatePresence>
  )
}

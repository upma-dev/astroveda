import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { appAPI } from '@/services/api'
import RatingPopup from '@user/components/RatingPopup'
import { LogoEmblem } from '@/shared/components/Logo'

const RATED = 'as_app_rated'
const SKIPPED = 'as_app_rate_skip'
const WEEK = 7 * 86_400_000
const TAGS = ['Accurate', 'Easy to use', 'Beautiful design', 'Fast', 'Helpful astrologers', 'Good value']

/**
 * The pop-up that asks the user to rate the app. `ask()` shows it a moment later, unless this person has already rated it
 * or said "maybe later" in the last week. Returns [ask, popup]: render `popup` once in the screen.
 */
export function useAppRating(source = 'kundli') {
  const [open, setOpen] = useState(false)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const ask = useCallback(async (delay = 1800) => {
    if (localStorage.getItem(RATED) || Date.now() - Number(localStorage.getItem(SKIPPED) || 0) < WEEK) return
    try { if (await appAPI.get('/user/app-feedback')) { localStorage.setItem(RATED, '1'); return } } catch { /* ask anyway */ }
    timer.current = setTimeout(() => setOpen(true), delay)
  }, [])

  const close = useCallback((done) => { setOpen(false); if (!done) localStorage.setItem(SKIPPED, String(Date.now())) }, [])
  const popup = (
    <AnimatePresence>
      {open && (
        <RatingPopup
          title="Enjoying Astrology Samadhan?"
          subtitle="Your Kundli is ready. Tell us how we did, it takes ten seconds."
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
  return [ask, popup]
}

import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link } from 'react-router-dom'
import { ChevronDown, Crown, Play } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import PlanViewer, { opensViewer, planVideo, usePlanViewer } from '@user/components/PlanViewer'
import ReportParts, { useDailyReport } from '@user/components/ReportParts'
import SignName from '@user/components/SignName'

/**
 * Open / closed state of a card that closes by itself once it is scrolled out of view. Only when all of it has gone:
 * the card is taller than the screen, so closing on the first scroll would make it impossible to read.
 */
function useCloseWhenPassed() {
  const ref = useRef(null)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const card = ref.current
    if (!open || !card) return
    const scroller = card.closest('main')
    const watcher = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) return
      const above = card.getBoundingClientRect().bottom <= (scroller?.getBoundingClientRect().top ?? 0)
      if (!scroller || !above) return setOpen(false)
      // the card shrinks above what is being read: move the scroll by the same amount so the page does not jump
      const height = card.offsetHeight
      const top = scroller.scrollTop
      scroller.style.overflowAnchor = 'none' // or the browser would correct it a second time
      flushSync(() => setOpen(false))
      scroller.scrollTop = top - (height - card.offsetHeight)
      requestAnimationFrame(() => requestAnimationFrame(() => { scroller.style.overflowAnchor = '' }))
    }, { root: scroller })
    watcher.observe(card)
    return () => watcher.disconnect()
  }, [open])
  return { ref, open, toggle: () => setOpen((v) => !v) }
}

/** Closed it is one row with the plan's name; a tap opens the report: over the plan's video on the whole screen, or in the card when the plan has no video. Today's parts of the Daily Horoscope plan, and those of Smart Life for its holders. Shows nothing to people whose plan does not include it. */
export default function DailyReport({ className = '' }) {
  const { data } = useDailyReport()
  const plans = useApi('/user/subscription-plans')
  const viewer = usePlanViewer()
  const { ref, open, toggle } = useCloseWhenPassed()
  if (!data?.active || (plans.loading && !plans.data)) return null // the tap has to know whether there is a video
  const r = data.report
  if (!r) return <Link to="/user/profile" className={`block rounded-2xl bg-amber-50 p-4 text-[13px] text-amber-900 ring-1 ring-amber-300 ${className}`}><b className="block">Your Daily Horoscope is ready to start</b>Add your date of birth in Profile to see it.</Link>

  const best = (subs) => subs.find((s) => s.features.some((f) => f.key === 'smart_life')) || subs[0]
  const running = (plans.data?.mine || []).filter(opensViewer)
  const withVideo = running.filter(planVideo)
  const sub = best(withVideo)
  const name = (sub || best(running))?.planName || 'Daily Horoscope' // the name the admin gave the plan

  return (
    <section ref={ref} aria-label="Daily Horoscope" className={`overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-amber-300 ${className}`}>
      <button type="button" onClick={sub ? () => viewer.open(sub._id) : toggle} aria-expanded={sub ? undefined : open} aria-haspopup={sub ? 'dialog' : undefined} className="flex w-full items-center gap-3 bg-gradient-to-r from-indigo-950 to-indigo-800 px-4 py-3 text-left text-white">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400 text-indigo-950"><Crown className="h-4 w-4" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] text-white/70">Active plan</span>
          <span className="block truncate font-[Outfit] text-[16px] font-semibold leading-tight">{name}</span>
          <span className="block text-[12px] text-amber-200"><SignName sign={r.sign} /> · {r.day.split('-').reverse().join('/')}</span>
        </span>
        {sub ? <span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-400 px-3 py-1.5 text-[12px] font-bold text-indigo-950"><Play className="h-3.5 w-3.5 fill-current" />View</span>
          : <span className="flex shrink-0 items-center gap-1 text-[12px] font-semibold text-amber-300">{open ? 'Close' : 'View'}<ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} /></span>}
      </button>
      {open && !sub && <ReportParts r={r} />}
      <PlanViewer subs={withVideo} viewer={viewer} />
    </section>
  )
}

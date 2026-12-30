import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Loader2, Volume2, VolumeX, X } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import ReportParts from '@user/components/ReportParts'
import SignName from '@user/components/SignName'

const has = (sub, key) => (sub.features || []).some((f) => f.key === key)

// plays for Bhagya Darshan (the ₹51 plan, key smart_life) until the admin uploads another video in the plan
const SMART_VIDEO = '/ai/plan-video.mp4'

/** The video behind the plan's content; empty when the plan has none. */
export const planVideo = (sub) => sub.videoUrl || (has(sub, 'smart_life') ? SMART_VIDEO : '')

/** Is there something to show today: the plan is running and has the Daily Horoscope or Smart Life content. */
export const opensViewer = (sub) => sub.status === 'active' && new Date(sub.startsAt) <= new Date() && (has(sub, 'smart_life') || has(sub, 'daily_horoscope'))

/** Which plan is open. It is a step of its own in the browser history, so the phone's Back closes it and stays on the page. */
export function usePlanViewer() {
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  return {
    id: state?.planOpen || '',
    open: (id) => navigate({ pathname, search }, { state: { ...state, planOpen: id } }),
    close: () => navigate(-1),
  }
}

/** Today's content of the open plan over the plan's video, on the whole screen. */
export default function PlanViewer({ subs, viewer }) {
  const sub = viewer.id && subs.find((s) => s._id === viewer.id && opensViewer(s))
  return sub ? createPortal(<Screen sub={sub} onClose={viewer.close} />, document.body) : null
}

function Screen({ sub, onClose }) {
  const { data, loading, error, reload } = useApi('/user/daily-horoscope')
  const video = useRef(null)
  const [muted, setMuted] = useState(false) // the sound is on until the user turns it off
  const blocked = useRef(false) // the browser refused the sound: the next tap turns it on
  const r = data?.report
  const src = planVideo(sub)

  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const key = (e) => { if (e.key === 'Escape') close.current() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  // The tap that opened the plan lets the video play with sound. Without a tap (the page was reloaded with the plan open)
  // the browser refuses, and then it plays silently until the first tap.
  useEffect(() => {
    const v = video.current
    if (!v) return
    let gone = false
    const play = () => {
      v.muted = muted
      v.play().catch((e) => { if (!gone && !muted && e.name === 'NotAllowedError') { blocked.current = true; setMuted(true) } })
    }
    const seen = () => (document.hidden ? v.pause() : play()) // no sound from an app that is in the background
    if (!document.hidden) play()
    document.addEventListener('visibilitychange', seen)
    return () => { gone = true; document.removeEventListener('visibilitychange', seen) }
  }, [muted, src])
  const soundOn = () => { if (blocked.current) { blocked.current = false; setMuted(false) } }

  const round = 'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/50 text-white ring-1 ring-white/25'
  return (
    <div role="dialog" aria-modal="true" aria-label={sub.planName} onClick={soundOn} className="fixed inset-0 z-[60] bg-gradient-to-b from-indigo-950 via-purple-950 to-black text-white">
      <div className="relative mx-auto h-full max-w-md overflow-hidden">
        {src && <video ref={video} src={src} loop playsInline className="absolute inset-0 h-full w-full object-cover" />}
        <div className="absolute inset-0 flex flex-col">
          <div className="flex shrink-0 items-center gap-3 bg-gradient-to-b from-black/80 to-transparent px-4 pb-3" style={{ paddingTop: 'max(env(safe-area-inset-top), 14px)' }}>
            <div className="min-w-0 flex-1">
              <p className="truncate font-[Outfit] text-lg font-semibold leading-tight">{sub.planName}</p>
              {r && <p className="text-[12px] text-amber-200"><SignName sign={r.sign} /> · {r.day.split('-').reverse().join('/')}</p>}
            </div>
            {src && <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Turn sound on' : 'Turn sound off'} className={round}>{muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}</button>}
            <button type="button" autoFocus onClick={(e) => { e.stopPropagation(); onClose() }} aria-label="Close" className={round}><X className="h-5 w-5" /></button>
          </div>
          {/* the picture is seen first; the content starts below it and scrolls over it */}
          <div className={`no-scrollbar min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-4 pb-10 [mask-image:linear-gradient(to_bottom,transparent,black_20px)] ${src ? 'pt-[32vh]' : 'pt-5'}`}>
            {r ? <ReportParts r={r} look="glass" smart={has(sub, 'smart_life')} />
              : loading ? <Loader2 className="mx-auto h-7 w-7 animate-spin text-amber-300" />
                : error ? <button type="button" onClick={reload} className="w-full rounded-2xl bg-black/55 p-4 text-[13px]">{error}. <b className="underline">Try again</b></button>
                  : <Link to="/user/profile" className="block rounded-2xl bg-black/55 p-4 text-[13px] ring-1 ring-white/15"><b className="block text-amber-300">Your daily content is ready to start</b>Add your date of birth in Profile to see it.</Link>}
          </div>
        </div>
      </div>
    </div>
  )
}

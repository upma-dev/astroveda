import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { X, Check, MessageCircle } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'

// kept only while the app is running: closing or refreshing it forgets this, so the card comes back on the next open
let closed = false
const PERKS = ['Answers from your own birth chart', 'Instant reply, any time', 'No payment needed']

/** The poster shown every time the app is opened (also after it was left for a minute), while free AI chat is left. Set in App customization. */
export default function FreeChatPopup({ cfg }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(() => !closed)
  // a phone often only hides the app instead of closing it: coming back after a minute counts as opening it again
  useEffect(() => {
    let left = 0
    const seen = () => {
      if (document.hidden) left = Date.now()
      else if (left && Date.now() - left > 60_000) { closed = false; setOpen(true) }
    }
    document.addEventListener('visibilitychange', seen)
    return () => document.removeEventListener('visibilitychange', seen)
  }, [])
  const on = open && cfg.showPopup !== false
  const { data } = useApi('/user/ai-consult/status', undefined, { enabled: on })
  if (!on || !data?.enabled || !(data.left > 0) || data.secondsLeft === 0) return null
  const close = () => { closed = true; setOpen(false) }
  const [first, second, third] = data.guides || []
  const face = (g, className) => g?.imageUrl && <img src={g.imageUrl} alt="" className={`rounded-full bg-white object-cover shadow-lg ring-4 ring-white ${className}`} />

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Free chat">
      <motion.div initial={{ scale: 0.8, y: 40, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 20 }} className="relative max-h-full w-full max-w-[320px] overflow-y-auto rounded-[28px] bg-white text-center shadow-2xl">
        <button onClick={close} aria-label="Close" className="absolute right-3 top-3 z-10 rounded-full bg-white/95 p-1.5 text-slate-700 shadow"><X className="h-4 w-4" /></button>

        {cfg.popupImage ? (
          <img src={cfg.popupImage} alt="" className="aspect-[4/3] w-full object-cover" />
        ) : (
          <div className="relative flex h-52 items-center justify-center overflow-hidden bg-gradient-to-b from-amber-300 via-orange-400 to-rose-500">
            <motion.span aria-hidden animate={{ rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: 'linear' }} className="absolute -inset-24" style={{ background: 'repeating-conic-gradient(rgba(255,255,255,.28) 0deg 7deg, transparent 7deg 18deg)' }} />
            <div className="relative flex items-center">
              {face(second, 'h-20 w-20 -mr-4')}
              {face(first, 'relative z-[1] h-32 w-32')}
              {face(third, 'h-20 w-20 -ml-4')}
            </div>
            <span className="absolute bottom-3 rounded-full bg-emerald-500 px-4 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow">100% Free</span>
          </div>
        )}

        <div className="px-6 pb-4 pt-4">
          <p className="text-[13px] font-semibold text-orange-600">{cfg.popupTitle || 'Consult with our AI Astrologers'}</p>
          <p className="mt-1 font-[Cormorant_Garamond] text-[30px] font-bold leading-tight text-[#4a2a0a]">{cfg.popupHeading || 'Get Your Free Chat'}</p>
          <ul className="mx-auto mt-3 w-max max-w-full space-y-1.5 text-left">
            {PERKS.map((p) => <li key={p} className="flex items-center gap-2 text-[12.5px] text-slate-600"><span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><Check className="h-3 w-3" /></span>{p}</li>)}
          </ul>
          <motion.button animate={{ scale: [1, 1.035, 1] }} transition={{ duration: 1.6, repeat: Infinity }} onClick={() => { close(); navigate('/user/astrology/ai') }} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 py-3.5 text-[15px] font-bold text-white shadow-lg shadow-orange-500/40">
            <MessageCircle className="h-5 w-5" />{cfg.popupButton || 'Chat Free Now'}
          </motion.button>
          <button onClick={close} className="mt-2 text-[12px] font-medium text-slate-400">Maybe later</button>
        </div>
      </motion.div>
    </div>,
    document.body,
  )
}

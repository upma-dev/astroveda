import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { X, Check, MessageCircle } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import { formatINR } from '@/shared/utils/format'

// remembered until the app is closed (a refresh or moving between screens does not bring the card back)
const SEEN = 'as_free_chat_popup'
const PERKS = ['Answers from your own birth chart', 'Instant reply, any time', 'No payment needed']

/** The poster shown once each time the app is opened. With free chat left it offers it; when it is over, to continue. */
export default function FreeChatPopup({ cfg }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(() => !sessionStorage.getItem(SEEN))
  // the language screen comes first: the card waits for it
  const [waiting, setWaiting] = useState(() => Boolean(sessionStorage.getItem('as_ask_language')))
  useEffect(() => {
    const done = () => setWaiting(false)
    window.addEventListener('as:language-done', done)
    return () => window.removeEventListener('as:language-done', done)
  }, [])
  const on = open && !waiting && cfg.showPopup !== false
  const { data } = useApi('/user/ai-consult/status', undefined, { enabled: on })
  const ready = on && data?.enabled
  useEffect(() => { if (ready) sessionStorage.setItem(SEEN, '1') }, [ready])
  if (!ready) return null
  const close = () => { sessionStorage.setItem(SEEN, '1'); setOpen(false) }
  if (!(data.left > 0) || data.secondsLeft === 0) return <Over close={close} go={(to) => { close(); navigate(to) }} />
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

/** The free chat is used up: what it costs to carry on with a real astrologer. */
function Over({ close, go }) {
  const { data } = useApi('/user/astrologers')
  const a = data?.items?.[0]
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-6" role="dialog" aria-modal="true" aria-label="Continue your consultation">
      <div className="relative w-full max-w-[320px] rounded-[28px] bg-[#ffffff] p-5 text-center shadow-2xl">
        <button onClick={close} aria-label="Close" className="absolute right-3 top-3 rounded-full p-1.5 text-slate-500"><X className="h-4 w-4" /></button>
        <p className="mt-2 text-[17px] font-bold text-[#4a2a0a]">Your free chat is over</p>
        {a && (
          <div className="mt-4 rounded-2xl bg-[#fffbeb] p-3">
            {a.imageUrl && <img src={a.imageUrl} alt="" className="mx-auto h-20 w-20 rounded-full object-cover ring-4 ring-amber-300" />}
            <p className="mt-2 text-sm font-semibold text-[#1e1b4b]">{a.name}</p>
            <p className="mt-1 text-[13px] text-slate-600">Continue your consultation at</p>
            <p className="text-xl font-bold text-rose-600">{formatINR(a.offerRate ?? a.consultationCharge)}/min{a.offerRate != null && <s className="ml-2 text-sm font-normal text-slate-400">{formatINR(a.consultationCharge)}</s>}</p>
          </div>
        )}
        <button onClick={() => go(a ? `/user/astrology/astrologers/${a._id}` : '/user/astrology/astrologers')} className="mt-4 w-full rounded-2xl bg-orange-500 py-3 text-sm font-bold text-white">Continue Chat</button>
        <button onClick={() => go('/user/wallet')} className="mt-2 w-full rounded-2xl py-2.5 text-[13px] font-semibold text-indigo-900 ring-1 ring-amber-300">Recharge wallet</button>
      </div>
    </div>,
    document.body,
  )
}

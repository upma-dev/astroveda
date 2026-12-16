import { motion } from 'framer-motion'
import { Check, MessageCircle, Phone, Video, X } from 'lucide-react'

const ICON = { chat: MessageCircle, audio: Phone, video: Video }

/** A user wants a consultation right now: rings the astrologer, who accepts (the call then starts) or rejects. */
export default function IncomingRequest({ request, onAccept, onReject }) {
  const Icon = ICON[request.mode] || Phone
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-[100] flex flex-col items-center justify-between bg-brand-950/95 px-6 py-16 text-white backdrop-blur" role="alertdialog" aria-label="New consultation request">
      <div className="text-center">
        <p className="flex items-center justify-center gap-2 text-sm uppercase tracking-widest text-amber-300"><Icon className="h-4 w-4" />New {request.mode} consultation</p>
        <h2 className="mt-3 font-[Outfit] text-3xl font-semibold">{request.customerName}</h2>
        <p className="mt-1 text-sm text-white/65">wants to talk with you now · {request.minutes} min</p>
      </div>

      <div className="relative flex h-40 w-40 items-center justify-center">
        {[0, 0.5, 1].map((d) => <motion.span key={d} className="absolute inset-0 rounded-full border border-amber-400/50" animate={{ scale: [0.6, 1.5], opacity: [0.7, 0] }} transition={{ duration: 2, repeat: Infinity, delay: d, ease: 'easeOut' }} />)}
        <span className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 font-[Outfit] text-4xl font-semibold text-indigo-950">{(request.customerName || '?')[0].toUpperCase()}</span>
      </div>

      <div className="flex w-full max-w-xs justify-between">
        <button onClick={onReject} className="flex flex-col items-center gap-2 text-sm" aria-label="Reject request">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-600 shadow-lg shadow-rose-900/50"><X className="h-7 w-7" /></span>Reject
        </button>
        <motion.button onClick={onAccept} animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 1.2, repeat: Infinity }} className="flex flex-col items-center gap-2 text-sm" aria-label="Accept request">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 shadow-lg shadow-emerald-900/50"><Check className="h-7 w-7" /></span>Accept
        </motion.button>
      </div>
    </motion.div>
  )
}

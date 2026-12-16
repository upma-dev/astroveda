import { motion } from 'framer-motion'
import { Phone, PhoneOff, Video } from 'lucide-react'

/** Full-screen ring shown on top of whatever the user / astrologer is doing. */
export default function IncomingCall({ call, onAccept, onDecline }) {
  const video = call.mode === 'video'
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-[100] flex flex-col items-center justify-between bg-brand-950/95 px-6 py-16 text-white backdrop-blur" role="alertdialog" aria-label="Incoming call">
      <div className="text-center">
        <p className="flex items-center justify-center gap-2 text-sm uppercase tracking-widest text-amber-300">{video ? <Video className="h-4 w-4" /> : <Phone className="h-4 w-4" />}Incoming {video ? 'video' : 'audio'} call</p>
        <h2 className="mt-3 font-[Outfit] text-3xl font-semibold">{call.from.name}</h2>
        <p className="mt-1 text-sm text-white/60">{call.from.role === 'VENDOR' ? 'Your astrologer' : 'Consultation client'}</p>
      </div>

      <div className="relative flex h-40 w-40 items-center justify-center">
        {[0, 0.5, 1].map((d) => (
          <motion.span key={d} className="absolute inset-0 rounded-full border border-amber-400/50" animate={{ scale: [0.6, 1.5], opacity: [0.7, 0] }} transition={{ duration: 2, repeat: Infinity, delay: d, ease: 'easeOut' }} />
        ))}
        <span className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 font-[Outfit] text-4xl font-semibold text-indigo-950">{(call.from.name || '?')[0].toUpperCase()}</span>
      </div>

      <div className="flex w-full max-w-xs justify-between">
        <button onClick={onDecline} className="flex flex-col items-center gap-2 text-sm" aria-label="Decline call">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-600 shadow-lg shadow-rose-900/50"><PhoneOff className="h-7 w-7" /></span>Decline
        </button>
        <motion.button onClick={onAccept} animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 1.2, repeat: Infinity }} className="flex flex-col items-center gap-2 text-sm" aria-label="Accept call">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 shadow-lg shadow-emerald-900/50">{video ? <Video className="h-7 w-7" /> : <Phone className="h-7 w-7" />}</span>Accept
        </motion.button>
      </div>
    </motion.div>
  )
}

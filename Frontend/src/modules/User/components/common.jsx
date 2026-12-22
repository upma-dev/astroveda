import useAutoRetry from '@/shared/hooks/useAutoRetry'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Star, Loader2, BadgeCheck, ChevronRight, Phone, MessageCircle } from 'lucide-react'
import {
  GiAries, GiTaurus, GiGemini, GiCancer, GiLeo, GiVirgo, GiLibra, GiScorpio, GiSagittarius, GiCapricorn, GiAquarius, GiPisces,
} from 'react-icons/gi'
import { PageLoader } from '@/shared/components/Loader'
import { formatINR } from '@/shared/utils/format'
import { cn } from '@/shared/utils/cn'
import { isTouch } from '@/shared/utils/touch'

export const ZODIAC = {
  Aries: GiAries, Taurus: GiTaurus, Gemini: GiGemini, Cancer: GiCancer, Leo: GiLeo, Virgo: GiVirgo,
  Libra: GiLibra, Scorpio: GiScorpio, Sagittarius: GiSagittarius, Capricorn: GiCapricorn, Aquarius: GiAquarius, Pisces: GiPisces,
}

/** Sun sign from a YYYY-MM-DD date of birth (tropical dates). */
export const sunSign = (dob) => {
  const d = new Date(dob)
  if (!dob || Number.isNaN(d.getTime())) return null
  const m = d.getMonth() + 1, day = d.getDate()
  const edges = [[1, 20, 'Capricorn'], [2, 19, 'Aquarius'], [3, 21, 'Pisces'], [4, 20, 'Aries'], [5, 21, 'Taurus'], [6, 21, 'Gemini'], [7, 23, 'Cancer'], [8, 23, 'Leo'], [9, 23, 'Virgo'], [10, 23, 'Libra'], [11, 22, 'Scorpio'], [12, 22, 'Sagittarius']]
  for (const [em, ed, name] of edges) if (m < em || (m === em && day < ed)) return name
  return 'Capricorn'
}

export const initials = (s) => String(s || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

// ---------- motion helpers ----------
export const fadeUp = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } } }
export const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } }

/** Fades and lifts its children in when scrolled into view. On a phone they are simply there: that effect made scrolling feel heavy. */
export const Reveal = ({ children, className, delay = 0 }) => (isTouch ? <div className={className}>{children}</div> : (
  <motion.div className={className} initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.45, delay, ease: 'easeOut' }}>
    {children}
  </motion.div>
))

export const StaggerList = ({ children, className }) => (isTouch ? <div className={className}>{children}</div> : (
  <motion.div className={className} variants={stagger} initial="hidden" animate="show">{children}</motion.div>
))
export const Item = ({ children, className }) => (isTouch ? <div className={className}>{children}</div> : <motion.div variants={fadeUp} className={className}>{children}</motion.div>)

// ---------- small pieces ----------
export const Stars = ({ value = 0, className }) => (
  <span className={cn('inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600', className)}>
    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{value ? value.toFixed(1) : 'New'}
  </span>
)

export const Section = ({ title, action, children, className }) => (
  <Reveal className={cn('px-4 py-3', className)}>
    <div className="mb-3 flex items-center justify-between">
      <h2 className="font-[Cormorant_Garamond] text-[22px] font-bold leading-none text-indigo-950">{title}</h2>
      {action}
    </div>
    {children}
  </Reveal>
)

export const SeeAll = ({ to, children = 'See all' }) => (
  <Link to={to} className="inline-flex items-center text-xs font-semibold text-amber-600 dark:text-gold">{children}<ChevronRight className="h-4 w-4" /></Link>
)

export const Spinner = () => <PageLoader className="!min-h-[190px]" />

export function ErrorNote({ message, onRetry }) {
  useAutoRetry(message, onRetry)
  return (
    <div className="m-4 rounded-xl bg-rose-50 p-4 text-center text-sm text-rose-700">
      {message}{onRetry && <button onClick={onRetry} className="ml-2 font-semibold underline">Retry</button>}
    </div>
  )
}

export const Empty = ({ children }) => <p className="px-4 py-10 text-center text-sm text-slate-500">{children}</p>

/** Photo with a graceful fallback to initials when the image is missing or fails to load. */
export function Avatar({ src, name, size = 64, className, ring }) {
  const [broken, setBroken] = useState(false)
  return (
    <div className={cn('relative shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-700 to-brand-900', ring && 'ring-2 ring-amber-400', className)} style={{ width: size, height: size }}>
      {src && !broken
        ? <img src={src} alt={name} loading="lazy" onError={() => setBroken(true)} className="h-full w-full object-cover" />
        : <span className="flex h-full w-full items-center justify-center font-bold text-amber-300" style={{ fontSize: size / 3 }}>{initials(name)}</span>}
    </div>
  )
}

/** Shown when someone taps Call / Chat on an astrologer who is offline or in another consultation: no request is sent. */
function Unavailable({ a, onClose, later }) {
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/55 sm:items-center" onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl bg-white p-6 text-center shadow-2xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <Avatar src={a.imageUrl} name={a.name} size={72} ring className="mx-auto rounded-full" />
        <h2 className="mt-3 font-[Outfit] text-lg font-semibold text-slate-900">{a.name} is {a.busy ? 'busy right now' : 'offline'}</h2>
        <p className="mt-1 text-sm text-slate-500">{a.busy ? 'They are in another consultation, so a request cannot be sent right now.' : 'They are not taking requests right now, so a request cannot be sent.'} Please choose another astrologer who is online.</p>
        <Link to="/user/astrology/astrologers?online=1" onClick={onClose} className="mt-5 block rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[14px] font-bold text-indigo-950 shadow-md">See astrologers who are online</Link>
        <Link to={later} onClick={onClose} className="mt-3 block text-sm font-medium text-indigo-700 underline">Book {a.name} for a later time</Link>
        <button type="button" onClick={onClose} className="mt-3 text-sm font-medium text-slate-500">Close</button>
      </div>
    </div>,
    document.body
  )
}

export function AstrologerCard({ a, service }) {
  const [blocked, setBlocked] = useState(false)
  const base = `/user/astrology/astrologers/${a._id}`
  const svc = service && a.serviceTotal ? `service=${encodeURIComponent(service)}` : ''
  const live = a.isOnline && !a.busy // busy astrologers can still be booked for later
  const to = (mode) => `${base}?${[mode && `mode=${mode}`, svc].filter(Boolean).join('&')}`
  return (
    <motion.div whileHover={{ y: -2 }} transition={{ type: 'spring', stiffness: 400, damping: 25 }} className="rounded-2xl border border-amber-200/80 bg-white p-3 shadow-sm">
      <Link to={to('')} className="flex gap-3">
        <div className="relative">
          <Avatar src={a.imageUrl} name={a.name} size={72} className="!rounded-full ring-2 ring-amber-300/70" />
          {a.isOnline && <span className="absolute bottom-0 right-0 flex h-4 w-4">{!a.busy && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />}<span className={cn('relative inline-flex h-4 w-4 rounded-full border-2 border-white', a.busy ? 'bg-amber-500' : 'bg-emerald-500')} /></span>}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="flex min-w-0 items-center gap-1 font-semibold text-slate-900"><span className="truncate">{a.name}</span><BadgeCheck className="h-4 w-4 shrink-0 fill-sky-500 text-white" />{a.premium && <span className="shrink-0 rounded-full bg-amber-400 px-1.5 py-px text-[9px] font-bold uppercase text-indigo-950">Premium</span>}</p>
            <Stars value={a.rating} />
          </div>
          {a.busy && <p className="text-[11px] font-semibold text-amber-700">● Busy in another consultation</p>}
          {!a.busy && !a.isOnline && <p className="text-[11px] font-medium text-slate-400">● Offline</p>}
          <p className="truncate text-xs text-slate-500">{a.category || 'Astrologer'} · {a.experience} yrs · {a.totalConsultations?.toLocaleString('en-IN')} sessions</p>
          <p className="truncate text-xs text-slate-400">{a.languages}</p>
          <p className="mt-1 text-sm font-bold text-indigo-700">{a.offerRate != null && a.serviceTotal == null && <s className="mr-1 text-xs font-normal text-slate-400">{formatINR(a.consultationCharge)}</s>}{formatINR(a.serviceTotal ?? a.offerRate ?? a.consultationCharge)}<span className="text-xs font-normal text-slate-500">{a.serviceTotal ? ' for this service' : ' / min'}</span></p>
        </div>
      </Link>
      {/* in the app's own colours: gold for chat, the deep indigo for call. An astrologer who is offline can be booked for later. */}
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {live ? (
          <>
            <Link to={to('audio')} aria-label={`Call ${a.name}`} className="flex items-center justify-center gap-1.5 rounded-xl bg-brand-900 py-2.5 text-[14px] font-bold text-amber-300 shadow-[0_8px_18px_-10px_rgba(30,27,75,.9)] active:scale-[0.97]"><Phone className="h-4 w-4" />Call</Link>
            <Link to={to('chat')} aria-label={`Chat with ${a.name}`} className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-2.5 text-[14px] font-bold text-indigo-950 shadow-[0_8px_18px_-10px_rgba(217,119,6,.9)] active:scale-[0.97]"><MessageCircle className="h-4 w-4" />Chat</Link>
          </>
        ) : (
          <>
            {/* blocked: it looks switched off, and tapping it explains why instead of sending a request */}
            <button type="button" aria-disabled="true" aria-label={`Call ${a.name} (${a.busy ? 'busy' : 'offline'})`} onClick={() => setBlocked(true)} className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 py-2.5 text-[14px] font-bold text-slate-400 ring-1 ring-slate-200"><Phone className="h-4 w-4" />Call</button>
            <button type="button" aria-disabled="true" aria-label={`Chat with ${a.name} (${a.busy ? 'busy' : 'offline'})`} onClick={() => setBlocked(true)} className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 py-2.5 text-[14px] font-bold text-slate-400 ring-1 ring-slate-200"><MessageCircle className="h-4 w-4" />Chat</button>
          </>
        )}
      </div>
      {blocked && <Unavailable a={a} onClose={() => setBlocked(false)} later={to('')} />}
    </motion.div>
  )
}

import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, MessageCircle, Phone, Video } from 'lucide-react'
import { toast } from 'sonner'
import useApi from '@/shared/hooks/useApi'
import usePresence from '@/shared/hooks/usePresence'
import useAppConfig from '@/modules/auth/useAppConfig'
import { appAPI, apiError } from '@/services/api'
import { Button, inputClass } from '@/shared/components/ui'
import { formatINR } from '@/shared/utils/format'
import { cn } from '@/shared/utils/cn'
import { motion } from 'framer-motion'
import { BadgeCheck } from 'lucide-react'
import { Stars, Spinner, ErrorNote, Avatar } from '@user/components/common'
import { askAppRating } from '@user/components/AppRating'
import { VipBadge, VipPopup } from '@user/components/ServiceParts'
import BookingWait from '@user/components/BookingWait'

const MODES = [
  { key: 'chat', label: 'Chat', icon: MessageCircle },
  { key: 'audio', label: 'Audio', icon: Phone },
  { key: 'video', label: 'Video', icon: Video },
]

// datetime-local wants local time "YYYY-MM-DDTHH:mm"
const localInput = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)

export default function AstrologerDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: a, loading, error, reload, setData } = useApi(`/user/astrologers/${id}`)
  usePresence((pid, isOnline) => { if (pid === id) setData((d) => (d ? { ...d, isOnline } : d)) }, (pid, busy) => { if (pid === id) setData((d) => (d ? { ...d, busy } : d)) })
  const wallet = useApi('/user/wallet', { limit: 1 })
  const plansOn = useAppConfig().control?.userPlans !== false
  const [query] = useSearchParams()
  const [mode, setMode] = useState(['chat', 'audio', 'video'].includes(query.get('mode')) ? query.get('mode') : 'chat') // Call / Chat on the list card
  const [duration, setDuration] = useState(15)
  const [when, setWhen] = useState(() => localInput(new Date(Date.now() + 3600000)))
  const [busy, setBusy] = useState(false)
  const [serviceName, setServiceName] = useState(query.get('service') || '') // '' = a normal per-minute consultation
  const [waiting, setWaiting] = useState(null) // the request just sent: { booking, mode, minutes }
  const [choice, setChoice] = useState(null) // true = consult now, false = schedule; unset follows whether the astrologer is online

  const canNow = Boolean(a?.isOnline) && !a?.busy // online and not in another consultation
  const asap = canNow && (choice ?? true)
  // the rate and GST come from the admin's Price Management (the server charges the same numbers)
  const rate = a?.rates?.[mode]?.perMinute ?? a?.consultationCharge ?? 0
  const minMinutes = a?.rates?.[mode]?.minMinutes ?? 5
  const durations = [5, 10, 15, 20, 30, 45, 60].filter((m) => m >= minMinutes)
  const [vip, setVip] = useState('') // the locked VIP service that was tapped
  const service = a?.services?.find((s) => s.name === serviceName && !s.locked) // its final price comes from the server
  const picked = service?.name || '' // a locked or unknown service in the link is a normal consultation
  const free = !service && mode === 'chat' && Boolean(a?.freeChat?.available) // a new user's first chat: free, for a time the admin sets
  const dur = free ? a.freeChat.minutes : durations.find((m) => m >= duration) ?? durations[durations.length - 1] ?? duration // never below the admin's minimum
  const { price, gst } = useMemo(() => {
    if (free) return { price: 0, gst: 0 }
    const base = rate * dur
    const pct = a?.gstPercent || 0
    if (!pct) return { price: base, gst: 0 }
    return a.gstInclusive ? { price: base, gst: Math.round((base * pct) / (100 + pct) * 100) / 100 } : { price: Math.round(base * (1 + pct / 100) * 100) / 100, gst: Math.round(base * pct) / 100 }
  }, [a, rate, dur, free])
  const balance = wallet.data?.balance ?? 0
  const payable = service ? service.total : price

  if (loading) return <Spinner />
  if (error) return <ErrorNote message={error} onRetry={reload} />

  const book = async () => {
    setBusy(true)
    try {
      const booking = await appAPI.post('/user/bookings', { astrologerId: a._id, mode, durationMinutes: dur, serviceName: picked, scheduledAt: (asap ? new Date() : new Date(when)).toISOString() })
      if (asap) {
        // the request is with the astrologer now: wait here, the chat opens the moment they accept
        setWaiting({ booking, mode, minutes: booking.durationMinutes || dur })
      } else {
        toast.success('Booking requested. The astrologer will confirm shortly.')
        navigate('/user/astrology/sessions')
        askAppRating('booking', 4000)
      }
    } catch (e) {
      toast.error(apiError(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="pb-6">
      <div className="bg-gradient-to-b from-brand-800 to-brand-900 px-4 pb-8 pt-3 text-white">
        <button onClick={() => navigate(-1)} className="mb-3 inline-flex items-center gap-1 text-sm text-indigo-200"><ArrowLeft className="h-4 w-4" />Back</button>
        <div className="flex items-center gap-4">
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }}>
            <Avatar src={a.imageUrl} name={a.name} size={96} ring className="rounded-3xl" />
          </motion.div>
          <div>
            <h1 className="flex items-center gap-1.5 font-[Outfit] text-xl font-semibold text-cream">{a.name}<BadgeCheck className="h-5 w-5 fill-sky-400 text-brand-900" />{a.premium && <span className="shrink-0 rounded-full bg-amber-400 px-1.5 py-px text-[9px] font-bold uppercase text-indigo-950">Premium</span>}</h1>
            <p className="text-sm text-indigo-200">{a.category} · {a.experience} yrs experience</p>
            <div className="mt-1 flex items-center gap-3 text-xs"><Stars value={a.rating} className="text-amber-300" /><span>{a.totalConsultations} consultations</span><span className={a.isOnline && !a.busy ? 'text-emerald-300' : a.busy ? 'text-amber-300' : 'text-slate-400'}>● {a.busy ? 'Busy' : a.isOnline ? 'Online' : 'Offline'}</span></div>
          </div>
        </div>
      </div>

      <div className="space-y-4 px-4 pt-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="mb-1 font-semibold text-slate-900">About</h2>
          <p className="text-sm text-slate-600">{a.bio || 'No bio added yet.'}</p>
          <p className="mt-2 text-xs text-slate-500">Languages: {a.languages || '—'}</p>
          {a.servicesOffered?.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{a.servicesOffered.map((s) => <span key={s} className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs text-indigo-700">{s}</span>)}</div>}
          {a.availability?.length > 0 && <p className="mt-2 text-xs text-slate-500">Available: {a.availability.map((s) => `${s.day} ${s.from}-${s.to}`).join(' · ')}</p>}
        </div>

        <div className="rounded-2xl border border-amber-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-[Outfit] text-xl font-bold text-indigo-950">Book a consultation</h2>
          {a.offerPercent > 0 && <p className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">Offer: {a.offerPercent}% off on chat and calls. The prices below already include it.</p>}
          {a.memberDiscount > 0
            ? <p className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">Your plan gives {a.memberDiscount}% off. The prices below already include it.</p>
            : plansOn && <Link to="/user/plans" className="mb-3 block text-xs font-semibold text-amber-700 underline">See membership plans</Link>}
          {a.services?.length > 0 && (
            <div className="mb-3 space-y-1.5">
              <p className="text-sm font-semibold text-slate-700">What do you want to book?</p>
              {[{ name: '', label: 'Consultation (per minute)' }, ...a.services].map((s) => (
                <label key={s.name} className={cn('flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm', picked === s.name ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200')}>
                  <input type="radio" name="service" checked={picked === s.name} onChange={() => (s.locked ? setVip(s.name) : setServiceName(s.name))} />
                  <span className="min-w-0 flex-1 font-medium text-slate-700">{s.label || s.name}</span>
                  {s.vip && <VipBadge />}
                  {s.total > 0 && <b className="text-indigo-800">{formatINR(s.total)}</b>}
                </label>
              ))}
              {vip && <VipPopup name={vip} onClose={() => setVip('')} />}
            </div>
          )}
          <div className="grid grid-cols-3 gap-2">
            {MODES.map(({ key, label, icon: Icon }) => (
              <button key={key} disabled={a.rates?.[key]?.enabled === false} onClick={() => { setMode(key); setDuration((d) => Math.max(d, a.rates?.[key]?.minMinutes || 5)) }} className={cn('flex flex-col items-center gap-0.5 rounded-xl border py-3 text-sm font-medium disabled:opacity-40', mode === key ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600')}>
                <Icon className="h-5 w-5" />{label}
                {(!service || a.rates?.[key]?.enabled === false) && <span className="text-[11px] font-normal text-slate-500">{a.rates?.[key]?.enabled === false ? 'Unavailable' : <>{a.rates?.[key]?.fullPerMinute > a.rates?.[key]?.perMinute && <s className="mr-0.5 text-slate-400">{formatINR(a.rates[key].fullPerMinute)}</s>}{formatINR(a.rates?.[key]?.perMinute ?? a.consultationCharge)}/min</>}</span>}
              </button>
            ))}
          </div>
          {!canNow && (
            <div className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
              <b>{a.name} is {a.busy ? 'busy in another consultation' : 'offline'} right now.</b> You cannot start a session right now, but you can schedule one for later, or try another astrologer who is online.
              <Link to="/user/astrology/astrologers?online=1" className="mt-2 block font-bold text-indigo-800 underline">See astrologers who are online</Link>
            </div>
          )}
          <p className="mb-1.5 mt-4 text-sm font-semibold text-slate-700">When</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={!canNow} onClick={() => setChoice(true)} className={cn('rounded-xl border py-2.5 text-sm font-medium disabled:opacity-50', asap ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600')}>● Consult now{!canNow && <span className="block text-[10px] font-normal">astrologer is {a.busy ? 'busy' : 'offline'}</span>}</button>
            <button type="button" onClick={() => setChoice(false)} className={cn('rounded-xl border py-2.5 text-sm font-medium', !asap ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600')}>Schedule later</button>
          </div>
          {!asap && <input id="when" aria-label="Date and time" type="datetime-local" className={`${inputClass} mt-2`} min={localInput(new Date())} value={when} onChange={(e) => setWhen(e.target.value)} />}
          {service ? (
            <p className="mt-3 text-sm text-slate-600">Session time: <b>{a.serviceMinutes} minutes</b></p>
          ) : free ? (
            <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">Your first chat is FREE · {dur} minutes</p>
          ) : (
            <>
              <label htmlFor="dur" className="mb-1.5 mt-3 block text-sm font-semibold text-slate-700">Duration</label>
              <select id="dur" className={inputClass} value={dur} onChange={(e) => setDuration(Number(e.target.value))}>
                {durations.map((m) => <option key={m} value={m}>{m} minutes</option>)}
              </select>
            </>
          )}

          <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm">
            <span className="text-slate-600">{service ? <>{service.name}<span className="block text-[11px] text-slate-500">All charges included</span></> : free ? `${dur} min free chat` : `${formatINR(rate)} × ${dur} min`}{!service && gst > 0 && <span className="block text-[11px] text-slate-500">incl. GST {formatINR(gst)} ({a.gstPercent}%){!a.gstInclusive && ' added on top'}</span>}</span>
            <b className="text-lg text-indigo-800">{free ? 'FREE' : formatINR(payable)}</b>
          </div>
          <p className={cn('mt-2 text-xs', balance >= payable ? 'text-slate-500' : 'text-rose-600')}>
            Wallet balance {formatINR(balance)}{balance < payable && <> · <Link to="/user/wallet" className="font-semibold underline">Add money</Link></>}
          </p>
          <Button variant="gold" className="mt-4 w-full" loading={busy} disabled={(!asap && !when) || balance < payable} onClick={book}>{free ? 'Start free chat' : 'Pay from wallet & book'}</Button>
        </div>

        {a.reviews?.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="mb-2 font-semibold text-slate-900">Reviews</h2>
            <ul className="divide-y divide-slate-100">
              {a.reviews.map((r, i) => (
                <li key={i} className="py-2.5 text-sm">
                  <div className="flex items-center justify-between"><b className="text-slate-800">{r.customer?.name || 'User'}</b><Stars value={r.rating} /></div>
                  {r.review && <p className="mt-0.5 text-slate-600">{r.review}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {waiting && <BookingWait booking={waiting.booking} astrologer={a} mode={waiting.mode} minutes={waiting.minutes} onClose={() => { setWaiting(null); reload() }} />}
    </div>
  )
}

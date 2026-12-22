import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { Loader2, MessageCircle, Phone, Video, CheckCircle2, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { appAPI, apiError } from '@/services/api'
import { getSocket } from '@/realtime/socket'
import { Button } from '@/shared/components/ui'
import { Avatar } from '@user/components/common'

const WAIT_SECONDS = 180 // the server cancels and refunds an unanswered request after this long
const ICON = { chat: MessageCircle, audio: Phone, video: Video }
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/**
 * Shown right after a "consult now" request: the request has gone to the astrologer, the person watches the time and the
 * moment the astrologer accepts the chat opens by itself. If the astrologer declines or does not answer, they are told and
 * can pick someone else. Works on the live socket message, and asks the server every few seconds in case one was missed.
 */
export default function BookingWait({ booking, astrologer, mode, minutes, onClose }) {
  const navigate = useNavigate()
  const [left, setLeft] = useState(WAIT_SECONDS)
  const [state, setState] = useState('waiting') // waiting | accepted | ended
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const done = useRef(false)
  const Icon = ICON[mode] || MessageCircle

  const accepted = (link) => {
    if (done.current) return
    done.current = true
    setState('accepted')
    toast.success(mode === 'chat' ? `${astrologer.name} accepted. Opening your chat…` : `${astrologer.name} accepted. Your phone will ring now.`)
    setTimeout(() => { onClose(); navigate(link || (mode === 'chat' ? `/user/chat/${booking._id}` : '/user/astrology/sessions')) }, 900)
  }
  const ended = (why) => {
    if (done.current) return
    done.current = true
    setState('ended')
    setMessage(why === 'no_reply' ? `${astrologer.name} did not reply in time. Your money is back in your wallet.` : `${astrologer.name} could not take this request. Your money is back in your wallet.`)
  }

  useEffect(() => {
    const socket = getSocket('user')
    const onAccepted = (p) => { if (String(p.bookingId) === String(booking._id)) accepted(p.link) }
    const onCancelled = (p) => { if (String(p.bookingId) === String(booking._id)) ended(p.reason) }
    socket.on('booking:accepted', onAccepted)
    socket.on('booking:cancelled', onCancelled)
    const tick = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000)
    // a message can be missed (phone asleep, network blip): ask the server too
    const poll = setInterval(async () => {
      try {
        const b = await appAPI.get(`/user/bookings/${booking._id}`)
        if (b.status === 'accepted') accepted(b.link)
        else if (b.status === 'cancelled') ended(b.cancelReason)
      } catch { /* try again in a moment */ }
    }, 4000)
    return () => { socket.off('booking:accepted', onAccepted); socket.off('booking:cancelled', onCancelled); clearInterval(tick); clearInterval(poll) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const cancel = async () => {
    setBusy(true)
    try { await appAPI.post(`/user/bookings/${booking._id}/cancel`, { reason: 'Changed my mind' }); done.current = true; toast.success('Request cancelled. Your money is back in your wallet.'); onClose(); navigate('/user/astrology/astrologers?online=1') } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 sm:items-center">
      <div className="w-full max-w-md rounded-t-3xl bg-white p-6 text-center shadow-2xl sm:rounded-3xl">
        <div className="mx-auto mb-3 flex justify-center"><Avatar src={astrologer.imageUrl} name={astrologer.name} size={84} ring className="rounded-full" /></div>
        <h2 className="font-[Outfit] text-lg font-semibold text-slate-900">{astrologer.name}</h2>
        <p className="mt-0.5 flex items-center justify-center gap-1.5 text-sm text-slate-500"><Icon className="h-4 w-4" />{mode[0].toUpperCase() + mode.slice(1)} · {minutes} min · Booking {booking.bookingId}</p>

        {state === 'waiting' && (
          <>
            <div className="mt-5 flex items-center justify-center gap-2 text-indigo-800"><Loader2 className="h-5 w-5 animate-spin" /><b>Waiting for {astrologer.name} to accept…</b></div>
            <p className="mt-1 text-sm text-slate-500">Your request has been sent just now. The astrologer has {clock(left)} to reply.</p>
            <div className="mx-auto mt-4 h-1.5 w-56 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${(left / WAIT_SECONDS) * 100}%` }} /></div>
            <p className="mt-4 text-xs text-slate-500">{mode === 'chat' ? 'The chat opens here as soon as they accept.' : 'Your phone will ring as soon as they accept.'} If they do not reply, your money comes back automatically.</p>
            <Button variant="outline" className="mt-5 w-full" loading={busy} onClick={cancel}>Cancel request &amp; refund</Button>
          </>
        )}
        {state === 'accepted' && <p className="mt-6 flex items-center justify-center gap-2 text-emerald-700"><CheckCircle2 className="h-6 w-6" /><b>Accepted! Starting now…</b></p>}
        {state === 'ended' && (
          <>
            <p className="mt-5 flex items-start justify-center gap-2 text-left text-sm text-rose-700"><XCircle className="mt-0.5 h-5 w-5 shrink-0" />{message}</p>
            <Button variant="gold" className="mt-5 w-full" onClick={() => { onClose(); navigate('/user/astrology/astrologers?online=1') }}>See other online astrologers</Button>
            <button type="button" onClick={onClose} className="mt-3 text-sm font-medium text-slate-500">Close</button>
          </>
        )}
      </div>
    </div>,
    document.body
  )
}

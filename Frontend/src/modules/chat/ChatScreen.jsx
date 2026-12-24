import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ChevronRight, Clock, Lock, Send, Sparkles, User } from 'lucide-react'
import { toast } from 'sonner'
import { formatINR } from '@/shared/utils/format'
import { appAPI, apiError } from '@/services/api'
import { getSocket, onReconnect } from '@/realtime/socket'
import { playMessage } from '@/realtime/sounds'
import { partnerBase } from '@/shared/utils/partnerBase'
import { cn } from '@/shared/utils/cn'
import CustomerProfileModal from '@/modules/Vendor/components/CustomerProfileModal'
import KundliDesk from '@/modules/Vendor/components/KundliDesk'

// Ready-made replies to tap (plain lists, no AI). The last message decides which set is shown.
const SUGGEST = {
  user: {
    start: ['Namaste 🙏', 'I want to know about my career', 'Please check my marriage prospects', 'Tell me about my health', 'I have a question about finance'],
    reply: ['Thank you, that helps', 'Can you explain in detail?', 'What remedy do you suggest?', 'When will things improve?', 'Which gemstone suits me?', 'My birth details are in my profile'],
  },
  vendor: {
    start: ['Namaste 🙏 How can I help you?', 'Please tell me your question', 'Please confirm your birth date, time and place', 'Which area of life are you worried about?'],
    reply: ['Let me check your chart…', 'Please share a little more detail', 'This period is favourable for you', 'I suggest a simple remedy: chant daily', 'Avoid big decisions for now', 'Do you have any other question?'],
  },
}

const mmss = (ms) => {
  const t = Math.max(0, Math.ceil(ms / 1000))
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

/** The user's choice once the paid time is over: add time at the admin's price, or end the session and say why. */
function TimeUpSheet({ chat, quotes, graceLeft, onExtend, onEnd, onClose, busy, closable }) {
  const [step, setStep] = useState('choose') // choose | reason
  const [minutes, setMinutes] = useState(quotes[0]?.minutes)
  const [reason, setReason] = useState('')
  const [comment, setComment] = useState('')
  const q = quotes.find((x) => x.minutes === minutes)
  return (
    // Time over (not closable): only the bottom panel is active, so the past messages above stay readable and scrollable until the user pays or ends
    <div className={cn('fixed inset-0 z-[80] flex items-end justify-center sm:items-center', closable ? 'bg-slate-900/60' : 'pointer-events-none')} onMouseDown={closable ? onClose : undefined}>
      <div className="pointer-events-auto max-h-[85vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 shadow-[0_-12px_40px_-8px_rgba(15,23,42,.35)] sm:rounded-3xl" onMouseDown={(e) => e.stopPropagation()}>
        {step === 'choose' ? (
          <>
            <div className="mb-1 flex items-center gap-2 text-indigo-900"><Clock className="h-5 w-5" /><h2 className="font-[Outfit] text-lg font-semibold">{closable ? 'Add more time' : 'Your session time is over'}</h2></div>
            {!closable && <p className="text-sm text-slate-600">Continue with {chat.peer.name} or end the session. {graceLeft > 0 && <>It closes by itself in <b className="text-rose-600">{mmss(graceLeft)}</b>.</>}</p>}
            <div className="mt-4 grid grid-cols-2 gap-2">
              {quotes.map((x) => (
                <button key={x.minutes} onClick={() => setMinutes(x.minutes)} className={cn('rounded-xl border px-3 py-2.5 text-left', minutes === x.minutes ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200')}>
                  <span className="block text-sm font-semibold text-slate-900">{x.minutes} minutes</span>
                  <span className="text-xs text-slate-500">{formatINR(x.amount)}</span>
                </button>
              ))}
            </div>
            <button disabled={!q || busy} onClick={() => onExtend(minutes)} className="mt-4 w-full rounded-xl bg-amber-400 py-3 font-semibold text-indigo-950 disabled:opacity-50">{busy ? 'Please wait…' : q ? `Pay ${formatINR(q.amount)} from wallet & continue` : 'Choose a time'}</button>
            <button onClick={closable ? onClose : () => setStep('reason')} className="mt-2 w-full rounded-xl border border-slate-300 py-2.5 text-sm font-medium text-slate-700">{closable ? 'Not now' : 'End session'}</button>
          </>
        ) : (
          <>
            <h2 className="font-[Outfit] text-lg font-semibold text-indigo-950">Why are you ending the session?</h2>
            <p className="mb-3 text-sm text-slate-500">Your answer helps us improve. It is shared with our team.</p>
            <div className="space-y-1.5">
              {chat.endReasons.map((r) => (
                <label key={r} className={cn('flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm', reason === r ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200')}>
                  <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} />{r}
                </label>
              ))}
            </div>
            <textarea rows={2} maxLength={300} placeholder="Anything more you want to tell us? (optional)" value={comment} onChange={(e) => setComment(e.target.value)} className="mt-3 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500" />
            <button disabled={!reason || busy} onClick={() => onEnd(reason, comment)} className="mt-3 w-full rounded-xl bg-rose-600 py-3 font-semibold text-white disabled:opacity-50">{busy ? 'Ending…' : 'End session'}</button>
            <button onClick={() => setStep('choose')} className="mt-2 w-full rounded-xl py-2 text-sm text-slate-600">Back</button>
          </>
        )}
      </div>
    </div>
  )
}

const time = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })

/** Chat for one accepted booking. Same screen for the user app and the partner app. */
export default function ChatScreen({ role }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const api = role === 'user' ? '/user/chats' : '/vendor/chats'
  const back = role === 'user' ? '/user/astrology/sessions' : `${partnerBase()}/consultations`
  const mine = role === 'user' ? 'USER' : 'VENDOR'
  const [chat, setChat] = useState(null)
  const [messages, setMessages] = useState([])
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [profile, setProfile] = useState(false)
  const [kundli, setKundli] = useState(null) // the astrologer's view: the user's kundli, made from the birth details they gave
  const [kOpen, setKOpen] = useState(false)
  const [skew, setSkew] = useState(0) // server clock minus this phone's clock, so the countdown is right even on a wrong-time phone
  const [now, setNow] = useState(Date.now())
  const [clock, setClock] = useState({ expiresAt: null, graceUntil: null, expired: false, ended: false })
  const [quotes, setQuotes] = useState([])
  const [sheet, setSheet] = useState(false)
  const [busy, setBusy] = useState(false)
  const endRef = useRef(null)
  const ownCount = messages.filter((m) => m.senderRole === mine).length
  const suggestions = SUGGEST[role === 'user' ? 'user' : 'vendor'][ownCount === 0 && messages.length === 0 ? 'start' : 'reply']

  const [reloads, setReloads] = useState(0)
  // messages and "session ended" sent while the connection was down never arrive by themselves: read the chat again
  useEffect(() => onReconnect(getSocket(role === 'user' ? 'user' : 'vendor'), () => setReloads((n) => n + 1)), [role])

  useEffect(() => {
    let live = true
    appAPI.get(`${api}/${id}`).then((d) => {
      if (!live) return
      setChat(d); setMessages(d.messages); setQuotes(d.extend || []); setError('')
      setSkew(new Date(d.serverNow).getTime() - Date.now())
      setClock({ expiresAt: d.booking.expiresAt, graceUntil: d.booking.graceUntil, expired: d.expired, ended: d.booking.status !== 'accepted' })
      setSheet(role === 'user' && d.expired)
    }).catch((e) => live && setError(apiError(e, 'Chat not available')))
    return () => { live = false }
  }, [api, id, reloads])

  // astrologer: the user's kundli is made as soon as the chat opens, so the analysis screen is ready at a tap
  useEffect(() => {
    if (role !== 'vendor') return undefined
    let live = true
    appAPI.get(`/vendor/bookings/${id}/kundli`).then((d) => { if (live) setKundli(d) }).catch(() => live && setKundli({ complete: false, missing: [], failed: true }))
    return () => { live = false }
  }, [role, id])

  // live messages from the other person (and from this account's other open screens)
  useEffect(() => {
    const s = getSocket(role === 'user' ? 'user' : 'vendor')
    const onMsg = (m) => {
      if (String(m.booking) !== id) return
      setMessages((list) => { if (list.some((x) => x._id === m._id)) return list; if (m.senderRole !== mine) playMessage('in'); return [...list, m] })
    }
    s.on('chat:message', onMsg)
    // the server tells us when the time is over, when time is added and when the session ends: nothing is polled
    const onExpired = (p) => { if (String(p.bookingId) !== id) return; setClock((c) => ({ ...c, expired: true, expiresAt: p.expiresAt, graceUntil: p.graceUntil })); if (p.extend) setQuotes(p.extend); if (role === 'user') setSheet(true) }
    const onExtended = (p) => { if (String(p.bookingId) !== id) return; setClock({ expiresAt: p.expiresAt, graceUntil: null, expired: false, ended: false }); setSheet(false); if (role !== 'user') toast.success(`${p.addedMinutes} more minutes added by the user`) }
    const onEnded = (p) => { if (String(p.bookingId) !== id) return; setClock((c) => ({ ...c, ended: true, expired: false })); setSheet(false) }
    s.on('session:expired', onExpired); s.on('session:extended', onExtended); s.on('session:ended', onEnded)
    return () => { s.off('chat:message', onMsg); s.off('session:expired', onExpired); s.off('session:extended', onExtended); s.off('session:ended', onEnded) }
  }, [role, id, mine])

  // one local tick for the countdown (no network)
  useEffect(() => {
    if (!clock.expiresAt || clock.ended) return undefined
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [clock.expiresAt, clock.ended])

  const serverNow = now + skew
  const left = clock.expiresAt ? new Date(clock.expiresAt).getTime() - serverNow : null
  const timeOver = clock.expired || (left !== null && left <= 0)
  const graceLeft = clock.graceUntil ? new Date(clock.graceUntil).getTime() - serverNow : 0
  const canType = chat?.open && !clock.ended && !timeOver

  const extend = useCallback(async (minutes) => {
    setBusy(true)
    try { await appAPI.post(`/user/bookings/${id}/extend`, { minutes }); toast.success('Time added. You can continue.') } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }, [id])
  const endSession = useCallback(async (reason, comment) => {
    setBusy(true)
    try {
      if (role === 'user') await appAPI.post(`/user/bookings/${id}/end`, { reason, comment })
      else await appAPI.post(`/vendor/bookings/${id}/complete`)
      toast.success('Session ended')
      navigate(back, { replace: true })
    } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }, [role, id, navigate, back])

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages.length])

  const send = async (e) => {
    e.preventDefault()
    const t = text.trim()
    if (!t || sending) return
    setSending(true)
    setError('')
    try {
      const m = await appAPI.post(`${api}/${id}/messages`, { text: t })
      setMessages((list) => (list.some((x) => x._id === m._id) ? list : [...list, m]))
      setText('')
      playMessage('sent')
    } catch (err) { setError(apiError(err, 'Could not send')) } finally { setSending(false) }
  }

  if (error && !chat) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 p-6 text-center">
        <p className="text-slate-700">{error}</p>
        <button onClick={() => navigate(back)} className="rounded-xl bg-indigo-700 px-5 py-2 text-sm font-medium text-white">Back</button>
      </div>
    )
  }

  return (
    <div className="mx-auto flex h-[100dvh] max-w-xl flex-col bg-slate-50">
      <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-3 py-3">
        <button onClick={() => navigate(back)} aria-label="Back" className="rounded-full p-2 text-slate-600 hover:bg-slate-100"><ArrowLeft className="h-5 w-5" /></button>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 font-semibold text-white">{(chat?.peer?.name || '?')[0].toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-900">{chat?.peer?.name || 'Chat'}</p>
          <p className="truncate text-xs text-slate-500">{chat ? `${chat.booking.code} · ${chat.open ? 'Session in progress' : 'Session completed'}` : 'Loading…'}</p>
        </div>
        {chat && !clock.ended && left !== null && (
          <span className={cn('flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums', timeOver ? 'bg-rose-100 text-rose-700' : left < 60000 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700')}><Clock className="h-3.5 w-3.5" />{timeOver ? 'Time over' : mmss(left)}</span>
        )}
        {role === 'vendor' && chat && <button onClick={() => setProfile(true)} className="flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"><User className="h-3.5 w-3.5" />Profile</button>}
      </header>

      {role === 'vendor' && chat && (
        <button onClick={() => setKOpen(true)} className="flex items-center gap-3 border-b border-amber-300 bg-gradient-to-r from-amber-100 to-amber-50 px-4 py-2.5 text-left">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-400 text-indigo-950"><Sparkles className="h-4 w-4" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-indigo-950">Analyze Kundli</span>
            <span className="block truncate text-xs text-slate-600">{!kundli ? 'Making the kundli…' : kundli.complete ? [kundli.lagna && `Lagna ${kundli.lagna.sign}`, `Rashi ${kundli.moonSign.sign}`, kundli.dasha.list.find((d) => d.current) && `${kundli.dasha.list.find((d) => d.current).lord} dasha`].filter(Boolean).join(' · ') : kundli.failed ? 'Could not load right now' : 'Birth details are incomplete'}</span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-indigo-950" />
        </button>
      )}

      <div translate="no" className="flex-1 space-y-2 overflow-y-auto px-3 py-4">
        {chat && messages.length === 0 && <p className="mx-auto mt-10 max-w-xs text-center text-sm text-slate-500">{chat.open ? 'Say hello to start the conversation.' : 'No messages were sent in this session.'}</p>}
        {messages.map((m) => {
          const own = m.senderRole === mine
          return (
            <div key={m._id} className={cn('flex', own ? 'justify-end' : 'justify-start')}>
              <div className={cn('max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-sm', own ? 'rounded-br-md bg-indigo-700 text-white' : 'rounded-bl-md bg-white text-slate-800 ring-1 ring-slate-200')}>
                {m.kind === 'birth' && <p className={cn('mb-1 text-[10px] font-semibold uppercase tracking-wide', own ? 'text-amber-200' : 'text-amber-700')}>Birth details · sent automatically</p>}
                <p className="whitespace-pre-wrap break-words">{m.text}</p>
                {m.kind === 'birth' && role === 'vendor' && <button onClick={() => setKOpen(true)} className="my-1.5 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-2 text-[13px] font-semibold text-indigo-950"><Sparkles className="h-4 w-4" />Analyze Kundli</button>}
                <p className={cn('mt-0.5 text-right text-[10px]', own ? 'text-white/60' : 'text-slate-400')}>{time(m.createdAt)}</p>
              </div>
            </div>
          )
        })}
        <div ref={endRef} />
      </div>

      {chat && (!chat.open && !timeOver || clock.ended) ? (
        <div className="border-t border-slate-200 bg-white px-4 py-4 text-center text-sm text-slate-500">
          <p className="flex items-center justify-center gap-2"><Lock className="h-4 w-4" />This session is over, so the chat is read-only.</p>
          {role === 'user' && chat.peer.id && (
            <div className="mt-3 rounded-2xl bg-amber-50 p-3 ring-1 ring-amber-200">
              <p className="text-slate-700">Aur sawaal hain? <b>{chat.peer.name}</b> se baat jaari rakhein.</p>
              <button onClick={() => navigate(`/user/astrology/astrologers/${chat.peer.id}`)} className="mt-2 w-full rounded-xl bg-amber-400 py-2.5 font-semibold text-indigo-950">Continue chat</button>
            </div>
          )}
        </div>
      ) : timeOver ? (
        <div className="space-y-2 border-t border-slate-200 bg-white px-4 py-4 text-center text-sm">
          {role === 'user' ? (
            <>
              <p className="text-slate-700">Your session time is over{graceLeft > 0 && <> · closes in <b className="text-rose-600">{mmss(graceLeft)}</b></>}.</p>
              <button onClick={() => setSheet(true)} className="rounded-xl bg-amber-400 px-5 py-2.5 font-semibold text-indigo-950">Continue or end session</button>
            </>
          ) : (
            <>
              <p className="text-slate-700">Time is over. Waiting for the user to add more time{graceLeft > 0 && <> · closes in <b className="text-rose-600">{mmss(graceLeft)}</b></>}.</p>
              <button disabled={busy} onClick={() => endSession()} className="rounded-xl border border-slate-300 px-5 py-2 font-medium text-slate-700">End session now</button>
            </>
          )}
        </div>
      ) : (
        <div className="border-t border-slate-200 bg-white pb-[max(env(safe-area-inset-bottom),14px)]">
          <div className="no-scrollbar flex gap-2 overflow-x-auto px-3 pt-2.5">
            {suggestions.map((s) => (
              <button key={s} type="button" onClick={() => setText(s)} className="shrink-0 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 active:scale-95">{s}</button>
            ))}
          </div>
          <form onSubmit={send} className="flex items-end gap-2 p-3">
            <textarea rows={1} value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) send(e) }} placeholder="Type a message…" className="max-h-28 min-h-[44px] flex-1 resize-none rounded-2xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200" />
            <button type="submit" disabled={!text.trim() || sending || !canType} aria-label="Send" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-700 text-white disabled:opacity-40"><Send className="h-5 w-5" /></button>
          </form>
          {role === 'user' && <div className="flex justify-center gap-4 pb-2 text-xs"><button onClick={() => setSheet('add')} className="font-semibold text-indigo-700">+ Add time</button></div>}
        </div>
      )}
      {error && chat && <p className="bg-rose-50 px-4 py-2 text-center text-xs text-rose-700">{error}</p>}
      {sheet && role === 'user' && chat && quotes.length > 0 && <TimeUpSheet chat={chat} quotes={quotes} graceLeft={graceLeft} busy={busy} closable={sheet === 'add'} onClose={() => setSheet(false)} onExtend={extend} onEnd={endSession} />}
      {profile && <CustomerProfileModal bookingId={id} onClose={() => setProfile(false)} />}
      {role === 'vendor' && kOpen && <KundliDesk bookingId={id} data={kundli} onClose={() => setKOpen(false)} status={chat && !clock.ended && left !== null ? (timeOver ? 'Time over' : mmss(left)) : null} onUse={canType ? (line) => setText((t) => `${t ? `${t.trimEnd()}\n` : ''}${line}`.slice(0, 1000)) : undefined} />}
    </div>
  )
}

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { X } from 'lucide-react'
import DesignedMessage from '@/shared/components/DesignedMessage'
import { appAPI } from '@/services/api'
import { getSocket, onReconnect } from './socket'
import { installAudioUnlock, playNotification, playMessage, playRing, startRingtone, stopRingtone, audioReady, unlockAudio } from './sounds'
import IncomingCall from './IncomingCall'
import { enablePush, registerPush, pushSupported } from './push'
import { canInstall, installApp, onInstallChange } from './install'
import IncomingRequest from './IncomingRequest'
import { keepHindi } from '@/i18n/translate'
import { mapPartnerLink, partnerBase } from '@/shared/utils/partnerBase'

const Ctx = createContext(null)
export const useRealtime = () => useContext(Ctx)

/** Live layer for one mode: notification sound + toast + bell data, and (user / vendor) the incoming-call ring. */
export function RealtimeProvider({ role }) {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [unread, setUnread] = useState(0)
  const [arrived, setArrived] = useState(0) // goes up when something new happens on the server, not when the old list loads
  const [incoming, setIncoming] = useState(null)
  const [soundLocked, setSoundLocked] = useState(!audioReady()) // the browser keeps ringing silent until the page is tapped once
  const [request, setRequest] = useState(null) // astrologer: a user wants a consultation now
  const [installable, setInstallable] = useState(canInstall)
  const [message, setMessage] = useState(null) // a designed broadcast being shown as a card
  const [newOrder, setNewOrder] = useState(null) // admin / seller: rings until someone answers it
  const orderTimer = useRef(null)
  const quiet = useCallback(() => { clearTimeout(orderTimer.current); stopRingtone(); setNewOrder(null) }, [])
  const requestRef = useRef(null)
  requestRef.current = request
  const incomingRef = useRef(null)
  incomingRef.current = incoming
  const itemsRef = useRef([])
  itemsRef.current = items
  const base = `/${role}`
  const canCall = role === 'user' || role === 'vendor'

  useEffect(() => {
    installAudioUnlock()
    // an installed app (or a site allowed to play sound) needs no tap: start the sound right away
    unlockAudio().then((ok) => ok && setSoundLocked(false))
  }, [])
  useEffect(() => onInstallChange(setInstallable), [])
  // a phone can switch the sound off again while the app is in the background: offer the tap once more
  useEffect(() => {
    const check = () => { if (!document.hidden) unlockAudio().then((ok) => setSoundLocked(!ok)) }
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [])
  useEffect(() => {
    if (!soundLocked) return undefined
    const t = setInterval(() => { if (audioReady()) setSoundLocked(false) }, 500)
    return () => clearInterval(t)
  }, [soundLocked])

  // phone notifications: register quietly if already allowed, otherwise offer once (the browser needs a tap to ask)
  useEffect(() => {
    if (!pushSupported()) return
    if (Notification.permission === 'granted') registerPush(role).catch((e) => console.warn('push:', e.message))
    else if (Notification.permission === 'default' && !sessionStorage.getItem('as_push_asked')) {
      sessionStorage.setItem('as_push_asked', '1')
      toast('🔔 Get messages on your phone', { description: 'Turn on notifications to receive them even when the app is closed.', duration: 15000, position: role === 'admin' ? 'bottom-right' : undefined, action: { label: 'Turn on', onClick: () => enablePush(role).then(() => toast.success('Notifications are on')).catch((e) => toast.error(e.message)) } })
    }
  }, [role])

  // opened by tapping an "incoming call" notification: the live event was missed, so ask whether it is still ringing
  useEffect(() => {
    if (role !== 'user' && role !== 'vendor') return
    const callId = new URLSearchParams(window.location.search).get('call')
    if (!callId) return
    appAPI.get(`/${role}/calls/${callId}`).then((c) => {
      if (c.status !== 'ringing' || c.me !== 'callee') return
      setIncoming({ callId, mode: c.mode, from: c.peer })
      startRingtone()
    }).catch(() => {})
  }, [role])

  // today's message that arrived while the app was closed still opens as a card, once
  const refresh = useCallback(() => appAPI.get(`${base}/notifications`).then((d) => {
    setItems(d.items); setUnread(d.unread)
    const today = d.items.filter((n) => n.type === 'daily' && !n.readAt && new Date(n.createdAt).toDateString() === new Date().toDateString())
    // one that stays comes back every time the app is opened, until the person closes it
    const staying = today.find((n) => n.stay && localStorage.getItem('as_daily_closed') !== n._id)
    if (staying) return setMessage((shown) => shown || staying)
    const daily = today.find((n) => !n.stay)
    if (daily && localStorage.getItem('as_daily_seen') !== daily._id) { localStorage.setItem('as_daily_seen', daily._id); setMessage(daily) }
  }).catch(() => {}), [base])
  useEffect(() => { refresh() }, [refresh])

  useEffect(() => {
    const socket = getSocket(role)
    const onNotification = (n) => {
      setItems((l) => [n, ...l].slice(0, 30))
      setUnread((c) => c + 1)
      setArrived((c) => c + 1)
      // already looking at this chat: the chat screen plays its own message sound, no toast / chime on top
      if (n.type === 'chat' && n.link && window.location.pathname === mapPartnerLink(n.link)) return
      if (n.type === 'new_order' && role !== 'user') {
        setNewOrder(n)
        startRingtone()
        clearTimeout(orderTimer.current)
        orderTimer.current = setTimeout(quiet, 60_000)
        return
      }
      // chat messages have their own sound below (one for every message, while this notification comes once per burst).
      // A new booking for later rings for a few seconds; one for right now already rings with its accept screen.
      if (role === 'vendor' && (n.ring || n.title === 'New consultation request')) {
        if (!requestRef.current) { startRingtone(); clearTimeout(orderTimer.current); orderTimer.current = setTimeout(() => { if (!requestRef.current && !incomingRef.current) stopRingtone() }, 6000) }
      } else if (n.type !== 'chat' && !n.tune) playNotification() // the results of calls (missed, declined, ended) get the chime too; a message with its own ring plays that with its card
      if (n.type === 'daily' && !n.stay) localStorage.setItem('as_daily_seen', n._id)
      if (n.theme) return setMessage(n) // designed messages pop up as a card
      toast(<span {...keepHindi(n.title)}>{n.title}</span>, { description: n.body && <span {...keepHindi(n.body)}>{n.body}</span>, action: n.link ? { label: 'View', onClick: () => navigate(role === 'vendor' ? mapPartnerLink(n.link) : n.link) } : undefined })
    }
    const dismiss = (p) => { if (incomingRef.current?.callId === p.callId) { stopRingtone(); setIncoming(null) } }
    const onIncoming = (c) => { setIncoming(c); startRingtone() }
    let requestTimer
    const onRequest = (r) => { setRequest(r); startRingtone(); clearTimeout(requestTimer); requestTimer = setTimeout(() => { stopRingtone(); setRequest(null) }, 45000) }
    // every message from the other person makes a sound, wherever they are in the app (the open chat plays its own)
    const onChatMessage = (m) => {
      if (role === 'admin' || m.senderRole === (role === 'user' ? 'USER' : 'VENDOR')) return
      if (!window.location.pathname.endsWith(`/chat/${m.booking}`)) playMessage('in')
    }
    socket.on('chat:message', onChatMessage)
    socket.on('notification', onNotification)
    if (role === 'vendor') socket.on('booking:request', onRequest)
    const stopReconnect = onReconnect(socket, () => { refresh(); setArrived((c) => c + 1) }) // catch up on anything missed while offline
    if (canCall) {
      socket.on('call:incoming', onIncoming)
      socket.on('call:cancelled', dismiss)
      socket.on('call:handled', dismiss)
    }
    return () => {
      clearTimeout(requestTimer)
      clearTimeout(orderTimer.current)
      socket.off('booking:request', onRequest)
      socket.off('notification', onNotification)
      socket.off('chat:message', onChatMessage)
      stopReconnect()
      socket.off('call:incoming', onIncoming)
      socket.off('call:cancelled', dismiss)
      socket.off('call:handled', dismiss)
      stopRingtone()
    }
  }, [role, canCall, navigate, refresh, quiet])

  const value = useMemo(() => ({
    role, items, unread, incoming, arrived,
    showMessage: (n) => setMessage({ ...n, tune: '', stay: false }), // opened from the bell: an ordinary card, without the ring
    markAllRead: async () => { setUnread(0); setItems((l) => l.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() }))); await appAPI.post(`${base}/notifications/read-all`).catch(() => {}) },
    clearAll: async () => { setUnread(0); setItems([]); await appAPI.delete(`${base}/notifications`).catch(() => {}) },
    markRead: async (id) => {
      if (itemsRef.current.find((n) => n._id === id && !n.readAt)) {
        setUnread((c) => Math.max(0, c - 1))
        setItems((l) => l.map((n) => (n._id === id ? { ...n, readAt: new Date().toISOString() } : n)))
      }
      await appAPI.post(`${base}/notifications/${id}/read`).catch(() => {})
    },
    acceptRequest: async () => {
      const r = requestRef.current
      stopRingtone(); setRequest(null); setMessage(null)
      try {
        const b = await appAPI.post(`${base}/bookings/${r.bookingId}/accept`)
        // audio / video: the call has already been started, so go straight to it
        navigate(b.callId ? `${partnerBase()}/call/${b.callId}` : b.mode === 'chat' ? `${partnerBase()}/chat/${b._id}` : `${partnerBase()}/consultations`)
      } catch (e) { toast.error(e?.response?.data?.message || 'This request is no longer available') }
    },
    rejectRequest: async () => {
      const r = requestRef.current
      stopRingtone(); setRequest(null)
      await appAPI.post(`${base}/bookings/${r.bookingId}/reject`).then(() => toast.success('Request rejected. The user is refunded.')).catch(() => {})
    },
    accept: async () => {
      const c = incomingRef.current
      stopRingtone(); setIncoming(null); setMessage(null) // no card over the call; an unread daily message comes back later
      try { await appAPI.post(`${base}/calls/${c.callId}/answer`); navigate(`${role === 'vendor' ? partnerBase() : base}/call/${c.callId}`) } catch (e) { toast.error(e?.response?.data?.message || 'Call is no longer available') }
    },
    decline: async () => {
      const c = incomingRef.current
      stopRingtone(); setIncoming(null)
      await appAPI.post(`${base}/calls/${c.callId}/decline`).catch(() => {})
    },
  }), [role, items, unread, incoming, arrived, base, navigate])

  // a card with a video is heard through the video, not the ring on top of it
  const ringFor = message?.tune && !message.videoUrl && !incoming && !request ? message._id : ''
  useEffect(() => (ringFor ? playRing(message.tune, message.tuneText) : undefined), [ringFor]) // eslint-disable-line react-hooks/exhaustive-deps
  const closeMessage = () => {
    if (message.stay) { localStorage.setItem('as_daily_closed', message._id); value.markRead(message._id) }
    setMessage(null)
  }

  return (
    <Ctx.Provider value={value}>
      {soundLocked && (role === 'vendor' || role === 'user') && (
        <div className="fixed inset-x-0 top-0 z-[90] mx-auto flex w-full max-w-md items-stretch bg-amber-400 text-[13px] font-bold text-indigo-950 shadow-lg">
          <button type="button" onClick={() => unlockAudio().then((ok) => ok && setSoundLocked(false))} className="flex flex-1 items-center justify-center gap-2 px-4 py-2.5">
            🔔 Tap here to turn on the ring sound for {role === 'vendor' ? 'requests and calls' : 'calls'}
          </button>
          {installable && <button type="button" onClick={installApp} className="shrink-0 bg-indigo-950 px-3 text-[12px] text-amber-300">Install app<span className="block text-[10px] font-medium text-white/70">no tap next time</span></button>}
        </div>
      )}
      <Outlet />
      {message && !incoming && !request && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/70 p-5" onMouseDown={() => !message.stay && setMessage(null)}>
          <div className="relative w-full max-w-sm" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={message.title}>
            {/* outside the scrolling part, so it is always in reach: a message that stays closes only here */}
            <button onClick={closeMessage} aria-label="Close" className="absolute right-3 top-3 z-10 rounded-full bg-black/45 p-1.5 text-white"><X className="h-4 w-4" /></button>
            <div className="no-scrollbar max-h-[90vh] overflow-y-auto rounded-3xl"><DesignedMessage
              message={message}
              onVideoError={() => setMessage((m) => m && { ...m, videoUrl: '' })} // an ordinary card then, with its ring
              onAction={() => {
                const { _id, link } = message
                setMessage(null)
                value.markRead(_id)
                if (/^https:/.test(link)) window.open(link, '_blank', 'noopener')
                else navigate(role === 'vendor' ? mapPartnerLink(link) : link)
              }}
            /></div>
          </div>
        </div>
      )}
      {newOrder && !incoming && !request && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/70 p-5">
          <div role="alertdialog" aria-label={newOrder.title} className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <p className="animate-bounce text-5xl" aria-hidden>🛍️</p>
            <h2 {...keepHindi(newOrder.title)} className="mt-2 text-xl font-bold text-slate-900">{newOrder.title}</h2>
            <p {...keepHindi(newOrder.body)} className="mt-1 text-sm text-slate-600">{newOrder.body}</p>
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={quiet} className="flex-1 rounded-xl border border-slate-200 py-3 font-semibold text-slate-700">Stop ringing</button>
              <button type="button" onClick={() => { const { _id, link } = newOrder; quiet(); value.markRead(_id); navigate(role === 'vendor' ? mapPartnerLink(link) : link) }} className="flex-1 rounded-xl bg-emerald-600 py-3 font-semibold text-white">View order</button>
            </div>
          </div>
        </div>
      )}
      {request && role === 'vendor' && !incoming && <IncomingRequest request={request} onAccept={value.acceptRequest} onReject={value.rejectRequest} />}
      {incoming && <IncomingCall call={incoming} onAccept={value.accept} onDecline={value.decline} />}
    </Ctx.Provider>
  )
}

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { X } from 'lucide-react'
import DesignedMessage from '@/shared/components/DesignedMessage'
import { appAPI } from '@/services/api'
import { getSocket } from './socket'
import { installAudioUnlock, playNotification, startRingtone, stopRingtone } from './sounds'
import IncomingCall from './IncomingCall'
import { enablePush, registerPush, pushSupported } from './push'
import IncomingRequest from './IncomingRequest'
import { mapPartnerLink, partnerBase } from '@/shared/utils/partnerBase'

const Ctx = createContext(null)
export const useRealtime = () => useContext(Ctx)

/** Live layer for one mode: notification sound + toast + bell data, and (user / vendor) the incoming-call ring. */
export function RealtimeProvider({ role }) {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [unread, setUnread] = useState(0)
  const [incoming, setIncoming] = useState(null)
  const [request, setRequest] = useState(null) // astrologer: a user wants a consultation now
  const [message, setMessage] = useState(null) // a designed broadcast being shown as a card
  const requestRef = useRef(null)
  requestRef.current = request
  const incomingRef = useRef(null)
  incomingRef.current = incoming
  const itemsRef = useRef([])
  itemsRef.current = items
  const base = `/${role}`
  const canCall = role === 'user' || role === 'vendor'

  useEffect(() => { installAudioUnlock() }, [])

  // phone notifications: register quietly if already allowed, otherwise offer once (the browser needs a tap to ask)
  useEffect(() => {
    if (!pushSupported()) return
    if (Notification.permission === 'granted') registerPush(role).catch((e) => console.warn('push:', e.message))
    else if (Notification.permission === 'default' && !sessionStorage.getItem('as_push_asked')) {
      sessionStorage.setItem('as_push_asked', '1')
      toast('🔔 Get messages on your phone', { description: 'Turn on notifications to receive them even when the app is closed.', duration: 15000, action: { label: 'Turn on', onClick: () => enablePush(role).then(() => toast.success('Notifications are on')).catch((e) => toast.error(e.message)) } })
    }
  }, [role])

  // today's message that arrived while the app was closed still opens as a card, once
  const refresh = useCallback(() => appAPI.get(`${base}/notifications`).then((d) => {
    setItems(d.items); setUnread(d.unread)
    const daily = d.items.find((n) => n.type === 'daily' && !n.readAt && new Date(n.createdAt).toDateString() === new Date().toDateString())
    if (daily && localStorage.getItem('as_daily_seen') !== daily._id) { localStorage.setItem('as_daily_seen', daily._id); setMessage(daily) }
  }).catch(() => {}), [base])
  useEffect(() => { refresh() }, [refresh])

  useEffect(() => {
    const socket = getSocket(role)
    const onNotification = (n) => {
      setItems((l) => [n, ...l].slice(0, 30))
      setUnread((c) => c + 1)
      // already looking at this chat: the chat screen plays its own message sound, no toast / chime on top
      if (n.type === 'chat' && n.link && window.location.pathname === mapPartnerLink(n.link)) return
      playNotification() // an incoming call rings on its own; the results of calls (missed, declined, ended) get the chime too
      if (n.type === 'daily') localStorage.setItem('as_daily_seen', n._id)
      if (n.theme) return setMessage(n) // designed messages pop up as a card
      toast(n.title, { description: n.body, action: n.link ? { label: 'View', onClick: () => navigate(role === 'vendor' ? mapPartnerLink(n.link) : n.link) } : undefined })
    }
    const dismiss = (p) => { if (incomingRef.current?.callId === p.callId) { stopRingtone(); setIncoming(null) } }
    const onIncoming = (c) => { setIncoming(c); startRingtone() }
    let requestTimer
    const onRequest = (r) => { setRequest(r); startRingtone(); clearTimeout(requestTimer); requestTimer = setTimeout(() => { stopRingtone(); setRequest(null) }, 45000) }
    socket.on('notification', onNotification)
    if (role === 'vendor') socket.on('booking:request', onRequest)
    socket.on('connect', refresh) // catch up on anything missed while offline
    if (canCall) {
      socket.on('call:incoming', onIncoming)
      socket.on('call:cancelled', dismiss)
      socket.on('call:handled', dismiss)
    }
    return () => {
      clearTimeout(requestTimer)
      socket.off('booking:request', onRequest)
      socket.off('notification', onNotification)
      socket.off('connect', refresh)
      socket.off('call:incoming', onIncoming)
      socket.off('call:cancelled', dismiss)
      socket.off('call:handled', dismiss)
      stopRingtone()
    }
  }, [role, canCall, navigate, refresh])

  const value = useMemo(() => ({
    role, items, unread, incoming,
    showMessage: setMessage,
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
      stopRingtone(); setRequest(null)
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
      stopRingtone(); setIncoming(null)
      try { await appAPI.post(`${base}/calls/${c.callId}/answer`); navigate(`${role === 'vendor' ? partnerBase() : base}/call/${c.callId}`) } catch (e) { toast.error(e?.response?.data?.message || 'Call is no longer available') }
    },
    decline: async () => {
      const c = incomingRef.current
      stopRingtone(); setIncoming(null)
      await appAPI.post(`${base}/calls/${c.callId}/decline`).catch(() => {})
    },
  }), [role, items, unread, incoming, base, navigate])

  return (
    <Ctx.Provider value={value}>
      <Outlet />
      {message && !incoming && !request && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/70 p-5" onMouseDown={() => setMessage(null)}>
          <div className="relative max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-3xl" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={message.title}>
            <button onClick={() => setMessage(null)} aria-label="Close" className="absolute right-3 top-3 z-10 rounded-full bg-black/45 p-1.5 text-white"><X className="h-4 w-4" /></button>
            <DesignedMessage
              message={message}
              onAction={() => {
                const { _id, link } = message
                setMessage(null)
                value.markRead(_id)
                if (/^https:/.test(link)) window.open(link, '_blank', 'noopener')
                else navigate(role === 'vendor' ? mapPartnerLink(link) : link)
              }}
            />
          </div>
        </div>
      )}
      {request && role === 'vendor' && !incoming && <IncomingRequest request={request} onAccept={value.acceptRequest} onReject={value.rejectRequest} />}
      {incoming && <IncomingCall call={incoming} onAccept={value.accept} onDecline={value.decline} />}
    </Ctx.Provider>
  )
}

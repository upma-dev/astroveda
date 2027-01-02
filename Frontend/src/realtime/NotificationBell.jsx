import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, CheckCheck, Trash2 } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { useRealtime } from './RealtimeProvider'
import { toast } from 'sonner'
import { enablePush, pushSupported } from './push'
import { mapPartnerLink } from '@/shared/utils/partnerBase'
import { keepHindi } from '@/i18n/translate'
import { MESSAGE_THEMES } from '@/shared/components/DesignedMessage'

const ago = (d) => {
  const s = Math.max(1, Math.round((Date.now() - new Date(d).getTime()) / 1000))
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} h ago`
  return `${Math.round(s / 86400)} d ago`
}

/** Bell with unread badge and a dropdown feed. `tone="dark"` for dark headers. */
export default function NotificationBell({ tone = 'light', className, buttonClass }) {
  const rt = useRealtime()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])
  if (!rt) return null

  const go = (n) => {
    rt.markRead(n._id); setOpen(false)
    if (n.theme) return rt.showMessage(n)
    if (/^https:/.test(n.link)) return window.open(n.link, '_blank', 'noopener')
    if (n.link) navigate(rt.role === 'vendor' ? mapPartnerLink(n.link) : n.link)
  }

  return (
    <div className={cn('relative', className)} ref={ref}>
      <motion.button whileTap={{ scale: 0.9 }} onClick={() => setOpen((o) => !o)} aria-label="Notifications" className={cn(buttonClass || cn('relative flex h-9 w-9 items-center justify-center rounded-full', tone === 'dark' ? 'bg-white/10 text-white ring-1 ring-white/15' : 'border border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100'))}>
        <Bell className="h-4 w-4" />
        <AnimatePresence>
          {rt.unread > 0 && <motion.span key={rt.unread} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{rt.unread > 99 ? '99+' : rt.unread}</motion.span>}
        </AnimatePresence>
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="absolute right-0 z-[70] mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <p className="text-sm font-semibold">Notifications</p>
              <div className="flex items-center gap-3">
                {rt.unread > 0 && <button onClick={rt.markAllRead} className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600"><CheckCheck className="h-3.5 w-3.5" />Mark all read</button>}
                {rt.items.length > 0 && <button onClick={rt.clearAll} className="inline-flex items-center gap-1 text-xs font-medium text-rose-600"><Trash2 className="h-3.5 w-3.5" />Clear all</button>}
              </div>
            </div>
            {pushSupported() && Notification.permission !== 'granted' && (
              <button onClick={() => enablePush(rt.role).then(() => { toast.success('Notifications are on'); setOpen(false) }).catch((e) => toast.error(e.message))} className="block w-full bg-amber-50 px-4 py-2.5 text-left text-xs font-semibold text-amber-800">🔔 Turn on phone notifications</button>
            )}
            <ul className="max-h-96 overflow-y-auto">
              {rt.items.length === 0 && <li className="px-4 py-10 text-center text-sm text-slate-500">Nothing yet</li>}
              {rt.items.map((n) => (
                <li key={n._id}>
                  {n.theme ? (
                    <button onClick={() => go(n)} className={cn('mx-2 my-1.5 flex w-[calc(100%-1rem)] items-center gap-3 rounded-2xl bg-gradient-to-br px-3 py-3 text-left shadow', (MESSAGE_THEMES[n.theme] || MESSAGE_THEMES.royal).card)}>
                      <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/25 text-xl">{n.emoji || '✨'}</span>
                      <span className="min-w-0 flex-1">
                        <span {...keepHindi(n.title)} className="block text-[13px] font-bold">{n.title}</span>
                        <span {...keepHindi(n.body)} className="line-clamp-2 block whitespace-pre-line text-xs opacity-90">{n.body}</span>
                        <span className="text-[11px] opacity-70">{ago(n.createdAt)}{!n.readAt && ' · New'}</span>
                      </span>
                    </button>
                  ) : (
                  <button onClick={() => go(n)} className={cn('flex w-full gap-3 px-4 py-3 text-left hover:bg-slate-50', !n.readAt && 'bg-indigo-50/60')}>
                    <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.readAt ? 'bg-transparent' : 'bg-indigo-500')} />
                    <span className="min-w-0 flex-1">
                      <span {...keepHindi(n.title)} className="block text-[13px] font-semibold text-slate-900">{n.title}</span>
                      {n.body && <span {...keepHindi(n.body)} className="block truncate text-xs text-slate-600">{n.body}</span>}
                      <span className="text-[11px] text-slate-400">{ago(n.createdAt)}</span>
                    </span>
                  </button>
                  )}
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

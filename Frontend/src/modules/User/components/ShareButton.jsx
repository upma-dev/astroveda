import { useState } from 'react'
import { Loader2, Share2, X, Link as LinkIcon, MessageCircle, Send, Mail, MessageSquare, Facebook, Twitter, MoreHorizontal } from 'lucide-react'
import { toast } from 'sonner'
import api from '@/services/api/axios'
import { apiError } from '@/services/api'
import { currentLanguage } from '@/i18n/translate'

/**
 * "Share" under a report. Opening it makes a link to this report (the same one anybody can open without logging in);
 * the sheet then has the social apps, e-mail, SMS, copy link and the phone's own share menu.
 */
export default function ShareButton({ body, kind = 'kundli', text = 'Check my Kundli report on Astro Samadhan' }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [link, setLink] = useState('')

  const show = async () => {
    setBusy(true)
    try {
      const { data } = await api.post('/user/kundli/share', { ...body, kind, lang: currentLanguage() })
      setLink(data.data.url)
      setOpen(true)
    } catch (e) { toast.error(apiError(e, 'Could not make the link')) } finally { setBusy(false) }
  }

  const message = `${text}\n${link}`
  const enc = encodeURIComponent
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); toast.success('Link copied') } catch { toast.error('Could not copy the link') }
    setOpen(false)
  }
  const more = async () => {
    setOpen(false)
    try { await navigator.share({ title: 'Astro Samadhan', text, url: link }) } catch { /* the person closed it */ }
  }
  const go = (href) => { window.open(href, '_blank', 'noopener'); setOpen(false) }
  const apps = [
    { name: 'WhatsApp', icon: MessageCircle, color: 'bg-green-500', run: () => go(`https://wa.me/?text=${enc(message)}`) },
    { name: 'Telegram', icon: Send, color: 'bg-sky-500', run: () => go(`https://t.me/share/url?url=${enc(link)}&text=${enc(text)}`) },
    { name: 'Facebook', icon: Facebook, color: 'bg-blue-600', run: () => go(`https://www.facebook.com/sharer/sharer.php?u=${enc(link)}`) },
    { name: 'X', icon: Twitter, color: 'bg-slate-900', run: () => go(`https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(link)}`) },
    { name: 'Email', icon: Mail, color: 'bg-rose-500', run: () => { window.location.href = `mailto:?subject=${enc('Astro Samadhan')}&body=${enc(message)}`; setOpen(false) } },
    { name: 'SMS', icon: MessageSquare, color: 'bg-emerald-600', run: () => { window.location.href = `sms:?body=${enc(message)}`; setOpen(false) } },
    { name: 'Copy link', icon: LinkIcon, color: 'bg-amber-500', run: copy },
    ...(navigator.share ? [{ name: 'More', icon: MoreHorizontal, color: 'bg-indigo-700', run: more }] : []),
  ]

  return (
    <>
      <button onClick={show} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-[14px] font-semibold text-indigo-900 ring-1 ring-amber-300 disabled:opacity-60">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}{busy ? 'Making link…' : 'Share'}</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md rounded-t-3xl bg-white p-4 pb-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between"><b className="text-[15px] text-indigo-950">Share</b><button onClick={() => setOpen(false)} aria-label="Close"><X className="h-5 w-5 text-slate-500" /></button></div>
            <div className="grid grid-cols-4 gap-3">
              {apps.map(({ name, icon: Icon, color, run }) => (
                <button key={name} onClick={run} className="flex flex-col items-center gap-1.5 text-[11px] font-medium text-slate-700">
                  <span className={`flex h-12 w-12 items-center justify-center rounded-full text-white ${color}`}><Icon className="h-5 w-5" /></span>{name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

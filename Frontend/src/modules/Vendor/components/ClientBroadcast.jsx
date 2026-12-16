import { useState } from 'react'
import { Send } from 'lucide-react'
import { toast } from 'sonner'
import { appAPI, apiError } from '@/services/api'
import { Button, inputClass } from '@/shared/components/ui'

/** Shown when the astrologer's plan includes broadcasts: one message to everyone who has consulted them. */
export default function ClientBroadcast({ quota, onSent }) {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const left = Math.max(0, quota.limit - quota.used)

  const send = async () => {
    setBusy(true)
    try {
      const { recipients } = await appAPI.post('/vendor/broadcast', { title, body })
      toast.success(`Sent to ${recipients} client${recipients === 1 ? '' : 's'}`)
      setTitle(''); setBody('')
      await onSent()
    } catch (e) {
      toast.error(apiError(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mb-5 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <p className="font-semibold text-slate-900">Message your clients</p>
      <p className="mb-3 text-xs text-slate-500">Everyone who has consulted you gets it in their app. {left} of {quota.limit} left today.</p>
      <div className="space-y-2">
        <input className={inputClass} maxLength={80} placeholder="Title, e.g. Special Navratri slots" aria-label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea className={inputClass} rows={3} maxLength={500} placeholder="Your message" aria-label="Message" value={body} onChange={(e) => setBody(e.target.value)} />
        <Button variant="gold" loading={busy} disabled={!left || !title.trim() || !body.trim()} onClick={send}><Send className="h-4 w-4" />Send</Button>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Send } from 'lucide-react'
import { toast } from 'sonner'
import useApi from '@/shared/hooks/useApi'
import { appAPI, apiError } from '@/services/api'
import { useRealtime } from '@/realtime/RealtimeProvider'
import { Badge, Button, inputClass } from '@/shared/components/ui'
import { formatDateTime } from '@/shared/utils/format'
import { cn } from '@/shared/utils/cn'
import { Spinner, ErrorNote } from '@user/components/common'

const LABEL = { open: ['pending', 'Sent'], answered: ['active', 'Replied'], closed: ['inactive', 'Closed'] }

/** Help from the store: start a conversation (about an order or anything else) and read the replies. */
export default function Support() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const orderId = params.get('order')
  const orderName = params.get('name')
  const { data, loading, error, reload } = useApi('/user/support')
  const latest = useRealtime()?.items?.[0]?._id
  useEffect(() => { if (latest) reload() }, [latest]) // eslint-disable-line react-hooks/exhaustive-deps
  const [openId, setOpenId] = useState('')
  const [form, setForm] = useState({ subject: orderName ? `Help with ${orderName}`.slice(0, 100) : (params.get('subject') || '').slice(0, 100), message: '' })
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)

  if (loading && !data) return <Spinner />
  if (!data) return <ErrorNote message={error} onRetry={reload} />
  const ticket = data.find((t) => t._id === openId)

  const send = async (fn, after) => {
    setBusy(true)
    try { await fn(); after(); await reload() } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }
  const start = (e) => {
    e.preventDefault()
    send(() => appAPI.post('/user/support', { ...form, orderId }), () => { setForm({ subject: '', message: '' }); setParams({}, { replace: true }); toast.success('Message sent. We will reply soon.') })
  }
  const answer = (e) => {
    e.preventDefault()
    send(() => appAPI.post(`/user/support/${ticket._id}/messages`, { message: reply }), () => setReply(''))
  }

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center gap-3">
        <button onClick={() => (ticket ? setOpenId('') : navigate(-1))} aria-label="Back" className="rounded-full bg-white p-2 text-slate-800 shadow"><ArrowLeft className="h-5 w-5" /></button>
        <h1 className="font-[Outfit] text-lg font-semibold text-indigo-950">{ticket ? ticket.subject : 'Help & support'}</h1>
      </div>

      {ticket ? (
        <>
          {ticket.orderName && <p className="text-xs text-slate-500">{ticket.orderName}</p>}
          <div className="space-y-2">
            {ticket.messages.map((m, i) => (
              <div key={i} className={cn('max-w-[85%] rounded-2xl p-3 text-sm', m.from === 'user' ? 'ml-auto bg-indigo-50 text-slate-800' : 'bg-white text-slate-800 ring-1 ring-slate-200')}>
                {m.from === 'admin' && <p className="text-[11px] font-bold text-emerald-600">Store</p>}
                <p className="whitespace-pre-line break-words">{m.text}</p>
                <p className="mt-1 text-[10px] text-slate-400">{formatDateTime(m.at)}</p>
              </div>
            ))}
          </div>
          <form onSubmit={answer} className="flex gap-2">
            <input className={inputClass} maxLength={1000} placeholder="Write a message" value={reply} onChange={(e) => setReply(e.target.value)} />
            <Button type="submit" variant="gold" loading={busy} disabled={!reply.trim()} aria-label="Send"><Send className="h-4 w-4" /></Button>
          </form>
        </>
      ) : (
        <>
          <form onSubmit={start} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-sm font-semibold text-slate-900">{orderName ? `About ${orderName}` : 'Send us a message'}</p>
            <input className={inputClass} maxLength={100} placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
            <textarea className={inputClass} rows={3} maxLength={1000} placeholder="Tell us the problem" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            <Button type="submit" variant="gold" loading={busy} disabled={!form.subject.trim() || !form.message.trim()}>Send</Button>
          </form>
          {data.map((t) => (
            <button key={t._id} onClick={() => setOpenId(t._id)} className="block w-full rounded-2xl border border-slate-200 bg-white p-4 text-left">
              <span className="flex items-center justify-between gap-2"><b className="truncate text-sm text-slate-900">{t.subject}</b><Badge value={LABEL[t.status][0]} label={LABEL[t.status][1]} /></span>
              <span className="mt-1 block truncate text-xs text-slate-500">{t.messages.at(-1)?.text}</span>
              <span className="block text-[11px] text-slate-400">{formatDateTime(t.updatedAt)}</span>
            </button>
          ))}
        </>
      )}
    </div>
  )
}

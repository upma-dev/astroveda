import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import { PageShell, Badge } from '@/shared/components/ui'
import { formatDateTime } from '@/shared/utils/format'
import { cn } from '@/shared/utils/cn'

/** Read-only transcript of one consultation chat, for the admin. */
export default function ChatTranscript() {
  const { id } = useParams()
  const { data, loading, error } = useApi(`/admin/astrology/chats/${id}`)
  return (
    <PageShell title="Chat transcript" subtitle={data ? `${data.booking.bookingId} · ${data.customer?.name} with ${data.astrologer?.name}` : ''} actions={<Link to="/admin/astrology/chats" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600"><ArrowLeft className="h-4 w-4" />Back to history</Link>}>
      {loading && <p className="text-slate-500">Loading…</p>}
      {error && <p className="text-rose-600">{error}</p>}
      {data && (
        <div className="mx-auto max-w-2xl rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 text-xs text-slate-500">
            <span>{data.customer?.name} {data.customer?.phone && `· ${data.customer.phone}`}</span>
            <Badge value={data.booking.status} />
          </div>
          <div className="space-y-2">
            {data.messages.length === 0 && <p className="py-6 text-center text-sm text-slate-400">No messages in this conversation.</p>}
            {data.messages.map((m) => {
              const user = m.senderRole === 'USER'
              return (
                <div key={m._id} className={cn('flex', user ? 'justify-start' : 'justify-end')}>
                  <div className={cn('max-w-[80%] rounded-2xl px-3.5 py-2 text-sm', user ? 'bg-slate-100 text-slate-800' : 'bg-indigo-700 text-white')}>
                    <p className={cn('mb-0.5 text-[10px] font-semibold uppercase tracking-wide', user ? 'text-slate-400' : 'text-white/60')}>{user ? data.customer?.name : data.astrologer?.name}</p>
                    <p className="whitespace-pre-wrap break-words">{m.text}</p>
                    <p className={cn('mt-0.5 text-right text-[10px]', user ? 'text-slate-400' : 'text-white/60')}>{formatDateTime(m.createdAt)}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </PageShell>
  )
}

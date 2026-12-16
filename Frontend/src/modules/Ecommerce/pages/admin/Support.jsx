import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { PageShell, Badge, Button, Modal, inputClass } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'
import { adminAPI, apiError } from '@/services/api'
import { useRealtime } from '@/realtime/RealtimeProvider'
import { formatDateTime } from '@/shared/utils/format'
import { cn } from '@/shared/utils/cn'

const URL_ = '/admin/ecommerce/support'
const LABEL = { open: ['pending', 'Needs reply'], answered: ['active', 'Replied'], closed: ['inactive', 'Closed'] }

/** One conversation, with the reply box. New messages from the customer appear while it is open. */
function Thread({ row, close, reload }) {
  const [t, setT] = useState(row)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const latest = useRealtime()?.items?.[0]?._id
  useEffect(() => { adminAPI.request('GET', `${URL_}/${row._id}`).then(setT).catch(() => {}) }, [row._id, latest])

  const post = async (path, body, done) => {
    setBusy(true)
    try { setT(await adminAPI.request('POST', `${URL_}/${row._id}/${path}`, body)); done?.(); reload?.() } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }

  return (
    <Modal wide title={t.subject} onClose={close} footer={<>
      <Button variant="outline" onClick={close}>Back</Button>
      {t.status !== 'closed' && <Button variant="danger" disabled={busy} onClick={() => post('close', {}, () => toast.success('Closed'))}>Close conversation</Button>}
    </>}>
      <p className="mb-3 text-sm text-slate-500">{t.customerName} · {t.customerPhone}{t.orderId && ` · Order ${t.orderId}`}</p>
      <div className="mb-3 max-h-80 space-y-2 overflow-y-auto">
        {t.messages.map((m, i) => (
          <div key={i} className={cn('max-w-[80%] rounded-xl p-3 text-sm', m.from === 'admin' ? 'ml-auto bg-indigo-50' : 'bg-slate-100')}>
            <p className="whitespace-pre-line break-words text-slate-800">{m.text}</p>
            <p className="mt-1 text-[11px] text-slate-400">{m.from === 'admin' ? 'You' : t.customerName} · {formatDateTime(m.at)}</p>
          </div>
        ))}
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); post('reply', { message: text }, () => setText('')) }}>
        <input className={inputClass} maxLength={1000} placeholder="Write a reply" value={text} onChange={(e) => setText(e.target.value)} />
        <Button type="submit" variant="gold" loading={busy} disabled={!text.trim()}>Send</Button>
      </form>
    </Modal>
  )
}

const config = {
  title: 'Messages',
  endpoint: URL_,
  searchPlaceholder: 'Search subject, customer, phone or order',
  exportName: false,
  filters: [{ key: 'status', label: 'statuses', options: ['open', 'answered', 'closed'] }],
  columns: [
    { key: 'customerName', label: 'Customer', type: 'avatar', sub: (r) => r.customerPhone },
    { key: 'subject', label: 'Subject', render: (r) => <div><p className="font-medium text-slate-900">{r.subject}</p><p className="max-w-xs truncate text-xs text-slate-500">{r.messages?.at(-1)?.text}</p></div>, text: (r) => r.subject },
    { key: 'orderId', label: 'Order', render: (r) => r.orderId || '—', text: (r) => r.orderId },
    { key: 'status', label: 'Status', render: (r) => <Badge value={LABEL[r.status][0]} label={LABEL[r.status][1]} />, text: (r) => r.status },
    { key: 'updatedAt', label: 'Last message', render: (r) => formatDateTime(r.updatedAt), text: (r) => formatDateTime(r.updatedAt) },
  ],
  actions: [{ label: 'Open', tone: 'primary', render: (row, close, reload) => <Thread row={row} close={close} reload={reload} /> }],
}

export default function Support() {
  return (
    <PageShell title="Customer Support" subtitle="Messages from shoppers about their orders">
      <ResourcePage config={config} />
    </PageShell>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Headset } from 'lucide-react'
import { toast } from 'sonner'
import useApi from '@/shared/hooks/useApi'
import { appAPI, apiError } from '@/services/api'
import { Badge, Button, Modal, inputClass } from '@/shared/components/ui'
import { formatDate, formatINR } from '@/shared/utils/format'
import { Spinner, ErrorNote, Empty } from '@user/components/common'

export default function Orders() {
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useApi('/user/orders', { page })
  const [ret, setRet] = useState(null) // { order, reason }
  const [busy, setBusy] = useState(false)

  const act = async (fn, ok) => {
    setBusy(true)
    try { await fn(); toast.success(ok); setRet(null); await reload() } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }

  if (loading && !data) return <Spinner />
  if (error) return <ErrorNote message={error} onRetry={reload} />

  return (
    <div className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <h1 className="font-[Outfit] text-xl font-semibold text-indigo-950">My orders</h1>
        <Link to="/user/shop/support" className="flex items-center gap-1 text-sm font-semibold text-indigo-600"><Headset className="h-4 w-4" />Help</Link>
      </div>
      {data.items.length === 0 && <Empty>You haven't ordered anything yet.</Empty>}
      <div className="space-y-3">
        {data.items.map((o) => (
          <div key={o._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between">
              <div><p className="font-semibold text-slate-900">{o.orderId}</p><p className="text-xs text-slate-500">{formatDate(o.createdAt)} · <span className="uppercase">{o.paymentMethod}</span> · {o.paymentStatus}</p></div>
              <Badge value={o.status} />
            </div>
            <ul className="mt-2 space-y-0.5 text-sm text-slate-700">
              {o.items.map((i, k) => <li key={k}>{i.qty} × {i.name}</li>)}
            </ul>
            {o.deliveryPartnerName && ['confirmed', 'shipped'].includes(o.status) && o.deliveryCode && (
              <div className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-slate-700">
                🛵 <b>{o.deliveryPartnerName}</b> will deliver it. Tell this code only when you receive the parcel:
                <span className="ml-2 font-[Outfit] text-lg font-bold tracking-widest text-slate-900">{o.deliveryCode}</span>
              </div>
            )}
            <div className="mt-2 flex items-end justify-between">
              <p className="text-xs text-slate-500">{o.courier && `${o.courier} · `}{o.awb && `AWB ${o.awb}`}{o.trackingUrl && <> · <a className="font-semibold text-indigo-600 underline" href={o.trackingUrl} target="_blank" rel="noreferrer">Courier site</a></>}</p>
              <p className="font-bold text-indigo-800">{formatINR(o.total)}</p>
            </div>
            <Link to={`/user/shop/orders/${o._id}`} className="mt-3 flex items-center justify-between rounded-xl bg-indigo-50 px-3 py-2.5 text-sm font-semibold text-indigo-800">
              <span>Track order{o.expectedDate && ['placed', 'confirmed', 'shipped'].includes(o.status) ? ` · by ${formatDate(o.expectedDate)}` : ''}</span><ChevronRight className="h-4 w-4" />
            </Link>
            <div className="mt-3 flex gap-2">
              {['placed', 'confirmed'].includes(o.status) && <Button size="sm" variant="outline" disabled={busy} onClick={() => act(() => appAPI.post(`/user/orders/${o._id}/cancel`), 'Order cancelled')}>Cancel order</Button>}
              {o.status === 'delivered' && <Button size="sm" variant="outline" onClick={() => setRet({ order: o, reason: '' })}>Return / refund</Button>}
            </div>
          </div>
        ))}
      </div>
      {data.pages > 1 && (
        <div className="mt-4 flex justify-between text-sm">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border bg-white px-4 py-2 disabled:opacity-40">Prev</button>
          <button disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border bg-white px-4 py-2 disabled:opacity-40">Next</button>
        </div>
      )}
      {ret && (
        <Modal title={`Return ${ret.order.orderId}`} onClose={() => setRet(null)} footer={<><Button variant="outline" onClick={() => setRet(null)}>Close</Button><Button variant="gold" loading={busy} disabled={!ret.reason.trim()} onClick={() => act(() => appAPI.post(`/user/orders/${ret.order._id}/return`, { reason: ret.reason }), 'Return requested')}>Request return</Button></>}>
          <textarea className={inputClass} rows={3} placeholder="Why do you want to return this order?" value={ret.reason} onChange={(e) => setRet({ ...ret, reason: e.target.value })} />
        </Modal>
      )}
    </div>
  )
}

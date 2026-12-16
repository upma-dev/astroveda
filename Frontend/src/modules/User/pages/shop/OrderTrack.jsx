import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Headset, Package, PackageCheck, ShoppingBag, Truck, Bike, X } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import { useRealtime } from '@/realtime/RealtimeProvider'
import { formatDate, formatDateTime, formatINR } from '@/shared/utils/format'
import { cn } from '@/shared/utils/cn'
import { Spinner, ErrorNote } from '@user/components/common'
import DeliveredActions from '@user/components/DeliveredActions'

/** The steps of one order, with the time each happened (where it was recorded). */
function stepsOf(o) {
  const at = (status) => o.history?.findLast((h) => h.status === status)?.at
  const reached = { placed: 1, confirmed: 2, shipped: 3, delivered: 5, return_requested: 5, returned: 5 }[o.status] || 1
  const done = o.outForDeliveryAt && reached === 3 ? 4 : reached
  const steps = [
    [ShoppingBag, 'Order placed', o.createdAt],
    [Package, 'Confirmed', at('confirmed')],
    [Truck, 'Picked up', at('shipped')],
    [Bike, 'Out for delivery', o.outForDeliveryAt],
    [PackageCheck, 'Delivered', o.deliveredAt],
  ]
  if (o.status === 'cancelled') return [{ Icon: ShoppingBag, label: 'Order placed', at: o.createdAt, done: true }, { Icon: X, label: 'Cancelled', at: at('cancelled'), done: true, bad: true }]
  return steps.map(([Icon, label, time], i) => ({ Icon, label, at: i < done ? time : null, done: i < done }))
}

export default function OrderTrack() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: o, loading, error, reload } = useApi(`/user/orders/${id}`)
  const latest = useRealtime()?.items?.[0]?._id
  useEffect(() => { if (latest) reload() }, [latest]) // eslint-disable-line react-hooks/exhaustive-deps

  if (loading && !o) return <Spinner />
  if (!o) return <ErrorNote message={error || 'Order not found'} onRetry={reload} />
  const steps = stepsOf(o)
  const open = ['placed', 'confirmed', 'shipped'].includes(o.status)
  const name = `${o.items[0]?.name || 'Your order'}${o.items.length > 1 ? ` +${o.items.length - 1} more` : ''}`

  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/user/shop/orders')} aria-label="Back" className="rounded-full bg-white p-2 text-slate-800 shadow"><ArrowLeft className="h-5 w-5" /></button>
        <div><h1 className="font-[Outfit] text-lg font-semibold text-indigo-950">{name}</h1><p className="text-xs text-slate-500">{formatINR(o.total)} · Order {o.orderId}</p></div>
      </div>

      {open && (
        <div className="rounded-2xl bg-emerald-50 p-4">
          <p className="text-xs font-semibold text-slate-500">Expected delivery</p>
          <p className="font-[Outfit] text-xl font-bold text-emerald-700">{o.expectedDate ? formatDate(o.expectedDate) : 'We will update the date soon'}</p>
          {o.trackingNote && <p className="mt-1 text-sm text-slate-700">{o.trackingNote}</p>}
        </div>
      )}

      <ol className="rounded-2xl border border-slate-200 bg-white p-4">
        {steps.map((s, i) => (
          <li key={s.label} className="relative flex gap-3 pb-6 last:pb-0">
            {i < steps.length - 1 && <span aria-hidden className={cn('absolute left-[17px] top-9 h-[calc(100%-2.25rem)] w-0.5', steps[i + 1].done ? 'bg-emerald-500' : 'bg-slate-200')} />}
            <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', s.bad ? 'bg-rose-500 text-white' : s.done ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400')}>
              {s.done && !s.bad && steps[i + 1]?.done ? <Check className="h-5 w-5" /> : <s.Icon className="h-4 w-4" />}
            </span>
            <span className="pt-1.5">
              <span className={cn('block text-sm font-semibold', s.done ? 'text-slate-900' : 'text-slate-400')}>{s.label}</span>
              {s.at && <span className="block text-xs text-slate-500">{formatDateTime(s.at)}</span>}
            </span>
          </li>
        ))}
      </ol>

      {o.courier && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">{o.courier}</p>
          {o.awb && <p className="text-xs text-slate-500">Tracking no. {o.awb}</p>}
          {o.trackingUrl && <a className="mt-1 inline-block text-sm font-semibold text-indigo-600 underline" href={o.trackingUrl} target="_blank" rel="noreferrer">Track on the courier's website</a>}
        </div>
      )}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600"><p className="font-semibold text-slate-900">Delivery address</p>{o.address}</div>

      {o.status === 'delivered' ? <DeliveredActions order={o} onDone={reload} /> : (
        <button onClick={() => navigate(`/user/shop/support?order=${o._id}&name=${encodeURIComponent(name)}`)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-3 font-semibold text-black"><Headset className="h-5 w-5" />Need help with this order?</button>
      )}
    </div>
  )
}

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CircleAlert, RotateCcw, Star } from 'lucide-react'
import { toast } from 'sonner'
import { appAPI, apiError } from '@/services/api'
import { Button, Modal, inputClass } from '@/shared/components/ui'
import { formatDate } from '@/shared/utils/format'
import ReviewForm from './ReviewForm'

/** What a shopper can do after delivery: review each product (with photos), ask for a return, or report a problem. */
export default function DeliveredActions({ order, onDone }) {
  const navigate = useNavigate()
  const [rating, setRating] = useState(null) // the item being reviewed
  const [reason, setReason] = useState(null) // text of the return request, null when closed
  const [busy, setBusy] = useState(false)

  const items = order.items.filter((i, n) => i.product && order.items.findIndex((x) => x.product === i.product) === n)
  const days = Math.min(...order.items.map((i) => i.returnWindowDays ?? 7))
  const until = new Date(new Date(order.deliveredAt || order.updatedAt).getTime() + days * 86_400_000)
  const returnsOff = order.canReturn === false // switched off by the admin
  const returnable = !returnsOff && days > 0 && Date.now() <= until.getTime()
  const name = `${order.items[0]?.name || 'my order'}${order.items.length > 1 ? ` +${order.items.length - 1} more` : ''}`

  const review = async (item, body) => {
    await appAPI.post(`/user/shop/products/${item.product}/reviews`, body)
    setRating(null)
    await onDone()
  }
  const askReturn = async () => {
    setBusy(true)
    try { await appAPI.post(`/user/orders/${order._id}/return`, { reason }); toast.success('Return requested'); setReason(null); await onDone() } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }

  return (
    <div className="mt-3 space-y-2">
      {items.map((i) => (order.reviewed?.includes(i.product) ? (
        <p key={i.product} className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />You reviewed {i.name}</p>
      ) : (
        <button key={i.product} type="button" onClick={() => setRating(i)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-2.5 text-sm font-semibold text-black">
          <Star className="h-4 w-4" /><span className="truncate">Rate & review{items.length > 1 ? `: ${i.name}` : ''}</span>
        </button>
      )))}
      <div className="grid grid-cols-2 gap-2">
        <Button size="sm" variant="outline" disabled={!returnable} onClick={() => setReason('')}><RotateCcw className="h-4 w-4" />Return / refund</Button>
        <Button size="sm" variant="outline" onClick={() => navigate(`/user/shop/support?order=${order._id}&name=${encodeURIComponent(name)}`)}><CircleAlert className="h-4 w-4" />Report a problem</Button>
      </div>
      <p className="text-[11px] text-slate-500">{returnable ? `Return possible till ${formatDate(until)}` : !returnsOff && days > 0 ? `Return time ended on ${formatDate(until)}` : 'These items cannot be returned'}</p>

      {rating && (
        <Modal title={`Review ${rating.name}`} onClose={() => setRating(null)}>
          <ReviewForm onSubmit={(body) => review(rating, body)} />
        </Modal>
      )}
      {reason !== null && (
        <Modal title="Return / refund" onClose={() => setReason(null)} footer={<><Button variant="outline" onClick={() => setReason(null)}>Close</Button><Button variant="gold" loading={busy} disabled={!reason.trim()} onClick={askReturn}>Request return</Button></>}>
          <textarea className={inputClass} rows={3} maxLength={300} placeholder="Why do you want to return this order?" value={reason} onChange={(e) => setReason(e.target.value)} />
        </Modal>
      )}
    </div>
  )
}

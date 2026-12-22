import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import { toast } from 'sonner'
import useApi from '@/shared/hooks/useApi'
import { appAPI, apiError } from '@/services/api'
import { Badge, Button, Modal, inputClass } from '@/shared/components/ui'
import { formatDateTime, formatINR } from '@/shared/utils/format'
import { cn } from '@/shared/utils/cn'
import { Spinner, ErrorNote, Empty } from '@user/components/common'
import AstrologerRating from '@user/components/AstrologerRating'
import { askAppRating } from '@user/components/AppRating'

const FILTERS = [['', 'All'], ['pending', 'Pending'], ['accepted', 'Upcoming'], ['completed', 'Completed'], ['cancelled', 'Cancelled']]

export default function Bookings() {
  const navigate = useNavigate()
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useApi('/user/bookings', { status, page })
  const [rating, setRating] = useState(null) // the completed booking being rated
  const [busy, setBusy] = useState(false)
  const [refunding, setRefunding] = useState(null) // { booking, reason } while the refund box is open
  const [ending, setEnding] = useState(null) // { booking, reason, comment, cancel }
  // a session that has just finished: ask for a rating right away, once
  useEffect(() => {
    if (!data?.items) return
    const asked = JSON.parse(localStorage.getItem('as_rate_asked') || '[]')
    const fresh = data.items.find((b) => b.status === 'completed' && !b.rating && !asked.includes(b._id) && Date.now() - new Date(b.updatedAt || b.scheduledAt).getTime() < 30 * 60_000)
    if (fresh) setRating((r) => r || fresh)
  }, [data])
  const closeRating = (done) => {
    const asked = JSON.parse(localStorage.getItem('as_rate_asked') || '[]')
    localStorage.setItem('as_rate_asked', JSON.stringify([...asked, rating._id].slice(-50)))
    setRating(null)
    if (done) { reload(); askAppRating('session', 800) }
  }
  const pricing = useApi('/user/pricing')
  const reasons = pricing.data?.session?.endReasons || []
  const refundHours = pricing.data?.session?.refundHours || 0
  // a finished, paid session can ask for its money back for a while, once
  const canAskRefund = (b) => refundHours > 0 && b.status === 'completed' && b.amount > 0 && !b.refund && Date.now() - new Date(b.updatedAt || b.scheduledAt).getTime() < refundHours * 3_600_000

  const startCall = async (b) => {
    setBusy(true)
    try { const { callId } = await appAPI.post('/user/calls', { bookingId: b._id }); navigate(`/user/call/${callId}`) } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }

  const act = async (fn, ok) => {
    setBusy(true)
    try { await fn(); toast.success(ok); await reload() } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }

  return (
    <div className="p-4">
      <h1 className="mb-3 font-[Outfit] text-xl font-semibold text-indigo-950">My sessions</h1>
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTERS.map(([k, l]) => (
          <button key={k} onClick={() => { setStatus(k); setPage(1) }} className={cn('shrink-0 rounded-full px-4 py-1.5 text-sm font-medium', status === k ? 'bg-indigo-700 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200')}>{l}</button>
        ))}
      </div>

      {loading && <Spinner />}
      {error && <ErrorNote message={error} onRetry={reload} />}
      {!loading && data?.items.length === 0 && <Empty>No sessions here yet. Book your first consultation from the Astrologers tab.</Empty>}
      <div className="space-y-3">
        {!loading && data?.items.map((b) => (
          <div key={b._id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900">{b.astrologer?.name || 'Astrologer'}</p>
                <p className="text-xs text-slate-500">{b.bookingId} · <span className="capitalize">{b.mode}</span> · {b.durationMinutes} min</p>
              </div>
              <Badge value={b.status} />
            </div>
            <p className="mt-2 text-sm text-slate-600">{formatDateTime(b.scheduledAt)} · <b>{formatINR(b.amount)}</b></p>
            {b.rating && <p className="mt-1 text-xs text-amber-600">You rated {b.rating}★ {b.review && `· "${b.review}"`}</p>}
            <div className="mt-3 flex gap-2">
              {['accepted', 'completed'].includes(b.status) && b.mode === 'chat' && <Button size="sm" variant="gold" onClick={() => navigate(`/user/chat/${b._id}`)}><MessageCircle className="mr-1 inline h-4 w-4" />{b.status === 'accepted' ? 'Open chat' : 'View chat'}</Button>}
              {b.status === 'accepted' && b.mode !== 'chat' && <Button size="sm" variant="gold" disabled={busy} onClick={() => startCall(b)}>{b.mode === 'video' ? 'Video call' : 'Audio call'}</Button>}
              {b.status === 'accepted' && b.phase === 'expired' && <Button size="sm" variant="gold" onClick={() => navigate(b.mode === 'chat' ? `/user/chat/${b._id}` : '/user/astrology/sessions')}>Time over · Continue</Button>}
              {(b.status === 'pending' || (b.status === 'accepted' && new Date(b.startedAt) > new Date())) && <Button size="sm" variant="outline" disabled={busy} onClick={() => setEnding({ booking: b, reason: '', comment: '', cancel: true })}>Cancel &amp; refund</Button>}
              {b.status === 'accepted' && new Date(b.startedAt) <= new Date() && <Button size="sm" variant="outline" disabled={busy} onClick={() => setEnding({ booking: b, reason: '', comment: '', cancel: false })}>End session</Button>}
              {b.status === 'completed' && !b.rating && <Button size="sm" variant="gold" onClick={() => setRating(b)}>Rate session</Button>}
              {canAskRefund(b) && <Button size="sm" variant="outline" onClick={() => setRefunding({ booking: b, reason: '' })}>Ask for refund</Button>}
              {b.refund && <span className={cn('self-center rounded-full px-3 py-1 text-xs font-semibold', b.refund === 'refunded' ? 'bg-emerald-50 text-emerald-700' : b.refund === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800')}>{b.refund === 'refunded' ? 'Refunded to wallet' : b.refund === 'rejected' ? 'Refund request closed' : 'Refund requested: under review'}</span>}
            </div>
          </div>
        ))}
      </div>

      {data?.pages > 1 && (
        <div className="mt-4 flex justify-between text-sm">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border bg-white px-4 py-2 disabled:opacity-40">Prev</button>
          <button disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border bg-white px-4 py-2 disabled:opacity-40">Next</button>
        </div>
      )}

      {ending && (
        <Modal
          title={ending.cancel ? 'Why are you cancelling?' : 'Why are you ending the session?'}
          onClose={() => setEnding(null)}
          footer={<><Button variant="outline" onClick={() => setEnding(null)}>Back</Button><Button variant="gold" loading={busy} disabled={!ending.reason} onClick={() => act(async () => { await appAPI.post(`/user/bookings/${ending.booking._id}/${ending.cancel ? 'cancel' : 'end'}`, { reason: ending.reason, comment: ending.comment }); setEnding(null) }, ending.cancel ? 'Cancelled. Amount refunded to wallet.' : 'Session ended. Your bill is on its way.')}>{ending.cancel ? 'Cancel booking' : 'End session'}</Button></>}
        >
          <div className="space-y-1.5">
            {reasons.map((r) => (
              <label key={r} className={cn('flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm', ending.reason === r ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200')}>
                <input type="radio" name="reason" checked={ending.reason === r} onChange={() => setEnding((x) => ({ ...x, reason: r }))} />{r}
              </label>
            ))}
          </div>
          <textarea className={`${inputClass} mt-3`} rows={2} maxLength={300} placeholder="Anything more you want to tell us? (optional)" value={ending.comment} onChange={(e) => setEnding((x) => ({ ...x, comment: e.target.value }))} />
          {ending.cancel && <p className="mt-2 text-xs text-slate-500">The full amount goes back to your wallet.</p>}
        </Modal>
      )}
      {refunding && (
        <Modal
          title="Ask for a refund"
          onClose={() => setRefunding(null)}
          footer={<><Button variant="outline" onClick={() => setRefunding(null)}>Back</Button><Button variant="gold" loading={busy} disabled={refunding.reason.trim().length < 5} onClick={() => act(async () => { await appAPI.post(`/user/bookings/${refunding.booking._id}/refund`, { reason: refunding.reason }); setRefunding(null) }, 'Refund request sent. We will tell you when it is reviewed.')}>Send request</Button></>}
        >
          <p className="mb-2 text-sm text-slate-600">{refunding.booking.astrologer?.name} · {refunding.booking.bookingId} · <b>{formatINR(refunding.booking.amount)}</b></p>
          <textarea className={inputClass} rows={4} maxLength={500} placeholder="Tell us what went wrong" value={refunding.reason} onChange={(e) => setRefunding((x) => ({ ...x, reason: e.target.value }))} />
          <p className="mt-2 text-xs text-slate-500">The admin checks it. If it is approved, the money is added to your wallet and you get a notification.</p>
        </Modal>
      )}
      <AstrologerRating booking={rating} onClose={closeRating} />
    </div>
  )
}

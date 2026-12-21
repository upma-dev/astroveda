import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Radio, CalendarClock, IndianRupee, ShoppingBag, Star, Package, Wallet, UserCog, MessageCircle, Phone, Video, User, Check, X, Crown } from 'lucide-react'
import { partnerBase } from '@/shared/utils/partnerBase'
import useApi from '@/shared/hooks/useApi'
import { appAPI, apiError } from '@/services/api'
import { PageShell } from '@/shared/components/ui'
import { formatINR, formatDateTime } from '@/shared/utils/format'
import { cn } from '@/shared/utils/cn'
import { getSocket } from '@/realtime/socket'
import CustomerProfileModal from '@/modules/Vendor/components/CustomerProfileModal'

const MODE = { chat: MessageCircle, audio: Phone, video: Video }

function Section({ title, to, children }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="truncate text-sm font-semibold text-slate-800">{title}</h2>
        {to && <Link to={to} className="shrink-0 text-xs font-semibold text-indigo-600">See all</Link>}
      </div>
      {children}
    </section>
  )
}

/** The astrologer's rating: the average, how many gave each star, and what the latest users wrote. Updates the moment a user rates. */
function Reviews({ data, count }) {
  const total = data.total || 0
  return (
    <section className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <h2 className="text-sm font-semibold text-slate-800">My ratings</h2>
      {!total ? <p className="py-5 text-center text-sm text-slate-400">No ratings yet. They appear here as soon as a user rates a finished session.</p> : (
        <>
          <div className="mt-3 flex items-center gap-4">
            <div className="text-center">
              <p className="text-4xl font-bold leading-none text-indigo-950">{data.average.toFixed(1)}</p>
              <div className="mt-1 flex justify-center">{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cn('h-3.5 w-3.5', n <= Math.round(data.average) ? 'fill-amber-400 text-amber-400' : 'text-slate-200')} />)}</div>
              <p className="mt-0.5 text-[11px] text-slate-500">{count ?? total} {(count ?? total) === 1 ? 'rating' : 'ratings'}</p>
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              {[5, 4, 3, 2, 1].map((n) => (
                <div key={n} className="flex items-center gap-2 text-[11px] text-slate-500">
                  <span className="w-3 text-right">{n}</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${(data.counts[n - 1] / total) * 100}%` }} /></span>
                  <span className="w-5">{data.counts[n - 1]}</span>
                </div>
              ))}
            </div>
          </div>
          <ul className="mt-3 divide-y divide-slate-100">
            {data.items.map((r) => (
              <li key={r._id} className="py-2.5">
                <div className="flex items-center justify-between gap-2"><b className="truncate text-[13px] text-slate-800">{r.customer?.name || 'User'}</b><span className="flex shrink-0">{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cn('h-3 w-3', n <= r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200')} />)}</span></div>
                {r.review && <p className="mt-0.5 text-[12.5px] leading-snug text-slate-600">{r.review}</p>}
                <p className="mt-0.5 text-[10.5px] capitalize text-slate-400">{r.mode} · {formatDateTime(r.updatedAt)}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

/** A booking in a list: who, what and when, with the action buttons underneath. */
function BookingRow({ b, children, onProfile }) {
  const Icon = MODE[b.mode] || MessageCircle
  return (
    <li className="py-3 first:pt-1 last:pb-0">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 font-semibold text-white">{(b.customer?.name || '?')[0].toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">{b.customer?.name || 'User'}</p>
          {b.customer?.phone && <a href={`tel:${b.customer.phone}`} className="block truncate text-xs font-medium text-indigo-600">{b.customer.phone}</a>}
          <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500"><Icon className="h-3.5 w-3.5 shrink-0" /><span className="capitalize">{b.mode}</span><span>· {b.durationMinutes} min</span><span>· {formatINR(b.amount)}</span></p>
          <p className="truncate text-xs text-slate-400">{formatDateTime(b.scheduledAt)}</p>
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-2 pl-[52px]">
        <button onClick={() => onProfile(b)} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"><User className="h-3.5 w-3.5" />Profile</button>
        {children}
      </div>
    </li>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const base = partnerBase()
  const { data, loading, error, reload } = useApi('/vendor/dashboard')
  const isAstro = !!data && data.accountType !== 'vendor'
  const pend = useApi('/vendor/bookings', { status: 'pending', limit: 5 }, { enabled: isAstro })
  const upc = useApi('/vendor/bookings', { status: 'accepted', limit: 5 }, { enabled: isAstro })
  const rev = useApi('/vendor/reviews', { limit: 5 }, { enabled: isAstro })
  const [profileFor, setProfileFor] = useState(null)
  const [busy, setBusy] = useState(false)

  // a user's new rating arrives as a notification: show it at once
  useEffect(() => {
    if (!isAstro) return undefined
    const s = getSocket('vendor')
    const onNote = (n) => { if (n?.type === 'review') rev.reload() }
    s.on('notification', onNote)
    return () => s.off('notification', onNote)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAstro])

  if (loading) return <PageShell title="Home"><p className="text-slate-500">Loading…</p></PageShell>
  if (error) return <PageShell title="Home"><p className="text-rose-600">{error}</p></PageShell>
  const e = data.earnings

  const refresh = () => { reload(); pend.reload(); upc.reload() }
  const accept = async (b) => {
    setBusy(true)
    try {
      const r = await appAPI.post(`/vendor/bookings/${b._id}/accept`)
      toast.success('Request accepted')
      if (r.callId) navigate(`${base}/call/${r.callId}`)
      else if (b.mode === 'chat') navigate(`${base}/chat/${b._id}`)
      else refresh()
    } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }
  const reject = async (b) => {
    setBusy(true)
    try { await appAPI.post(`/vendor/bookings/${b._id}/reject`); toast.success('Rejected. The user is refunded.'); refresh() } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  const shortcuts = isAstro
    ? [['consultations', 'Requests', CalendarClock], ['live', 'Go live', Radio], ['products', 'Products', Package], ['orders', 'Orders', ShoppingBag], ['earnings', 'Earnings', Wallet], ['subscription', 'Plans', Crown], ['profile?section=price', 'My price', IndianRupee], ['profile?section=time', 'Timings', UserCog]]
    : [['products', 'Products', Package], ['orders', 'Orders', ShoppingBag], ['earnings', 'Earnings', Wallet], ['profile', 'Profile', UserCog]]
  const numbers = isAstro
    ? [['New requests', data.pendingRequests], ['Upcoming', data.upcoming], ['Rating', (rev.data?.average || data.rating) ? (rev.data?.average || data.rating).toFixed(1) : 'New'], ['Consultations', data.totalConsultations]]
    : [['My products', data.products], ['Orders to process', data.ordersToProcess]]

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4 lg:p-6">
      {/* money first, like a partner app */}
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 p-5 text-white shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/80">Awaiting payout</p>
            <p className="mt-1 text-4xl font-bold leading-none">{formatINR(e.pendingPayable)}</p>
            <p className="mt-2 text-xs text-white/85">Total earned {formatINR(e.totalEarned)} · Settled {formatINR(e.settled)}</p>
          </div>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20"><Wallet className="h-6 w-6" /></span>
        </div>
        <Link to={`${base}/earnings`} className="mt-4 inline-block rounded-full bg-white px-5 py-2 text-sm font-bold text-orange-600 shadow">View earnings</Link>
      </section>

      <div className={cn('grid divide-x divide-slate-100 rounded-3xl bg-white py-3 text-center shadow-sm ring-1 ring-slate-200', isAstro ? 'grid-cols-4' : 'grid-cols-2')}>
        {numbers.map(([label, value]) => (
          <div key={label} className="min-w-0 px-1"><p className="truncate text-xl font-bold text-indigo-950">{value}</p><p className="truncate text-[10.5px] font-medium text-slate-500">{label}</p></div>
        ))}
      </div>

      <section className="rounded-3xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
        <div className="grid grid-cols-4 gap-y-3">
          {shortcuts.map(([to, label, Icon]) => (
            <Link key={to} to={`${base}/${to}`} className="flex min-w-0 flex-col items-center gap-1.5 text-center active:scale-95">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 to-orange-100 text-orange-600"><Icon className="h-5 w-5" /></span>
              <span className="w-full truncate px-0.5 text-[11px] font-semibold text-slate-700">{label}</span>
            </Link>
          ))}
        </div>
      </section>

      {isAstro && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Section title={`New requests${data.pendingRequests ? ` (${data.pendingRequests})` : ''}`} to={`${base}/consultations`}>
            {pend.loading ? <p className="py-4 text-sm text-slate-400">Loading…</p> : !pend.data?.items.length ? <p className="py-4 text-center text-sm text-slate-400">No new requests right now.</p> : (
              <ul className="divide-y divide-slate-100">
                {pend.data.items.map((b) => (
                  <BookingRow key={b._id} b={b} onProfile={setProfileFor}>
                    <button disabled={busy} onClick={() => accept(b)} className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"><Check className="h-3.5 w-3.5" />Accept</button>
                    <button disabled={busy} onClick={() => reject(b)} className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-50"><X className="h-3.5 w-3.5" />Reject</button>
                  </BookingRow>
                ))}
              </ul>
            )}
          </Section>
          <Section title="Upcoming sessions" to={`${base}/consultations`}>
            {upc.loading ? <p className="py-4 text-sm text-slate-400">Loading…</p> : !upc.data?.items.length ? <p className="py-4 text-center text-sm text-slate-400">No accepted sessions yet.</p> : (
              <ul className="divide-y divide-slate-100">
                {upc.data.items.map((b) => (
                  <BookingRow key={b._id} b={b} onProfile={setProfileFor}>
                    {b.mode === 'chat'
                      ? <Link to={`${base}/chat/${b._id}`} className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white"><MessageCircle className="h-3.5 w-3.5" />Open chat</Link>
                      : <button disabled={busy} onClick={async () => { setBusy(true); try { const r = await appAPI.post('/vendor/calls', { bookingId: b._id }); navigate(`${base}/call/${r.callId}`) } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) } }} className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">{b.mode === 'video' ? <Video className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}Start call</button>}
                  </BookingRow>
                ))}
              </ul>
            )}
          </Section>
        </div>
      )}

      {isAstro && rev.data && <Reviews data={rev.data} count={rev.data.total} />}

      {profileFor && <CustomerProfileModal bookingId={profileFor._id} onClose={() => setProfileFor(null)} />}
    </div>
  )
}

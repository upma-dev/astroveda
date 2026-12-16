import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { CalendarClock, CheckCircle2, IndianRupee, ShoppingBag, Star, Package, Wallet, UserCog, MessageCircle, Phone, Video, User, Check, X, Crown } from 'lucide-react'
import { partnerBase } from '@/shared/utils/partnerBase'
import useApi from '@/shared/hooks/useApi'
import { appAPI, apiError } from '@/services/api'
import { PageShell } from '@/shared/components/ui'
import { formatINR, formatDateTime } from '@/shared/utils/format'
import { cn } from '@/shared/utils/cn'
import CustomerProfileModal from '@/modules/Vendor/components/CustomerProfileModal'

const MODE = { chat: MessageCircle, audio: Phone, video: Video }

/** One number on the home screen. Label and value each stay on a single line; nothing can overlap. */
function Tile({ icon: Icon, label, value, hint, tone }) {
  const tones = { amber: 'bg-amber-50 text-amber-600', indigo: 'bg-indigo-50 text-indigo-600', emerald: 'bg-emerald-50 text-emerald-600', rose: 'bg-rose-50 text-rose-600' }
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200">
      <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', tones[tone])}><Icon className="h-5 w-5" /></span>
      <div className="min-w-0">
        <p className="truncate text-xs text-slate-500">{label}</p>
        <p className="truncate text-lg font-semibold leading-tight text-slate-900">{value}</p>
        {hint && <p className="truncate text-[11px] text-slate-400">{hint}</p>}
      </div>
    </div>
  )
}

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
  const [profileFor, setProfileFor] = useState(null)
  const [busy, setBusy] = useState(false)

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
    ? [['consultations', 'Requests', CalendarClock], ['products', 'Products', Package], ['orders', 'Orders', ShoppingBag], ['earnings', 'Earnings', Wallet], ['subscription', 'Plans', Crown], ['profile', 'Timings', UserCog]]
    : [['products', 'Products', Package], ['orders', 'Orders', ShoppingBag], ['earnings', 'Earnings', Wallet], ['profile', 'Profile', UserCog]]

  return (
    <PageShell title="Home" subtitle={isAstro ? 'New requests, upcoming sessions and your earnings' : 'Your store, orders and earnings'}>
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
        {isAstro ? <>
          <Tile icon={CalendarClock} label="New requests" value={data.pendingRequests} tone="amber" />
          <Tile icon={CheckCircle2} label="Upcoming" value={data.upcoming} tone="indigo" />
          <Tile icon={Star} label="Rating" value={data.rating ? data.rating.toFixed(1) : 'New'} hint={`${data.totalConsultations} consultations`} tone="emerald" />
          <Tile icon={Package} label="My products" value={data.products} tone="indigo" />
          <Tile icon={ShoppingBag} label="Orders to process" value={data.ordersToProcess} tone="amber" />
        </> : <>
          <Tile icon={Package} label="My products" value={data.products} tone="indigo" />
          <Tile icon={ShoppingBag} label="Orders to process" value={data.ordersToProcess} tone="amber" />
        </>}
        <Tile icon={IndianRupee} label="Awaiting payout" value={formatINR(e.pendingPayable)} tone="rose" />
      </div>

      {isAstro && (
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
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

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Section title="Earnings" to={`${base}/earnings`}>
          <dl className="divide-y divide-slate-100 text-sm">
            {[['Total earned', e.totalEarned], ['Platform commission', e.commission], ['Settled to you', e.settled], ['Awaiting settlement', e.pendingPayable]].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 py-2.5"><dt className="min-w-0 truncate text-slate-600">{k}</dt><dd className="shrink-0 font-semibold">{formatINR(v)}</dd></div>
            ))}
          </dl>
        </Section>
        <div className="grid grid-cols-3 gap-3 self-start lg:hidden">
          {shortcuts.map(([to, label, Icon]) => (
            <Link key={to} to={`${base}/${to}`} className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl bg-white p-3 text-center shadow-sm ring-1 ring-slate-200 active:scale-95">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><Icon className="h-5 w-5" /></span>
              <span className="w-full truncate text-[11px] font-medium text-slate-700">{label}</span>
            </Link>
          ))}
        </div>
      </div>

      {profileFor && <CustomerProfileModal bookingId={profileFor._id} onClose={() => setProfileFor(null)} />}
    </PageShell>
  )
}

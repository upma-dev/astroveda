import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import useApi from '@/shared/hooks/useApi'
import { cn } from '@/shared/utils/cn'
import { PageShell } from '@/shared/components/ui'
import { formatINR, formatDateTime } from '@/shared/utils/format'

const Row = ({ title, sub, right, note }) => (
  <div className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200">
    <span className="min-w-0 flex-1"><b className="block truncate text-sm text-slate-900">{title}</b><span className="block truncate text-xs text-slate-500">{sub}</span></span>
    <span className="shrink-0 text-right"><b className="block text-sm text-indigo-800">{right}</b><span className="text-[11px] capitalize text-slate-500">{note}</span></span>
  </div>
)

function List({ path, params, pick, empty, render }) {
  const { data, loading, error, reload } = useApi(path, params)
  if (loading && !data) return <p className="py-8 text-center text-sm text-slate-400">Loading…</p>
  if (error) return <p className="py-8 text-center text-sm text-rose-600">{error} <button className="underline" onClick={reload}>Retry</button></p>
  const rows = pick(data) || []
  return rows.length ? <div className="space-y-2.5">{rows.map(render)}</div> : <p className="py-8 text-center text-sm text-slate-500">{empty}</p>
}

/** The partner's past work: consultations (astrologers), product orders and payouts. */
export default function History() {
  const { me } = useOutletContext()
  const isVendor = me?.accountType === 'vendor'
  const tabs = [...(isVendor ? [] : [['consult', 'Consultations']]), ['orders', 'Orders'], ['payouts', 'Payouts']]
  const [chosen, setTab] = useState('')
  const tab = chosen || tabs[0][0]
  return (
    <PageShell title="History" subtitle={isVendor ? 'Your orders and payouts' : 'Your consultations, orders and payouts'}>
      <div className="mb-3 flex gap-2 overflow-x-auto">
        {tabs.map(([k, label]) => <button key={k} onClick={() => setTab(k)} className={cn('shrink-0 rounded-full px-4 py-2 text-sm font-semibold', tab === k ? 'bg-indigo-950 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200')}>{label}</button>)}
      </div>
      {tab === 'consult' && <List path="/vendor/bookings" params={{ limit: 50 }} pick={(d) => d?.items} empty="No consultations yet."
        render={(b) => <Row key={b._id} title={b.customer?.name || 'User'} sub={`${b.serviceName || b.mode} · ${b.durationMinutes} min · ${formatDateTime(b.scheduledAt)}`} right={formatINR(b.amount)} note={b.status} />} />}
      {tab === 'orders' && <List path="/vendor/orders" params={{ limit: 50 }} pick={(d) => d?.items || d} empty="No orders yet."
        render={(o) => <Row key={o._id} title={o.orderId || 'Order'} sub={`${(o.items || []).map((i) => i.name).join(', ')} · ${formatDateTime(o.createdAt)}`} right={formatINR(o.total)} note={o.status} />} />}
      {tab === 'payouts' && <List path="/vendor/earnings" pick={(d) => d?.payouts} empty="No payouts yet."
        render={(p) => <Row key={p._id} title={p.module === 'astrology' ? 'Consultations' : 'Product sales'} sub={formatDateTime(p.createdAt)} right={formatINR(p.payable)} note={p.status} />} />}
    </PageShell>
  )
}

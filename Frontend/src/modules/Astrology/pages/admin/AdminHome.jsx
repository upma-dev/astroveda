import { useCallback, useEffect, useState } from 'react'
import useLiveReload from '@/shared/hooks/useLiveReload'
import { Link } from 'react-router-dom'
import { Users, Moon, CalendarClock, IndianRupee, Loader2 } from 'lucide-react'
import { adminAPI, apiError } from '@/services/api'
import { PageShell, StatCard, Card, BarChart, Badge } from '@/shared/components/ui'
import { formatINR, formatDateTime } from '@/shared/utils/format'

export default function AdminHome() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => adminAPI.list('/admin/astrology/dashboard').then(setData).catch((e) => setError(apiError(e, 'Failed to load dashboard'))), [])
  useEffect(() => { load() }, [load])
  useLiveReload(load) // totals follow every booking, payment and order as it happens

  if (error) return <PageShell title="Dashboard"><p className="text-rose-600">{error}</p></PageShell>
  if (!data) return <div className="flex min-h-[400px] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>

  const { totals, revenueByMonth, pendingAstrologers, pendingBookings, recentBookings } = data
  return (
    <PageShell title="Astrology Dashboard" subtitle="Users, astrologers, consultations and earnings at a glance">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Registered users" value={totals.users.toLocaleString('en-IN')} tone="indigo" />
        <StatCard icon={Moon} label="Active astrologers" value={totals.astrologers.toLocaleString('en-IN')} tone="amber" />
        <StatCard icon={CalendarClock} label="Total consultations" value={totals.consultations.toLocaleString('en-IN')} tone="emerald" />
        <StatCard icon={IndianRupee} label="Consultation revenue" value={formatINR(totals.revenue)} tone="rose" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card title="Revenue (last 6 months)" className="lg:col-span-2">
          <BarChart data={revenueByMonth} format={(v) => `₹${Math.round(v / 1000)}k`} />
        </Card>
        <Card title="Needs attention">
          <ul className="divide-y divide-slate-100 text-sm">
            <li className="flex justify-between py-3"><span>Astrologer approvals</span><b>{pendingAstrologers.length}</b></li>
            <li className="flex justify-between py-3"><span>Pending booking requests</span><b>{pendingBookings.length}</b></li>
            <li className="flex justify-between py-3"><span>Open complaints</span><b>{totals.openComplaints}</b></li>
            <li className="flex justify-between py-3"><span>Open disputes / refunds</span><b>{totals.openDisputes}</b></li>
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Pending astrologer approvals" action={<Link className="text-sm font-medium text-indigo-600 hover:underline" to="/admin/astrology/astrologers/requests">Review</Link>}>
          {pendingAstrologers.length === 0 && <p className="text-sm text-slate-500">Nothing pending.</p>}
          <ul className="divide-y divide-slate-100">
            {pendingAstrologers.map((a) => (
              <li key={a._id} className="flex items-center justify-between py-3 text-sm">
                <span><b className="text-slate-900">{a.name}</b><br /><span className="text-xs text-slate-500">{a.category || 'No specialization'}</span></span>
                <Badge value="pending" />
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Recent bookings" action={<Link className="text-sm font-medium text-indigo-600 hover:underline" to="/admin/astrology/consultations">All bookings</Link>}>
          {recentBookings.length === 0 && <p className="text-sm text-slate-500">No bookings yet.</p>}
          <ul className="divide-y divide-slate-100">
            {recentBookings.map((b) => (
              <li key={b._id} className="flex items-center justify-between py-3 text-sm">
                <span><b className="text-slate-900">{b.customer?.name || '—'}</b> → {b.astrologer?.name || '—'}<br /><span className="text-xs text-slate-500">{formatDateTime(b.scheduledAt)}</span></span>
                <Badge value={b.status} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </PageShell>
  )
}

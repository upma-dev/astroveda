import { useState } from 'react'
import { toast } from 'sonner'
import useApi from '@/shared/hooks/useApi'
import { appAPI, apiError } from '@/services/api'
import { PageShell, Card, Badge, Button, StatCard } from '@/shared/components/ui'
import { IndianRupee, Percent, Wallet } from 'lucide-react'
import { formatDate, formatINR } from '@/shared/utils/format'

export default function Earnings() {
  const { data, loading, error, reload } = useApi('/vendor/earnings')
  const [busy, setBusy] = useState(false)

  if (loading && !data) return <PageShell title="Earnings & Wallet"><p className="text-slate-500">Loading…</p></PageShell>
  if (error) return <PageShell title="Earnings & Wallet"><p className="text-rose-600">{error}</p></PageShell>

  const sum = (f, pred = () => true) => data.payouts.filter(pred).reduce((s, p) => s + p[f], 0)
  const unpaid = sum('payable', (p) => p.status === 'pending')
  const requestable = data.payouts.some((p) => p.status === 'pending' && !p.withdrawalRequested && p.payable >= data.minWithdrawal)

  const withdraw = async () => {
    setBusy(true)
    try { toast.success((await appAPI.post('/vendor/withdrawals')) && 'Withdrawal requested'); await reload() } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }

  return (
    <PageShell title="Earnings & Wallet" subtitle="Consultation and product earnings after platform commission" actions={<Button variant="gold" loading={busy} disabled={!requestable} onClick={withdraw}>Request withdrawal</Button>}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={IndianRupee} label="Total earned" value={formatINR(sum('earned'))} tone="indigo" />
        <StatCard icon={Percent} label="Commission deducted" value={formatINR(sum('commission'))} tone="amber" />
        <StatCard icon={Wallet} label="Awaiting settlement" value={formatINR(unpaid)} hint={`Minimum withdrawal ${formatINR(data.minWithdrawal)}`} tone="emerald" />
      </div>
      <Card title="Earning & settlement history" className="mt-6">
        {data.payouts.length === 0 && <p className="text-sm text-slate-500">No earnings yet. Complete consultations or deliver orders to earn.</p>}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500"><tr>{['Type', 'Date', 'Earned', 'Commission', 'You receive', 'Status'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.payouts.map((p) => (
                <tr key={p._id}>
                  <td className="px-4 py-3 capitalize">{p.module === 'astrology' ? 'Consultations' : 'Product sales'}</td>
                  <td className="px-4 py-3">{formatDate(p.settledAt || p.createdAt)}</td>
                  <td className="px-4 py-3">{formatINR(p.earned)}</td>
                  <td className="px-4 py-3">{formatINR(p.commission)}</td>
                  <td className="px-4 py-3 font-semibold">{formatINR(p.payable)}</td>
                  <td className="px-4 py-3">{p.status === 'pending' && p.withdrawalRequested ? <Badge value="pending" label="Withdrawal requested" /> : <Badge value={p.status} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </PageShell>
  )
}

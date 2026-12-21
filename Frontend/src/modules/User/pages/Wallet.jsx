import { useState } from 'react'
import { toast } from 'sonner'
import useApi from '@/shared/hooks/useApi'
import { appAPI, apiError } from '@/services/api'
import { Badge, Button, inputClass } from '@/shared/components/ui'
import { formatDateTime, formatINR } from '@/shared/utils/format'
import { Spinner, ErrorNote, Empty } from '@user/components/common'
import { askAppRating } from '@user/components/AppRating'

const QUICK = [100, 500, 1000, 2000]

export default function Wallet() {
  const [page, setPage] = useState(1)
  const { data, loading, error, reload } = useApi('/user/wallet', { page })
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)

  const add = async () => {
    setBusy(true)
    try {
      const d = await appAPI.post('/user/wallet/topup', { amount: Number(amount) })
      askAppRating('wallet', 2500)
      toast.success(`Wallet updated. New balance ${formatINR(d.balance)}`)
      setAmount('')
      setPage(1)
      await reload()
    } catch (e) {
      toast.error(apiError(e))
    } finally {
      setBusy(false)
    }
  }

  if (loading && !data) return <Spinner />
  if (error) return <ErrorNote message={error} onRetry={reload} />

  return (
    <div className="p-4">
      <div className="rounded-2xl bg-gradient-to-br from-brand-800 to-indigo-700 p-5 text-white shadow-lg">
        <p className="text-sm text-indigo-200">Wallet balance</p>
        <p className="font-[Outfit] text-3xl font-semibold text-gold">{formatINR(data.balance)}</p>
      </div>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-2 font-semibold text-slate-900">Add money</h2>
        {data.testMode && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">Test mode: no real payment is taken until Razorpay is connected.</p>}
        <div className="mb-3 flex gap-2">
          {QUICK.map((q) => <button key={q} onClick={() => setAmount(String(q))} className="flex-1 rounded-lg border border-indigo-200 bg-indigo-50 py-2 text-sm font-semibold text-indigo-700">₹{q}</button>)}
        </div>
        <div className="flex gap-2">
          <input type="number" min={10} className={inputClass} placeholder="Enter amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <Button variant="gold" loading={busy} disabled={!(Number(amount) >= 10)} onClick={add}>Add</Button>
        </div>
      </div>

      <h2 className="mb-2 mt-5 font-semibold text-slate-900">Transaction history</h2>
      {data.transactions.length === 0 && <Empty>No transactions yet.</Empty>}
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {data.transactions.map((t) => {
          const credit = ['wallet_topup', 'refund'].includes(t.type)
          return (
            <li key={t._id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium capitalize text-slate-800">{t.type.replace('_', ' ')}</p>
                <p className="truncate text-xs text-slate-500">{formatDateTime(t.createdAt)}{t.reference && ` · ${t.reference}`}</p>
              </div>
              <div className="text-right">
                <p className={credit ? 'font-bold text-emerald-600' : 'font-bold text-slate-800'}>{credit ? '+' : '−'}{formatINR(t.amount)}</p>
                <Badge value={t.status} />
              </div>
            </li>
          )
        })}
      </ul>
      {data.pages > 1 && (
        <div className="mt-3 flex justify-between text-sm">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border bg-white px-4 py-2 disabled:opacity-40">Prev</button>
          <button disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border bg-white px-4 py-2 disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  )
}

import { useState } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { Check, Crown, Clock } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import { appAPI, apiError } from '@/services/api'
import { PageShell, Badge, Button } from '@/shared/components/ui'
import { formatDate, formatINR, planDuration } from '@/shared/utils/format'
import ClientBroadcast from '../components/ClientBroadcast'

export default function Subscription() {
  const { data, loading, error, reload } = useApi('/vendor/subscription-plans')
  const [busy, setBusy] = useState('')

  const request = async (plan) => {
    setBusy(plan._id)
    try { await appAPI.post('/vendor/subscriptions', { planId: plan._id }); toast.success('Requested. The admin will activate it once the payment is received.'); await reload() } catch (e) { toast.error(apiError(e)) } finally { setBusy('') }
  }

  const requested = new Set((data?.mine || []).filter((s) => s.status === 'requested').map((s) => String(s.plan)))
  const current = data?.current

  return (
    <PageShell title="Subscription" subtitle="Pick a plan to get more visibility and tools. Plans are activated by the admin after payment">
      {loading && !data && <p className="text-slate-500">Loading…</p>}
      {error && <p className="text-rose-600">{error}</p>}

      {current && (
        <div className="mb-5 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-indigo-950 to-indigo-800 p-4 text-white shadow">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-400 text-indigo-950"><Crown className="h-5 w-5" /></span>
          <div className="min-w-0">
            <p className="text-xs text-amber-200">Your current plan</p>
            <p className="font-[Outfit] text-lg font-semibold">{current.planName}</p>
            <p className="text-xs text-white/70">Valid till {formatDate(current.expiresAt)}</p>
          </div>
        </div>
      )}

      {data?.broadcast && <ClientBroadcast quota={data.broadcast} onSent={reload} />}

      {data && data.plans.length === 0 && <p className="rounded-xl bg-white p-6 text-center text-sm text-slate-500">No plans are available yet. Please check back soon.</p>}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data?.plans.map((p, i) => {
          const isCurrent = current && String(current.plan) === String(p._id)
          const isRequested = requested.has(String(p._id))
          return (
            <motion.div key={p._id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className={`relative flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ${p.popular ? 'ring-2 ring-amber-400' : 'ring-slate-200'}`}>
              {p.popular && <span className="absolute -top-3 left-5 rounded-full bg-amber-400 px-3 py-0.5 text-[11px] font-bold text-indigo-950">Popular</span>}
              <p className="font-[Outfit] text-lg font-semibold text-indigo-950">{p.name}</p>
              {p.tagline && <p className="text-xs text-slate-500">{p.tagline}</p>}
              <p className="mt-3 font-[Outfit] text-3xl font-bold text-indigo-900">{formatINR(p.price)}<span className="ml-1 text-sm font-medium text-slate-500">/ {planDuration(p)}</span></p>
              {p.featuresTotal > p.price && <p className="text-xs text-emerald-600">Worth {formatINR(p.featuresTotal)} if bought separately</p>}
              <ul className="mt-4 flex-1 space-y-2">
                {p.features.map((f) => (
                  <li key={f._id} className="flex items-start gap-2 text-sm text-slate-700">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span className="min-w-0 flex-1">{f.name}{f.description && <span className="block text-xs text-slate-500">{f.description}</span>}</span>
                    {f.price > 0 && <span className="shrink-0 text-xs text-slate-400">{formatINR(f.price)}</span>}
                  </li>
                ))}
                {p.features.length === 0 && <li className="text-sm text-slate-400">Features coming soon</li>}
              </ul>
              <div className="mt-5">
                {isCurrent ? <Badge value="active" label="Current plan" />
                  : isRequested ? <span className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-700"><Clock className="h-4 w-4" />Waiting for admin</span>
                  : <Button variant="gold" className="w-full" loading={busy === p._id} onClick={() => request(p)}>{current ? 'Switch to this plan' : 'Get this plan'}</Button>}
              </div>
            </motion.div>
          )
        })}
      </div>

      {data?.mine?.length > 0 && (
        <div className="mt-8">
          <h3 className="mb-2 font-semibold text-slate-800">My requests</h3>
          <div className="divide-y divide-slate-100 rounded-2xl bg-white ring-1 ring-slate-200">
            {data.mine.map((s) => (
              <div key={s._id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div><p className="font-medium text-slate-900">{s.planName}</p><p className="text-xs text-slate-500">{formatINR(s.price)} · requested {formatDate(s.createdAt)}</p></div>
                <Badge value={s.status} />
              </div>
            ))}
          </div>
        </div>
      )}
    </PageShell>
  )
}

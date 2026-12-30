import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { Check, ChevronRight, Crown, Play } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import { appAPI, apiError } from '@/services/api'
import { Badge, Button, Modal } from '@/shared/components/ui'
import { formatDate, formatINR, planDuration } from '@/shared/utils/format'
import { Spinner, ErrorNote, Empty } from '@user/components/common'
import PlanText from '@user/components/PlanText'
import PlanViewer, { opensViewer, usePlanViewer } from '@user/components/PlanViewer'
import { askAppRating } from '@user/components/AppRating'

export default function Plans() {
  const { data, loading, error, reload } = useApi('/user/subscription-plans')
  const [choice, setChoice] = useState(null) // the plan being confirmed
  const [busy, setBusy] = useState(false)
  const viewer = usePlanViewer()

  if (loading && !data) return <Spinner />
  if (error) return <ErrorNote message={error} onRetry={reload} />

  const buy = async () => {
    setBusy(true)
    try {
      await appAPI.post('/user/subscriptions', { planId: choice._id })
      askAppRating('plan', 2500)
      toast.success(`${choice.name} is now active`)
      setChoice(null)
      await reload()
      window.scrollTo({ top: 0, behavior: 'smooth' }) // what the plan gives is shown at the top
    } catch (e) {
      toast.error(apiError(e))
    } finally {
      setBusy(false)
    }
  }

  const running = new Set(data.current.map((s) => String(s.plan)))

  return (
    <div className="space-y-4 p-4 pb-8">
      <h1 className="font-[Outfit] text-xl font-semibold text-indigo-950">Membership plans</h1>

      {data.current.map((s) => (
        <button key={s._id} type="button" disabled={!opensViewer(s)} onClick={() => viewer.open(s._id)} className="flex w-full items-center gap-3 rounded-2xl bg-gradient-to-r from-indigo-950 to-indigo-800 p-4 text-left text-white shadow">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-400 text-indigo-950"><Crown className="h-5 w-5" /></span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-[Outfit] text-lg font-semibold">{s.planName}</span>
            <span className="block text-xs text-white/70">Active till {formatDate(s.expiresAt)}</span>
          </span>
          {opensViewer(s) && <span className="flex shrink-0 items-center gap-1 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-bold text-indigo-950"><Play className="h-3.5 w-3.5 fill-current" />View today</span>}
        </button>
      ))}
      <PlanViewer subs={data.mine} viewer={viewer} />

      {data.plans.length === 0 && <Empty>No plans are available yet. Please check back soon.</Empty>}

      {data.plans.map((p, i) => (
        <motion.div key={p._id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className={`relative rounded-2xl bg-white p-4 shadow-sm ring-1 ${p.popular ? 'ring-2 ring-amber-400' : 'ring-slate-200'}`}>
          {p.popular && <span className="absolute -top-2.5 left-4 rounded-full bg-amber-400 px-3 py-0.5 text-[11px] font-bold text-indigo-950">Popular</span>}
          <p className="font-[Outfit] text-lg font-semibold text-indigo-950">{p.name}</p>
          {p.tagline && <p className="text-xs text-slate-500"><PlanText text={p.tagline} /></p>}
          {p.description && <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">{p.description}</p>}
          <p className="mt-2 font-[Outfit] text-3xl font-bold text-indigo-900">{formatINR(p.price)}<span className="ml-1 text-sm font-medium text-slate-500">/ {planDuration(p)}</span></p>
          <ul className="mt-3 space-y-2">
            {p.features.map((f) => (
              <li key={f._id} className="flex items-start gap-2 text-sm text-slate-700">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span><PlanText text={f.name} />{f.description && <span className="block text-xs text-slate-500">{f.description}</span>}</span>
              </li>
            ))}
          </ul>
          <Button variant="gold" className="mt-4 w-full" onClick={() => setChoice(p)}>{running.has(String(p._id)) ? 'Renew (adds more time)' : 'Get this plan'}</Button>
        </motion.div>
      ))}

      {data.mine.length > 0 && (
        <div>
          <h2 className="mb-2 font-semibold text-slate-900">My plan history</h2>
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
            {data.mine.map((s) => (
              <li key={s._id}>
                <button type="button" disabled={!opensViewer(s)} onClick={() => viewer.open(s._id)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm">
                  <span className="min-w-0 flex-1"><span className="block truncate font-medium text-slate-800">{s.planName}</span><span className="block text-xs text-slate-500">{formatINR(s.price)} · {formatDate(s.startsAt)} to {formatDate(s.expiresAt)}</span></span>
                  <Badge value={s.status} />
                  {opensViewer(s) && <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {choice && (
        <Modal
          title={choice.name}
          onClose={() => setChoice(null)}
          footer={<><Button variant="outline" onClick={() => setChoice(null)}>Cancel</Button><Button variant="gold" loading={busy} disabled={data.balance < choice.price} onClick={buy}>Pay {formatINR(choice.price)}</Button></>}
        >
          <p className="text-sm text-slate-700">{formatINR(choice.price)} will be taken from your wallet for {planDuration(choice)}.</p>
          <p className={`mt-2 text-sm ${data.balance < choice.price ? 'text-rose-600' : 'text-slate-500'}`}>Wallet balance {formatINR(data.balance)}{data.balance < choice.price && <> · <Link to="/user/wallet" className="font-semibold underline">Add money</Link></>}</p>
        </Modal>
      )}
    </div>
  )
}

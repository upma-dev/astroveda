import { Link, useSearchParams } from 'react-router-dom'
import { Bot, CalendarClock, Crown, Wallet, Sparkles, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { appAPI, apiError } from '@/services/api'
import useApi from '@/shared/hooks/useApi'
import { cn } from '@/shared/utils/cn'
import { formatDate, formatINR, formatDateTime } from '@/shared/utils/format'
import { PageHead } from '@user/components/KundliBits'
import PlanViewer, { opensViewer, usePlanViewer } from '@user/components/PlanViewer'
import { Spinner, ErrorNote, Empty } from '@user/components/common'

const TABS = [['kundli', 'Kundli', Sparkles], ['consult', 'Consultations', CalendarClock], ['ai', 'AI chats', Bot], ['plans', 'Plans', Crown], ['money', 'Payments', Wallet]]

const Row = ({ to, title, sub, right, note }) => {
  const Box = to ? Link : 'div'
  return (
    <Box {...(to ? { to } : {})} className="flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-amber-200/70">
      <span className="min-w-0 flex-1"><b className="block truncate text-sm text-slate-900">{title}</b><span className="block truncate text-xs text-slate-500">{sub}</span></span>
      <span className="shrink-0 text-right"><b className="block text-sm text-indigo-800">{right}</b><span className="text-[11px] capitalize text-slate-500">{note}</span></span>
    </Box>
  )
}

function List({ path, params, pick, empty, render }) {
  const { data, loading, error, reload } = useApi(path, params)
  if (loading && !data) return <Spinner />
  if (error) return <ErrorNote message={error} onRetry={reload} />
  const rows = pick(data) || []
  return rows.length ? <div className="space-y-2.5">{rows.map(render)}</div> : <Empty>{empty}</Empty>
}

/** Past Kundli and Kundli Milan: open one again (free) or remove it. */
function Kundlis() {
  const { data, loading, error, reload } = useApi('/user/kundli/saved')
  if (loading && !data) return <Spinner />
  if (error) return <ErrorNote message={error} onRetry={reload} />
  if (!data?.length) return <Empty>No saved Kundli yet. The ones you make from now on appear here.</Empty>
  const remove = async (id) => {
    if (!window.confirm('Delete this saved Kundli?')) return
    try { await appAPI.delete(`/user/kundli/saved/${id}`); await reload() } catch (e) { toast.error(apiError(e)) }
  }
  return (
    <div className="space-y-2.5">
      {data.map((k) => (
        <div key={k._id} className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <Row to={`/user/astrology/${k.kind === 'milan' ? 'kundli-milan' : 'kundli'}?saved=${k._id}`} title={k.title} sub={k.kind === 'milan' ? `${k.input.boy.dob} and ${k.input.girl.dob}` : [k.input.dob, k.input.time, k.input.city?.name].filter(Boolean).join(' · ')} right={k.kind === 'milan' ? 'Milan' : 'Kundli'} note={formatDateTime(k.updatedAt)} />
          </div>
          <button onClick={() => remove(k._id)} aria-label="Delete" className="shrink-0 rounded-full p-2 text-slate-400 ring-1 ring-amber-200"><Trash2 className="h-4 w-4" /></button>
        </div>
      ))}
    </div>
  )
}

/** The plans bought. A running one with daily content opens today's content over the plan's video. */
function PlanRows() {
  const { data, loading, error, reload } = useApi('/user/subscription-plans')
  const viewer = usePlanViewer()
  if (loading && !data) return <Spinner />
  if (error) return <ErrorNote message={error} onRetry={reload} />
  if (!data?.mine?.length) return <Empty>No plans yet. The plans you buy appear here.</Empty>
  return (
    <div className="space-y-2.5">
      {data.mine.map((s) => {
        const row = <Row title={s.planName} sub={`${formatDate(s.startsAt)} to ${formatDate(s.expiresAt)}`} right={opensViewer(s) ? 'View today' : formatINR(s.price)} note={s.status} />
        return opensViewer(s) ? <button key={s._id} type="button" onClick={() => viewer.open(s._id)} className="block w-full text-left">{row}</button> : <div key={s._id}>{row}</div>
      })}
      <PlanViewer subs={data.mine} viewer={viewer} />
    </div>
  )
}

/** Everything the person has done: consultations, AI conversations, plans and wallet payments. */
export default function History() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'consult'
  const setTab = (k) => setParams({ tab: k }, { replace: true })
  return (
    <div className="pb-6">
      <PageHead title="History" subtitle="Your Kundlis, consultations, AI chats, plans and payments" />
      <div className="no-scrollbar mx-4 mb-3 flex gap-1 overflow-x-auto rounded-2xl bg-amber-100/70 p-1">
        {TABS.map(([k, label, Icon]) => <button key={k} onClick={() => setTab(k)} className={cn('flex flex-1 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-semibold', tab === k ? 'bg-white text-indigo-950 shadow-sm' : 'text-slate-600')}><Icon className="h-4 w-4" />{label}</button>)}
      </div>
      <div className="px-4">
        {tab === 'kundli' && <Kundlis />}
        {tab === 'consult' && <List path="/user/bookings" params={{ limit: 50 }} pick={(d) => d?.items} empty="No consultations yet."
          render={(b) => <Row key={b._id} to={b.mode === 'chat' && ['accepted', 'completed'].includes(b.status) ? `/user/chat/${b._id}` : undefined} title={b.astrologer?.name || 'Astrologer'} sub={`${b.serviceName || b.mode} · ${b.durationMinutes} min · ${formatDateTime(b.scheduledAt)}`} right={formatINR(b.amount)} note={b.status} />} />}
        {tab === 'ai' && <List path="/user/ai-consult/chats" pick={(d) => d} empty="No AI chats yet."
          render={(c) => <Row key={c.key} to={`/user/astrology/ai?guide=${c.guide}`} title={c.name} sub={c.last} right={`${c.count}`} note="messages" />} />}
        {tab === 'plans' && <PlanRows />}
        {tab === 'money' && <List path="/user/wallet" params={{ limit: 50 }} pick={(d) => d?.transactions} empty="No payments yet."
          render={(t) => <Row key={t._id} title={t.reference || t.type} sub={formatDateTime(t.createdAt)} right={formatINR(t.amount)} note={t.status} />} />}
      </div>
    </div>
  )
}

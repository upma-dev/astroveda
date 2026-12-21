import { Link } from 'react-router-dom'
import { useState } from 'react'
import { ChevronRight, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import useApi from '@/shared/hooks/useApi'
import { appAPI, apiError } from '@/services/api'
import { formatDateTime } from '@/shared/utils/format'

const SHOWN = 5

/** The person's own earlier Kundlis (`kind` 'kundli' or 'milan'), right under the form. */
export default function PastKundlis({ kind }) {
  const { data, reload } = useApi('/user/kundli/saved')
  const [removing, setRemoving] = useState('')
  const remove = async (k) => {
    if (!window.confirm(`Delete ${kind === 'milan' ? 'this match' : `the Kundli of ${k.title}`}? It will be removed from your history.`)) return
    setRemoving(k._id)
    try { await appAPI.delete(`/user/kundli/saved/${k._id}`); toast.success('Deleted'); await reload() } catch (e) { toast.error(apiError(e)) } finally { setRemoving('') }
  }
  const rows = (data || []).filter((k) => k.kind === kind)
  const path = kind === 'milan' ? 'kundli-milan' : 'kundli'
  return (
    <div className="mx-4 mt-4">
      <h2 className="mb-2 font-[Outfit] text-[15px] font-semibold text-indigo-950">{kind === 'milan' ? 'My past matches' : 'My past Kundlis'}</h2>
      {data && !rows.length && <p className="rounded-2xl bg-white p-3.5 text-[12px] text-slate-500 ring-1 ring-amber-200/70">The ones you make from now on appear here.</p>}
      <div className="space-y-2">
        {rows.slice(0, SHOWN).map((k) => (
          <div key={k._id} className="flex items-center gap-1 rounded-2xl bg-white p-1.5 pl-3 shadow-sm ring-1 ring-amber-200/70">
            <Link to={`/user/astrology/${path}?saved=${k._id}`} className="flex min-w-0 flex-1 items-center gap-3 py-1.5">
              <span className="min-w-0 flex-1">
                <b className="block truncate text-[13px] text-slate-900">{k.title}</b>
                <span className="block truncate text-[11px] text-slate-500">{kind === 'milan' ? `${k.input.boy.dob} and ${k.input.girl.dob}` : [k.input.dob, k.input.time, k.input.city?.name].filter(Boolean).join(' · ')}</span>
              </span>
              <span className="shrink-0 text-[10px] text-slate-400">{formatDateTime(k.updatedAt)}</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </Link>
            <button onClick={() => remove(k)} disabled={removing === k._id} aria-label={`Delete ${k.title}`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-rose-500 hover:bg-rose-50 disabled:opacity-50">
              {removing === k._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            </button>
          </div>
        ))}
      </div>
      {rows.length > SHOWN && <Link to="/user/history?tab=kundli" className="mt-2 block text-center text-[12px] font-semibold text-amber-700">See all {rows.length}</Link>}
    </div>
  )
}

import { useState } from 'react'
import { Heart, Search } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import { cn } from '@/shared/utils/cn'

const SHOWN = 6

/** The couples matched before, newest first. Choosing one opens its saved result at once (free, as it is already made). `onOpen(id)`. */
export default function SavedCouples({ onOpen, className }) {
  const { data } = useApi('/user/kundli/saved')
  const [q, setQ] = useState('')
  const couples = (data || []).filter((r) => r.kind === 'milan' && r.input?.boy && r.input?.girl)
  if (!couples.length) return null
  const word = q.trim().toLowerCase()
  const list = word ? couples.filter((r) => r.title.toLowerCase().includes(word)) : couples.slice(0, SHOWN)

  return (
    <div className={cn('rounded-xl bg-rose-50/70 px-4 pb-4 pt-5 ring-1 ring-rose-200', className)}>
      <p className="mb-3 flex items-center gap-1.5 text-[12px] font-semibold text-rose-700"><Heart className="h-3.5 w-3.5 fill-rose-400 text-rose-400" />Open a couple you matched before</p>
      {couples.length > SHOWN && (
        <label className="relative mb-3 block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a couple by name" aria-label="Search saved couples" className="w-full rounded-lg border border-rose-200 bg-white py-2 pl-8 pr-2 text-[12px] focus:border-rose-400 focus:outline-none" />
        </label>
      )}
      <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1 pr-2">
        {list.map((r) => (
          <button key={r._id} type="button" onClick={() => onOpen(r._id)} className="shrink-0 rounded-xl bg-white px-4 py-2.5 text-left ring-1 ring-rose-200 transition-colors hover:ring-rose-400">
            <b className="block max-w-[11rem] truncate text-[12.5px] text-slate-900">{r.title}</b>
            <span className="block text-[10.5px] text-slate-500"><span translate="no">{r.input.boy.dob} · {r.input.girl.dob}</span></span>
          </button>
        ))}
        {!list.length && <span className="py-1.5 text-[12px] text-slate-500">No couple found.</span>}
      </div>
    </div>
  )
}

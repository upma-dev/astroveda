import { useMemo, useState } from 'react'
import { Search, UserRound } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import { cn } from '@/shared/utils/cn'

const SHOWN = 6
const keyOf = (p) => `${p.name.trim().toLowerCase()}|${p.dob}|${p.time || ''}`

/**
 * "Fill from saved details": the person themself, their family members and everyone they made a Kundli or a match for
 * before, newest first, with a search by name. `onPick({ name, dob, time, place })` fills the form.
 */
export default function SavedPeople({ onPick, className }) {
  const me = useApi('/user/me')
  const saved = useApi('/user/kundli/saved')
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState('')

  const people = useMemo(() => {
    const out = new Map()
    const add = (p, tag) => { if (p?.dob && /^\d{4}-\d{2}-\d{2}$/.test(p.dob) && (p.name || '').trim()) out.set(keyOf(p), { ...(out.get(keyOf(p)) || {}), ...p, tag: out.get(keyOf(p))?.tag || tag }) }
    const m = me.data
    // the ones made before come first (newest first), then the person and family from the profile
    for (const r of saved.data || []) {
      if (r.kind === 'milan') { add({ name: r.input.boy?.name, dob: r.input.boy?.dob, time: r.input.boy?.time || '', place: '' }, 'Saved'); add({ name: r.input.girl?.name, dob: r.input.girl?.dob, time: r.input.girl?.time || '', place: '' }, 'Saved') }
      else add({ name: r.input.name, dob: r.input.dob, time: r.input.time || '', place: r.input.place || r.input.city?.name || '' }, 'Saved')
    }
    if (m) {
      add({ name: m.name, dob: m.dob, time: m.birthTime || '', place: m.birthPlace || '' }, 'Me')
      for (const f of m.familyMembers || []) add({ name: f.name, dob: f.dob, time: f.birthTime || '', place: f.birthPlace || '' }, f.relation || 'Family')
    }
    return [...out.values()]
  }, [me.data, saved.data])

  const word = q.trim().toLowerCase()
  const list = word ? people.filter((p) => p.name.toLowerCase().includes(word)) : people.slice(0, SHOWN)
  if (!people.length) return null

  return (
    <div className={cn('rounded-xl bg-amber-50/70 p-4 ring-1 ring-amber-200', className)}>
      <p className="mb-3 flex items-center gap-1.5 text-[12px] font-semibold text-amber-800"><UserRound className="h-3.5 w-3.5" />Fill from saved details</p>
      {people.length > SHOWN && (
        <label className="relative mb-3 block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" aria-label="Search saved people" className="w-full rounded-lg border border-amber-200 bg-white py-2 pl-8 pr-2 text-[12px] focus:border-amber-500 focus:outline-none" />
        </label>
      )}
      <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1 pr-2">
        {list.map((p) => (
          <button key={keyOf(p)} type="button" onClick={() => { setPicked(keyOf(p)); onPick({ name: p.name, dob: p.dob, time: p.time || '', place: p.place || '' }) }} className={cn('shrink-0 rounded-xl px-4 py-2.5 text-left ring-1 transition-colors', picked === keyOf(p) ? 'bg-amber-400 ring-amber-400' : 'bg-white ring-amber-200 hover:ring-amber-400')}>
            <b className="block max-w-[9rem] truncate text-[12.5px] text-slate-900">{p.name}</b>
            <span className="block text-[10.5px] text-slate-500"><span translate="no">{p.dob}</span> · {p.tag}</span>
          </button>
        ))}
        {!list.length && <span className="py-1.5 text-[12px] text-slate-500">No one found.</span>}
      </div>
    </div>
  )
}

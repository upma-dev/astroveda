import { useMemo, useState } from 'react'
import { Search, UserRound } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import { cn } from '@/shared/utils/cn'
import { getProfile } from '@/core/auth/auth.store'

const SHOWN = 6
const storeKey = () => `as_people_${getProfile('user')?._id || getProfile('user')?.id || 'me'}`
const recent = () => { try { return JSON.parse(localStorage.getItem(storeKey()) || '[]') } catch { return [] } }
const same = (a, b) => `${a.name.trim().toLowerCase()}|${a.dob}|${a.time || ''}` === `${b.name.trim().toLowerCase()}|${b.dob}|${b.time || ''}`

const genderOf = (g) => (['male', 'female'].includes(g) ? g : '')
const personKey = (p) => `${(p.name || '').trim().toLowerCase()}|${p.dob}`

/** Keeps the details just used on this device, so the next form, anywhere in the app, can be filled from them. */
export function rememberPerson(p) {
  if (!p?.dob || !(p.name || '').trim()) return
  const one = { name: p.name.trim().slice(0, 60), dob: p.dob, time: p.time || '', place: p.place || '' }
  const gender = genderOf(p.gender) || recent().find((x) => same(x, one))?.gender // a form without the choice keeps what was known
  if (gender) one.gender = gender
  try { localStorage.setItem(storeKey(), JSON.stringify([one, ...recent().filter((x) => !same(x, one))].slice(0, 20))) } catch { /* storage full or blocked */ }
}
const keyOf = (p) => `${p.name.trim().toLowerCase()}|${p.dob}|${p.time || ''}`

/**
 * "Fill from saved details": the person themself, their family members and everyone they made a Kundli or a match for
 * before, newest first, with a search by name. `onPick({ name, dob, time, place, gender })` fills the form.
 * With `gender` ('male' or 'female'), people known to be the other one are left out.
 */
export default function SavedPeople({ onPick, className, gender }) {
  const me = useApi('/user/me')
  const saved = useApi('/user/kundli/saved')
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState('')

  const people = useMemo(() => {
    const out = new Map()
    const add = (p, tag) => { if (p?.dob && /^\d{4}-\d{2}-\d{2}$/.test(p.dob) && (p.name || '').trim()) { const old = out.get(keyOf(p)); out.set(keyOf(p), { ...p, place: p.place || old?.place || '', tag: old?.tag || tag }) } }
    const m = me.data
    for (const p of recent()) add({ ...p }, 'Recent') // used in any form on this device, newest first
    // the ones made before come first (newest first), then the person and family from the profile
    for (const r of saved.data || []) {
      if (r.kind === 'milan') { add({ name: r.input.boy?.name, dob: r.input.boy?.dob, time: r.input.boy?.time || '', place: '' }, 'Saved'); add({ name: r.input.girl?.name, dob: r.input.girl?.dob, time: r.input.girl?.time || '', place: '' }, 'Saved') }
      else add({ name: r.input.name, dob: r.input.dob, time: r.input.time || '', place: r.input.place || r.input.city?.name || '' }, 'Saved')
    }
    if (m) {
      add({ name: m.name, dob: m.dob, time: m.birthTime || '', place: m.birthPlace || '' }, 'Me')
      for (const f of m.familyMembers || []) add({ name: f.name, dob: f.dob, time: f.birthTime || '', place: f.birthPlace || '' }, f.relation || 'Family')
    }
    // what a person said about someone (profile, family, Kundli form) counts before the side they took in a match
    const said = new Map()
    const matched = new Map()
    const note = (map, p, g) => { if (p?.name && p.dob && genderOf(g)) map.set(personKey(p), map.has(personKey(p)) && map.get(personKey(p)) !== g ? '' : g) }
    for (const r of saved.data || []) {
      if (r.kind === 'milan') { note(matched, r.input.boy, 'male'); note(matched, r.input.girl, 'female') } else note(said, r.input, r.input.gender)
    }
    for (const p of recent()) note(said, p, p.gender)
    note(said, m, m?.gender)
    for (const f of m?.familyMembers || []) note(said, f, f.gender)
    return [...out.values()].map((p) => ({ ...p, gender: said.get(personKey(p)) || matched.get(personKey(p)) || '' }))
  }, [me.data, saved.data])
  const fitting = gender ? people.filter((p) => !p.gender || p.gender === gender) : people

  const word = q.trim().toLowerCase()
  const list = word ? fitting.filter((p) => p.name.toLowerCase().includes(word)) : fitting.slice(0, SHOWN)
  if (!fitting.length) return null

  return (
    <div className={cn('rounded-xl bg-amber-50/70 px-4 pb-4 pt-5 ring-1 ring-amber-200', className)}>
      <p className="mb-3 flex items-center gap-1.5 text-[12px] font-semibold text-amber-800"><UserRound className="h-3.5 w-3.5" />Fill from saved details</p>
      {fitting.length > SHOWN && (
        <label className="relative mb-3 block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" aria-label="Search saved people" className="w-full rounded-lg border border-amber-200 bg-white py-2 pl-8 pr-2 text-[12px] focus:border-amber-500 focus:outline-none" />
        </label>
      )}
      <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1 pr-2">
        {list.map((p) => (
          <button key={keyOf(p)} type="button" onClick={() => { setPicked(keyOf(p)); onPick({ name: p.name, dob: p.dob, time: p.time || '', place: p.place || '', gender: p.gender }) }} className={cn('shrink-0 rounded-xl px-4 py-2.5 text-left ring-1 transition-colors', picked === keyOf(p) ? 'bg-amber-400 ring-amber-400' : 'bg-white ring-amber-200 hover:ring-amber-400')}>
            <b className="block max-w-[9rem] truncate text-[12.5px] text-slate-900">{p.name}</b>
            <span className="block text-[10.5px] text-slate-500"><span translate="no">{p.dob}</span> · {p.tag}</span>
          </button>
        ))}
        {!list.length && <span className="py-1.5 text-[12px] text-slate-500">No one found.</span>}
      </div>
    </div>
  )
}

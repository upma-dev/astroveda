import { useState } from 'react'
import { Search } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { PageHead, field } from '@user/components/KundliBits'
import useApi from '@/shared/hooks/useApi'
import { DEFAULT_MOLES, HINDI_MOLES } from '@/shared/data/moles'
import { currentLanguage } from '@/i18n/translate'

export default function MoleMeaning() {
  const [who, setWho] = useState('m')
  const [tab, setTab] = useState(0)
  const [q, setQ] = useState('')
  const word = q.trim().toLowerCase()
  // the admin's own list when one is saved, else the built-in one
  const { data } = useApi('/user/specials')
  const own = data?.moles?.areas?.length ? data.moles : null
  // the built-in list has its own Hindi; it is kept away from the translator
  const hindi = !own && currentLanguage() === 'hi'
  const moles = own || (hindi ? HINDI_MOLES : DEFAULT_MOLES)
  const area = moles.areas[tab] || moles.areas[0]
  // a search looks everywhere, not only in the open tab
  const rows = (word ? moles.areas.flatMap((a) => a.spots) : area.spots).filter((r) => r.place.toLowerCase().includes(word))

  return (
    <div className="pb-6">
      <PageHead title={data?.cards?.moleTitle || 'Mole Meanings'} subtitle="Til Vichar: what a mole means, by where it is" />
      <div className="space-y-3 px-4 pt-1">
        <div className="grid grid-cols-2 gap-2">
          {[['m', 'Male'], ['f', 'Female']].map(([k, label]) => (
            <button key={k} type="button" aria-pressed={who === k} onClick={() => setWho(k)} className={cn('rounded-xl py-2.5 text-[13px] font-semibold ring-1', who === k ? 'bg-amber-400 text-indigo-950 ring-amber-400' : 'bg-white text-slate-700 ring-amber-200')}>{label}</button>
          ))}
        </div>
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input type="search" className={cn(field, 'pl-9')} placeholder="Search a place, e.g. cheek" aria-label="Search by body part" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        {!word && (
          <div className="no-scrollbar flex gap-2 overflow-x-auto p-0.5" translate={hindi ? 'no' : undefined}>
            {moles.areas.map((a, i) => (
              <button key={i} type="button" aria-pressed={area === a} onClick={() => setTab(i)} className={cn('shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold ring-1', area === a ? 'bg-indigo-950 text-white ring-indigo-950' : 'bg-white text-slate-700 ring-amber-200')}>{a.name}</button>
            ))}
          </div>
        )}
        <div key={hindi ? 'hi' : 'en'} className="space-y-2" translate={hindi ? 'no' : undefined}>
          {rows.map((r, i) => (
            <div key={`${r.place}-${i}`} className="rounded-2xl bg-white px-4 py-3 ring-1 ring-amber-200">
              <p className="text-[13.5px] font-bold text-indigo-950">{r.place}</p>
              <p className="mt-0.5 text-[12.5px] leading-snug text-slate-600">{who === 'm' ? r.male : r.female}</p>
            </div>
          ))}
          {!rows.length && <p className="py-6 text-center text-[13px] text-slate-500">Nothing found.</p>}
        </div>
        <p key={hindi ? 'hi' : 'en'} className="text-[11.5px] text-slate-500" translate={hindi ? 'no' : undefined}>{moles.note}</p>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { ChevronRight, Search, X } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { PageHead, field } from '@user/components/KundliBits'
import useApi from '@/shared/hooks/useApi'
import { DEFAULT_MOLES, HINDI_MOLES } from '@/shared/data/moles'
import { findMoles } from '@/shared/data/moleSearch'
import { moleDetail } from '@/shared/data/moleDetails'
import { currentLanguage } from '@/i18n/translate'

export default function MoleMeaning() {
  const [who, setWho] = useState('m')
  const [tab, setTab] = useState(-1) // -1 = the whole body
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null) // the row whose popup is showing
  // the admin's own list when one is saved, else the built-in one
  const { data } = useApi('/user/specials')
  const own = data?.moles?.areas?.length ? data.moles : null
  // the built-in list has its own Hindi; it is kept away from the translator
  const hindi = !own && currentLanguage() === 'hi'
  const moles = own || (hindi ? HINDI_MOLES : DEFAULT_MOLES)
  const area = moles.areas[tab]
  const everywhere = moles.areas.flatMap((a) => a.spots)
  // a search looks everywhere, not only in the open tab
  const found = findMoles(everywhere, q)
  const rows = found || (area ? area.spots : everywhere)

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
          <input type="search" className={cn(field, 'pl-9')} placeholder="Search any body part, e.g. cheek, gaal, naak" aria-label="Search by body part" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        {!found && (
          <div className="no-scrollbar flex gap-2 overflow-x-auto p-0.5" translate={hindi ? 'no' : undefined}>
            <button type="button" aria-pressed={!area} onClick={() => setTab(-1)} className={cn('shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold ring-1', !area ? 'bg-indigo-950 text-white ring-indigo-950' : 'bg-white text-slate-700 ring-amber-200')}>{hindi ? 'पूरा शरीर' : 'Whole body'}</button>
            {moles.areas.map((a, i) => (
              <button key={i} type="button" aria-pressed={area === a} onClick={() => setTab(i)} className={cn('shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold ring-1', area === a ? 'bg-indigo-950 text-white ring-indigo-950' : 'bg-white text-slate-700 ring-amber-200')}>{a.name}</button>
            ))}
          </div>
        )}
        <div key={hindi ? 'list-hi' : 'list-en'} className="space-y-2" translate={hindi ? 'no' : undefined}>
          {rows.map((r, i) => (
            <button key={`${r.place}-${i}`} type="button" onClick={() => setOpen(r)} className="flex w-full items-center gap-2 rounded-2xl bg-white px-4 py-3 text-left ring-1 ring-amber-200">
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-bold text-indigo-950">{r.place}</span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-slate-600">{who === 'm' ? r.male : r.female}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-amber-500" />
            </button>
          ))}
          {!rows.length && <p className="py-6 text-center text-[13px] text-slate-500">{hindi ? 'यह अंग नहीं मिला। दूसरा नाम लिखकर देखें, जैसे गाल, नाक या हाथ।' : 'No such body part found. Try another name, e.g. cheek, nose or hand.'}</p>}
        </div>
        <p key={hindi ? 'note-hi' : 'note-en'} className="text-[11.5px] text-slate-500" translate={hindi ? 'no' : undefined}>{moles.note}</p>
      </div>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 p-5" onClick={() => setOpen(null)}>
          <div role="dialog" aria-modal="true" aria-label={open.place} className="max-h-full w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <p className="text-[16px] font-bold text-indigo-950" translate={hindi ? 'no' : undefined}>{open.place}</p>
              <button type="button" autoFocus onClick={() => setOpen(null)} aria-label="Close" className="rounded-full bg-amber-50 p-1.5 text-amber-800"><X className="h-4 w-4" /></button>
            </div>
            <div key={hindi ? 'hi' : 'en'} translate={hindi ? 'no' : undefined}>
              <p className="mt-2 rounded-xl bg-amber-50 p-3 text-[13.5px] font-semibold leading-relaxed text-slate-800">{who === 'm' ? open.male : open.female}</p>
              {moleDetail(open.place, hindi) && <p className="mt-3 text-[13px] leading-relaxed text-slate-700">{moleDetail(open.place, hindi)}</p>}
              <p className="mt-3 text-[11px] leading-snug text-slate-500">{moles.note}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

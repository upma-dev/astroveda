import { useState } from 'react'
import { Phone, MapPin, Cake, Clock, Languages, Users, Sparkles } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import { Modal } from '@/shared/components/ui'
import KundliDesk from '@/modules/Vendor/components/KundliDesk'

const Row = ({ icon: Icon, label, value }) => value ? (
  <div className="flex items-start gap-3 py-2.5">
    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700"><Icon className="h-4 w-4" /></span>
    <div className="min-w-0"><p className="text-[11px] uppercase tracking-wide text-slate-400">{label}</p><p className="break-words text-sm font-medium text-slate-800">{value}</p></div>
  </div>
) : null

/** What an astrologer sees about the person who booked them. The phone number appears once the booking is accepted. */
export default function CustomerProfileModal({ bookingId, onClose }) {
  const { data, loading, error } = useApi(`/vendor/bookings/${bookingId}/customer`)
  const c = data?.customer
  const [kundli, setKundli] = useState(false)
  const canAnalyze = ['accepted', 'completed'].includes(data?.booking?.status)
  // the kundli screen covers this box: while it is open, Escape and taps belong to it alone
  if (kundli) return <KundliDesk bookingId={bookingId} onClose={() => setKundli(false)} />
  return (
    <Modal title="User profile" onClose={onClose}>
      {loading && <p className="py-6 text-center text-sm text-slate-500">Loading…</p>}
      {error && <p className="py-6 text-center text-sm text-rose-600">{error}</p>}
      {c && (
        <div>
          <div className="mb-2 flex items-center gap-3 border-b border-slate-100 pb-3">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-xl font-semibold text-white">{(c.name || '?')[0].toUpperCase()}</span>
            <div className="min-w-0"><p className="truncate text-lg font-semibold text-slate-900">{c.name}</p>{c.premium && <span className="inline-block rounded-full bg-amber-400 px-2 py-px text-[10px] font-bold text-indigo-950">Premium member</span>}{c.gender && <p className="text-xs capitalize text-slate-500">{c.gender}</p>}</div>
          </div>
          {c.phone ? <Row icon={Phone} label="Mobile number" value={c.phone} /> : <p className="my-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">The mobile number is shown after you accept the request.</p>}
          {canAnalyze && <button onClick={() => setKundli(true)} className="my-2 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-2.5 text-sm font-semibold text-indigo-950"><Sparkles className="h-4 w-4" />Analyze Kundli</button>}
          <Row icon={Cake} label="Date of birth" value={c.dob} />
          <Row icon={Clock} label="Birth time" value={c.birthTime} />
          <Row icon={MapPin} label="Birth place" value={[c.birthPlace, c.city].filter(Boolean).join(' · ')} />
          <Row icon={Languages} label="Language" value={c.language} />
          <Row icon={Users} label="Wants help with" value={(c.interests || []).join(', ')} />
          {c.familyMembers?.length > 0 && (
            <div className="mt-2 border-t border-slate-100 pt-3">
              <p className="mb-1.5 text-[11px] uppercase tracking-wide text-slate-400">Family members</p>
              <ul className="space-y-1.5 text-sm">{c.familyMembers.map((m, i) => <li key={i} className="rounded-lg bg-slate-50 px-3 py-2"><b>{m.name}</b> <span className="text-slate-500">{m.relation}{m.dob ? ` · ${m.dob}` : ''}{m.birthTime ? ` ${m.birthTime}` : ''}{m.birthPlace ? ` · ${m.birthPlace}` : ''}</span></li>)}</ul>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

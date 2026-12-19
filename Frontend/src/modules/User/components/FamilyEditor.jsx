import { Plus, Trash2 } from 'lucide-react'
import TimePicker12 from '@/shared/components/TimePicker12'
import DateSelect from '@/shared/components/DateSelect'
import PlaceInput from '@user/components/PlaceInput'
import { inputClass } from '@/shared/components/ui'

export const emptyMember = { name: '', relation: '', gender: '', dob: '', birthTime: '', birthPlace: '' }
const RELATIONS = ['Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Brother', 'Sister', 'Other']

/** Family member profiles (SOW 1A): kundli and consultations can be booked for them. */
export default function FamilyEditor({ members, onChange }) {
  const set = (i, k, v) => onChange(members.map((m, n) => (n === i ? { ...m, [k]: v } : m)))
  return (
    <div className="space-y-3">
      {members.length === 0 && <p className="text-sm text-slate-500">No family members added yet.</p>}
      {members.map((m, i) => (
        <div key={i} className="space-y-2 rounded-xl border border-slate-200 p-3">
          <div className="flex gap-2">
            <input className={inputClass} placeholder="Name" value={m.name || ''} onChange={(e) => set(i, 'name', e.target.value)} />
            <button type="button" onClick={() => onChange(members.filter((_, n) => n !== i))} className="text-rose-500" aria-label="Remove member"><Trash2 className="h-5 w-5" /></button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select className={inputClass} value={m.relation || ''} onChange={(e) => set(i, 'relation', e.target.value)}><option value="">Relation</option>{RELATIONS.map((r) => <option key={r}>{r}</option>)}</select>
            <select className={inputClass} value={m.gender || ''} onChange={(e) => set(i, 'gender', e.target.value)}><option value="">Gender</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select>
            <div className="col-span-2"><DateSelect value={m.dob || ''} onChange={(v) => set(i, 'dob', v)} /></div>
            <div className="col-span-2"><TimePicker12 aria-label="Time of birth" value={m.birthTime || ''} onChange={(v) => set(i, 'birthTime', v)} /></div>
          </div>
          <PlaceInput className={inputClass} placeholder="Birth place" value={m.birthPlace || ''} onChange={(v) => set(i, 'birthPlace', v)} />
        </div>
      ))}
      {members.length < 15 && <button type="button" onClick={() => onChange([...members, { ...emptyMember }])} className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600"><Plus className="h-4 w-4" />Add family member</button>}
    </div>
  )
}

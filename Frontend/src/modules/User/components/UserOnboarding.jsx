import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { appAPI, apiError } from '@/services/api'
import { getProfile, updateProfile } from '@/core/auth/auth.store'
import { inputClass } from '@/shared/components/ui'
import Wizard from '@/shared/components/Wizard'
import TimePicker12 from '@/shared/components/TimePicker12'
import DateSelect from '@/shared/components/DateSelect'
import { currentPlace } from '@/shared/utils/location'
import AddressInput from '@user/components/AddressInput'
import PlaceInput from '@user/components/PlaceInput'
import { cn } from '@/shared/utils/cn'
import FamilyEditor from './FamilyEditor'

const TOPICS = ['Career', 'Marriage', 'Love', 'Health', 'Money', 'Family', 'Education', 'Business', 'Vastu', 'Gemstones']

const Field = ({ label, required, children }) => (
  <div><label className="mb-1 block text-xs font-semibold text-slate-600">{label}{required && <span className="text-rose-500"> *</span>}</label>{children}</div>
)
const Chip = ({ on, onClick, children }) => (
  <button type="button" onClick={onClick} className={cn('rounded-full px-3.5 py-1.5 text-xs font-medium ring-1 transition-colors', on ? 'bg-indigo-700 text-white ring-indigo-700' : 'bg-white text-slate-600 ring-slate-300')}>{children}</button>
)

/**
 * First-time registration for the user app. The sections, their questions, which are required and the
 * photo behind each section all come from the admin's "Signup questions" setting (`config`).
 */
export default function UserOnboarding({ config, onDone, onImage }) {
  const me = getProfile('user') || {}
  const [v, setV] = useState(() => ({
    name: me.name && me.name !== 'New User' ? me.name : '', gender: me.gender || '', email: me.email || '', dob: me.dob || '', birthTime: me.birthTime || '', birthPlace: me.birthPlace || '',
    interests: me.interests || [], address: { label: 'Home', line: '', city: '', pincode: '' }, familyMembers: me.familyMembers || [],
    ...Object.fromEntries(Object.entries(me.extraAnswers || {}).map(([k, val]) => [k, val])),
  }))
  const [saving, setSaving] = useState(false)
  const [locating, setLocating] = useState(false)
  const [noTime, setNoTime] = useState(false) // "I don't know" answers a compulsory time of birth
  const set = (k, val) => setV((x) => ({ ...x, [k]: val }))
  const setAddr = (k, val) => setV((x) => ({ ...x, address: { ...x.address, [k]: val } }))

  // what the map knows replaces that box; what it does not know stays as typed
  const takeAddress = (p, keep = {}) => setV((x) => ({ ...x, address: { ...x.address, line: p.line || x.address.line, city: p.city || x.address.city, pincode: p.pincode || x.address.pincode, ...keep } }))
  const locate = async () => {
    setLocating(true)
    try { takeAddress(await currentPlace()) } catch (e) { toast.error(e.message) } finally { setLocating(false) }
  }

  if (!config) return <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>

  const filled = (f) => {
    switch (f.key) {
      case 'name': return v.name.trim().length >= 2
      case 'interests': return v.interests.length > 0
      case 'address': return v.address.line.trim().length > 0
      case 'familyMembers': return v.familyMembers.length > 0
      default: return (f.type === 'time' && noTime) || String(v[f.key] ?? '').trim() !== ''
    }
  }

  const renderField = (f, first) => {
    let control
    switch (f.type) {
      case 'gender':
        control = <select className={inputClass} value={v.gender} onChange={(e) => set('gender', e.target.value)}><option value="">Prefer not to say</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select>
        break
      case 'date': control = <DateSelect value={v[f.key]} onChange={(d) => set(f.key, d)} aria-label={f.label} />; break
      case 'time': control = <TimePicker12 value={v[f.key]} onChange={(t) => set(f.key, t)} onUnknown={setNoTime} aria-label={f.label} />; break
      case 'email': control = <input type="email" className={inputClass} placeholder="you@example.com" value={v[f.key]} onChange={(e) => set(f.key, e.target.value)} />; break
      case 'topics':
        control = <div className="flex flex-wrap gap-2">{TOPICS.map((t) => <Chip key={t} on={v.interests.includes(t)} onClick={() => set('interests', v.interests.includes(t) ? v.interests.filter((x) => x !== t) : [...v.interests, t])}>{t}</Chip>)}</div>
        break
      case 'choice':
        control = <div className="flex flex-wrap gap-2">{f.options.map((o) => <Chip key={o} on={v[f.key] === o} onClick={() => set(f.key, v[f.key] === o ? '' : o)}>{o}</Chip>)}</div>
        break
      default:
        if (f.key === 'birthPlace') { control = <PlaceInput className={inputClass} value={v.birthPlace} onChange={(t) => set('birthPlace', t)} />; break }
        control = <input autoFocus={first && f.key === 'name'} className={inputClass} placeholder={f.key === 'name' ? 'Your name' : ''} value={v[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} />
        break
      case 'address':
        control = (
          <div className="space-y-3">
            <input className={inputClass} placeholder="Label (Home, Office)" value={v.address.label} onChange={(e) => setAddr('label', e.target.value)} />
            <button type="button" onClick={locate} disabled={locating} className="w-full rounded-lg border border-indigo-200 bg-indigo-50 py-2 text-xs font-semibold text-indigo-700 disabled:opacity-60">{locating ? 'Finding your location…' : '📍 Use my current location'}</button>
            <AddressInput className={inputClass} placeholder="House no, street, area" value={v.address.line} near={v.address.city} onChange={(t) => setAddr('line', t)} onPick={(p) => takeAddress(p)} />
            <AddressInput className={inputClass} placeholder="City" value={v.address.city} onChange={(t) => setAddr('city', t)} onPick={(p) => takeAddress(p, { line: v.address.line })} />
            <input inputMode="numeric" className={inputClass} placeholder="Pincode" value={v.address.pincode} onChange={(e) => setAddr('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))} />
          </div>
        )
        break
      case 'family': control = <FamilyEditor members={v.familyMembers} onChange={(m) => set('familyMembers', m)} />; break
    }
    return <Field key={f.key} label={f.label} required={f.required}>{control}</Field>
  }

  const steps = config.steps
    .map((s) => ({ ...s, fields: s.fields.filter((f) => f.enabled) }))
    .filter((s) => s.enabled && s.fields.length)
    .map((s, n) => ({
      key: s.key, title: s.title, hint: s.hint, optional: s.optional, image: s.image,
      // required questions must be answered; an optional section can also be passed over untouched
      valid: () => {
        const required = s.fields.filter((f) => f.required)
        if (required.every(filled)) return true
        return s.optional && !s.fields.some(filled)
      },
      render: () => <>{s.fields.map((f) => renderField(f, n === 0))}</>,
    }))

  const save = async () => {
    setSaving(true)
    try {
      const asked = new Set(config.steps.filter((s) => s.enabled).flatMap((s) => s.fields.filter((f) => f.enabled).map((f) => f.key)))
      const body = {}
      for (const k of ['name', 'gender', 'email', 'dob', 'birthTime', 'birthPlace']) if (asked.has(k)) body[k] = typeof v[k] === 'string' ? v[k].trim() : v[k]
      if (asked.has('interests')) body.interests = v.interests
      if (asked.has('familyMembers')) body.familyMembers = v.familyMembers
      // a new address is added to the saved ones, never replacing them
      if (asked.has('address') && v.address.line.trim()) body.addresses = [...(me.addresses || []), v.address]
      const extra = Object.fromEntries([...asked].filter((k) => k.startsWith('custom_') && String(v[k] ?? '').trim()).map((k) => [k, String(v[k]).trim()]))
      if (Object.keys(extra).length) body.extraAnswers = extra
      updateProfile(await appAPI.patch('/user/me', body), 'user')
      toast.success('Profile saved')
      onDone()
    } catch (e) {
      toast.error(apiError(e))
    } finally {
      setSaving(false)
    }
  }

  return <Wizard steps={steps} saving={saving} onDone={save} onSkip={save} onStepChange={(s) => onImage?.(s.image)} doneLabel="Finish & enter app" />
}

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { appAPI, apiError } from '@/services/api'
import { getProfile, updateProfile } from '@/core/auth/auth.store'
import { inputClass } from '@/shared/components/ui'
import Wizard from '@/shared/components/Wizard'
import TimePicker12 from '@/shared/components/TimePicker12'
import { cn } from '@/shared/utils/cn'
import FamilyEditor from './FamilyEditor'

const TOPICS = ['Career', 'Marriage', 'Love', 'Health', 'Money', 'Family', 'Education', 'Business', 'Vastu', 'Gemstones']
const LANGS = ['Hindi', 'English', 'Marathi', 'Gujarati', 'Tamil', 'Telugu', 'Bengali', 'Punjabi', 'Kannada', 'Malayalam']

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
    interests: me.interests || [], language: me.language || '', address: { label: 'Home', line: '', city: '', pincode: '' }, familyMembers: me.familyMembers || [],
    ...Object.fromEntries(Object.entries(me.extraAnswers || {}).map(([k, val]) => [k, val])),
  }))
  const [saving, setSaving] = useState(false)
  const set = (k, val) => setV((x) => ({ ...x, [k]: val }))
  const setAddr = (k, val) => setV((x) => ({ ...x, address: { ...x.address, [k]: val } }))

  if (!config) return <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>

  const filled = (f) => {
    switch (f.key) {
      case 'name': return v.name.trim().length >= 2
      case 'interests': return v.interests.length > 0
      case 'address': return v.address.line.trim().length > 0
      case 'familyMembers': return v.familyMembers.length > 0
      default: return String(v[f.key] ?? '').trim() !== ''
    }
  }

  const renderField = (f, first) => {
    let control
    switch (f.type) {
      case 'gender':
        control = <select className={inputClass} value={v.gender} onChange={(e) => set('gender', e.target.value)}><option value="">Prefer not to say</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select>
        break
      case 'date': control = <input type="date" className={inputClass} value={v[f.key]} onChange={(e) => set(f.key, e.target.value)} />; break
      case 'time': control = <TimePicker12 value={v[f.key]} onChange={(t) => set(f.key, t)} aria-label={f.label} />; break
      case 'email': control = <input type="email" className={inputClass} placeholder="you@example.com" value={v[f.key]} onChange={(e) => set(f.key, e.target.value)} />; break
      case 'topics':
        control = <div className="flex flex-wrap gap-2">{TOPICS.map((t) => <Chip key={t} on={v.interests.includes(t)} onClick={() => set('interests', v.interests.includes(t) ? v.interests.filter((x) => x !== t) : [...v.interests, t])}>{t}</Chip>)}</div>
        break
      case 'language':
        control = <div className="flex flex-wrap gap-2">{LANGS.map((l) => <Chip key={l} on={v.language === l} onClick={() => set('language', v.language === l ? '' : l)}>{l}</Chip>)}</div>
        break
      case 'choice':
        control = <div className="flex flex-wrap gap-2">{f.options.map((o) => <Chip key={o} on={v[f.key] === o} onClick={() => set(f.key, v[f.key] === o ? '' : o)}>{o}</Chip>)}</div>
        break
      case 'address':
        control = (
          <div className="space-y-3">
            <input className={inputClass} placeholder="Label (Home, Office)" value={v.address.label} onChange={(e) => setAddr('label', e.target.value)} />
            <input className={inputClass} placeholder="House no, street, area" value={v.address.line} onChange={(e) => setAddr('line', e.target.value)} />
            <div className="grid grid-cols-2 gap-3">
              <input className={inputClass} placeholder="City" value={v.address.city} onChange={(e) => setAddr('city', e.target.value)} />
              <input inputMode="numeric" className={inputClass} placeholder="Pincode" value={v.address.pincode} onChange={(e) => setAddr('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))} />
            </div>
          </div>
        )
        break
      case 'family': control = <FamilyEditor members={v.familyMembers} onChange={(m) => set('familyMembers', m)} />; break
      default: control = <input autoFocus={first && f.key === 'name'} className={inputClass} placeholder={f.key === 'name' ? 'Your name' : ''} value={v[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} />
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
      for (const k of ['name', 'gender', 'email', 'dob', 'birthTime', 'birthPlace', 'language']) if (asked.has(k)) body[k] = typeof v[k] === 'string' ? v[k].trim() : v[k]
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

  return <Wizard steps={steps} saving={saving} onDone={save} onSkip={onDone} onStepChange={(s) => onImage?.(s.image)} doneLabel="Finish & enter app" />
}

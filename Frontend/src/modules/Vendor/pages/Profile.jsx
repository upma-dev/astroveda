import { currentLocation } from '@/shared/utils/location'
import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import useApi from '@/shared/hooks/useApi'
import { appAPI, apiError } from '@/services/api'
import { PageShell, Card, Button, inputClass } from '@/shared/components/ui'
import { formatINR } from '@/shared/utils/format'
import LegalLinks from '@/shared/components/LegalLinks'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const F = ({ label, help, children, full }) => <div className={full ? 'sm:col-span-2' : ''}><label className="mb-2 block text-sm font-semibold text-slate-700">{label}</label>{children}{help && <p className="mt-1 text-xs text-slate-500">{help}</p>}</div>

export default function Profile() {
  const { me, setMe } = useOutletContext()
  const services = useApi('/vendor/service-options')
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => { if (me) setForm({ ...me, requestedCharge: '', servicesOffered: me.servicesOffered || [], availability: me.availability || [] }) }, [me])
  if (!form) return null
  const isVendor = me.accountType === 'vendor'

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const toggleService = (name) => set('servicesOffered', form.servicesOffered.includes(name) ? form.servicesOffered.filter((s) => s !== name) : [...form.servicesOffered, name])
  const setSlot = (i, k, v) => set('availability', form.availability.map((s, n) => (n === i ? { ...s, [k]: v } : s)))

  // where parcels are collected from: delivery charges are measured from here
  const saveLocation = async () => {
    try {
      const [lat, lng] = await currentLocation()
      setMe(await appAPI.patch('/vendor/me', { lat, lng }))
      toast.success('Pickup location saved')
    } catch (e) {
      toast.error(apiError(e))
    }
  }

  const save = async () => {
    setBusy(true)
    try {
      const payload = { name: form.name, email: form.email, bio: form.bio, languages: form.languages, experience: form.experience, servicesOffered: form.servicesOffered, availability: form.availability }
      if (form.requestedCharge !== '') payload.requestedCharge = form.requestedCharge
      setMe(await appAPI.patch('/vendor/me', payload))
      toast.success(form.requestedCharge !== '' ? 'Saved. New price is sent to admin for approval.' : 'Profile saved')
    } catch (e) {
      toast.error(apiError(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageShell title={isVendor ? 'Profile' : 'Profile & Availability'} subtitle={isVendor ? 'Your business details' : 'Your public profile, services, consultation price and weekly timings'} actions={<Button variant="gold" loading={busy} onClick={save}>Save changes</Button>}>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Pickup location">
          <p className="text-sm text-slate-600">{me.lat != null ? '✅ Saved. Delivery charges for your products are measured from this place.' : 'Stand where parcels are collected from and save it. Delivery charges are measured from there.'}</p>
          <Button variant="outline" className="mt-3" onClick={saveLocation}>📍 {me.lat != null ? 'Update to my current location' : 'Use my current location'}</Button>
        </Card>
        <Card title="Profile">
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Full name" full><input className={inputClass} value={form.name || ''} onChange={(e) => set('name', e.target.value)} /></F>
            <F label="Mobile"><input className={`${inputClass} bg-slate-50`} value={form.phone} disabled /></F>
            <F label="Email"><input type="email" className={inputClass} value={form.email || ''} onChange={(e) => set('email', e.target.value)} /></F>
            <F label="Experience (years)"><input type="number" min={0} className={inputClass} value={form.experience ?? 0} onChange={(e) => set('experience', e.target.value)} /></F>
            <F label="Languages"><input className={inputClass} placeholder="Hindi, English" value={form.languages || ''} onChange={(e) => set('languages', e.target.value)} /></F>
            <F label="About you" full><textarea rows={4} className={inputClass} value={form.bio || ''} onChange={(e) => set('bio', e.target.value)} /></F>
          </div>
        </Card>

        {!isVendor && <div className="space-y-6">
          <Card title="Consultation price">
            <p className="text-sm text-slate-600">Current price: <b>{formatINR(form.consultationCharge)}</b> per minute · Platform commission {form.commissionPercent}%</p>
            {form.requestedCharge === '' && me.requestedCharge != null && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">A change to {formatINR(me.requestedCharge)} / min is waiting for admin approval.</p>}
            <F label="Request a new price (₹ / min)" help="Price changes are applied after admin approval."><input type="number" min={0} className={`${inputClass} mt-2`} value={form.requestedCharge} onChange={(e) => set('requestedCharge', e.target.value)} /></F>
          </Card>

          <Card title="Services you offer">
            {services.data?.length === 0 && <p className="text-sm text-slate-500">Admin has not published any services yet.</p>}
            <div className="grid gap-2 sm:grid-cols-2">
              {services.data?.map((s) => (
                <label key={s._id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <input type="checkbox" checked={form.servicesOffered.includes(s.name)} onChange={() => toggleService(s.name)} />{s.name}
                </label>
              ))}
            </div>
          </Card>
        </div>}

        {!isVendor && <Card title="Weekly availability" className="lg:col-span-2" action={<Button size="sm" variant="outline" onClick={() => set('availability', [...form.availability, { day: 'Mon', from: '10:00', to: '18:00' }])}><Plus className="h-4 w-4" />Add slot</Button>}>
          {form.availability.length === 0 && <p className="text-sm text-slate-500">No time slots set. Users see you as available whenever you are online.</p>}
          <div className="space-y-2">
            {form.availability.map((s, i) => (
              <div key={i} className="flex flex-wrap items-center gap-3">
                <select className={`${inputClass} w-28`} value={s.day} onChange={(e) => setSlot(i, 'day', e.target.value)}>{DAYS.map((d) => <option key={d}>{d}</option>)}</select>
                <input type="time" className={`${inputClass} w-36`} value={s.from} onChange={(e) => setSlot(i, 'from', e.target.value)} />
                <span className="text-slate-500">to</span>
                <input type="time" className={`${inputClass} w-36`} value={s.to} onChange={(e) => setSlot(i, 'to', e.target.value)} />
                <button onClick={() => set('availability', form.availability.filter((_, n) => n !== i))} className="text-rose-500" aria-label="Remove slot"><Trash2 className="h-5 w-5" /></button>
              </div>
            ))}
          </div>
        </Card>}
      </div>
      <LegalLinks className="mt-8" />
    </PageShell>
  )
}

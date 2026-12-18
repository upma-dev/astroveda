import { useEffect, useState } from 'react'
import { Building2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import api from '@/services/api/axios'
import { adminAPI, apiError } from '@/services/api'
import { Button, Card, inputClass } from '@/shared/components/ui'
import FormField from '@/shared/components/FormField'
import SettingsHeader from './SettingsHeader'

const LOGOS = [['userLogo', 'User app and website logo'], ['vendorLogo', 'Astrologer and vendor logo'], ['adminLogo', 'Admin panel logo'], ['favicon', 'Browser tab icon']]
const DETAILS = [['name', 'Business name'], ['address', 'Address'], ['phone', 'Phone'], ['email', 'E-mail'], ['gstin', 'GSTIN']]

export default function BusinessSettings() {
  const [pricing, setPricing] = useState(null) // the business details live with the bill settings
  const [busy, setBusy] = useState('')
  const [logos, setLogos] = useState(null)

  useEffect(() => {
    Promise.all([adminAPI.getSetting('app.branding'), api.get('/admin/pricing')])
      .then(([b, p]) => { setLogos(b || {}); setPricing(p.data.data) })
      .catch((e) => toast.error(apiError(e)))
  }, [])
  if (!logos || !pricing) return <Loader2 className="mx-auto mt-10 h-6 w-6 animate-spin text-slate-400" />

  const save = async (what, run) => {
    setBusy(what)
    try { await run(); toast.success('Saved. Refresh the app to see it.') } catch (e) { toast.error(apiError(e)) } finally { setBusy('') }
  }
  const business = pricing.business
  const set = (k, v) => setPricing((p) => ({ ...p, business: { ...p.business, [k]: v } }))

  return (
    <div className="max-w-4xl space-y-5 p-4 sm:p-6">
      <SettingsHeader icon={Building2} title="Business details" subtitle="Your logos, and the details shown at the bottom of the website and on bills." />
      <Card title="Logos">
        <p className="mb-4 text-sm text-slate-500">A square picture works best. Leave one empty to keep the built-in logo.</p>
        <div className="grid gap-5 md:grid-cols-2">
          {LOGOS.map(([name, label]) => <FormField key={name} field={{ name, label, type: 'image' }} value={logos[name] || ''} onChange={(v) => setLogos((l) => ({ ...l, [name]: v }))} />)}
        </div>
        <Button variant="gold" className="mt-4" loading={busy === 'logos'} onClick={() => save('logos', () => adminAPI.putSetting('app.branding', logos))}>Save logos</Button>
      </Card>
      <Card title="Business details">
        <div className="grid gap-4 sm:grid-cols-2">
          {DETAILS.map(([k, label]) => (
            <label key={k} className={k === 'address' ? 'sm:col-span-2' : ''}>
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
              <input className={inputClass} value={business[k] || ''} onChange={(e) => set(k, e.target.value)} />
            </label>
          ))}
        </div>
        <Button variant="gold" className="mt-4" loading={busy === 'business'} onClick={() => save('business', () => api.put('/admin/pricing', pricing))}>Save details</Button>
      </Card>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Power, Loader2, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { Button, Card, Switch, inputClass } from '@/shared/components/ui'
import SettingsHeader from './SettingsHeader'

const KEY = 'app.control'
const APPS = [['userApp', 'User app'], ['astrologerApp', 'Astrologer app'], ['vendorApp', 'Vendor app']]
const FEATURES = [['shop', 'Samadhan Shop (buying)'], ['onlinePayment', 'Online payment (adding money, paying online)'], ['liveVideo', 'Live video'], ['signup', 'New sign-ups']]
// switches that already have their own page: linked, not repeated here
const ELSEWHERE = [['/admin/astrology/subscriptions', 'Subscription plans'], ['/admin/astrology/pricing?tab=consultation', 'Chat, audio and video consultations'], ['/admin/astrology/pricing?tab=session', 'AI chat, free first chat'], ['/admin/astrology/pricing?tab=reports', 'Kundli, Kundli Milan and PDF'], ['/admin/global/poster', 'Home screen sections'], ['/admin/ecommerce/pricing', 'Cash on delivery']]

export default function AppControl() {
  const [cfg, setCfg] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { adminAPI.getSetting(KEY).then((v) => setCfg(v || {})).catch((e) => toast.error(apiError(e))) }, [])
  if (!cfg) return <Loader2 className="mx-auto mt-10 h-6 w-6 animate-spin text-slate-400" />

  const save = async () => {
    setBusy(true)
    try { await adminAPI.putSetting(KEY, cfg); toast.success('Saved. It applies within a few seconds.') } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }
  const rows = (list) => list.map(([k, label]) => (
    <label key={k} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700">
      <span>{label}</span>
      <span className="flex items-center gap-2"><span className={cfg[k] === false ? 'text-rose-600' : 'text-emerald-600'}>{cfg[k] === false ? 'Off' : 'On'}</span><Switch checked={cfg[k] !== false} onChange={(v) => setCfg((c) => ({ ...c, [k]: v }))} /></span>
    </label>
  ))

  return (
    <div className="max-w-4xl space-y-5 p-4 sm:p-6">
      <SettingsHeader icon={Power} title="App control" subtitle="Switch a whole app or a feature off, and on again." />
      <Card title="Apps"><div className="space-y-2">{rows(APPS)}</div></Card>
      <Card title="Features"><div className="space-y-2">{rows(FEATURES)}</div></Card>
      <Card title="Message shown when something is off">
        <input className={inputClass} maxLength={200} placeholder="This is switched off for now. Please try again later." value={cfg.message || ''} onChange={(e) => setCfg((c) => ({ ...c, message: e.target.value }))} />
        <Button variant="gold" className="mt-4" loading={busy} onClick={save}>Save</Button>
      </Card>
      <Card title="Other switches">
        <div className="divide-y divide-slate-100">
          {ELSEWHERE.map(([to, label]) => <Link key={to} to={to} className="flex items-center gap-3 py-3 text-sm font-semibold text-slate-700 hover:text-indigo-700"><span className="flex-1">{label}</span><ChevronRight className="h-4 w-4 text-slate-400" /></Link>)}
        </div>
      </Card>
    </div>
  )
}

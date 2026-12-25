import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { Button, Card, Switch, inputClass } from '@/shared/components/ui'

const KEY = 'astrology.horoscopeNotify'
const DEFAULTS = { enabled: false, hour: 8, title: '', body: '' }
const AUTO = { title: '{emoji} {rashi} rashi: aaj ka din', body: '{prediction}' } // used while a box is left empty
const sample = (t) => String(t).replaceAll('{name}', 'Rahul').replaceAll('{rashi}', 'Mesh').replaceAll('{emoji}', '♈').replaceAll('{prediction}', 'Aaj aatmavishwas accha rahega. Ruka hua kaam shuru karne ka din hai.')

/** What goes to the phone's lock screen every day with the horoscope, with a preview. */
export default function HoroscopeNotify() {
  const [cfg, setCfg] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { adminAPI.getSetting(KEY).then((v) => setCfg({ ...DEFAULTS, ...v })).catch((e) => toast.error(apiError(e))) }, [])
  if (!cfg) return null
  const set = (k, v) => setCfg((c) => ({ ...c, [k]: v }))
  const save = async () => {
    setBusy(true)
    try { await adminAPI.putSetting(KEY, cfg); toast.success('Notification settings saved') } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }
  return (
    <Card title="Daily notification (lock screen)" className="mb-4">
      <div className="mb-4 rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
        <p><b>Title aur Message khali chhod sakte hain:</b> har user ko uski rashi ka AI wala horoscope apne aap app notification mein chala jayega.</p>
        <p className="mt-1"><b>Band karna ho:</b> neeche wala switch off karein aur <b>Save</b> dabayein.</p>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          <label className="flex items-center gap-3 text-sm font-semibold text-slate-800"><Switch checked={cfg.enabled} onChange={(v) => set('enabled', v)} />Send the horoscope to all users every day</label>
          <label className="block text-sm font-semibold text-slate-700">Send after
            <select className={`${inputClass} mt-1`} value={cfg.hour} onChange={(e) => set('hour', Number(e.target.value))}>
              {Array.from({ length: 18 }, (_, i) => i + 5).map((h) => <option key={h} value={h}>{((h + 11) % 12) + 1}:00 {h < 12 ? 'AM' : 'PM'}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold text-slate-700">Title<input className={`${inputClass} mt-1`} maxLength={100} placeholder="Khali = automatic" value={cfg.title} onChange={(e) => set('title', e.target.value)} /></label>
          <label className="block text-sm font-semibold text-slate-700">Message<textarea rows={3} className={`${inputClass} mt-1`} maxLength={400} placeholder="Khali = AI ka aaj ka horoscope" value={cfg.body} onChange={(e) => set('body', e.target.value)} /></label>
          <p className="text-xs text-slate-500">{'{prediction}'} = the person's own horoscope, {'{rashi}'}, {'{name}'}, {'{emoji}'}. Users without a date of birth are skipped.</p>
          <Button variant="gold" loading={busy} onClick={save}>Save</Button>
        </div>
        <div className="flex items-center justify-center rounded-2xl bg-gradient-to-b from-indigo-950 to-slate-900 p-5">
          <div className="light-island w-full max-w-xs rounded-2xl bg-white/95 p-3 shadow-lg">
            <p className="text-[11px] font-semibold text-slate-500">Astro Samadhan · now</p>
            <p className="mt-1 text-sm font-bold text-slate-900">{sample(cfg.title.trim() || AUTO.title)}</p>
            <p className="mt-0.5 line-clamp-4 text-[13px] leading-snug text-slate-700">{sample(cfg.body.trim() || AUTO.body)}</p>
          </div>
        </div>
      </div>
    </Card>
  )
}

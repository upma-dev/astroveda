import { useEffect, useState } from 'react'
import { Loader2, Moon, Store } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI, apiError, publicAPI } from '@/services/api'
import { Button } from '@/shared/components/ui'
import { cn } from '@/shared/utils/cn'

const TYPES = [['astrologer', 'Astrologer', Moon], ['vendor', 'Vendor', Store]]

/** Admin > Global > Signup questions: what an astrologer / vendor MUST provide before their profile is created. */
export default function PartnerRequirements() {
  const [cfg, setCfg] = useState(null)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)

  useEffect(() => { publicAPI.partnerSignup().then(setCfg).catch((e) => toast.error(apiError(e, 'Could not load'))) }, [])
  if (!cfg) return <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />

  const toggle = (type, key) => {
    const cur = cfg[type].required
    setCfg({ ...cfg, [type]: { required: cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key] } })
    setDirty(true)
  }
  const save = async () => {
    setSaving(true)
    try { setCfg(await adminAPI.request('PUT', '/admin/partner-signup', { astrologer: cfg.astrologer, vendor: cfg.vendor })); setDirty(false); toast.success('Saved. New registrations follow this at once.') } catch (e) { toast.error(apiError(e)) } finally { setSaving(false) }
  }

  return (
    <div>
      <p className="mb-4 max-w-2xl text-sm text-slate-500">A partner's profile is created, and appears in <b>Joining requests</b>, only after they fill every item ticked here. Their name is always required. Leaving the form half way creates nothing.</p>
      <div className="grid gap-4 md:grid-cols-2">
        {TYPES.map(([type, label, Icon]) => (
          <div key={type} className="rounded-xl border border-slate-200 p-4">
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900"><Icon className="h-4 w-4 text-indigo-600" />{label} must provide</h3>
            <ul className="space-y-1.5">
              {cfg.catalog.filter((f) => f.for.includes(type)).map((f) => {
                const on = cfg[type].required.includes(f.key)
                const locked = cfg[type].locked?.includes(f.key)
                return (
                  <li key={f.key}>
                    <label className={cn('flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm', on ? 'border-indigo-300 bg-indigo-50 text-indigo-900' : 'border-slate-200 text-slate-600')}>
                      <input type="checkbox" checked={on} disabled={locked} onChange={() => toggle(type, f.key)} />{f.label}
                      {on && <span className="ml-auto text-[11px] font-semibold uppercase tracking-wide text-indigo-600">{locked ? 'Always required' : 'Required'}</span>}
                    </label>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-5 flex items-center gap-3"><Button variant="gold" loading={saving} disabled={!dirty} onClick={save}>Save requirements</Button>{dirty && <span className="text-xs font-medium text-amber-600">Not saved yet</span>}</div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Code2, Loader2, RefreshCw, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import api from '@/services/api/axios'
import { apiError } from '@/services/api'
import { Button, inputClass } from '@/shared/components/ui'
import SettingsHeader from './SettingsHeader'

export default function DeveloperSettings() {
  const [rows, setRows] = useState(null)
  const [chosen, setChosen] = useState([])
  const [confirm, setConfirm] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => api.get('/admin/system/data').then((r) => setRows(r.data.data)).catch((e) => toast.error(apiError(e)))
  useEffect(() => { load() }, [])
  if (!rows) return <Loader2 className="mx-auto mt-10 h-6 w-6 animate-spin text-slate-400" />

  const all = chosen.length === rows.length
  const toggle = (k) => setChosen((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k]))
  const clear = async () => {
    setBusy(true)
    try {
      const r = await api.post('/admin/system/data/clear', { items: chosen, confirm, password })
      setRows(r.data.data); setChosen([]); setConfirm(''); setPassword('')
      toast.success('Cleared')
    } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }

  return (
    <div className="max-w-4xl space-y-5 p-4 sm:p-6">
      <SettingsHeader icon={Code2} title="Developer settings" subtitle="Maintenance tools. Use with care." />
      <section className="overflow-hidden rounded-2xl bg-white ring-1 ring-rose-200">
        <div className="flex items-start justify-between gap-3 border-b border-rose-100 p-5">
          <div>
            <h2 className="flex items-center gap-2 font-bold text-rose-700"><ShieldAlert className="h-5 w-5" />Clear operational data</h2>
            <p className="mt-1 text-sm text-slate-500">Removes what was created by using the app, for example test orders before going live. Accounts, products, content and settings are kept. This cannot be undone, and it also clears the live app.</p>
          </div>
          <button onClick={load} aria-label="Refresh counts" className="text-slate-500"><RefreshCw className="h-5 w-5" /></button>
        </div>
        <div className="p-5">
          <label className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={all} onChange={() => setChosen(all ? [] : rows.map((r) => r.key))} />Select all</label>
          <div className="grid gap-2 sm:grid-cols-2">
            {rows.map((r) => (
              <label key={r.key} className="flex cursor-pointer items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                <input type="checkbox" checked={chosen.includes(r.key)} onChange={() => toggle(r.key)} />
                <span className="flex-1">{r.label}</span><b className={r.count ? 'text-slate-900' : 'text-slate-400'}>{r.count}</b>
              </label>
            ))}
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <input className={inputClass} placeholder="Type CLEAR" value={confirm} onChange={(e) => setConfirm(e.target.value.toUpperCase())} />
            <input type="password" autoComplete="current-password" className={inputClass} placeholder="Your admin password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <Button variant="danger" loading={busy} disabled={!chosen.length || confirm !== 'CLEAR' || !password} onClick={clear}>Clear selected</Button>
          </div>
        </div>
      </section>
    </div>
  )
}

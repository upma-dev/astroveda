import { useEffect, useState } from 'react'
import { KeyRound, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import api from '@/services/api/axios'
import { apiError } from '@/services/api'
import { Button, Card, inputClass } from '@/shared/components/ui'
import SettingsHeader from './SettingsHeader'

const SOURCE = { admin: ['Saved here', 'bg-emerald-50 text-emerald-700'], env: ['From .env', 'bg-slate-100 text-slate-600'], none: ['Not set', 'bg-amber-50 text-amber-700'] }

export default function EnvKeys() {
  const [rows, setRows] = useState(null)
  const [values, setValues] = useState({}) // only what the admin typed
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { api.get('/admin/system/env').then((r) => setRows(r.data.data)).catch((e) => toast.error(apiError(e))) }, [])
  if (!rows) return <Loader2 className="mx-auto mt-10 h-6 w-6 animate-spin text-slate-400" />

  const changed = Object.keys(values).length
  const save = async () => {
    setBusy(true)
    try {
      const r = await api.put('/admin/system/env', { values, password })
      setRows(r.data.data); setValues({}); setPassword('')
      toast.success('Saved. The server is using the new values.')
    } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }

  return (
    <div className="max-w-4xl space-y-5 p-4 sm:p-6" translate="no">
      <SettingsHeader icon={KeyRound} title="Env keys" subtitle="Service keys. Saved encrypted; they win over the server's .env file." />
      <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">These keys cost money if someone else gets them. Never share this screen. A change here also applies to the live server, because it uses the same database.</p>
      {[...new Set(rows.map((r) => r.group))].map((group) => (
        <Card key={group} title={group}>
          <div className="space-y-3">
            {rows.filter((r) => r.group === group).map((r) => (
              <div key={r.key} className="rounded-xl bg-slate-50 p-3">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-800">{r.label} <code className="text-[11px] font-normal text-slate-400">{r.key}</code></span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${SOURCE[r.source][1]}`}>{SOURCE[r.source][0]}</span>
                </div>
                <input type={r.secret ? 'password' : 'text'} autoComplete="new-password" className={inputClass} placeholder={r.preview || 'Not set'} value={values[r.key] ?? ''} onChange={(e) => setValues((v) => { const n = { ...v, [r.key]: e.target.value }; if (!e.target.value) delete n[r.key]; return n })} />
                {r.source === 'admin' && <button type="button" onClick={() => setValues((v) => ({ ...v, [r.key]: '' }))} className="mt-1.5 text-xs font-semibold text-rose-600">{values[r.key] === '' ? 'Will be removed when you save' : 'Remove and use .env again'}</button>}
              </div>
            ))}
          </div>
        </Card>
      ))}
      <div className="sticky bottom-3 flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-lg ring-1 ring-slate-200 sm:flex-row sm:items-center">
        <span className="text-sm font-semibold text-slate-700">{changed} change{changed === 1 ? '' : 's'}</span>
        <input type="password" autoComplete="current-password" className={`${inputClass} sm:flex-1`} placeholder="Your admin password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Button variant="gold" loading={busy} disabled={!changed || !password} onClick={save}>Save keys</Button>
      </div>
    </div>
  )
}

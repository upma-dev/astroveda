import { useEffect, useState } from 'react'
import { KeyRound, Loader2, Eye, EyeOff, Copy, Pencil, Trash2, X, Lock } from 'lucide-react'
import { toast } from 'sonner'
import api from '@/services/api/axios'
import { apiError } from '@/services/api'
import { Button, Card, inputClass } from '@/shared/components/ui'
import SettingsHeader from './SettingsHeader'

const SOURCE = { admin: ['Saved here', 'bg-emerald-50 text-emerald-700'], env: ['From .env', 'bg-slate-100 text-slate-600'], none: ['Not set', 'bg-amber-50 text-amber-700'] }

function PassInput({ value, onChange, placeholder, autoComplete }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input type={show ? 'text' : 'password'} autoComplete={autoComplete} className={`${inputClass} pr-11`} placeholder={placeholder} value={value} onChange={onChange} />
      <button type="button" title={show ? 'Hide' : 'Show'} aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow((v) => !v)} className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
    </div>
  )
}

function PasswordCard() {
  const [f, setF] = useState({ password: '', newPassword: '', again: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => { setError(''); setF((v) => ({ ...v, [k]: e.target.value })) }
  const ready = f.password && f.newPassword.length >= 8 && f.newPassword === f.again
  const save = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      // the server checks the current password against the one saved in the database; if it is wrong nothing changes
      await api.post('/admin/system/password', { password: f.password, newPassword: f.newPassword })
      setF({ password: '', newPassword: '', again: '' })
      toast.success('Password changed. Use the new one next time you sign in.')
    } catch (err) { setError(err.response?.status === 403 ? 'The current password is wrong. Nothing was changed.' : apiError(err)) } finally { setBusy(false) }
  }
  return (
    <Card title="Admin password">
      <form onSubmit={save} className="grid gap-3 sm:grid-cols-3">
        <PassInput autoComplete="current-password" placeholder="Current password" value={f.password} onChange={set('password')} />
        <PassInput autoComplete="new-password" placeholder="New password (8+ characters)" value={f.newPassword} onChange={set('newPassword')} />
        <PassInput autoComplete="new-password" placeholder="New password again" value={f.again} onChange={set('again')} />
        <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
          <Button type="submit" variant="gold" loading={busy} disabled={!ready}>Change password</Button>
          {f.again && f.newPassword !== f.again && <span className="text-xs font-semibold text-rose-600">The two new passwords are not the same</span>}
          {error && <span className="text-xs font-semibold text-rose-600">{error}</span>}
          <span className="text-xs text-slate-500">Other devices will need to sign in again.</span>
        </div>
      </form>
    </Card>
  )
}

function IconBtn({ children, title, onClick, danger, busy }) {
  return <button type="button" title={title} aria-label={title} onClick={onClick} disabled={busy} className={`flex h-9 w-9 items-center justify-center rounded-lg ring-1 transition disabled:opacity-50 ${danger ? 'bg-rose-50 text-rose-600 ring-rose-200' : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-100'}`}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : children}</button>
}

export default function EnvKeys() {
  const [rows, setRows] = useState(null)
  const [values, setValues] = useState({}) // only what the admin typed
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [shown, setShown] = useState({}) // real values the admin asked to see: { KEY: 'value' }
  const [editing, setEditing] = useState({}) // rows turned into an editable box
  const [loadingKey, setLoadingKey] = useState('')

  useEffect(() => { api.get('/admin/system/env').then((r) => setRows(r.data.data)).catch((e) => toast.error(apiError(e))) }, [])
  if (!rows) return <Loader2 className="mx-auto mt-10 h-6 w-6 animate-spin text-slate-400" />

  // the real value of a key (the admin is already signed in; saving a change still asks for the password)
  const reveal = async (key) => {
    if (shown[key] !== undefined) return shown[key]
    setLoadingKey(key)
    try {
      const r = await api.post('/admin/system/env/reveal', { key })
      setShown((v) => ({ ...v, [key]: r.data.data.value }))
      return r.data.data.value
    } catch (e) { toast.error(apiError(e)); return null } finally { setLoadingKey('') }
  }
  const toggleShow = async (key) => {
    if (shown[key] !== undefined) return setShown((v) => { const n = { ...v }; delete n[key]; return n })
    await reveal(key)
  }
  const copy = async (key) => {
    const v = await reveal(key)
    if (v === null) return
    try { await navigator.clipboard.writeText(v); toast.success('Copied') } catch { toast.error('Could not copy') }
  }
  const edit = async (key) => {
    const v = await reveal(key)
    if (v === null) return
    setEditing((e) => ({ ...e, [key]: true }))
    setValues((x) => ({ ...x, [key]: v }))
  }
  const cancelEdit = (key) => {
    setEditing((e) => { const n = { ...e }; delete n[key]; return n })
    setValues((x) => { const n = { ...x }; delete n[key]; return n })
  }
  const changed = Object.keys(values).length
  const save = async () => {
    setBusy(true)
    try {
      const r = await api.put('/admin/system/env', { values, password })
      setRows(r.data.data); setValues({}); setEditing({}); setShown({}); setPassword('')
      toast.success('Saved. The server is using the new values.')
    } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }

  return (
    <div className="max-w-4xl space-y-5 p-4 sm:p-6" translate="no">
      <SettingsHeader icon={KeyRound} title="Env keys" subtitle="Server keys and settings. Saved encrypted in the database; they win over the server's .env file. Only the database address and one master key stay in .env." />
      <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">These keys cost money if someone else gets them. Never share this screen. A change here also applies to the live server, because it uses the same database.</p>
      <PasswordCard />
      {/* shortcuts: the page is long, tap a name to jump to its box */}
      <div className="flex flex-wrap gap-2">
        {[...new Set(rows.map((r) => r.group))].map((group) => (
          <button key={group} type="button" onClick={() => document.getElementById(`env-${group}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">{group}</button>
        ))}
      </div>
      {[...new Set(rows.map((r) => r.group))].map((group) => (
        <div key={group} id={`env-${group}`} className="scroll-mt-24"><Card title={group}>
          <div className="space-y-3">
            {rows.filter((r) => r.group === group).map((r) => (
              <div key={r.key} className="rounded-xl bg-slate-50 p-3">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-800">{r.label} <code className="text-[11px] font-normal text-slate-400">{r.key}</code></span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${SOURCE[r.source][1]}`}>{SOURCE[r.source][0]}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {editing[r.key] ? (
                    r.options ? (
                      <select className={`${inputClass} min-w-0 flex-1`} value={values[r.key] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [r.key]: e.target.value }))}>
                        {r.options.map((o) => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : <input type="text" autoComplete="off" className={`${inputClass} min-w-0 flex-1 font-mono text-[13px]`} value={values[r.key] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [r.key]: e.target.value }))} />
                  ) : (
                    <div onClick={() => toggleShow(r.key)} title="Click to show or hide" className={`${inputClass} flex min-w-0 flex-1 cursor-pointer items-center bg-white font-mono text-[13px] ${r.preview ? 'text-slate-800' : 'text-slate-400'}`}><span className="truncate">{shown[r.key] !== undefined ? shown[r.key] || 'Not set' : r.preview || 'Not set'}</span></div>
                  )}
                  <div className="flex shrink-0 items-center gap-1">
                    {!editing[r.key] && <>
                      <IconBtn title={shown[r.key] !== undefined ? 'Hide' : 'Show'} onClick={() => toggleShow(r.key)} busy={loadingKey === r.key}>{shown[r.key] !== undefined ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</IconBtn>
                      <IconBtn title="Copy" onClick={() => copy(r.key)}><Copy className="h-4 w-4" /></IconBtn>
                    </>}
                    {r.locked ? <span title="Locked: changing it would make saved data or logins unreadable" className="flex h-9 w-9 items-center justify-center text-slate-400"><Lock className="h-4 w-4" /></span>
                      : editing[r.key] ? <IconBtn title="Cancel" onClick={() => cancelEdit(r.key)}><X className="h-4 w-4" /></IconBtn>
                      : <IconBtn title="Edit" onClick={() => edit(r.key)}><Pencil className="h-4 w-4" /></IconBtn>}
                    {r.source === 'admin' && !r.locked && !editing[r.key] && <IconBtn title={values[r.key] === '' ? 'Will be removed when you save (click to undo)' : 'Remove and use .env again'} danger={values[r.key] === ''} onClick={() => setValues((v) => { const n = { ...v }; if (n[r.key] === '') delete n[r.key]; else n[r.key] = ''; return n })}><Trash2 className="h-4 w-4" /></IconBtn>}
                  </div>
                </div>
                {r.locked && <p className="mt-1.5 text-xs text-slate-500">{r.note || 'Locked: changing it would make saved data or logins unreadable. You can still show and copy it.'}</p>}
                {values[r.key] === '' && <p className="mt-1.5 text-xs font-semibold text-rose-600">Will be removed when you save</p>}
              </div>
            ))}
          </div>
        </Card></div>
      ))}
      {/* shown only after a key is changed, so it does not cover the page before that */}
      {changed > 0 && (
        <div className="sticky bottom-3 flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-lg ring-1 ring-slate-200 sm:flex-row sm:items-center">
          <span className="text-sm font-semibold text-slate-700">{changed} change{changed === 1 ? '' : 's'}</span>
          <input type="password" autoComplete="current-password" className={`${inputClass} sm:flex-1`} placeholder="Your admin password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button variant="gold" loading={busy} disabled={!changed || !password} onClick={save}>Save keys</Button>
        </div>
      )}
    </div>
  )
}

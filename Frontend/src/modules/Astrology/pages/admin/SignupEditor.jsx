import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Loader2, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI, apiError, publicAPI } from '@/services/api'
import { Badge, Button, Switch, inputClass } from '@/shared/components/ui'
import FormField from '@/shared/components/FormField'
import { cn } from '@/shared/utils/cn'

const TYPE_LABEL = { text: 'Text', gender: 'Choice', email: 'Email', date: 'Date', time: 'Time', topics: 'Topics', language: 'Language', address: 'Address', family: 'Family', choice: 'Choice' }
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 18) || 'q'
const move = (list, i, d) => { const j = i + d; if (j < 0 || j >= list.length) return list; const c = [...list]; [c[i], c[j]] = [c[j], c[i]]; return c }

/** Admin > Settings > Signup questions: sections, questions, required flags and the photo behind each section. */
export default function SignupEditor() {
  const [config, setConfig] = useState(null)
  const [saving, setSaving] = useState(false)
  const [draft, setDraft] = useState({}) // per-section "add custom question" form: { [stepIndex]: { label, type, options, required } }

  useEffect(() => { publicAPI.signupConfig().then(setConfig).catch((e) => toast.error(apiError(e, 'Could not load the form'))) }, [])
  if (!config) return <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />

  const { steps, catalog } = config
  const setSteps = (next) => setConfig({ ...config, steps: next })
  const patchStep = (i, p) => setSteps(steps.map((s, n) => (n === i ? { ...s, ...p } : s)))
  const patchField = (i, k, p) => patchStep(i, { fields: steps[i].fields.map((f) => (f.key === k ? { ...f, ...p } : f)) })
  const used = new Set(steps.flatMap((s) => s.fields.map((f) => f.key)))
  const unused = catalog.filter((c) => !used.has(c.key))
  const hasName = (s) => s.fields.some((f) => f.key === 'name')

  const addBuiltin = (i, key) => { const c = catalog.find((x) => x.key === key); patchStep(i, { fields: [...steps[i].fields, { key, type: c.type, label: c.label, required: false, enabled: true }] }) }
  const addCustom = (i) => {
    const d = draft[i] || {}
    if (!d.label?.trim()) return toast.error('Write the question first')
    const options = d.type === 'choice' ? (d.options || '').split(',').map((o) => o.trim()).filter(Boolean) : []
    if (d.type === 'choice' && options.length < 2) return toast.error('A choice question needs at least 2 options (comma separated)')
    patchStep(i, { fields: [...steps[i].fields, { key: `custom_${slug(d.label)}_${Math.random().toString(36).slice(2, 6)}`, type: d.type || 'text', label: d.label.trim(), required: !!d.required, enabled: true, options }] })
    setDraft((x) => ({ ...x, [i]: undefined }))
  }

  const save = async () => {
    setSaving(true)
    try { setConfig(await adminAPI.request('PUT', '/admin/signup-config', { steps })); toast.success('Signup form saved. New sign-ups see it immediately.') } catch (e) { toast.error(apiError(e)) } finally { setSaving(false) }
  }
  const reset = async () => {
    if (!window.confirm('Reset the signup form to the default sections and questions?')) return
    try { setConfig(await adminAPI.request('PUT', '/admin/signup-config', {})); toast.success('Reset to default') } catch (e) { toast.error(apiError(e)) }
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-slate-500">Choose what a new user is asked after creating an account. Each section opens one after another over its own photo. The name is always asked. Login for existing users is not affected.</p>
        <div className="flex gap-2"><Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" />Reset</Button><Button variant="gold" loading={saving} onClick={save}>Save changes</Button></div>
      </div>

      <div className="space-y-5">
        {steps.map((s, i) => (
          <div key={s.key + i} className={cn('rounded-xl border bg-white', s.enabled ? 'border-slate-200' : 'border-dashed border-slate-300 opacity-70')}>
            <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-400 text-sm font-bold text-indigo-950">{i + 1}</span>
              <input className={cn(inputClass, 'min-w-[12rem] flex-1 font-semibold')} value={s.title} onChange={(e) => patchStep(i, { title: e.target.value })} aria-label="Section title" />
              <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={s.optional} disabled={hasName(s)} onChange={(e) => patchStep(i, { optional: e.target.checked })} />Can be skipped</label>
              <label className="flex items-center gap-2 text-xs text-slate-600">Show<Switch checked={s.enabled} disabled={hasName(s)} onChange={(v) => patchStep(i, { enabled: v })} /></label>
              <div className="flex gap-1">
                <Button size="sm" variant="outline" disabled={i === 0} onClick={() => setSteps(move(steps, i, -1))} aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></Button>
                <Button size="sm" variant="outline" disabled={i === steps.length - 1} onClick={() => setSteps(move(steps, i, 1))} aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></Button>
                <Button size="sm" variant="outline" className="text-rose-600" disabled={hasName(s)} onClick={() => setSteps(steps.filter((_, n) => n !== i))} aria-label="Delete section"><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>

            <div className="grid gap-5 p-4 lg:grid-cols-2">
              <div className="space-y-4">
                <div><label className="mb-2 block text-sm font-semibold text-slate-700">Short line under the title</label><input className={inputClass} value={s.hint} onChange={(e) => patchStep(i, { hint: e.target.value })} /></div>
                <FormField field={{ name: `signup_img_${i}`, label: 'Photo behind this section', type: 'image' }} value={s.image} onChange={(url) => patchStep(i, { image: url })} />
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold text-slate-700">Questions</p>
                <ul className="space-y-2">
                  {s.fields.length === 0 && <li className="text-xs text-slate-400">No questions yet. Add one below.</li>}
                  {s.fields.map((f) => (
                    <li key={f.key} className="flex items-center gap-2 rounded-lg border border-slate-200 p-2">
                      <input className={cn(inputClass, 'flex-1 py-1.5')} value={f.label} onChange={(e) => patchField(i, f.key, { label: e.target.value })} aria-label="Question" />
                      <Badge value="gray" label={TYPE_LABEL[f.type] || f.type} tone="gray" />
                      <label className="flex items-center gap-1 text-[11px] text-slate-600"><input type="checkbox" checked={f.required} disabled={f.key === 'name'} onChange={(e) => patchField(i, f.key, { required: e.target.checked })} />Required</label>
                      <Switch checked={f.enabled} disabled={f.key === 'name'} onChange={(v) => patchField(i, f.key, { enabled: v })} />
                      <button type="button" disabled={f.key === 'name'} onClick={() => patchStep(i, { fields: s.fields.filter((x) => x.key !== f.key) })} className="text-rose-500 disabled:opacity-30" aria-label="Remove question"><Trash2 className="h-4 w-4" /></button>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <select className={cn(inputClass, 'w-auto py-1.5 text-xs')} value="" onChange={(e) => { if (e.target.value === '__custom') setDraft((x) => ({ ...x, [i]: { type: 'text' } })); else if (e.target.value) addBuiltin(i, e.target.value) }} aria-label="Add question">
                    <option value="">＋ Add question…</option>
                    {unused.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
                    <option value="__custom">Custom question…</option>
                  </select>
                </div>
                {draft[i] && (
                  <div className="mt-3 space-y-2 rounded-lg bg-slate-50 p-3">
                    <input className={inputClass} placeholder="Your question, e.g. Which deity do you follow?" value={draft[i].label || ''} onChange={(e) => setDraft((x) => ({ ...x, [i]: { ...x[i], label: e.target.value } }))} />
                    <div className="flex flex-wrap items-center gap-3">
                      <select className={cn(inputClass, 'w-auto py-1.5 text-xs')} value={draft[i].type} onChange={(e) => setDraft((x) => ({ ...x, [i]: { ...x[i], type: e.target.value } }))}><option value="text">Free text answer</option><option value="choice">Pick one option</option></select>
                      <label className="flex items-center gap-1 text-xs text-slate-600"><input type="checkbox" checked={!!draft[i].required} onChange={(e) => setDraft((x) => ({ ...x, [i]: { ...x[i], required: e.target.checked } }))} />Required</label>
                    </div>
                    {draft[i].type === 'choice' && <input className={inputClass} placeholder="Options, comma separated: Shiva, Vishnu, Devi" value={draft[i].options || ''} onChange={(e) => setDraft((x) => ({ ...x, [i]: { ...x[i], options: e.target.value } }))} />}
                    <div className="flex gap-2"><Button size="sm" variant="primary" onClick={() => addCustom(i)}>Add question</Button><Button size="sm" variant="outline" onClick={() => setDraft((x) => ({ ...x, [i]: undefined }))}>Cancel</Button></div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 flex items-center gap-3">
        <Button variant="outline" onClick={() => setSteps([...steps, { key: `section_${Date.now().toString(36)}`, title: 'New section', hint: '', image: '', enabled: true, optional: true, fields: [] }])}><Plus className="h-4 w-4" />Add section</Button>
        {unused.length > 0 && <span className="text-xs text-slate-500">Not asked anywhere: {unused.map((c) => c.label).join(', ')}</span>}
      </div>
    </div>
  )
}

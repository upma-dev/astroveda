import { useEffect, useMemo, useState } from 'react'
import { EyeOff, Loader2, Pencil, RotateCcw, Search } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { Button, Modal, PageShell, inputClass } from '@/shared/components/ui'
import FormField from '@/shared/components/FormField'
import { TOPICS, GROUPS } from '@user/components/yearlyTopics'

const KEY = 'astrology.topics'
const SAVEABLE = GROUPS.filter((g) => g !== 'All')
const Label = ({ children }) => <span className="mb-1 block text-xs font-semibold text-slate-600">{children}</span>

/** Admin > Astrology > Home tiles: edit every tile of the app's "Panchang, Reports & Astrology" section. */
export default function HomeTiles() {
  const [cfg, setCfg] = useState(null)
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('All')
  const [saving, setSaving] = useState(false)
  const [edit, setEdit] = useState(null) // { topic, draft }

  useEffect(() => {
    adminAPI.getSetting(KEY).then((d) => setCfg(d?.topics || {})).catch((e) => { toast.error(apiError(e, 'Failed to load')); setCfg({}) })
  }, [])

  const rows = useMemo(() => TOPICS.filter((t) => (group === 'All' || (cfg?.[t.key]?.group || t.group) === group) && `${t.label} ${cfg?.[t.key]?.label || ''}`.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => a.label.localeCompare(b.label)), [q, group, cfg])

  const save = async () => {
    // only what was changed is stored; an empty value means "as built in"
    const topics = {}
    for (const [key, t] of Object.entries(cfg)) {
      const built = TOPICS.find((x) => x.key === key)
      if (!built) continue
      const out = { label: (t.label || '').trim(), imageUrl: t.imageUrl || '', active: t.active !== false, group: t.group && t.group !== built.group ? t.group : '', note: (t.note || '').trim(), extraTitle: (t.extraTitle || '').trim(), extraText: (t.extraText || '').trim() }
      if (out.label || out.imageUrl || !out.active || out.group || out.note || out.extraText) topics[key] = out
    }
    setSaving(true)
    try { await adminAPI.putSetting(KEY, { topics }); toast.success('Home tiles saved') } catch (e) { toast.error(apiError(e)) } finally { setSaving(false) }
  }

  const open = (t) => setEdit({ topic: t, draft: { ...(cfg[t.key] || {}) } })
  const set = (patch) => setEdit((e) => ({ ...e, draft: { ...e.draft, ...patch } }))
  const apply = () => { setCfg((c) => ({ ...c, [edit.topic.key]: edit.draft })); setEdit(null); toast.message('Changed. Press "Save changes" to publish.') }

  if (!cfg) return <PageShell title="Home tiles"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></PageShell>

  return (
    <PageShell title="Home tiles" subtitle="Every tile in the app's Panchang, Reports and Astrology section. Press Edit to change its name, picture, group, page note or to hide it. The app shows them A to Z." actions={<Button variant="gold" loading={saving} onClick={save}>Save changes</Button>}>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="relative min-w-[200px] flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className={`${inputClass} pl-9`} placeholder="Search a tile" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <div className="flex flex-wrap gap-1.5">
          {GROUPS.map((g) => <button key={g} onClick={() => setGroup(g)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${group === g ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>{g}</button>)}
        </div>
      </div>

      <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        {rows.map((t) => {
          const c = cfg[t.key] || {}
          const Icon = t.icon
          const hidden = c.active === false
          const changed = Boolean(c.label || c.imageUrl || hidden || c.note || c.extraText || (c.group && c.group !== t.group))
          return (
            <li key={t.key} className={`flex items-center gap-3 px-4 py-3 ${hidden ? 'bg-slate-50 opacity-70' : ''}`}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-amber-100 text-amber-700">{c.imageUrl ? <img src={c.imageUrl} alt="" className="h-full w-full object-cover" /> : <Icon className="h-5 w-5" />}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900">{c.label || t.label}{changed && <span className="ml-2 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-600">Edited</span>}</p>
                <p className="truncate text-xs text-slate-500">{c.group || t.group}{c.label && ` · built in: ${t.label}`}</p>
              </div>
              {hidden && <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-slate-500"><EyeOff className="h-3.5 w-3.5" />Hidden</span>}
              <button onClick={() => open(t)} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"><Pencil className="h-3.5 w-3.5" />Edit</button>
            </li>
          )
        })}
      </ul>
      {!rows.length && <p className="py-8 text-center text-sm text-slate-500">No tile found.</p>}

      {edit && (
        <Modal
          wide
          title={`Edit: ${edit.topic.label}`}
          onClose={() => setEdit(null)}
          footer={<><Button variant="outline" onClick={() => { setEdit(null) }}>Cancel</Button><Button variant="outline" onClick={() => set({ label: '', imageUrl: '', active: true, group: '', note: '', extraTitle: '', extraText: '' })}><RotateCcw className="mr-1 h-4 w-4" />Back to built in</Button><Button variant="gold" onClick={apply}>Done</Button></>}
        >
          <div className="space-y-4">
            <label className="block"><Label>Name in the app</Label><input className={inputClass} maxLength={40} placeholder={edit.topic.label} value={edit.draft.label || ''} onChange={(e) => set({ label: e.target.value })} /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><Label>Group (chip)</Label><select className={inputClass} value={edit.draft.group || edit.topic.group} onChange={(e) => set({ group: e.target.value })}>{SAVEABLE.map((g) => <option key={g}>{g}</option>)}</select></label>
              <label className="flex items-end gap-2 pb-2.5 text-sm font-medium text-slate-700"><input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={edit.draft.active !== false} onChange={(e) => set({ active: e.target.checked })} />Show this tile in the app</label>
            </div>
            <div><Label>Picture</Label><FormField field={{ name: 'tile-image', label: '', type: 'image' }} value={edit.draft.imageUrl || ''} onChange={(url) => set({ imageUrl: url })} /></div>
            <label className="block"><Label>Note at the top of its page (replaces the built-in grey note)</Label><textarea className={inputClass} rows={2} maxLength={600} placeholder="Empty = keep the built-in note" value={edit.draft.note || ''} onChange={(e) => set({ note: e.target.value })} /></label>
            <div>
              <Label>Extra section at the bottom of its page (your own text)</Label>
              <input className={`${inputClass} mb-2`} maxLength={80} placeholder="Heading, for example: Our advice" value={edit.draft.extraTitle || ''} onChange={(e) => set({ extraTitle: e.target.value })} />
              <textarea className={inputClass} rows={4} maxLength={2000} placeholder="Text" value={edit.draft.extraText || ''} onChange={(e) => set({ extraText: e.target.value })} />
            </div>
            <p className="text-xs text-slate-400">The dates, times and readings inside the page are worked out by the server from the sky and the person's birth details, so they cannot be typed in here.</p>
          </div>
        </Modal>
      )}
    </PageShell>
  )
}

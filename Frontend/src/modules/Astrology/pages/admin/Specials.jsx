import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { Button, Card, PageShell, inputClass } from '@/shared/components/ui'
import FormField from '@/shared/components/FormField'
import { DEFAULT_MOLES } from '@/shared/data/moles'

const CARDS = [
  ['sketch', 'Partner Sketch card', { Title: 'Partner Sketch', Text: 'See your future partner, from your Kundli', Button: 'Draw now' }],
  ['palm', 'Palm Reading card', { Title: 'Palm Reading', Text: 'What the lines of your hand say', Button: 'Scan palm' }],
  ['mole', 'Mole Meanings card', { Title: 'Mole Meanings', Subtitle: 'तिल विचार', Text: 'What your moles say, by where they are', Button: 'Find your mole' }],
]
const LABELS = { Title: 'Name', Subtitle: 'Second name (small line)', Text: 'Description', Button: 'Button text' }

/** The home cards for partner sketch, palm reading and mole meanings, and the mole list itself. */
export default function Specials() {
  const [home, setHome] = useState(null)
  const [moles, setMoles] = useState(null)
  const [tab, setTab] = useState(0)
  const [changed, setChanged] = useState({}) // the card fields edited here
  const [molesDirty, setMolesDirty] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([adminAPI.getSetting('astrology.home'), adminAPI.getSetting('astrology.moles')])
      .then(([h, m]) => { setHome(h || {}); setMoles(m?.areas?.length ? m : DEFAULT_MOLES) })
      .catch((e) => toast.error(apiError(e, 'Could not load settings')))
  }, [])

  if (!home || !moles) return <PageShell title="Sketch, Palm & Mole"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></PageShell>

  const set = (name, value) => { setHome((h) => ({ ...h, [name]: value })); setChanged((c) => ({ ...c, [name]: value })) }
  const editMoles = (next) => { setMoles(next); setMolesDirty(true) }
  const area = moles.areas[tab] || moles.areas[0]
  const editArea = (patch) => editMoles({ ...moles, areas: moles.areas.map((a) => (a === area ? { ...a, ...patch } : a)) })
  const editSpot = (i, patch) => editArea({ spots: area.spots.map((s, j) => (j === i ? { ...s, ...patch } : s)) })
  const dirty = molesDirty || Object.keys(changed).length > 0

  const save = async () => {
    setSaving(true)
    try {
      // read again first, so home settings changed on other pages are not overwritten
      if (Object.keys(changed).length) await adminAPI.putSetting('astrology.home', { ...(await adminAPI.getSetting('astrology.home')), ...changed })
      if (molesDirty) await adminAPI.putSetting('astrology.moles', moles)
      setChanged({})
      setMolesDirty(false)
      toast.success('Saved. The app shows this the next time it opens.')
    } catch (e) { toast.error(apiError(e)) } finally { setSaving(false) }
  }
  const field = (f, fallback = '') => <FormField key={f.name} field={f} value={home[f.name] ?? fallback} onChange={(v) => set(f.name, v)} />

  return (
    <PageShell title="Sketch, Palm & Mole" subtitle="The home cards and the mole meanings. An empty box keeps the built-in text or picture." actions={<Button variant="gold" loading={saving} disabled={!dirty} onClick={save}>{dirty ? 'Save changes' : 'Saved'}</Button>}>
      <div className="space-y-5">
        <Card title="Section">
          <p className="mb-3 text-sm text-slate-600">Price and on / off of Partner Sketch and Palm Reading are in <Link to="/admin/astrology/pricing?tab=reports" className="font-semibold text-indigo-700 underline">Price Management</Link>. Write in English: the app translates it into the user's chosen language.</p>
          <div className="max-w-sm">{field({ name: 'specialsTitle', label: 'Heading', placeholder: 'Specials' })}</div>
        </Card>
        <div className="grid gap-4 xl:grid-cols-3">
          {CARDS.map(([key, title, defaults]) => {
            const show = `show${key[0].toUpperCase()}${key.slice(1)}`
            return (
              <Card key={key} title={title}>
                <div className="space-y-3">
                  {field({ name: show, label: 'On home screen', type: 'checkbox', checkboxLabel: 'Show this card' }, true)}
                  {Object.entries(defaults).map(([k, placeholder]) => field({ name: `${key}${k}`, label: LABELS[k], placeholder }))}
                  {field({ name: `${key}Image`, label: 'Picture', type: 'image' })}
                </div>
              </Card>
            )
          })}
        </div>
        <Card title="Mole meanings">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {moles.areas.map((a, i) => (
              <button key={i} type="button" onClick={() => setTab(i)} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${a === area ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}>{a.name || 'No name'}</button>
            ))}
            <Button type="button" variant="outline" onClick={() => { editMoles({ ...moles, areas: [...moles.areas, { name: 'New group', spots: [{ place: '', male: '', female: '' }] }] }); setTab(moles.areas.length) }}><Plus className="h-4 w-4" />Group</Button>
            <Button type="button" variant="outline" onClick={() => { if (window.confirm('Put back the built-in mole list? Your changes to the list are lost when you save.')) { editMoles(DEFAULT_MOLES); setTab(0) } }}><RotateCcw className="h-4 w-4" />Built-in list</Button>
          </div>
          <div className="mb-4 flex items-end gap-2">
            <label className="block max-w-xs flex-1 text-sm font-semibold text-slate-700">Group name<input className={inputClass} value={area.name} maxLength={40} onChange={(e) => editArea({ name: e.target.value })} /></label>
            {moles.areas.length > 1 && <Button type="button" variant="outline" onClick={() => { if (window.confirm(`Remove the group "${area.name}" and its places?`)) { editMoles({ ...moles, areas: moles.areas.filter((a) => a !== area) }); setTab(0) } }}><Trash2 className="h-4 w-4" />Remove group</Button>}
          </div>
          <div className="space-y-3">
            {area.spots.map((s, i) => (
              <div key={i} className="rounded-xl border border-slate-200 p-3">
                <div className="mb-2 flex gap-2">
                  <input className={inputClass} placeholder="Place on the body" aria-label="Place on the body" value={s.place} maxLength={80} onChange={(e) => editSpot(i, { place: e.target.value })} />
                  <button type="button" aria-label="Remove" onClick={() => editArea({ spots: area.spots.filter((_, j) => j !== i) })} className="px-2 text-slate-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                </div>
                <div className="grid gap-2 md:grid-cols-2">
                  {[['male', 'For men'], ['female', 'For women']].map(([k, label]) => (
                    <label key={k} className="block text-xs font-semibold text-slate-600">{label}<textarea rows={2} className={inputClass} value={s[k]} maxLength={400} onChange={(e) => editSpot(i, { [k]: e.target.value })} /></label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <Button type="button" variant="outline" className="mt-3" onClick={() => editArea({ spots: [...area.spots, { place: '', male: '', female: '' }] })}><Plus className="h-4 w-4" />Add a place</Button>
          <label className="mt-4 block text-sm font-semibold text-slate-700">Note under the list<textarea rows={2} className={inputClass} value={moles.note || ''} maxLength={400} onChange={(e) => editMoles({ ...moles, note: e.target.value })} /></label>
        </Card>
      </div>
    </PageShell>
  )
}

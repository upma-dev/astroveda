import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Loader2, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { Button, PageShell, inputClass } from '@/shared/components/ui'

const KEY = 'astrology.concerns'
// shown until the admin saves their own list (the same as the app's built-in chips)
const DEFAULTS = [
  ['love', '❤️', 'Love', 'love, relationship, romance'], ['marriage', '💍', 'Marriage', 'marriage, vivah, kundli milan, matchmaking'], ['career', '💼', 'Career', 'career, job, profession'],
  ['business', '🤝', 'Business', 'business, vyapar, trade'], ['education', '📚', 'Education', 'education, study, student, exam'], ['health', '💗', 'Health', 'health, medical, wellness'],
  ['finance', '📶', 'Finance', 'finance, money, wealth, investment'], ['pregnancy', '🤰', 'Pregnancy', 'pregnan, child, santan, baby'], ['legal', '⚖️', 'Legal', 'legal, court, law'],
  ['property', '🏠', 'Property & Vastu', 'property, vastu, real estate, home'], ['travel', '✈️', 'Travel & Abroad', 'travel, abroad, foreign, visa'], ['numerology', '🔢', 'Numerology', 'numerolog'],
  ['tarot', '🃏', 'Tarot', 'tarot'], ['palmistry', '🖐️', 'Palmistry', 'palm'], ['lalkitab', '📕', 'Lal Kitab', 'lal kitab'], ['vedic', '🪔', 'Vedic', 'vedic, jyotish'],
  ['kp', '🧭', 'KP', 'kp, krishnamurti'], ['remedies', '💎', 'Remedies', 'remed, upay, gemstone, ratna, puja'],
].map(([key, emoji, label, keywords]) => ({ key, emoji, label, keywords, active: true }))

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'chip'

/** Admin > Astrology > Consult Chips: the "Love, Marriage, Career…" chips above the astrologers list in the app. */
export default function ConsultChips() {
  const [items, setItems] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    adminAPI.getSetting(KEY).then((d) => setItems(Array.isArray(d?.items) ? d.items : DEFAULTS)).catch((e) => { toast.error(apiError(e, 'Failed to load')); setItems(DEFAULTS) })
  }, [])

  const set = (i, patch) => setItems((l) => l.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const move = (i, d) => setItems((l) => { const n = [...l]; const j = i + d; if (j < 0 || j >= n.length) return l; [n[i], n[j]] = [n[j], n[i]]; return n })
  const add = () => setItems((l) => [...l, { key: '', emoji: '✨', label: '', keywords: '', active: true, fresh: true }])

  const save = async () => {
    const used = new Set()
    const out = []
    for (const c of items) {
      const label = c.label.trim()
      if (!label) { toast.error('Every chip needs a name'); return }
      let key = c.fresh || !c.key ? slug(label) : c.key
      for (let n = 2; used.has(key); n++) key = `${slug(label)}-${n}`
      used.add(key)
      out.push({ key, emoji: c.emoji.trim(), label, keywords: c.keywords.trim(), active: c.active !== false })
    }
    setSaving(true)
    try { await adminAPI.putSetting(KEY, { items: out }); setItems(out); toast.success('Consult chips saved') } catch (e) { toast.error(apiError(e)) } finally { setSaving(false) }
  }

  if (!items) return <PageShell title="Consult chips"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></PageShell>

  return (
    <PageShell title="Consult chips" subtitle="The chips above the astrologers list in the app (Love, Marriage, Career…). Add, rename, reorder or hide them. Categories made in Astrologer Categories are shown after these." actions={<Button variant="gold" loading={saving} onClick={save}>Save changes</Button>}>
      <ul className="space-y-2">
        {items.map((c, i) => (
          <li key={i} className={`rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 ${c.active === false ? 'opacity-60' : ''}`}>
            <div className="flex flex-wrap items-center gap-2">
              <input className={`${inputClass} !w-16 text-center text-lg`} maxLength={8} aria-label="Emoji" value={c.emoji} onChange={(e) => set(i, { emoji: e.target.value })} />
              <input className={`${inputClass} min-w-[140px] flex-1`} maxLength={40} placeholder="Name, for example Love" value={c.label} onChange={(e) => set(i, { label: e.target.value })} />
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600"><input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={c.active !== false} onChange={(e) => set(i, { active: e.target.checked })} />Show</label>
              <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
              <button onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down" className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
              <button onClick={() => window.confirm(`Delete the chip "${c.label || 'new'}"?`) && setItems((l) => l.filter((_, j) => j !== i))} aria-label="Delete" className="rounded-full p-1.5 text-rose-500 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
            </div>
            <input className={`${inputClass} mt-2`} maxLength={300} placeholder="Words to look for in the astrologers' category, services and bio, separated by commas" value={c.keywords} onChange={(e) => set(i, { keywords: e.target.value })} />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="outline" onClick={add}><Plus className="mr-1 h-4 w-4" />Add a chip</Button>
        <Button variant="outline" onClick={() => window.confirm('Go back to the built-in chips? Press Save to publish.') && setItems(DEFAULTS)}><RotateCcw className="mr-1 h-4 w-4" />Built-in chips</Button>
        <Button variant="gold" loading={saving} onClick={save}>Save changes</Button>
      </div>
      <p className="mt-3 text-xs text-slate-400">A chip shows the astrologers whose category, services or bio contain one of its words. Leave the words empty to use the chip's name.</p>
    </PageShell>
  )
}

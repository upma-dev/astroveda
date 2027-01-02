import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Crown, Heart, Loader2, Orbit, Pencil, Scale, Star, Users } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { Button, Modal, PageShell, Switch } from '@/shared/components/ui'
import FormField from '@/shared/components/FormField'
import KundliIcon from '@user/components/KundliIcon'
import { cn } from '@/shared/utils/cn'
import { formatINR, planDuration } from '@/shared/utils/format'

const HOME = 'astrology.home'
const ACCESS = 'astrology.shortcuts'

// `name`, `image`, `show`: where the home settings keep them (Daily Horoscope had its own names first)
const TILES = [
  ...[['kundli', 'Kundli AI', KundliIcon], ['milan', 'Kundli Milan', Heart], ['rashifal', 'Rashifal', Scale], ['predictions', 'Predictions', Orbit]]
    .map(([key, label, icon]) => ({ key, label, icon, name: `name_${key}`, image: `tile_${key}`, show: `show_${key}` })),
  { key: 'daily', label: 'Daily Horoscope', icon: Star, name: 'dailyTitle', image: 'dailyImage', show: 'showDaily' },
]
const LINK = 'dailyLink' // Daily Horoscope can open a link instead

const Choice = ({ on, icon: Icon, children, onClick }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={cn('inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold ring-1 transition-colors', on ? 'bg-indigo-600 text-white ring-indigo-600' : 'bg-white text-slate-700 ring-slate-300 hover:ring-indigo-400')}>
    {on ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5 text-slate-400" />}{children}
  </button>
)

/** Admin > Astrology > Home Icons & Images: the row of tiles under the search bar of the app, as a list. The switch and the edit box save at once. */
export default function HomeShortcuts() {
  const [home, setHome] = useState(null)
  const [access, setAccess] = useState({}) // { kundli: [plan ids] }; no ids = all users
  const [plans, setPlans] = useState([])
  const [edit, setEdit] = useState(null) // { tile, name, image, ids } while the edit box is open
  const [saving, setSaving] = useState('') // key of the tile being saved

  useEffect(() => {
    Promise.all([adminAPI.getSetting(HOME), adminAPI.getSetting(ACCESS), adminAPI.list('/admin/astrology/subscription-plans', { audience: 'user', limit: 200 })])
      .then(([h, a, p]) => {
        const off = h?.showTools === false // an older switch for the first four together
        setHome({ [LINK]: h?.[LINK] || '', ...Object.fromEntries(TILES.flatMap((t) => [[t.name, h?.[t.name] || ''], [t.image, h?.[t.image] || ''], [t.show, h?.[t.show] !== false && !(off && t.key !== 'daily')]])) })
        setAccess(a?.access || {})
        setPlans(p.items || [])
      })
      .catch((e) => toast.error(apiError(e, 'Could not load the home icons')))
  }, [])

  if (!home) return <PageShell title="Home Icons & Images"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></PageShell>

  const saveHome = async (patch) => {
    const mine = { ...home, ...patch }
    // read again first, so home settings changed on other pages are not overwritten
    await adminAPI.putSetting(HOME, { ...(await adminAPI.getSetting(HOME)), ...mine, showTools: true })
    setHome(mine)
  }
  const turn = async (t, on) => {
    setSaving(t.key)
    try { await saveHome({ [t.show]: on }); toast.success(`${home[t.name] || t.label} is ${on ? 'on' : 'off'}`) } catch (e) { toast.error(apiError(e)) } finally { setSaving('') }
  }
  const saveEdit = async () => {
    const { tile, name, image, ids, link } = edit
    setSaving(tile.key)
    try {
      if (ids.join() !== (access[tile.key] || []).join()) {
        // read again first, like the home settings
        const next = { ...(await adminAPI.getSetting(ACCESS))?.access, [tile.key]: ids }
        await adminAPI.putSetting(ACCESS, { access: next })
        setAccess(next)
      }
      const own = { [tile.name]: name.trim(), [tile.image]: image, ...(tile.key === 'daily' && { [LINK]: link.trim() }) }
      if (Object.entries(own).some(([k, v]) => v !== home[k])) await saveHome(own)
      setEdit(null)
      toast.success('Saved. The app shows this the next time it opens.')
    } catch (e) { toast.error(apiError(e)) } finally { setSaving('') }
  }

  const set = (patch) => setEdit((e) => ({ ...e, ...patch }))
  const toggle = (id) => set({ ids: edit.ids.includes(id) ? edit.ids.filter((x) => x !== id) : [...edit.ids, id] })
  const planName = (id) => plans.find((p) => p._id === id)?.name || 'Deleted plan'
  const gone = (edit?.ids || []).filter((id) => !plans.some((p) => p._id === id))
  const cols = 'lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_90px_90px] lg:items-center lg:gap-4'

  return (
    <PageShell title="Home Icons & Images" subtitle="The icons under the search bar of the app. Turn each one on or off, and choose which users can use it.">
      <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <div className={cn('hidden border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-600', cols)}><span>Icon</span><span>Who can use it</span><span>On / off</span><span>Edit</span></div>
        <ul className="divide-y divide-slate-100">
          {TILES.map((t) => {
            const ids = access[t.key] || []
            const name = home[t.name] || t.label
            const open = () => setEdit({ tile: t, name: home[t.name], image: home[t.image], ids, link: home[LINK] })
            return (
              <li key={t.key} className={cn('flex flex-wrap items-center gap-3 px-5 py-4', cols)}>
                <div className={cn('flex w-full min-w-0 items-center gap-3 lg:w-auto', !home[t.show] && 'opacity-50')}>
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-amber-100 text-amber-700">{home[t.image] ? <img src={home[t.image]} alt="" className="h-full w-full object-cover" /> : <t.icon className="h-6 w-6" />}</span>
                  <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{name}</p><p className="truncate text-xs text-slate-500">{home[t.name] && home[t.name] !== t.label ? `Built-in name: ${t.label}` : home[t.image] ? 'Your picture' : 'Built-in icon'}</p></div>
                </div>
                <button type="button" onClick={open} aria-label={`Who can use ${name}`} className="flex flex-1 flex-wrap items-center gap-1.5 rounded-lg p-1 text-left hover:bg-slate-50">
                  {ids.length
                    ? ids.map((id) => <span key={id} className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-300"><Crown className="h-3 w-3" />{planName(id)}</span>)
                    : <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200"><Users className="h-3 w-3" />All users</span>}
                </button>
                <span role="group" aria-label={`${name} on or off`}><Switch checked={home[t.show]} disabled={Boolean(saving)} onChange={(v) => turn(t, v)} /></span>
                <button type="button" onClick={open} className="inline-flex items-center gap-1.5 justify-self-start rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"><Pencil className="h-3.5 w-3.5" />Edit</button>
              </li>
            )
          })}
        </ul>
      </div>

      {edit && (
        <Modal wide title={`Edit: ${edit.tile.label}`} onClose={() => setEdit(null)} footer={<><Button variant="outline" onClick={() => setEdit(null)}>Cancel</Button><Button variant="gold" loading={Boolean(saving)} onClick={saveEdit}>Save</Button></>}>
          <div className="space-y-5">
            <div role="group" aria-label="Who can use it">
              <p className="mb-2 text-sm font-semibold text-slate-800">Who can use it</p>
              <div className="flex flex-wrap gap-2">
                <Choice on={!edit.ids.length} icon={Users} onClick={() => set({ ids: [] })}>All users</Choice>
                {plans.map((p) => <Choice key={p._id} on={edit.ids.includes(p._id)} icon={Crown} onClick={() => toggle(p._id)}>{p.name}<span className="font-normal opacity-75">{formatINR(p.price)} / {planDuration(p)}{p.active === false && ' · switched off'}</span></Choice>)}
                {gone.map((id) => <Choice key={id} on icon={Crown} onClick={() => toggle(id)}>Deleted plan</Choice>)}
              </div>
              {gone.length > 0 && <p className="mt-2 text-xs font-medium text-rose-600">A plan chosen here was deleted. Press it to remove it, then choose again.</p>}
              <p className="mt-2 text-xs text-slate-500">{plans.length ? 'You can pick more than one plan. Everyone still sees the icon, with a VIP mark; users without one of these plans are asked to purchase it.' : <>There is no plan for users yet. Create one in <Link to="/admin/astrology/subscriptions" className="font-semibold text-indigo-700 underline">Subscription Plans</Link> and it appears here.</>}</p>
              {edit.tile.key === 'predictions' && <p className="mt-1 text-xs text-slate-500">This icon opens the astrologers list. Only the icon is locked: the Astrologers tab stays open for everyone.</p>}
            </div>
            <FormField field={{ name: 'icon-name', label: 'Name in the app', placeholder: edit.tile.label }} value={edit.name} onChange={(v) => set({ name: v })} />
            {edit.tile.key === 'daily' && <FormField field={{ name: 'icon-link', label: 'Opens this link', placeholder: "Empty = open the user's own horoscope" }} value={edit.link} onChange={(v) => set({ link: v })} />}
            <FormField field={{ name: 'icon-image', label: 'Picture (empty = the built-in icon)', type: 'image' }} value={edit.image} onChange={(v) => set({ image: v })} />
          </div>
        </Modal>
      )}
    </PageShell>
  )
}

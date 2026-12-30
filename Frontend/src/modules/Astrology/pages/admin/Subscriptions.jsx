import { useState } from 'react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import TabbedPage from '@/shared/components/TabbedPage'
import ResourcePage from '@/shared/components/ResourcePage'
import DesignedMessage, { MESSAGE_THEMES } from '@/shared/components/DesignedMessage'
import OfferBroadcast from './OfferBroadcast'
import DailyMessage from './DailyMessage'
import PlansSwitch from './PlansSwitch'
import { greetField, withSampleName } from '@/shared/utils/messageName'
import { RINGS } from '@/realtime/sounds'
import { Badge, Button } from '@/shared/components/ui'
import { formatDate, formatINR, planDuration, planEndDate } from '@/shared/utils/format'

const BASE = '/admin/astrology'
const WHO = { user: 'Users', astrologer: 'Astrologers' }

// The perks the app enforces by itself (the server holds the same list and checks the numbers).
const APP_PERKS = {
  user: [['consultation_discount', 'Discount on consultations (%)'], ['free_shipping', 'Free delivery on shop orders'], ['no_platform_fee', 'No platform fee'], ['member_badge', 'Premium member tag'], ['daily_horoscope', 'Daily Horoscope: all 5 parts, every morning'], ['smart_life', 'Bhagya Darshan: Daily Horoscope and 7 more parts']],
  astrologer: [['featured_home', 'Featured on the home screen'], ['priority_listing', 'Priority in astrologer list'], ['premium_badge', 'Premium badge on profile'], ['reduced_commission', 'Lower platform commission (%)'], ['client_broadcast', 'Broadcast to own clients (messages a day)']],
}
const PERK_LABEL = Object.fromEntries(Object.values(APP_PERKS).flat())
const WITH_NUMBER = { consultation_discount: (v) => `${v}% off`, reduced_commission: (v) => `${v}% commission`, client_broadcast: (v) => `${v} a day` }

const orderColumn = { key: 'sortOrder', label: '#', render: (r) => <span className="font-semibold text-slate-500">{r.sortOrder}</span>, text: (r) => r.sortOrder }

const hourOptions = Array.from({ length: 24 }, (_, h) => ({ value: String(h), label: `${h % 12 || 12}:00 ${h < 12 ? 'AM' : 'PM'}` }))
const themeOptions = Object.entries(MESSAGE_THEMES).map(([value, t]) => ({ value, label: t.label }))
const KIND_LABEL = { own: '💌 My own message', rashi: '♌ Their rashi', shayari: '🌹 Shayari', quote: '💫 Thought of the day' }
const scheduleText = (r) => {
  if (r.when === 'start') return 'Once, when the plan starts'
  const times = [r.hour, r.hour2].filter((h) => h !== null && h !== undefined).map((h) => hourOptions[h]?.label)
  return `${r.everyDays > 1 ? `Every ${r.everyDays} days` : 'Daily'} at ${times.join(' and ')}`
}
const SAMPLE = {
  rashi: { title: '♌ Singh rashi: aaj ka din', body: 'Namaste, Priya! 🌟\n\n✨ Aapka aatmavishwas logon ko prabhavit karega.\n\n🍀 Lucky colour: Peela 💛', emoji: '♌', theme: 'cosmic' },
  shayari: { title: '🌹 Aaj ki shayari, Priya', body: 'Deep jalao mann mein vishwas ka,\nAndhera khud pata poochhega ujaas ka. 🪔', emoji: '🌹', theme: 'shayari' },
  quote: { title: '💫 Aaj ka vichaar, Priya', body: '🌿 Shaant mann sabse sahi jawab dhoondh leta hai.', emoji: '💫', theme: 'lotus' },
  own: { emoji: '💌', theme: 'royal' },
}
const RASHIS = [['Aries', '♈ Mesh'], ['Taurus', '♉ Vrishabh'], ['Gemini', '♊ Mithun'], ['Cancer', '♋ Kark'], ['Leo', '♌ Singh'], ['Virgo', '♍ Kanya'], ['Libra', '♎ Tula'], ['Scorpio', '♏ Vrischik'], ['Sagittarius', '♐ Dhanu'], ['Capricorn', '♑ Makar'], ['Aquarius', '♒ Kumbh'], ['Pisces', '♓ Meen']]
const rashiName = (key) => RASHIS.find(([k]) => k === key)?.[1] || key
/** Puts today's calculated prediction into the message. "daily" keeps it fresh for each person; "today" writes the text itself. */
function PredictButtons({ values, set }) {
  const sign = values.rashis?.[0] || 'Leo'
  const [busy, setBusy] = useState(false)
  const predict = async (daily) => {
    setBusy(true)
    try {
      const p = await adminAPI.request('GET', `${BASE}/predictions/${sign}`)
      set({
        title: values.title || (daily ? '🔮 {name} ji, aaj ka rashifal' : `🔮 ${rashiName(sign)} rashifal`),
        body: daily ? 'Namaste {name}! 🌟\n{rashi} rashi, aaj ka din:\n{prediction}' : p.text.replace(/\n\n/g, '\n'),
        _prediction: p.text,
        ...(!daily && !values.rashis?.length ? { rashis: [sign] } : {}),
      })
    } catch (e) {
      toast.error(apiError(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="rounded-xl bg-indigo-50 p-3">
      <p className="mb-2 text-sm font-semibold text-indigo-900">🔮 Predict from today's planet positions</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="gold" loading={busy} onClick={() => predict(true)}>Predict daily, each person's own rashi</Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={() => predict(false)}>Today's text for {rashiName(sign)}</Button>
      </div>
      <p className="mt-2 text-xs text-indigo-900/70">"Daily" writes a new prediction every day. "Today's text" stays as written, so use it with Send now.</p>
    </div>
  )
}

const preview = (v) => {
  const rashi = rashiName(v.rashis?.[0] || 'Leo').split(' ')[1]
  const fill = (s) => String(s || '').replaceAll('{name}', 'Priya').replaceAll('{rashi}', rashi).replaceAll('{prediction}', () => v._prediction || '(aaj ka prediction yahan aayega)')
  const written = String(v.body || '').trim()
  const own = written || v.kind === 'own' ? withSampleName({ title: fill(v.title), body: fill(written.split(/\n\s*\n/)[0]), greet: v.greet !== false && !`${v.title}${written.split(/\n\s*\n/)[0]}`.includes('{name}') }, 'Priya') : {}
  return { ...SAMPLE[v.kind || 'own'], ...own, ...(v.theme ? { theme: v.theme } : {}) }
}
const repeats = (v) => v.when !== 'start'

const messagesConfig = {
  title: 'Auto messages',
  itemName: 'auto message',
  endpoint: `${BASE}/auto-messages`,
  searchPlaceholder: 'Search messages',
  addLabel: 'Create message',
  exportName: false,
  columns: [
    { key: 'title', label: 'Message', render: (r) => <div><p className="font-medium text-slate-900">{r.title}</p><p className="text-xs text-slate-500">{KIND_LABEL[r.kind]}</p></div>, text: (r) => r.title },
    { key: 'when', label: 'When', render: scheduleText, text: scheduleText },
    { key: 'rashis', label: 'Rashi', render: (r) => (r.rashis?.length ? <span className="text-xs">{r.rashis.map(rashiName).join(', ')}</span> : 'All'), text: (r) => (r.rashis?.length ? r.rashis.map(rashiName).join(', ') : 'All') },
    { key: 'plans', label: 'Goes to plans', render: (r) => (r.plans?.length ? <div className="flex flex-wrap gap-1">{r.plans.map((p) => <Badge key={p._id} tone="blue" label={p.name} />)}</div> : <span className="text-slate-400">None</span>), text: (r) => (r.plans || []).map((p) => p.name).join(', ') },
    { key: 'active', label: 'Active', type: 'toggle' },
  ],
  actions: [
    { label: 'Send now', confirm: 'Send this now to everyone on its plans?', request: { url: (r) => `${BASE}/auto-messages/${r._id}/send-now` }, success: 'Message sent' },
  ],
  fields: [
    { name: 'title', label: 'Heading', required: true, full: true, placeholder: '{name} ji, aaj ka sandesh', help: 'Used when you write the message yourself. {name} and {rashi} are filled in for each person' },
    { name: 'kind', label: 'What to send', type: 'select', required: true, defaultValue: 'own', options: Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label })) },
    { name: 'theme', label: 'Design', type: 'select', emptyLabel: 'Changes by itself', options: themeOptions },
    { name: 'predict', type: 'note', render: (v, set) => <PredictButtons values={v} set={set} /> },
    { name: 'body', label: 'Message', type: 'textarea', rows: 5, full: true, placeholder: 'Namaste {name}, {rashi} rashi walon ke liye aaj shubh din hai 🪔', help: 'Write your own text. For rashi, shayari and thought you may leave it empty and the app writes it. An empty line starts another message; they take turns' },
    greetField,
    { name: 'rashis', label: 'Only for these rashi (none ticked = everyone)', type: 'multiselect', full: true, options: RASHIS.map(([value, label]) => ({ value, label: `${label} (${value})` })) },
    { name: 'when', label: 'When', type: 'select', required: true, defaultValue: 'repeat', full: true, options: [{ value: 'repeat', label: 'Again and again, on a schedule' }, { value: 'start', label: 'Only once, when the plan starts' }] },
    { name: 'everyDays', label: 'Every how many days', type: 'number', min: 1, defaultValue: 1, help: '1 = every day', showIf: repeats },
    { name: 'hour', label: 'Time (India)', type: 'select', defaultValue: '7', options: hourOptions, showIf: repeats },
    { name: 'hour2', label: 'Second time the same day', type: 'select', nullable: true, emptyLabel: 'No: once a day', options: hourOptions, showIf: repeats },
    { name: 'ring', label: 'Ring', type: 'select', emptyLabel: 'The usual ding', options: RINGS.filter(([value]) => value !== 'chime').map(([value, label]) => ({ value, label })), help: '"My own recording" is the one uploaded in the Daily message tab' },
    { name: 'stay', label: 'On the screen', type: 'checkbox', checkboxLabel: 'Stays until the person closes it', defaultValue: false },
    { name: 'plans', label: 'Send to the subscribers of these plans', type: 'multiselect', toggles: true, full: true, emptyLabel: 'Create a plan first.', optionsFrom: { endpoint: `${BASE}/subscription-plans`, cacheKey: 'message', label: (p) => `${p.name} (${p.audience === 'user' ? 'users' : 'astrologers'})` } },
    { name: 'active', label: 'Active', type: 'checkbox', checkboxLabel: 'Switched on', defaultValue: true },
    { name: 'preview', type: 'note', render: (v, set) => (
      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-slate-700">Preview</p>
          {v.kind !== 'own' && !String(v.body || '').trim() && <button type="button" className="text-xs font-semibold text-indigo-600 underline" onClick={() => { const s = SAMPLE[v.kind]; set({ title: s.title.replace('Priya', '{name}').replace('Singh', '{rashi}'), body: s.body.replace('Priya', '{name}') }) }}>✏️ Edit this text</button>}
        </div>
        <DesignedMessage message={preview(v)} className="mx-auto max-w-xs" />
      </div>
    ) },
  ],
}

// One Features tab, with a separate list for each side. A side's plans only offer that side's features.
const featuresConfig = (audience) => ({
  title: `${WHO[audience].slice(0, -1)} features`,
  itemName: `${audience} feature`,
  endpoint: `${BASE}/subscription-features`,
  baseParams: { audience },
  embedded: true,
  exportName: false,
  searchPlaceholder: 'Search features',
  addLabel: 'Add feature',
  columns: [
    orderColumn,
    { key: 'name', label: 'Feature', render: (r) => <div><p className="font-medium text-slate-900">{r.name}</p>{r.description && <p className="text-xs text-slate-500">{r.description}</p>}</div>, text: (r) => r.name },
    { key: 'key', label: 'In the app', render: (r) => (r.key ? <Badge tone="green" label={WITH_NUMBER[r.key]?.(r.value) || 'Automatic'} /> : <Badge tone="gray" label="Listed only" />), text: (r) => PERK_LABEL[r.key] || 'Listed only' },
    { key: 'price', label: 'Price', type: 'money' },
    { key: 'active', label: 'Active', type: 'toggle' },
  ],
  fields: [
    { name: 'audience', type: 'hidden', defaultValue: audience },
    { name: 'name', label: 'Feature name', required: true, full: true },
    {
      name: 'key', label: 'What the app does', type: 'select', emptyLabel: 'Nothing: only shown as a benefit', full: true,
      options: APP_PERKS[audience].map(([value, label]) => ({ value, label })),
      help: 'An app feature is applied automatically to subscribers',
    },
    { name: 'value', label: 'Number', type: 'number', min: 0, defaultValue: 0, help: 'Discount %, commission % or messages a day. Leave 0 if not needed' },
    { name: 'price', label: 'Feature price (₹)', type: 'number', min: 0, defaultValue: 0 },
    { name: 'sortOrder', label: 'Order', type: 'number', help: 'Leave empty to add it at the end' },
    { name: 'description', label: 'What the subscriber gets', type: 'textarea', rows: 2, full: true },
    { name: 'active', label: 'Active', type: 'checkbox', checkboxLabel: 'Available for plans', defaultValue: true },
  ],
})

const FEATURE_LISTS = [featuresConfig('user'), featuresConfig('astrologer')]

const plansConfig = (audience) => ({
  title: `${WHO[audience].slice(0, -1)} plans`,
  itemName: `${audience} plan`,
  endpoint: `${BASE}/subscription-plans`,
  baseParams: { audience },
  searchPlaceholder: 'Search plans',
  addLabel: 'Create plan',
  columns: [
    orderColumn,
    {
      key: 'name',
      label: 'Plan',
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.name} {r.popular && <Badge value="info" label="Popular" />}</p>
          <p className="text-xs text-slate-500">{planDuration(r)}</p>
        </div>
      ),
      text: (r) => `${r.name} (${planDuration(r)})`,
    },
    {
      key: 'features',
      label: 'Features switched on',
      render: (r) => (
        <ol className="list-inside list-decimal space-y-0.5 text-xs text-slate-600">
          {[...(r.features || [])].sort((a, b) => a.sortOrder - b.sortOrder).map((f) => <li key={f._id}>{f.name}</li>)}
          {(r.features || []).length === 0 && <span className="text-slate-400">No features</span>}
        </ol>
      ),
      text: (r) => (r.features || []).map((f) => f.name).join(', '),
    },
    { key: 'price', label: 'Plan price', type: 'money' },
    { key: 'active', label: 'Active', type: 'toggle' },
  ],
  actions: [
    ...(audience === 'user' ? [{ label: 'Special offer to all users', when: (r) => r.active, render: (r, close) => <OfferBroadcast plan={r} onClose={close} /> }] : []),
    {
      label: 'Send message',
      request: { url: () => `${BASE}/push-notifications/send`, body: (r) => ({ audience: 'plan_subscribers', plan: r._id }) },
      fields: [
        { name: 'title', label: 'Title', required: true },
        { name: 'body', label: 'Message to everyone on this plan', type: 'textarea', rows: 4, required: true },
        greetField,
        { name: 'theme', label: 'Design', type: 'select', emptyLabel: 'Simple notification', options: themeOptions },
      ],
      success: 'Message sent',
    },
  ],
  fields: [
    { name: 'audience', type: 'hidden', defaultValue: audience },
    { name: 'name', label: 'Plan name', required: true, placeholder: 'Gold', full: true },
    { name: 'durationValue', label: 'Valid for', type: 'number', min: 1, defaultValue: 1, required: true },
    { name: 'durationUnit', label: 'Days / months / years', type: 'select', required: true, defaultValue: 'month', options: [{ value: 'day', label: 'Day(s)' }, { value: 'month', label: 'Month(s)' }, { value: 'year', label: 'Year(s)' }] },
    {
      name: 'dates', type: 'note',
      render: (v) => {
        const end = planEndDate(v.durationValue, v.durationUnit)
        return end && <p className="rounded-xl bg-indigo-50 px-3 py-2.5 text-sm text-indigo-900">📅 If bought today: <b>{formatDate(new Date())}</b> to <b>{formatDate(end)}</b></p>
      },
    },
    { name: 'price', label: 'Plan price (₹)', type: 'number', min: 0, required: true },
    { name: 'sortOrder', label: 'Order', type: 'number', help: 'Leave empty to add it at the end' },
    { name: 'tagline', label: 'Short line', placeholder: 'Best value', full: true },
    { name: 'description', label: 'Description', type: 'textarea', placeholder: 'What this plan gives the user, in a few lines. Shown on the home screen and the plans page.', full: true },
    { name: 'imageUrl', label: 'Plan picture (optional)', type: 'image', full: true, skipEmpty: true },
    ...(audience === 'user' ? [{ name: 'videoUrl', label: 'Plan video (optional)', type: 'video', full: true, help: 'Upright MP4 or WebM, up to 5 MB. A subscriber who opens the plan sees the day\'s content (Daily Horoscope or Bhagya Darshan) over this video. Bhagya Darshan has a ready-made video until you upload one' }] : []),
    { name: 'features', label: 'Switch on the features of this plan', type: 'multiselect', toggles: true, full: true, emptyLabel: 'No features yet. Write the benefits in the box below.', help: audience === 'astrologer' ? 'With "Broadcast to clients" on, the astrologer writes those messages in their own app, on the Subscription page' : undefined, optionsFrom: { endpoint: `${BASE}/subscription-features`, cacheKey: `plan-${audience}`, label: (f) => `${f.name}${WITH_NUMBER[f.key] ? ` (${WITH_NUMBER[f.key](f.value)})` : ''}`, params: { active: 'true', audience } } },
    { name: 'newBenefits', label: 'Or write new benefits, one on each line', type: 'textarea', rows: 3, full: true, skipEmpty: true, placeholder: 'Free kundli report\nPriority support', help: 'Each line is shown on the plan with a tick. The app does not do these by itself; for that, switch on an app feature above' },
    { name: 'popular', label: 'Popular', type: 'checkbox', checkboxLabel: 'Show a "Popular" tag', defaultValue: false },
    { name: 'active', label: 'Active', type: 'checkbox', checkboxLabel: 'Can be bought', defaultValue: true },
  ],
})

const subscriberName = (r) => (r.audience === 'user' ? r.customerName : r.astrologerName)

const subscribersConfig = {
  title: 'Subscribers',
  itemName: 'subscription',
  endpoint: `${BASE}/subscriptions`,
  searchPlaceholder: 'Search name or plan',
  exportName: 'subscriptions',
  filters: [
    { key: 'audience', label: 'audiences', options: [{ value: 'user', label: 'Users' }, { value: 'astrologer', label: 'Astrologers' }] },
    { key: 'status', label: 'statuses', options: ['requested', 'active', 'expired', 'rejected'] },
  ],
  columns: [
    { key: 'name', label: 'Subscriber', render: (r) => <div><p className="font-medium text-slate-900">{subscriberName(r)}</p><p className="text-xs text-slate-500">{r.planName}</p></div>, text: (r) => `${subscriberName(r)} (${r.planName})` },
    { key: 'audience', label: 'Type', render: (r) => (r.audience === 'user' ? 'User' : 'Astrologer'), text: (r) => r.audience },
    { key: 'price', label: 'Price', type: 'money', render: (r) => formatINR(r.price) },
    { key: 'durationDays', label: 'Duration', render: (r) => planDuration(r), text: (r) => planDuration(r) },
    { key: 'startsAt', label: 'Start date', render: (r) => (r.startsAt ? formatDate(r.startsAt) : '—'), text: (r) => (r.startsAt ? formatDate(r.startsAt) : '') },
    { key: 'expiresAt', label: 'End date', render: (r) => (r.expiresAt ? formatDate(r.expiresAt) : '—'), text: (r) => (r.expiresAt ? formatDate(r.expiresAt) : '') },
    { key: 'status', label: 'Status', type: 'badge' },
  ],
  actions: [
    { label: 'Activate', tone: 'success', when: (r) => r.status === 'requested' || r.status === 'expired', confirm: 'Activate this plan? Do it once the payment is received.', request: { url: (r) => `${BASE}/subscriptions/${r._id}/activate` }, success: 'Subscription activated' },
    { label: 'Reject', tone: 'danger', when: (r) => r.status === 'requested', confirm: 'Reject this request?', request: { url: (r) => `${BASE}/subscriptions/${r._id}/reject` }, success: 'Request rejected' },
  ],
}

const TABS = [
  { key: 'user-plans', label: 'User plans', top: <PlansSwitch key="user" audience="user" />, config: plansConfig('user') },
  { key: 'plans', label: 'Astrologer plans', top: <PlansSwitch key="astrologer" audience="astrologer" />, config: plansConfig('astrologer') },
  { key: 'daily', label: 'Daily message', render: () => <DailyMessage /> },
  { key: 'messages', label: 'Auto messages', config: messagesConfig },
  { key: 'features', label: 'Features', render: () => <div className="space-y-10">{FEATURE_LISTS.map((c) => <ResourcePage key={c.itemName} config={c} />)}</div> },
  { key: 'subscribers', label: 'Subscribers', config: subscribersConfig },
]

export default function Subscriptions() {
  return (
    <TabbedPage
      title="Subscription Plans"
      subtitle="Make plans for users and astrologers, valid for days, months or years, and switch on what each plan includes"
      tabs={TABS}
    />
  )
}

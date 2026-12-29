import { useState } from 'react'
import { Send } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { PageShell, Card, Button } from '@/shared/components/ui'
import FormField from '@/shared/components/FormField'
import ResourcePage from '@/shared/components/ResourcePage'
import DesignedMessage, { MESSAGE_THEMES } from '@/shared/components/DesignedMessage'
import { formatDateTime } from '@/shared/utils/format'
import { greetField, withSampleName } from '@/shared/utils/messageName'

const AUDIENCE_LABEL = {
  all_users: 'All users', all_astrologers: 'All astrologers', all_vendors: 'All vendors',
  user_subscribers: 'Users with a plan', astrologer_subscribers: 'Astrologers with a plan', plan_subscribers: 'Subscribers of one plan', my_clients: "Astrologer's own clients",
}
const audienceField = { name: 'audience', label: 'Send to', type: 'select', required: true, full: true, options: Object.entries(AUDIENCE_LABEL).filter(([k]) => k !== 'my_clients').map(([value, label]) => ({ value, label })) }
const planField = { name: 'plan', label: 'Plan', type: 'select', required: true, full: true, optionsFrom: { endpoint: '/admin/astrology/subscription-plans', cacheKey: 'broadcast', label: (p) => `${p.name} (${p.audience === 'user' ? 'users' : 'astrologers'})` } }
const textFields = [
  { name: 'title', label: 'Title', required: true, full: true },
  { name: 'body', label: 'Message', type: 'textarea', rows: 4, required: true, full: true },
  greetField,
]
const designFields = [
  { name: 'theme', label: 'Design', type: 'select', full: true, emptyLabel: 'No design: a simple notification', options: Object.entries(MESSAGE_THEMES).map(([value, t]) => ({ value, label: t.label })) },
]
const cardFields = [
  { name: 'imageUrl', label: 'Picture (optional)', type: 'image', full: true },
  { name: 'ctaLabel', label: 'Button text (optional)', placeholder: 'Book now' },
  { name: 'link', label: 'Button opens', placeholder: '/user/plans or https://…' },
]
const EMPTY = { audience: 'all_users', plan: '', title: '', body: '', greet: true, theme: '', imageUrl: '', ctaLabel: '', link: '' }

const history = {
  title: 'Sent messages',
  endpoint: '/admin/astrology/push-notifications',
  searchPlaceholder: 'Search by title',
  canCreate: false,
  columns: [
    { key: 'title', label: 'Title' },
    { key: 'body', label: 'Message', render: (r) => <span className="line-clamp-1 max-w-xs">{r.body}</span>, text: (r) => r.body },
    { key: 'audience', label: 'Sent to', render: (r) => AUDIENCE_LABEL[r.audience] || r.audience, text: (r) => AUDIENCE_LABEL[r.audience] || r.audience },
    { key: 'sentBy', label: 'By' },
    { key: 'recipients', label: 'People' },
    { key: 'createdAt', label: 'When', render: (r) => formatDateTime(r.createdAt), text: (r) => formatDateTime(r.createdAt) },
  ],
}

export default function PushNotifications() {
  const [values, setValues] = useState(EMPTY)
  const [sending, setSending] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const set = (k) => (v) => setValues((s) => ({ ...s, [k]: v }))

  const send = async () => {
    if (!values.title.trim() || !values.body.trim()) return toast.error('Title and message are required')
    if (values.audience === 'plan_subscribers' && !values.plan) return toast.error('Choose a plan')
    if (!window.confirm(`Send this to: ${AUDIENCE_LABEL[values.audience]}? It cannot be taken back.`)) return
    setSending(true)
    try {
      const doc = await adminAPI.create('/admin/astrology/push-notifications/send', values)
      toast.success(`Sent to ${doc.recipients} ${doc.recipients === 1 ? 'person' : 'people'}`)
      setValues((v) => ({ ...EMPTY, audience: v.audience, plan: v.plan, theme: v.theme, greet: v.greet }))
      setRefresh((n) => n + 1)
    } catch (e) {
      toast.error(apiError(e))
    } finally {
      setSending(false)
    }
  }

  const shown = { ...values, ...withSampleName(values) }
  const fields = [audienceField, ...(values.audience === 'plan_subscribers' ? [planField] : []), ...textFields, ...designFields, ...(values.theme ? cardFields : [])]

  return (
    <PageShell title="Broadcast & Notifications" subtitle="Send messages and designed cards to users, astrologers, vendors or plan subscribers">
      <Card title="Compose" className="mb-6">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="grid grid-cols-1 content-start gap-4 sm:grid-cols-2">
            {fields.map((f) => <FormField key={f.name} field={f} value={values[f.name]} onChange={set(f.name)} />)}
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-slate-700">Preview</p>
            {values.theme
              ? <DesignedMessage message={shown} />
              : <div className="rounded-xl border border-slate-200 p-3"><p className="text-sm font-semibold text-slate-900">{shown.title || 'Title'}</p><p className="whitespace-pre-line text-xs text-slate-600">{shown.body || 'Your message'}</p></div>}
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <Button variant="gold" loading={sending} onClick={send}><Send className="h-4 w-4" />Send</Button>
          <span className="text-xs text-slate-500">Delivered inside the apps, and as a phone notification to people who have turned notifications on.</span>
        </div>
      </Card>
      <ResourcePage key={refresh} config={history} />
    </PageShell>
  )
}

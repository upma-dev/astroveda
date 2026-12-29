import { useState } from 'react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { Button, Modal } from '@/shared/components/ui'
import FormField from '@/shared/components/FormField'
import DesignedMessage from '@/shared/components/DesignedMessage'
import { formatINR, planDuration } from '@/shared/utils/format'
import { greetField, withSampleName } from '@/shared/utils/messageName'

const FIELDS = [
  { name: 'title', label: 'Title', required: true, full: true },
  { name: 'body', label: 'Message', type: 'textarea', rows: 9, required: true, full: true },
  greetField,
]

/** Announces a plan to every user as a special offer. The text is filled in from the plan and can be changed first. */
export default function OfferBroadcast({ plan, onClose }) {
  const [busy, setBusy] = useState(false)
  const [v, setV] = useState(() => ({
    greet: true,
    title: `🎁 Special Offer: ${plan.name} ${formatINR(plan.price)}`,
    body: [...(plan.features || [])].sort((a, b) => a.sortOrder - b.sortOrder).map((f) => `✅ ${f.name}`).concat(`\n${formatINR(plan.price)} / ${planDuration(plan)}`).join('\n'),
  }))
  const message = { ...v, theme: 'festive', imageUrl: plan.imageUrl || '', ctaLabel: 'Get this plan', link: '/user/plans' }
  const send = async () => {
    if (!v.title.trim() || !v.body.trim()) return toast.error('Title and message are required')
    if (!window.confirm('Send this offer to ALL users? It cannot be taken back.')) return
    setBusy(true)
    try {
      const doc = await adminAPI.create('/admin/astrology/push-notifications/send', { ...message, audience: 'all_users' })
      toast.success(`Sent to ${doc.recipients} ${doc.recipients === 1 ? 'person' : 'people'}`)
      onClose()
    } catch (e) {
      toast.error(apiError(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal title="Special offer to all users" onClose={onClose} footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button variant="gold" loading={busy} onClick={send}>Send to all users</Button></>}>
      <div className="space-y-4">
        {FIELDS.map((f) => <FormField key={f.name} field={f} value={v[f.name]} onChange={(x) => setV((s) => ({ ...s, [f.name]: x }))} />)}
        <DesignedMessage message={{ ...message, ...withSampleName(v) }} className="mx-auto max-w-xs" />
      </div>
    </Modal>
  )
}

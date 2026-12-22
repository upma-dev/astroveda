import TabbedPage from '@/shared/components/TabbedPage'
import { formatDateTime } from '@/shared/utils/format'

const columns = [
  { key: 'bookingId', label: 'Booking' },
  { key: 'customer.name', label: 'User', type: 'avatar', sub: (r) => r.customer?.phone },
  { key: 'astrologer.name', label: 'Astrologer' },
  { key: 'mode', label: 'Mode', render: (r) => <span className="capitalize">{r.mode}</span>, text: (r) => r.mode },
  { key: 'scheduledAt', label: 'Schedule', render: (r) => formatDateTime(r.scheduledAt), text: (r) => formatDateTime(r.scheduledAt) },
  { key: 'durationMinutes', label: 'Duration', render: (r) => `${r.durationMinutes} min`, text: (r) => r.durationMinutes },
  { key: 'amount', label: 'Amount', type: 'money' },
  { key: 'status', label: 'Status', type: 'badge' },
  {
    key: 'endReason',
    label: 'Ended / cancelled',
    render: (r) => {
      const why = r.endReason || r.cancelReason
      if (!why && !r.endedBy) return <span className="text-slate-400">—</span>
      return <div className="max-w-[200px] text-xs"><p className="font-medium text-slate-700">{why || '—'}</p>{r.endedBy && <p className="capitalize text-slate-500">by {r.endedBy}{r.endComment ? ` · ${r.endComment}` : ''}</p>}</div>
    },
    text: (r) => [r.endReason || r.cancelReason, r.endedBy].filter(Boolean).join(' / '),
  },
]

const post = (action) => ({ method: 'POST', url: (r) => `/admin/astrology/bookings/${r._id}/${action}` })
const actions = [
  { label: 'End & bill', when: (r) => r.status === 'accepted', confirm: 'End this session now? The astrologer is credited and the bill is e-mailed to the user.', request: post('complete'), success: 'Session ended and billed' },
  { label: 'Cancel & refund', tone: 'danger', when: (r) => ['pending', 'accepted'].includes(r.status), confirm: 'Cancel this booking and refund the user?', request: post('cancel'), success: 'Booking cancelled and refunded' },
  { label: 'Message user', request: post('message'), fields: [{ name: 'message', label: 'Message to the user', type: 'textarea', rows: 6, required: true, suggestions: true, full: true, help: 'You can use {name}, {astrologer}, {code} and {amount}. It is shown in the app only (e-mails use the wording in Messages & Bills).' }], success: 'Message sent' },
]

const tab = (key, label, status) => ({
  key,
  label,
  config: {
    title: `${label} consultations`,
    endpoint: '/admin/astrology/bookings',
    baseParams: status ? { status } : undefined,
    searchPlaceholder: 'Search by booking ID',
    exportName: `consultations-${key}`,
    filters: [{ key: 'mode', label: 'modes', options: ['chat', 'audio', 'video'] }],
    columns,
    actions,
  },
})

export default function Consultations() {
  return (
    <TabbedPage
      title="Consultations & Bookings"
      subtitle="Track pending, accepted, completed and cancelled chat, audio and video consultations"
      tabs={[tab('all', 'All', ''), tab('pending', 'Pending', 'pending'), tab('accepted', 'Accepted', 'accepted'), tab('completed', 'Completed', 'completed'), tab('cancelled', 'Cancelled', 'cancelled')]}
    />
  )
}

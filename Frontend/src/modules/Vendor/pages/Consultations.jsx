import { useState } from 'react'
import { Sparkles, User } from 'lucide-react'
import CustomerProfileModal from '@/modules/Vendor/components/CustomerProfileModal'
import KundliDesk from '@/modules/Vendor/components/KundliDesk'
import { partnerBase } from '@/shared/utils/partnerBase'
import TabbedPage from '@/shared/components/TabbedPage'
import { formatDateTime } from '@/shared/utils/format'

const url = (r, action) => `/vendor/bookings/${r._id}/${action}`

/** The user's real name, number (once accepted) and buttons to open their full profile and kundli. */
function UserCell({ r }) {
  const [open, setOpen] = useState(false)
  const [kundli, setKundli] = useState(false)
  return (
    <div className="min-w-0">
      <p className="font-medium text-slate-900">{r.customer?.name}</p>
      {r.customer?.phone && <a href={`tel:${r.customer.phone}`} className="block text-xs font-medium text-indigo-600">{r.customer.phone}</a>}
      {r.customer?.dob && <p className="text-xs text-slate-500">DOB {r.customer.dob} {r.customer.birthTime}</p>}
      <button type="button" onClick={() => setOpen(true)} className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"><User className="h-3 w-3" />View profile</button>
      {['accepted', 'completed'].includes(r.status) && <button type="button" onClick={() => setKundli(true)} className="mt-1 flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-semibold text-indigo-950"><Sparkles className="h-3 w-3" />Analyze Kundli</button>}
      {kundli && <KundliDesk bookingId={r._id} onClose={() => setKundli(false)} />}
      {open && <CustomerProfileModal bookingId={r._id} onClose={() => setOpen(false)} />}
    </div>
  )
}

const columns = [
  { key: 'bookingId', label: 'Booking' },
  {
    key: 'customer.name',
    label: 'User',
    render: (r) => <UserCell r={r} />,
    text: (r) => r.customer?.name,
  },
  { key: 'mode', label: 'Mode', render: (r) => <span className="capitalize">{r.mode}</span>, text: (r) => r.mode },
  { key: 'scheduledAt', label: 'Schedule', render: (r) => formatDateTime(r.scheduledAt), text: (r) => formatDateTime(r.scheduledAt) },
  { key: 'durationMinutes', label: 'Duration', render: (r) => `${r.durationMinutes} min`, text: (r) => r.durationMinutes },
  { key: 'amount', label: 'Amount', type: 'money' },
  { key: 'rating', label: 'Rating', render: (r) => (r.rating ? `★ ${r.rating}` : '—'), text: (r) => r.rating },
  { key: 'status', label: 'Status', type: 'badge' },
]

const actions = [
  { label: 'Accept', tone: 'success', when: (r) => r.status === 'pending', request: { url: (r) => url(r, 'accept') }, navigateTo: (res) => (res?.callId ? `${partnerBase()}/call/${res.callId}` : res?.mode === 'chat' ? `${partnerBase()}/chat/${res._id}` : null), success: 'Booking accepted' },
  { label: 'Reject', tone: 'danger', when: (r) => r.status === 'pending', confirm: 'Reject this request? The user will be refunded.', request: { url: (r) => url(r, 'reject') }, success: 'Booking rejected' },
  { label: 'Chat', tone: 'primary', when: (r) => ['accepted', 'completed'].includes(r.status) && r.mode === 'chat', to: (r) => `${partnerBase()}/chat/${r._id}` },
  { label: 'Start call', tone: 'primary', when: (r) => r.status === 'accepted' && r.mode !== 'chat', request: { url: () => '/vendor/calls', body: (r) => ({ bookingId: r._id }) }, navigateTo: (res) => `${partnerBase()}/call/${res.callId}`, success: 'Calling…' },
  { label: 'Mark completed', tone: 'primary', when: (r) => r.status === 'accepted', confirm: 'Mark this consultation as completed? Your earnings will be credited.', request: { url: (r) => url(r, 'complete') }, success: 'Consultation completed' },
]

const tab = (key, label, status) => ({
  key,
  label,
  config: { title: `${label} consultations`, endpoint: '/vendor/bookings', baseParams: status ? { status } : undefined, hideSearch: true, exportName: false, columns, actions },
})

export default function Consultations() {
  return (
    <TabbedPage
      title="Consultations"
      subtitle="Accept or reject requests, run your sessions and see your history"
      tabs={[tab('pending', 'New requests', 'pending'), tab('accepted', 'Upcoming', 'accepted'), tab('completed', 'History', 'completed'), tab('cancelled', 'Cancelled', 'cancelled')]}
    />
  )
}

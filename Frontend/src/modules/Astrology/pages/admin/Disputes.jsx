import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'
import { formatDateTime } from '@/shared/utils/format'

const BASE = '/admin/astrology'

const config = {
  title: 'Booking disputes & refund requests',
  endpoint: `${BASE}/disputes`,
  searchPlaceholder: 'Search disputes',
  filters: [{ key: 'status', label: 'statuses', options: ['open', 'refunded', 'rejected'] }],
  columns: [
    { key: 'booking.bookingId', label: 'Booking' },
    { key: 'customer.name', label: 'User', type: 'avatar', sub: (r) => r.customer?.phone },
    { key: 'reason', label: 'Reason' },
    { key: 'amount', label: 'Amount', type: 'money' },
    { key: 'createdAt', label: 'Raised', render: (r) => formatDateTime(r.createdAt), text: (r) => formatDateTime(r.createdAt) },
    { key: 'status', label: 'Status', type: 'badge' },
  ],
  actions: [
    {
      label: 'Refund to wallet',
      tone: 'success',
      when: (r) => r.status === 'open',
      confirm: 'Refund this amount to the user wallet? This cannot be undone.',
      request: { url: (r) => `${BASE}/disputes/${r._id}/resolve`, body: { action: 'refund' } },
      success: 'Refund issued',
    },
    {
      label: 'Reject',
      tone: 'danger',
      when: (r) => r.status === 'open',
      fields: [{ name: 'adminNote', label: 'Reason for rejection', type: 'textarea', full: true }],
      request: { url: (r) => `${BASE}/disputes/${r._id}/resolve`, body: { action: 'reject' } },
      success: 'Dispute rejected',
    },
  ],
}

export default function Disputes() {
  return (
    <PageShell title="Disputes & Refunds" subtitle="Handle booking disputes and refund requests">
      <ResourcePage config={config} />
    </PageShell>
  )
}

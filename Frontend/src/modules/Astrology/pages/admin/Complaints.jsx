import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'
import { formatDateTime } from '@/shared/utils/format'

const config = {
  title: 'Complaints & support requests',
  endpoint: '/admin/astrology/complaints',
  searchPlaceholder: 'Search by subject',
  filters: [{ key: 'status', label: 'statuses', options: ['open', 'resolved'] }],
  columns: [
    { key: 'customer.name', label: 'User', type: 'avatar', sub: (r) => r.customer?.phone },
    { key: 'subject', label: 'Subject' },
    { key: 'message', label: 'Details', render: (r) => <span className="line-clamp-2 max-w-xs">{r.message || '—'}</span>, text: (r) => r.message },
    { key: 'createdAt', label: 'Raised on', render: (r) => formatDateTime(r.createdAt), text: (r) => formatDateTime(r.createdAt) },
    { key: 'status', label: 'Status', type: 'badge' },
  ],
  actions: [
    {
      label: 'Resolve',
      tone: 'success',
      when: (r) => r.status === 'open',
      fields: [{ name: 'adminNote', label: 'Resolution note', type: 'textarea', full: true }],
      patch: { status: 'resolved' },
      success: 'Complaint resolved',
    },
  ],
}

export default function Complaints() {
  return (
    <PageShell title="Complaints & Support" subtitle="Manage user complaints and support requests">
      <ResourcePage config={config} />
    </PageShell>
  )
}

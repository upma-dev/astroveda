import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'

const BASE = '/admin/astrology'

const config = {
  title: 'Users',
  itemName: 'user',
  endpoint: `${BASE}/customers`,
  searchPlaceholder: 'Search by name or phone',
  filters: [{ key: 'status', label: 'statuses', options: ['active', 'inactive', 'blocked'] }],
  columns: [
    { key: 'name', label: 'User', type: 'avatar', sub: (r) => r.phone },
    { key: 'dob', label: 'Date of birth' },
    { key: 'bookingsCount', label: 'Bookings' },
    { key: 'walletBalance', label: 'Wallet', type: 'money' },
    { key: 'status', label: 'Status', type: 'badge' },
  ],
  canCreate: false,
  canDelete: false,
  fields: [
    { name: 'name', label: 'Name', required: true },
    { name: 'phone', label: 'Phone', required: true },
    { name: 'email', label: 'Email', type: 'email', skipEmpty: true },
    { name: 'dob', label: 'Date of birth', type: 'date' },
    { name: 'birthTime', label: 'Birth time', type: 'time' },
    { name: 'birthPlace', label: 'Birth place' },
    { name: 'status', label: 'Status', type: 'select', options: ['active', 'inactive', 'blocked'], required: true },
  ],
  actions: [
    { label: 'Block', tone: 'danger', when: (r) => r.status !== 'blocked', confirm: 'Block this user? They will not be able to book consultations or order products.', patch: { status: 'blocked' }, success: 'User blocked' },
    { label: 'Unblock', tone: 'success', when: (r) => r.status === 'blocked', patch: { status: 'active' }, success: 'User unblocked' },
    { label: 'Deactivate', when: (r) => r.status === 'active', patch: { status: 'inactive' }, success: 'User deactivated' },
    { label: 'Activate', when: (r) => r.status === 'inactive', patch: { status: 'active' }, success: 'User activated' },
  ],
}

export default function Users() {
  return (
    <PageShell title="Users" subtitle="View registered users, booking history and manage account status">
      <ResourcePage config={config} />
    </PageShell>
  )
}

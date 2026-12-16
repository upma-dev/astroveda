import TabbedPage from '@/shared/components/TabbedPage'
import { formatDateTime, formatDate } from '@/shared/utils/format'
import { transactionsConfig, payoutsConfig } from '@/shared/configs/finance'

const BASE = '/admin/astrology'

const users = {
  title: 'User registration report',
  endpoint: `${BASE}/customers`,
  exportName: 'user-registrations',
  searchPlaceholder: 'Search users',
  canCreate: false,
  columns: [
    { key: 'name', label: 'User', type: 'avatar', sub: (r) => r.phone },
    { key: 'city', label: 'City' },
    { key: 'createdAt', label: 'Registered', render: (r) => formatDate(r.createdAt), text: (r) => formatDate(r.createdAt) },
    { key: 'bookingsCount', label: 'Bookings' },
    { key: 'status', label: 'Status', type: 'badge' },
  ],
}

const bookings = {
  title: 'Consultation & booking report',
  endpoint: `${BASE}/bookings`,
  exportName: 'consultation-bookings',
  searchPlaceholder: 'Search by booking ID',
  filters: [{ key: 'status', label: 'statuses', options: ['pending', 'accepted', 'completed', 'cancelled'] }],
  columns: [
    { key: 'bookingId', label: 'Booking' },
    { key: 'customer.name', label: 'User' },
    { key: 'astrologer.name', label: 'Astrologer' },
    { key: 'mode', label: 'Mode' },
    { key: 'scheduledAt', label: 'Schedule', render: (r) => formatDateTime(r.scheduledAt), text: (r) => formatDateTime(r.scheduledAt) },
    { key: 'amount', label: 'Amount', type: 'money' },
    { key: 'status', label: 'Status', type: 'badge' },
  ],
}

export default function Reports() {
  const payouts = payoutsConfig(BASE, 'astrology', 'Astrologer')
  return (
    <TabbedPage
      title="Reports"
      subtitle="Filter and export user, consultation, earnings and payment reports as CSV"
      tabs={[
        { key: 'users', label: 'User registrations', config: users },
        { key: 'bookings', label: 'Consultations & bookings', config: bookings },
        { key: 'earnings', label: 'Astrologer earnings & commission', config: { ...payouts, actions: [], title: 'Earnings & commission report' } },
        { key: 'payments', label: 'Payments & transactions', config: transactionsConfig(BASE, 'astrology') },
      ]}
    />
  )
}

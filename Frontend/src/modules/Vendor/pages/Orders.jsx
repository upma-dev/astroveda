import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'
import { formatDate } from '@/shared/utils/format'

const url = (r) => `/vendor/orders/${r._id}/status`

const config = {
  title: 'Customer orders',
  endpoint: '/vendor/orders',
  hideSearch: true,
  exportName: false,
  filters: [{ key: 'status', label: 'statuses', options: ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled', 'return_requested', 'returned'] }],
  columns: [
    { key: 'orderId', label: 'Order' },
    { key: 'customerName', label: 'Customer', type: 'avatar', sub: (r) => r.customerPhone },
    { key: 'items', label: 'Items', render: (r) => r.items.map((i) => `${i.qty}× ${i.name}`).join(', '), text: (r) => r.items.map((i) => `${i.qty}x ${i.name}`).join('; ') },
    { key: 'address', label: 'Deliver to' },
    { key: 'total', label: 'Total', type: 'money' },
    { key: 'paymentMethod', label: 'Payment', render: (r) => <span className="uppercase">{r.paymentMethod}</span>, text: (r) => r.paymentMethod },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'createdAt', label: 'Placed', render: (r) => formatDate(r.createdAt), text: (r) => formatDate(r.createdAt) },
  ],
  actions: [
    { label: 'Confirm', tone: 'success', when: (r) => r.status === 'placed', request: { url, body: { status: 'confirmed' } }, success: 'Order confirmed' },
    {
      label: 'Ship',
      tone: 'primary',
      when: (r) => r.status === 'confirmed',
      fields: [{ name: 'courier', label: 'Courier', defaultValue: 'Shiprocket' }, { name: 'awb', label: 'AWB / tracking number' }],
      request: { url, body: { status: 'shipped' } },
      success: 'Marked as shipped',
    },
    { label: 'Mark delivered', tone: 'success', when: (r) => r.status === 'shipped', confirm: 'Mark as delivered? Your earnings for this order will be credited.', request: { url, body: { status: 'delivered' } }, success: 'Order delivered' },
  ],
}

export default function Orders() {
  return (
    <PageShell title="Orders" subtitle="Process orders for your products: confirm, ship and deliver">
      <ResourcePage config={config} />
    </PageShell>
  )
}

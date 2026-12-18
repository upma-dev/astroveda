import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'
import { formatDate } from '@/shared/utils/format'

const BASE = '/admin/ecommerce'
const statusUrl = (r) => `${BASE}/orders/${r._id}/status`

export const orderColumns = [
  { key: 'orderId', label: 'Order' },
  { key: 'customerName', label: 'Customer', type: 'avatar', sub: (r) => r.customerPhone },
  { key: 'items', label: 'Items', render: (r) => r.items?.reduce((n, i) => n + (i.qty || 0), 0) ?? 0, text: (r) => r.items?.length },
  { key: 'total', label: 'Total', type: 'money' },
  { key: 'paymentMethod', label: 'Payment', render: (r) => <span className="uppercase">{r.paymentMethod}</span>, text: (r) => r.paymentMethod },
  { key: 'paymentStatus', label: 'Paid?', type: 'badge' },
  { key: 'courier', label: 'Courier', render: (r) => (r.courier || r.deliveryPartnerName ? <div><p>{r.courier || r.deliveryPartnerName}</p>{r.awb && <p className="text-xs text-slate-500">{r.awb}</p>}</div> : <span className="text-xs text-slate-400">Not assigned</span>), text: (r) => [r.courier || r.deliveryPartnerName, r.awb].filter(Boolean).join(' ') },
  { key: 'status', label: 'Status', type: 'badge' },
  { key: 'expectedDate', label: 'Expected', render: (r) => (r.expectedDate ? formatDate(r.expectedDate) : '—'), text: (r) => r.expectedDate },
  { key: 'createdAt', label: 'Placed', render: (r) => formatDate(r.createdAt), text: (r) => formatDate(r.createdAt) },
]

const config = {
  title: 'Orders',
  itemName: 'order',
  steps: { key: 'status', list: ['placed', 'confirmed', 'shipped', 'delivered'] },
  endpoint: `${BASE}/orders`,
  searchPlaceholder: 'Search by order ID, customer, phone or AWB',
  filters: [
    { key: 'status', label: 'statuses', options: ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled', 'return_requested', 'returned'] },
    { key: 'paymentMethod', label: 'payments', options: ['online', 'cod'] },
  ],
  columns: orderColumns,
  actions: [
    { label: 'Confirm', tone: 'success', when: (r) => r.status === 'placed', request: { url: statusUrl, body: { status: 'confirmed' } }, success: 'Order confirmed' },
    { label: 'Picked up', tone: 'primary', when: (r) => r.status === 'confirmed' && Boolean(r.courier), confirm: 'Has the courier picked up this order?', request: { url: statusUrl, body: { status: 'shipped' } }, success: 'Order marked shipped' },
    { label: 'Out for delivery', tone: 'primary', when: (r) => r.status === 'shipped' && !r.outForDeliveryAt, confirm: 'Tell the customer the order is out for delivery?', request: { url: (r) => `${BASE}/orders/${r._id}/tracking`, body: { outForDelivery: true } }, success: 'Customer updated' },
    { label: 'Delivered', tone: 'success', when: (r) => r.status === 'shipped', request: { url: statusUrl, body: { status: 'delivered' } }, success: 'Order delivered' },
    {
      label: 'Assign courier',
      when: (r) => ['placed', 'confirmed', 'shipped'].includes(r.status),
      fields: [
        { name: 'courierId', label: 'Courier company', help: 'List empty? First add a company under Courier Partners (left menu)', type: 'select', required: true, emptyLabel: 'Choose a company', optionsFrom: { endpoint: `${BASE}/couriers`, cacheKey: 'assign', params: { active: 'true' } } },
        { name: 'awb', label: 'Tracking / AWB number (if you have it)' },
      ],
      request: { url: (r) => `${BASE}/orders/${r._id}/courier` },
      success: 'Courier assigned',
    },
    {
      label: 'Delivery date',
      when: (r) => ['placed', 'confirmed', 'shipped'].includes(r.status),
      fields: [
        { name: 'expectedDate', label: 'Expected delivery date', type: 'date', help: 'The customer sees this on the tracking page' },
        { name: 'trackingNote', label: 'Message for the customer (optional)', placeholder: 'Parcel reached the Indore hub' },
      ],
      request: { url: (r) => `${BASE}/orders/${r._id}/tracking` },
      success: 'Customer updated',
    },
    {
      label: 'Cancel',
      tone: 'danger',
      when: (r) => ['placed', 'confirmed'].includes(r.status),
      confirm: 'Cancel this order? Paid orders are refunded automatically.',
      request: { url: statusUrl, body: { status: 'cancelled' } },
      success: 'Order cancelled',
    },
  ],
}

export default function Orders() {
  return (
    <PageShell title="Orders" subtitle="Process customer orders from confirmation to delivery">
      <ResourcePage config={config} />
    </PageShell>
  )
}

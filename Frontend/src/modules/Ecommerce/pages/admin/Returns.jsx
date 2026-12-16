import TabbedPage from '@/shared/components/TabbedPage'
import { orderColumns } from './Orders'

const BASE = '/admin/ecommerce'
const statusUrl = (r) => `${BASE}/orders/${r._id}/status`

const cols = [...orderColumns.slice(0, 5), { key: 'returnReason', label: 'Reason' }, orderColumns[6]]

const make = (title, status, actions = []) => ({
  title,
  endpoint: `${BASE}/orders`,
  baseParams: { status },
  searchPlaceholder: 'Search by order ID or customer',
  exportName: `returns-${status}`,
  columns: cols,
  actions,
})

export default function Returns() {
  return (
    <TabbedPage
      title="Returns & Refunds"
      subtitle="Review return requests and refund customers as per policy"
      tabs={[
        {
          key: 'requests',
          label: 'Return requests',
          config: make('Return requests', 'return_requested', [
            {
              label: 'Approve & refund',
              tone: 'success',
              confirm: 'Accept the return? Paid orders are refunded automatically.',
              request: { url: statusUrl, body: { status: 'returned' } },
              success: 'Return approved and refunded',
            },
            { label: 'Reject', tone: 'danger', confirm: 'Reject this return request?', request: { url: statusUrl, body: { status: 'delivered' } }, success: 'Return rejected' },
          ]),
        },
        { key: 'refunded', label: 'Returned / refunded', config: make('Returned orders', 'returned') },
        { key: 'cancelled', label: 'Cancelled', config: make('Cancelled orders', 'cancelled') },
      ]}
    />
  )
}

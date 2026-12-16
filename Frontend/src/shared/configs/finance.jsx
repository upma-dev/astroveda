import { formatDateTime } from '@/shared/utils/format'
import { Badge } from '@/shared/components/ui'

const STATUS = ['success', 'pending', 'failed', 'refunded']

/** Transaction list, scoped to one module. `base` is e.g. '/admin/astrology'. */
export const transactionsConfig = (base, module) => ({
  title: 'Transactions',
  endpoint: `${base}/transactions`,
  baseParams: { module },
  exportName: `${module}-transactions`,
  searchPlaceholder: 'Search by txn ID, customer or reference',
  filters: [
    { key: 'status', label: 'statuses', options: STATUS },
    { key: 'type', label: 'types', options: ['wallet_topup', 'consultation', 'report', 'order', 'refund', 'subscription'] },
    { key: 'method', label: 'methods', options: ['razorpay', 'wallet', 'cod'] },
  ],
  columns: [
    { key: 'txnId', label: 'Txn ID' },
    { key: 'customerName', label: 'Customer' },
    { key: 'type', label: 'Type', type: 'badge' },
    { key: 'method', label: 'Method', render: (r) => <span className="capitalize">{r.method}</span> },
    { key: 'amount', label: 'Amount', type: 'money' },
    { key: 'status', label: 'Status', type: 'badge' },
    { key: 'createdAt', label: 'Date', render: (r) => formatDateTime(r.createdAt), text: (r) => formatDateTime(r.createdAt) },
  ],
})

/** Vendor / astrologer settlements for one module. */
export const payoutsConfig = (base, module, who) => ({
  title: `${who} payouts`,
  endpoint: `${base}/payouts`,
  baseParams: { module },
  exportName: `${module}-payouts`,
  searchPlaceholder: `Search ${who.toLowerCase()}`,
  filters: [{ key: 'status', label: 'statuses', options: ['pending', 'settled'] }],
  columns: [
    { key: 'vendorName', label: who, type: 'avatar' },
    { key: 'earned', label: 'Total earned', type: 'money' },
    { key: 'commission', label: 'Commission', type: 'money' },
    { key: 'payable', label: 'Payable', type: 'money' },
    { key: 'withdrawalRequested', label: 'Withdrawal', render: (r) => (r.withdrawalRequested && r.status === 'pending' ? <Badge value="pending" label="Requested" /> : '—'), text: (r) => (r.withdrawalRequested ? 'Requested' : '') },
    { key: 'status', label: 'Status', type: 'badge' },
  ],
  actions: [
    {
      label: 'Settle',
      tone: 'success',
      when: (r) => r.status === 'pending',
      confirm: 'Mark this payout as settled? Make sure the bank transfer is done.',
      request: { url: (r) => `${base}/payouts/${r._id}/settle` },
      success: 'Payout settled',
    },
  ],
})

import TabbedPage from '@/shared/components/TabbedPage'
import { transactionsConfig, payoutsConfig } from '@/shared/configs/finance'
import { orderColumns } from './Orders'

const BASE = '/admin/ecommerce'

const sales = {
  title: 'E-commerce sales & order report',
  endpoint: `${BASE}/orders`,
  exportName: 'ecommerce-orders',
  searchPlaceholder: 'Search orders',
  filters: [{ key: 'status', label: 'statuses', options: ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled', 'return_requested', 'returned'] }],
  columns: orderColumns,
}

export default function Reports() {
  const payouts = payoutsConfig(BASE, 'ecommerce', 'Vendor')
  return (
    <TabbedPage
      title="Reports"
      subtitle="Filter and export sales, vendor earnings and payment reports as CSV"
      tabs={[
        { key: 'sales', label: 'Sales & orders', config: sales },
        { key: 'vendors', label: 'Vendor earnings', config: { ...payouts, actions: [], title: 'Vendor earnings & commission' } },
        { key: 'payments', label: 'Payments', config: transactionsConfig(BASE, 'ecommerce') },
      ]}
    />
  )
}

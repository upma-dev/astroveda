import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'
import { stockBadge } from './Products'

const config = {
  title: 'Inventory & stock',
  endpoint: '/admin/ecommerce/products',
  searchPlaceholder: 'Search by name or SKU',
  exportName: 'inventory',
  columns: [
    { key: 'name', label: 'Product' },
    { key: 'sku', label: 'SKU' },
    { key: 'vendorName', label: 'Vendor' },
    { key: 'stock', label: 'Units', render: (r) => <span className="font-semibold">{r.stock}</span>, text: (r) => r.stock },
    { key: 'status', label: 'Status', render: stockBadge, text: (r) => (r.stock === 0 ? 'Out of stock' : r.stock < 5 ? 'Low' : 'In stock') },
  ],
  actions: [
    { label: 'Update stock', tone: 'primary', fields: [{ name: 'stock', label: 'New stock quantity', type: 'number', min: 0, required: true }], patch: {}, success: 'Stock updated' },
    { label: '+10', patch: (r) => ({ stock: r.stock + 10 }), success: 'Restocked +10' },
  ],
}

export default function Inventory() {
  return (
    <PageShell title="Inventory & Stock" subtitle="Keep product stock accurate. Low and out-of-stock items are flagged">
      <ResourcePage config={config} />
    </PageShell>
  )
}

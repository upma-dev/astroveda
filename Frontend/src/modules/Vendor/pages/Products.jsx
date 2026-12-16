import { PageShell, Badge } from '@/shared/components/ui'
import { Gem } from 'lucide-react'
import ResourcePage from '@/shared/components/ResourcePage'
import PriceCalculator from '@/shared/components/PriceCalculator'

const config = {
  title: 'My products',
  itemName: 'product',
  endpoint: '/vendor/products',
  hideSearch: true,
  exportName: false,
  addLabel: 'Add product',
  columns: [
    {
      key: 'name',
      label: 'Product',
      render: (r) => (
        <div className="flex items-center gap-3">
          {r.imageUrl ? <img src={r.imageUrl} alt="" className="h-10 w-10 rounded-lg object-cover" /> : <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-500">◆</div>}
          <div><p className="font-medium text-slate-900">{r.name}</p><p className="text-xs text-slate-500">{r.category?.name}</p></div>
        </div>
      ),
      text: (r) => r.name,
    },
    { key: 'price', label: 'Price', type: 'money' },
    { key: 'stock', label: 'Stock', render: (r) => (r.stock === 0 ? <Badge value="out" label="Out of stock" /> : r.stock < 5 ? <Badge value="low" label={`Low (${r.stock})`} /> : r.stock), text: (r) => r.stock },
    { key: 'approval', label: 'Admin approval', type: 'badge' },
    { key: 'active', label: 'Listed', type: 'toggle' },
  ],
  actions: [
    { label: 'Update stock', fields: [{ name: 'stock', label: 'Stock quantity', type: 'number', min: 0, required: true }], patch: {}, success: 'Stock updated' },
  ],
  fields: [
    { name: 'name', label: 'Product name', required: true, full: true },
    { name: 'category', label: 'Category', type: 'select', required: true, optionsFrom: { endpoint: '/vendor/categories', labelKey: 'name' } },
    { name: 'sku', label: 'SKU (product code, optional)', placeholder: 'e.g. CAKE-01', help: 'Your own short code to recognise this product in your stock. You can leave it empty' },
    { name: 'price', label: 'Selling price (₹)', type: 'number', min: 0, required: true },
    { name: 'mrp', label: 'MRP (₹)', type: 'number', min: 0 },
    { name: 'calc', type: 'note', render: (v) => <PriceCalculator price={v.price} mrp={v.mrp} /> },
    { name: 'stock', label: 'Stock', type: 'number', min: 0, defaultValue: 0 },
    { name: 'imageUrl', label: 'Image URL', type: 'image', uploadUrl: '/vendor/uploads', full: true, skipEmpty: true },
    { name: 'description', label: 'Description', type: 'textarea', rows: 4, full: true },
    { name: 'variants', label: 'Options (colour, size …)', type: 'variants', uploadUrl: '/vendor/uploads', full: true },
  ],
}

export default function Products() {
  return (
    <PageShell title="My Products" subtitle="List astrology products. New or edited listings need admin approval before they appear in the store">
      <ResourcePage config={config} />
    </PageShell>
  )
}

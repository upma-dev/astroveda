import PriceCalculator from '@/shared/components/PriceCalculator'
import { useEffect, useState } from 'react'
import { Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { Modal, PageShell } from '@/shared/components/ui'
import { formatDate } from '@/shared/utils/format'
import ResourcePage from '@/shared/components/ResourcePage'
import { Badge } from '@/shared/components/ui'

const BASE = '/admin/ecommerce'

export const stockBadge = (r) =>
  r.stock === 0 ? <Badge value="out" label="Out of stock" /> : r.stock < 5 ? <Badge value="low" label={`Low (${r.stock})`} /> : <Badge value="active" label="In stock" />

export const productFields = [
  { name: 'name', label: 'Product name', required: true, full: true },
  { name: 'sku', label: 'SKU (product code, optional)', placeholder: 'e.g. CAKE-01', help: 'Your own short code to recognise this product in your stock. You can leave it empty' },
  { name: 'category', label: 'Category', type: 'select', required: true, optionsFrom: { endpoint: `${BASE}/categories`, labelKey: 'name' } },
  { name: 'vendorName', label: 'Vendor', defaultValue: 'Admin Store' },
  { name: 'price', label: 'Selling price (₹)', type: 'number', min: 0, required: true },
  { name: 'mrp', label: 'MRP (₹)', type: 'number', min: 0 },
  { name: 'calc', type: 'note', render: (v) => <PriceCalculator price={v.price} mrp={v.mrp} /> },
  { name: 'stock', label: 'Stock', type: 'number', min: 0, defaultValue: 0 },
  { name: 'gstPercent', label: 'GST (%)', type: 'number', min: 0, nullable: true, help: 'Leave empty to use the store default from Price Management' },
  { name: 'approval', label: 'Approval', type: 'select', options: ['approved', 'pending', 'rejected'], defaultValue: 'approved' },
  { name: 'imageUrl', label: 'Image URL', type: 'image', full: true },
  { name: 'description', label: 'Description', type: 'textarea', rows: 4, full: true },
  { name: 'variants', label: 'Options (colour, size …)', type: 'variants', full: true },
  { name: 'active', label: 'Active', type: 'checkbox', checkboxLabel: 'Listed in the store', defaultValue: true },
]

/** Everything customers wrote about one product, with a way to remove an unfit review. */
function ReviewsPanel({ product, onClose }) {
  const [items, setItems] = useState(null)
  const load = () => adminAPI.request('GET', `${BASE}/products/${product._id}/reviews`).then((d) => setItems(d.items)).catch((e) => toast.error(apiError(e)))
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const remove = async (r) => { try { await adminAPI.request('DELETE', `${BASE}/products/${product._id}/reviews/${r._id}`); toast.success('Review removed'); load() } catch (e) { toast.error(apiError(e)) } }
  return (
    <Modal title={`Reviews · ${product.name}`} onClose={onClose} wide>
      <div className="mb-4 grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-3">
        <div><p className="text-xs text-slate-500">Rating</p><p className="flex items-center gap-1 font-bold"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{product.rating || 0} <span className="font-normal text-slate-500">({product.reviewCount || 0})</span></p></div>
        <div><p className="text-xs text-slate-500">Price</p><p className="font-bold">₹{product.price}{product.mrp > product.price && <span className="ml-1 font-normal text-slate-400 line-through">₹{product.mrp}</span>}</p></div>
        <div><p className="text-xs text-slate-500">Options</p><p className="font-medium">{product.variants?.length ? product.variants.map((v) => `${v.value} (${v.stock})`).join(', ') : 'None'}</p></div>
      </div>
      {product.description && <p className="mb-4 whitespace-pre-line text-sm text-slate-600">{product.description}</p>}
      {items === null && <p className="py-6 text-center text-sm text-slate-500">Loading…</p>}
      {items?.length === 0 && <p className="py-6 text-center text-sm text-slate-500">No reviews yet.</p>}
      <ul className="divide-y divide-slate-100">
        {items?.map((r) => (
          <li key={r._id} className="flex items-start gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{r.customerName} <span className="ml-1 text-amber-500">{'★'.repeat(r.rating)}<span className="text-slate-300">{'★'.repeat(5 - r.rating)}</span></span></p>
              {r.text && <p className="text-sm text-slate-600">{r.text}</p>}
              {r.images?.length > 0 && <div className="my-1 flex gap-2">{r.images.map((src) => <a key={src} href={src} target="_blank" rel="noreferrer"><img src={src} alt="Review" className="h-14 w-14 rounded-lg object-cover" /></a>)}</div>}
              <p className="text-xs text-slate-400">{formatDate(r.createdAt)}</p>
            </div>
            <button onClick={() => remove(r)} aria-label="Remove review" className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}

const config = {
  title: 'Products',
  itemName: 'product',
  endpoint: `${BASE}/products`,
  searchPlaceholder: 'Search by name, SKU or vendor',
  addLabel: 'Add product',
  filters: [{ key: 'approval', label: 'approvals', options: ['approved', 'pending', 'rejected'] }],
  columns: [
    {
      key: 'name',
      label: 'Product',
      render: (r) => (
        <div className="flex items-center gap-3">
          {r.imageUrl ? <img src={r.imageUrl} alt="" className="h-10 w-10 rounded-lg object-cover" /> : <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-500">◆</div>}
          <div><p className="font-medium text-slate-900">{r.name}</p><p className="text-xs text-slate-500">{r.sku || '—'}</p></div>
        </div>
      ),
      text: (r) => r.name,
    },
    { key: 'category.name', label: 'Category' },
    { key: 'vendorName', label: 'Vendor' },
    { key: 'price', label: 'Price', type: 'money' },
    { key: 'stock', label: 'Availability', render: stockBadge, text: (r) => r.stock },
    { key: 'active', label: 'Active', type: 'toggle' },
  ],
  actions: [{ label: 'Reviews & details', render: (row, close) => <ReviewsPanel product={row} onClose={close} /> }],
  fields: productFields,
}

export default function Products() {
  return (
    <PageShell title="Products" subtitle="Add, edit and delete products with images, descriptions, pricing and availability">
      <ResourcePage config={config} />
    </PageShell>
  )
}

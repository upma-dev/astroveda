import TabbedPage from '@/shared/components/TabbedPage'
import { productFields, stockBadge } from './Products'

const BASE = '/admin/ecommerce'

const columns = [
  { key: 'vendorName', label: 'Seller', type: 'avatar', sub: (r) => `${r.sellerType === 'astrologer' ? 'Astrologer' : 'Vendor'} · ${r.category?.name || ''}` },
  { key: 'name', label: 'Product' },
  { key: 'price', label: 'Price', type: 'money' },
  { key: 'stock', label: 'Availability', render: stockBadge, text: (r) => r.stock },
  { key: 'approval', label: 'Approval', type: 'badge' },
]

export const listingConfig = (title, params) => ({
  title,
  itemName: 'product',
  endpoint: `${BASE}/products`,
  baseParams: params,
  searchPlaceholder: 'Search by vendor or product',
  exportName: 'vendor-listings',
  canCreate: false,
  canDelete: false,
  columns,
  fields: productFields,
  actions: [
    { label: 'Approve', tone: 'success', when: (r) => r.approval !== 'approved', patch: { approval: 'approved', active: true }, success: 'Listing approved' },
    { label: 'Reject', tone: 'danger', when: (r) => r.approval === 'pending', confirm: 'Reject this vendor listing?', patch: { approval: 'rejected', active: false }, success: 'Listing rejected' },
  ],
})

export default function VendorProducts() {
  return (
    <TabbedPage
      title="Vendor-wise Listings"
      subtitle="Approve vendor product listings and review each vendor's catalogue"
      tabs={[
        { key: 'pending', label: 'Awaiting approval', config: listingConfig('Awaiting approval', { approval: 'pending' }) },
        { key: 'vendor', label: "Vendors' products", config: listingConfig("Vendors' products", { sellerType: 'vendor' }) },
        { key: 'astrologer', label: "Astrologers' products", config: listingConfig("Astrologers' products", { sellerType: 'astrologer' }) },
        { key: 'all', label: 'All listings', config: listingConfig('All listings', undefined) },
      ]}
    />
  )
}

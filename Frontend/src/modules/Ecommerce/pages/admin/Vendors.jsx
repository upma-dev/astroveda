import { PageShell, Badge, Modal } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'
import KycDialog from '@/modules/Astrology/pages/admin/KycDialog'
import { astrologerColumns, astrologerFields } from '@/modules/Astrology/pages/admin/Astrologers'
import { listingConfig } from './VendorProducts'

const ENDPOINT = '/admin/astrology/sellers'
const isAstrologer = (r) => r.accountType !== 'vendor'
const col = (key) => astrologerColumns.find((c) => c.key === key)

/** One seller's products, with the same approve / reject buttons as the listings page. */
function ProductsDialog({ row, close }) {
  return (
    <Modal title={`${row.name}: products`} onClose={close} wide>
      <ResourcePage config={{ ...listingConfig('Products', { vendorId: row._id }), embedded: true, exportName: false, hideSearch: true }} />
    </Modal>
  )
}

const config = {
  title: 'Vendors & sellers',
  itemName: 'vendor',
  endpoint: ENDPOINT,
  searchPlaceholder: 'Search by name or phone',
  exportName: 'vendors',
  addLabel: 'Add vendor',
  filters: [{ key: 'status', label: 'statuses', options: ['pending', 'approved', 'rejected', 'suspended'] }],
  columns: [
    { key: 'name', label: 'Seller', type: 'avatar', sub: (r) => r.phone },
    { key: 'accountType', label: 'Type', render: (r) => <Badge tone={isAstrologer(r) ? 'blue' : 'green'} label={isAstrologer(r) ? 'Astrologer seller' : 'Vendor'} />, text: (r) => (isAstrologer(r) ? 'Astrologer' : 'Vendor') },
    { key: 'productCount', label: 'Products', render: (r) => <div><p className="font-semibold">{r.productCount}</p>{r.pendingCount > 0 && <p className="text-xs font-semibold text-amber-600">{r.pendingCount} awaiting approval</p>}</div>, text: (r) => r.productCount },
    col('kyc'),
    col('status'),
  ],
  fields: [{ name: 'accountType', type: 'hidden', defaultValue: 'vendor' }, ...astrologerFields.filter((f) => ['name', 'phone', 'email', 'status', 'imageUrl', 'bio'].includes(f.name))],
  canDelete: false,
  actions: [
    { label: 'Products', tone: 'primary', render: (r, close) => <ProductsDialog row={r} close={close} /> },
    { label: 'View KYC', render: (r, close, reload) => <KycDialog row={r} close={close} reload={reload} endpoint={ENDPOINT} /> },
    { label: 'Approve', tone: 'success', when: (r) => r.status === 'pending', patch: { status: 'approved' }, success: 'Approved' },
    { label: 'Suspend', tone: 'danger', when: (r) => r.status === 'approved', confirm: 'Suspend this account? For an astrologer this also stops consultations.', patch: { status: 'suspended' }, success: 'Suspended' },
    { label: 'Activate', tone: 'success', when: (r) => r.status === 'suspended', patch: { status: 'approved' }, success: 'Activated' },
  ],
}

export default function Vendors() {
  return (
    <PageShell title="Vendors" subtitle="All product sellers: vendors, and astrologers who have listed a product">
      <ResourcePage config={config} />
    </PageShell>
  )
}

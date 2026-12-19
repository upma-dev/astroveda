import { Ban, Check, RotateCcw } from 'lucide-react'
import { PageShell, Badge, Modal } from '@/shared/components/ui'
import { formatINR } from '@/shared/utils/format'
import ResourcePage from '@/shared/components/ResourcePage'
import KycDialog from '@/modules/Astrology/pages/admin/KycDialog'
import { astrologerColumns, astrologerFields } from '@/modules/Astrology/pages/admin/Astrologers'
import { listingConfig } from './VendorProducts'

const ENDPOINT = '/admin/astrology/sellers'
const isAstrologer = (r) => r.accountType !== 'vendor'
const col = (key) => astrologerColumns.find((c) => c.key === key)
const docCount = (r) => (r.certifications?.length || 0) + (r.documents?.length || 0)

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
  searchPlaceholder: 'Search by name, phone or area',
  exportName: 'vendors',
  addLabel: 'Add vendor',
  filters: [{ key: 'status', label: 'statuses', options: ['pending', 'approved', 'rejected', 'suspended'] }],
  // everything the admin checks most is in the row; the rest opens with View
  maxColumns: 7,
  detailOnClick: true,
  columns: [
    { key: 'name', label: 'Seller', type: 'avatar', sub: (r) => r.phone },
    { key: 'city', label: 'Type / Area', render: (r) => <div className="space-y-1"><Badge tone={isAstrologer(r) ? 'blue' : 'green'} label={isAstrologer(r) ? 'Astrologer seller' : 'Vendor'} /><div className="text-xs text-slate-600">{r.city || 'Area not given'}</div></div>, text: (r) => `${isAstrologer(r) ? 'Astrologer' : 'Vendor'} ${r.city || ''}`.trim() },
    { key: 'productCount', label: 'Products', render: (r) => <div><div className="font-semibold">{r.productCount}</div>{r.pendingCount > 0 && <div className="text-xs font-semibold text-amber-600">{r.pendingCount} awaiting approval</div>}</div>, text: (r) => r.productCount },
    { key: 'earned', label: 'Earnings', render: (r) => <div className="whitespace-nowrap"><div className="font-semibold text-slate-900">{formatINR(r.earned)}</div>{r.unpaid > 0 && <div className="text-xs font-semibold text-amber-600">{formatINR(r.unpaid)} unpaid</div>}</div>, text: (r) => r.earned },
    { key: 'productRating', label: 'Rating', render: (r) => (r.reviewCount ? <div className="whitespace-nowrap"><div className="font-semibold">★ {r.productRating}</div><div className="text-xs text-slate-500">{r.reviewCount} reviews</div></div> : <span className="text-xs text-slate-400">No reviews</span>), text: (r) => r.productRating },
    { key: 'kyc', label: 'KYC / Documents', render: (r) => <div className="space-y-1">{col('kyc').render(r)}<div className="whitespace-nowrap text-xs text-slate-500">{docCount(r)} document{docCount(r) === 1 ? '' : 's'}</div></div>, text: col('kyc').text },
    col('status'),
    { key: 'orderCount', label: 'Orders', inDetail: true, render: (r) => `${r.orderCount} total, ${r.openOrders} not finished`, text: (r) => r.orderCount },
    { key: 'commission', label: 'Platform commission', inDetail: true, type: 'money' },
    { key: 'paid', label: 'Paid to seller', inDetail: true, type: 'money' },
    { key: 'unpaid', label: 'Waiting to be paid', inDetail: true, type: 'money' },
    { key: 'documents', label: 'Documents', inDetail: true, render: col('documents').render, text: col('documents').text },
    { key: 'email', label: 'Email', inDetail: true },
    { key: 'bio', label: 'About', inDetail: true },
    { key: 'createdAt', label: 'Joined on', inDetail: true, type: 'date' },
  ],
  fields: [{ name: 'accountType', type: 'hidden', defaultValue: 'vendor' }, ...astrologerFields.filter((f) => ['name', 'phone', 'email', 'status', 'imageUrl', 'bio'].includes(f.name))],
  // only vendors: an astrologer's account is managed under Astrology → Astrologers
  deleteWhen: (r) => !isAstrologer(r),
  deleteMessage: 'Delete this vendor? Their personal and KYC details are erased and their products are hidden. This cannot be undone.',
  actions: [
    { label: 'Products', tone: 'primary', render: (r, close) => <ProductsDialog row={r} close={close} /> },
    { label: 'View KYC', tone: 'primary', render: (r, close, reload) => <KycDialog row={r} close={close} reload={reload} endpoint={ENDPOINT} /> },
    { label: 'Approve', icon: Check, tone: 'success', when: (r) => r.status === 'pending', patch: { status: 'approved' }, success: 'Approved' },
    { label: 'Suspend', icon: Ban, tone: 'danger', when: (r) => r.status === 'approved', confirm: 'Suspend this account? For an astrologer this also stops consultations.', patch: { status: 'suspended' }, success: 'Suspended' },
    { label: 'Activate', icon: RotateCcw, tone: 'success', when: (r) => r.status === 'suspended', patch: { status: 'approved' }, success: 'Activated' },
  ],
}

export default function Vendors() {
  return (
    <PageShell title="Vendors" subtitle="All product sellers: vendors, and astrologers who have listed a product">
      <ResourcePage config={config} />
    </PageShell>
  )
}

import TabbedPage from '@/shared/components/TabbedPage'
import { astrologerColumns, astrologerFields } from './Astrologers'
import KycDialog from './KycDialog'

const config = {
  title: 'Joining requests',
  itemName: 'astrologer',
  endpoint: '/admin/astrology/astrologers',
  baseParams: { status: 'pending' },
  searchPlaceholder: 'Search by name or phone',
  exportName: 'astrologer-joining-requests',
  columns: astrologerColumns.filter((c) => c.key !== 'rating' && c.key !== 'status').map((c) => (['documents', 'commissionPercent'].includes(c.key) ? { ...c, inDetail: true } : c)),
  detailOnClick: true,
  fields: astrologerFields,
  canCreate: false,
  canDelete: false,
  actions: [
    { label: 'View KYC', tone: 'primary', render: (r, close, reload) => <KycDialog row={r} close={close} reload={reload} endpoint="/admin/astrology/astrologers" /> },
    { label: 'Verify & approve', tone: 'success', patch: { status: 'approved' }, confirm: 'Approve this profile? Check the KYC documents first (View KYC).', success: 'Astrologer approved' },
    {
      label: 'Reject',
      tone: 'danger',
      patch: { status: 'rejected' },
      confirm: 'Reject this application?',
      success: 'Application rejected',
    },
  ],
}

const tab = (accountType, title) => ({ ...config, title, baseParams: { status: 'pending', accountType } })
const TABS = [
  { key: 'astrologer', label: 'Astrologers', config: tab('astrologer', 'Astrologer requests') },
  { key: 'vendor', label: 'Vendors', config: tab('vendor', 'Vendor requests') },
]

export default function JoiningRequests() {
  return <TabbedPage title="Joining Requests" subtitle="Verify and approve new astrologer and vendor registrations" tabs={TABS} />
}

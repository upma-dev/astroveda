import { PageShell, Badge } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'
import { formatINR } from '@/shared/utils/format'

const BASE = '/admin/astrology'
const share = (r) => Math.round((r.consultationCharge || 0) * (100 - (r.commissionPercent ?? 20))) / 100

// One place for each astrologer's own price and commission (they used to be spread over the list, the joining form and the commission page).
const config = {
  title: 'Astrologer rates',
  itemName: 'astrologer',
  endpoint: `${BASE}/astrologers`,
  baseParams: { accountType: 'astrologer' },
  searchPlaceholder: 'Search astrologer',
  exportName: 'astrologer-rates',
  canCreate: false,
  canDelete: false,
  filters: [{ key: 'status', label: 'statuses', options: ['approved', 'pending', 'suspended', 'rejected'] }],
  columns: [
    { key: 'name', label: 'Astrologer', type: 'avatar', sub: (r) => r.category || r.phone },
    { key: 'consultationCharge', label: 'Rate / min', render: (r) => <span className="font-semibold">{formatINR(r.consultationCharge || 0)}</span>, text: (r) => r.consultationCharge },
    {
      key: 'requestedCharge',
      label: 'Requested price',
      render: (r) => (r.requestedCharge != null ? <span className="font-semibold text-amber-600">{formatINR(r.requestedCharge)} <Badge value="pending" label="Needs approval" /></span> : <span className="text-slate-400">None</span>),
      text: (r) => r.requestedCharge ?? '',
    },
    { key: 'commissionPercent', label: 'Commission', render: (r) => `${r.commissionPercent ?? 20}%`, text: (r) => r.commissionPercent },
    { key: 'share', label: 'Astrologer earns / min', render: (r) => formatINR(share(r)), text: (r) => share(r) },
    { key: 'status', label: 'Status', type: 'badge' },
  ],
  fields: [
    { name: 'consultationCharge', label: 'Consultation rate (₹ per minute)', type: 'number', min: 0, required: true },
    { name: 'commissionPercent', label: 'Platform commission (%)', type: 'number', min: 0, max: 100, required: true, help: 'The default for new astrologers is set in Default Commission' },
  ],
  actions: [
    { label: 'Approve requested price', tone: 'success', when: (r) => r.requestedCharge != null, confirm: "Apply the astrologer's requested price?", patch: (r) => ({ consultationCharge: r.requestedCharge, requestedCharge: null }), success: 'Price updated' },
    { label: 'Reject request', tone: 'danger', when: (r) => r.requestedCharge != null, confirm: 'Keep the current price and clear the request?', patch: { requestedCharge: null }, success: 'Request cleared' },
  ],
}

export default function AstrologerRates() {
  return (
    <PageShell title="Astrologer Rates & Commission" subtitle="Each astrologer's price per minute, the platform commission and what they earn. A rate set for a whole mode in Consultation Pricing overrides these">
      <ResourcePage config={config} />
    </PageShell>
  )
}

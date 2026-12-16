import { Badge, PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'
import KycDialog from './KycDialog'
import { PrivateLink } from '@/shared/components/PrivateImage'

const BASE = '/admin/astrology'

export const astrologerColumns = [
  { key: 'name', label: 'Partner', type: 'avatar', sub: (r) => r.languages || r.phone },
  { key: 'category', label: 'Specialization' },
  { key: 'experience', label: 'Experience', render: (r) => `${r.experience} yrs`, text: (r) => r.experience },
  {
    key: 'consultationCharge',
    label: 'Charge / min',
    render: (r) => (
      <div>
        <span className="font-medium">₹{r.consultationCharge}</span>
        {r.requestedCharge != null && <p className="text-xs font-semibold text-amber-600">Requested ₹{r.requestedCharge}</p>}
      </div>
    ),
    text: (r) => r.consultationCharge,
  },
  { key: 'commissionPercent', label: 'Commission', render: (r) => `${r.commissionPercent}%`, text: (r) => r.commissionPercent },
  { key: 'rating', label: 'Rating', render: (r) => (r.rating ? `★ ${r.rating}` : '—'), text: (r) => r.rating },
  {
    key: 'kyc',
    label: 'KYC',
    render: (r) => {
      const k = r.kyc || {}
      const got = [k.panNumber && k.panImageUrl, k.aadhaarNumber && k.aadhaarFrontUrl, k.bankAccount && k.bankIfsc].filter(Boolean).length
      return k.verified ? <Badge value="active" label="Verified" /> : got ? <Badge value="pending" label={`${got}/3 submitted`} /> : <span className="text-xs text-slate-400">Not submitted</span>
    },
    text: (r) => (r.kyc?.verified ? 'Verified' : 'Not verified'),
  },
  {
    key: 'documents',
    label: 'Documents',
    render: (r) => {
      const all = [...(r.certifications || []).map((d) => ({ ...d, kind: 'Certificate' })), ...(r.documents || []).map((d) => ({ ...d, kind: 'ID / document' }))]
      if (!all.length) return <span className="text-slate-400">None</span>
      return <div className="flex flex-col gap-0.5">{all.map((d) => <PrivateLink key={d.url} value={d.url} base="/admin" className="text-xs font-medium text-indigo-600 underline">{d.kind}: {d.title}</PrivateLink>)}</div>
    },
    text: (r) => `${(r.certifications || []).length + (r.documents || []).length}`,
  },
  { key: 'status', label: 'Status', type: 'badge' },
]

export const astrologerFields = [
  { name: 'name', label: 'Full name', required: true },
  { name: 'phone', label: 'Phone', required: true },
  { name: 'email', label: 'Email', type: 'email', skipEmpty: true },
  { name: 'category', label: 'Specialization', type: 'select', optionsFrom: { endpoint: `${BASE}/categories`, labelKey: 'name', valueKey: 'name' } },
  { name: 'experience', label: 'Experience (years)', type: 'number', min: 0 },
  { name: 'languages', label: 'Languages', placeholder: 'Hindi, English' },
  { name: 'consultationCharge', label: 'Consultation charge (₹ / min)', type: 'number', min: 0 },
  { name: 'commissionPercent', label: 'Platform commission (%)', type: 'number', min: 0, defaultValue: 20 },
  { name: 'status', label: 'Status', type: 'select', options: ['pending', 'approved', 'rejected', 'suspended'], required: true },
  { name: 'imageUrl', label: 'Photo URL', type: 'image', full: true, skipEmpty: true },
  { name: 'bio', label: 'Bio', type: 'textarea', full: true },
]

const config = {
  title: 'Astrologers',
  itemName: 'astrologer',
  endpoint: `${BASE}/astrologers`,
  baseParams: { accountType: 'astrologer' }, // vendors have their own page under E-commerce
  searchPlaceholder: 'Search by name, phone or language',
  filters: [
    { key: 'status', label: 'statuses', options: ['pending', 'approved', 'rejected', 'suspended'] },
  ],
  columns: astrologerColumns,
  fields: astrologerFields,
  addLabel: 'Add astrologer',
  actions: [
    { label: 'View KYC', tone: 'primary', render: (r, close, reload) => <KycDialog row={r} close={close} reload={reload} endpoint={`${BASE}/astrologers`} /> },
    { label: 'Approve', tone: 'success', when: (r) => r.status === 'pending', patch: { status: 'approved' }, success: 'Astrologer approved' },
    {
      label: 'Approve new price',
      tone: 'primary',
      when: (r) => r.requestedCharge != null,
      confirm: 'Apply the astrologer\'s requested consultation price?',
      patch: (r) => ({ consultationCharge: r.requestedCharge, requestedCharge: null }),
      success: 'Price updated',
    },
    { label: 'Suspend', tone: 'danger', when: (r) => r.status === 'approved', confirm: 'Suspend this astrologer? They will stop receiving bookings.', patch: { status: 'suspended' }, success: 'Astrologer suspended' },
    { label: 'Activate', tone: 'success', when: (r) => r.status === 'suspended', patch: { status: 'approved' }, success: 'Astrologer activated' },
  ],
}

export default function Astrologers() {
  return (
    <PageShell title="Astrologers" subtitle="Astrologers give consultations. Vendors are listed in E-commerce → Vendors.">
      <ResourcePage config={config} />
    </PageShell>
  )
}

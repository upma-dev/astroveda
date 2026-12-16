import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'

const config = {
  title: 'Coupons, offers & referral codes',
  itemName: 'coupon',
  endpoint: '/admin/ecommerce/coupons',
  searchPlaceholder: 'Search by code',
  addLabel: 'Create coupon',
  filters: [{ key: 'type', label: 'types', options: ['percent', 'flat', 'referral'] }],
  columns: [
    { key: 'code', label: 'Code', render: (r) => <span className="font-mono font-semibold">{r.code}</span>, text: (r) => r.code },
    { key: 'type', label: 'Type', type: 'badge' },
    { key: 'value', label: 'Value', render: (r) => (r.type === 'percent' ? `${r.value}%` : `₹${r.value}`), text: (r) => r.value },
    { key: 'minOrder', label: 'Min order', type: 'money' },
    { key: 'uses', label: 'Used', render: (r) => (r.maxUses ? `${r.uses} / ${r.maxUses}` : r.uses), text: (r) => r.uses },
    { key: 'expiresAt', label: 'Expires' },
    { key: 'active', label: 'Active', type: 'toggle' },
  ],
  fields: [
    { name: 'code', label: 'Code', required: true, placeholder: 'DIWALI30' },
    { name: 'type', label: 'Type', type: 'select', options: ['percent', 'flat', 'referral'], required: true, defaultValue: 'percent' },
    { name: 'value', label: 'Value (% or ₹)', type: 'number', min: 0, required: true },
    { name: 'minOrder', label: 'Minimum order (₹)', type: 'number', min: 0, defaultValue: 0 },
    { name: 'maxUses', label: 'Max uses (0 = unlimited)', type: 'number', min: 0, defaultValue: 0 },
    { name: 'expiresAt', label: 'Expiry date', type: 'date' },
    { name: 'active', label: 'Active', type: 'checkbox', checkboxLabel: 'Can be redeemed', defaultValue: true },
  ],
}

export default function Coupons() {
  return (
    <PageShell title="Coupons & Offers" subtitle="Create discount coupons, promotional offers and referral codes">
      <ResourcePage config={config} />
    </PageShell>
  )
}

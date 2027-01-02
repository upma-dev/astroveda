import TabbedPage from '@/shared/components/TabbedPage'
import SettingsForm from '@/shared/components/SettingsForm'

const Rate = ({ v, suffix = '%' }) => (v == null ? <span className="text-xs text-slate-400">Store default</span> : <span className="font-medium">{v}{suffix}</span>)

// Like SMS Pro's header categories: GST, commission and return window are set once per category and every product in it follows.
const ratesConfig = {
  title: 'Category rates',
  itemName: 'category',
  endpoint: '/admin/ecommerce/categories',
  searchPlaceholder: 'Search categories',
  canCreate: false,
  canDelete: false,
  columns: [
    { key: 'name', label: 'Category', render: (r) => <div><p className="font-medium text-slate-900">{r.name}</p><p className="text-xs text-slate-500">{r.parent?.name ? `Under ${r.parent.name}` : 'Top level'}</p></div>, text: (r) => r.name },
    { key: 'gstPercent', label: 'GST', render: (r) => <Rate v={r.gstPercent} />, text: (r) => r.gstPercent ?? '' },
    { key: 'commissionPercent', label: 'Vendor commission', render: (r) => <Rate v={r.commissionPercent} />, text: (r) => r.commissionPercent ?? '' },
    { key: 'returnWindowDays', label: 'Return window', render: (r) => (r.returnWindowDays == null ? <Rate v={null} /> : r.returnWindowDays === 0 ? <span className="font-medium text-rose-600">No returns</span> : <span className="font-medium">{r.returnWindowDays} days</span>), text: (r) => r.returnWindowDays ?? '' },
    { key: 'active', label: 'Active', type: 'toggle' },
  ],
  fields: [
    { name: 'gstPercent', label: 'GST (%)', type: 'number', min: 0, nullable: true, help: 'Leave empty to use the store default. A product can still set its own GST' },
    { name: 'commissionPercent', label: 'Platform commission on vendor sales (%)', type: 'number', min: 0, nullable: true, help: 'Leave empty to use the default commission' },
    { name: 'returnWindowDays', label: 'Return window (days after delivery)', type: 'number', min: 0, nullable: true, help: '0 = products in this category cannot be returned. Empty = store default' },
  ],
}

export default function TaxCharges() {
  return (
    <TabbedPage
      title="Tax & Charges"
      subtitle="GST, commission and return rules of each category, and the default vendor commission"
      tabs={[
        { key: 'rates', label: 'Category rates', config: ratesConfig },
        {
          key: 'commission',
          label: 'Default vendor commission',
          render: () => (
            <SettingsForm settingKey="ecommerce.commission" defaults={{ productCommissionPercent: 10 }} fields={[{ name: 'productCommissionPercent', label: 'Commission on vendor product sales (%)', type: 'number', min: 0, required: true, help: 'Used when a category has no commission of its own' }]} />
          ),
        },
      ]}
    />
  )
}

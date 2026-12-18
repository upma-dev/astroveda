import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'

export const SERVICE_ICONS = ['horoscope', 'palmistry', 'kundli', 'gemstone', 'vastu', 'numerology', 'career', 'marriage', 'health', 'tarot']

const config = {
  title: 'Astrology services',
  itemName: 'service',
  endpoint: '/admin/astrology/services',
  searchPlaceholder: 'Search services',
  addLabel: 'Add service',
  filters: [{ key: 'type', label: 'types', options: ['Consultation', 'Report', 'Other'] }],
  columns: [
    {
      key: 'name',
      label: 'Service',
      render: (r) => (
        <div className="flex items-center gap-3">
          {r.imageUrl ? <img src={r.imageUrl} alt="" className="h-10 w-14 rounded-md object-cover" /> : <div className="h-10 w-14 rounded-md bg-slate-100" />}
          <div><p className="font-medium text-slate-900">{r.name}</p><p className="text-xs text-slate-500">{r.tagline}</p></div>
        </div>
      ),
      text: (r) => r.name,
    },
    { key: 'sortOrder', label: 'Order' },
    { key: 'category', label: 'Category', render: (r) => r.category || <span className="text-amber-600">Not linked</span>, text: (r) => r.category },
    { key: 'astrologerCount', label: 'Astrologers' },
    { key: 'type', label: 'Type' },
    { key: 'active', label: 'Active', type: 'toggle' },
  ],
  fields: [
    { name: 'category', label: 'Category', type: 'select', required: true, emptyLabel: 'Select a category', optionsFrom: { endpoint: '/admin/astrology/categories', labelKey: 'name', valueKey: 'name' } },
    { name: 'name', label: 'Service name', required: true, placeholder: 'Kundli Analysis' },
    { name: 'type', label: 'Type', type: 'select', options: [{ value: 'Consultation', label: 'Consultation' }, { value: 'Report', label: 'Report' }, { value: 'Other', label: 'Other' }], required: true },
    { name: 'active', label: 'Active', type: 'checkbox', checkboxLabel: 'Available to users', defaultValue: true },
    { name: 'icon', label: 'Home screen icon', type: 'select', options: SERVICE_ICONS.map((k) => ({ value: k, label: k[0].toUpperCase() + k.slice(1) })), emptyLabel: 'Default (star)' },
    { name: 'imageUrl', label: 'Tile image (optional, replaces the icon)', type: 'image', full: true },
    { name: 'tagline', label: 'Short line under the title', placeholder: 'Birth chart and dasha reading', full: true },
    { name: 'sortOrder', label: 'Display order', type: 'number', defaultValue: 0 },
    { name: 'description', label: 'Description', type: 'textarea', full: true },
  ],
}

export default function Services() {
  return (
    <PageShell title="Astrology Services" subtitle="Kundli, Horoscope, Marriage Compatibility, Career, Numerology, Vastu">
      <ResourcePage config={config} />
    </PageShell>
  )
}

import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'

const config = {
  title: 'Downloadable reports',
  itemName: 'report',
  endpoint: '/admin/astrology/reports',
  searchPlaceholder: 'Search reports',
  addLabel: 'Add report',
  columns: [
    { key: 'name', label: 'Report' },
    { key: 'pages', label: 'Pages' },
    { key: 'price', label: 'Price', type: 'money' },
    { key: 'purchases', label: 'Purchases' },
    { key: 'active', label: 'Active', type: 'toggle' },
  ],
  fields: [
    { name: 'name', label: 'Report name', required: true, full: true },
    { name: 'imageUrl', label: 'Cover image', type: 'image', full: true },
    { name: 'description', label: 'Description', type: 'textarea', full: true },
    { name: 'pages', label: 'Pages', type: 'number', min: 1, defaultValue: 10 },
    { name: 'price', label: 'Price (₹)', type: 'number', min: 0, required: true },
    { name: 'active', label: 'Active', type: 'checkbox', checkboxLabel: 'Available for purchase', defaultValue: true },
  ],
}

export default function ServiceReports() {
  return (
    <PageShell title="Astrology Reports" subtitle="Kundli and horoscope reports users can purchase and download as PDF">
      <ResourcePage config={config} />
    </PageShell>
  )
}

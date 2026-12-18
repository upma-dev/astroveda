import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'

const config = {
  title: 'Categories & specializations',
  itemName: 'category',
  endpoint: '/admin/astrology/categories',
  searchPlaceholder: 'Search categories',
  addLabel: 'Add category',
  columns: [
    { key: 'name', label: 'Category', type: 'avatar' },
    { key: 'description', label: 'Description' },
    { key: 'serviceCount', label: 'Services' },
    { key: 'astrologerCount', label: 'Astrologers' },
    { key: 'active', label: 'Active', type: 'toggle' },
  ],
  fields: [
    { name: 'name', label: 'Category name', required: true, full: true },
    { name: 'imageUrl', label: 'Picture (shown on the home screen)', type: 'image', full: true },
    { name: 'description', label: 'Description', type: 'textarea', full: true },
    { name: 'active', label: 'Active', type: 'checkbox', checkboxLabel: 'Visible in the apps', defaultValue: true },
  ],
}

export default function AstrologerCategories() {
  return (
    <PageShell title="Categories & Specializations" subtitle="Kundli, Marriage Compatibility, Numerology, Vastu and more">
      <ResourcePage config={config} />
    </PageShell>
  )
}

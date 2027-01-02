import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'

const ACCESS = [{ value: 'all', label: 'All users' }, { value: 'subscribers', label: 'Subscription users (VIP)' }]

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
    { key: 'access', label: 'Who can use it', type: 'choice', options: ACCESS, text: (r) => ACCESS.find((a) => a.value === r.access)?.label },
    { key: 'active', label: 'Active', type: 'toggle' },
  ],
  fields: [
    { name: 'name', label: 'Category name', required: true, full: true },
    { name: 'imageUrl', label: 'Picture (shown on the home screen)', type: 'image', full: true },
    { name: 'access', label: 'Who can use it', type: 'select', options: ACCESS, required: true, defaultValue: 'all', full: true, help: 'VIP: everyone sees the category with a VIP mark, but only users with a running membership plan can open it and book its services. Others are asked to purchase a plan.' },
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

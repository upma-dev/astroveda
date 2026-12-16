import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'

const config = {
  title: 'Product categories & subcategories',
  itemName: 'category',
  endpoint: '/admin/ecommerce/categories',
  searchPlaceholder: 'Search categories',
  addLabel: 'Add category',
  columns: [
    { key: 'name', label: 'Name' },
    { key: 'parent.name', label: 'Parent category', render: (r) => r.parent?.name || <span className="text-slate-400">Top level</span>, text: (r) => r.parent?.name || '' },
    { key: 'active', label: 'Active', type: 'toggle' },
  ],
  fields: [
    { name: 'name', label: 'Name', required: true, placeholder: 'Gemstones' },
    {
      name: 'parent',
      label: 'Parent category',
      type: 'select',
      nullable: true,
      emptyLabel: 'None (top level)',
      optionsFrom: { endpoint: '/admin/ecommerce/categories', labelKey: 'name', params: { parent: '' } },
      help: 'Choose a parent to make this a subcategory.',
    },
    { name: 'imageUrl', label: 'Image URL', type: 'image', full: true },
    { name: 'active', label: 'Active', type: 'checkbox', checkboxLabel: 'Visible in the app', defaultValue: true },
  ],
}

export default function Categories() {
  return (
    <PageShell title="Categories" subtitle="Gemstones, Rudraksha, Yantras, Pooja Samagri and their subcategories">
      <ResourcePage config={config} />
    </PageShell>
  )
}

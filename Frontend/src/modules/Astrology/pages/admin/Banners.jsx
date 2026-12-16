import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'

export const bannersConfig = {
  title: 'Banners & promotional sections',
  itemName: 'banner',
  endpoint: '/admin/astrology/banners',
  searchPlaceholder: 'Search banners',
  addLabel: 'Add banner',
  filters: [{ key: 'placement', label: 'placements', options: ['home', 'astrology', 'ecommerce'] }],
  columns: [
    {
      key: 'title',
      label: 'Banner',
      render: (r) => (
        <div className="flex items-center gap-3">
          {r.imageUrl ? <img src={r.imageUrl} alt="" className="h-10 w-20 rounded-md object-cover" /> : <div className="h-10 w-20 rounded-md bg-gradient-to-r from-indigo-500 to-amber-400" />}
          <span className="font-medium text-slate-900">{r.title}</span>
        </div>
      ),
      text: (r) => r.title,
    },
    { key: 'placement', label: 'Placement', type: 'badge' },
    { key: 'sortOrder', label: 'Order' },
    { key: 'active', label: 'Live', type: 'toggle' },
  ],
  fields: [
    { name: 'title', label: 'Title', required: true, full: true },
    { name: 'subtitle', label: 'Subtitle', full: true },
    { name: 'cta', label: 'Button text', placeholder: 'Shop now' },
    { name: 'imageUrl', label: 'Image URL', type: 'image', full: true },
    { name: 'link', label: 'Link / deep link', full: true },
    { name: 'placement', label: 'Placement', type: 'select', options: ['home', 'astrology', 'ecommerce'], required: true, defaultValue: 'home' },
    { name: 'sortOrder', label: 'Sort order', type: 'number', defaultValue: 0 },
    { name: 'active', label: 'Active', type: 'checkbox', checkboxLabel: 'Show in app', defaultValue: true },
  ],
}

export default function Banners() {
  return (
    <PageShell title="Banners" subtitle="Home screen banners, promotional sections and offers">
      <ResourcePage config={bannersConfig} />
    </PageShell>
  )
}

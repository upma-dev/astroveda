import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'

const config = {
  title: 'AI astrologers',
  itemName: 'AI astrologer',
  endpoint: '/admin/astrology/ai-guides',
  searchPlaceholder: 'Search by name or topic',
  addLabel: 'Add AI astrologer',
  columns: [
    { key: 'name', label: 'Name', type: 'avatar', sub: (r) => r.topic },
    { key: 'style', label: 'How it talks', render: (r) => <span className="line-clamp-2 max-w-md">{r.style || '—'}</span>, text: (r) => r.style },
    { key: 'sortOrder', label: 'Order' },
    { key: 'active', label: 'Active', type: 'toggle' },
  ],
  fields: [
    { name: 'name', label: 'Name', required: true, placeholder: 'Arya AI' },
    { name: 'topic', label: 'Expert in (shown under the name)', placeholder: 'Career & money' },
    { name: 'categories', label: 'Helps with (comma separated)', placeholder: 'Love, Relationship, Health, Career, Money, Remedies', full: true },
    { name: 'imageUrl', label: 'Picture', type: 'image', full: true },
    { name: 'style', label: 'How it should answer (instructions for the AI)', type: 'textarea', rows: 4, full: true },
    { name: 'sortOrder', label: 'Display order', type: 'number', defaultValue: 0 },
    { name: 'active', label: 'Active', type: 'checkbox', checkboxLabel: 'Shown to users', defaultValue: true },
  ],
}

export default function AiAstrologers() {
  return (
    <PageShell title="AI Astrologers" subtitle="Keep the word AI in the name, so users know they are not talking to a person">
      <ResourcePage config={config} />
    </PageShell>
  )
}

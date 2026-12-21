import { Star } from 'lucide-react'
import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'
import { formatDateTime } from '@/shared/utils/format'

const stars = (n) => (
  <span className="inline-flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={i <= n ? 'h-3.5 w-3.5 fill-amber-400 text-amber-400' : 'h-3.5 w-3.5 text-slate-300'} />)}
  </span>
)

const config = {
  title: 'App ratings',
  endpoint: '/admin/astrology/app-ratings',
  searchPlaceholder: 'Search in comments',
  filters: [{ key: 'rating', label: 'ratings', options: ['5', '4', '3', '2', '1'] }],
  columns: [
    { key: 'customer.name', label: 'User', type: 'avatar', sub: (r) => r.customer?.phone },
    { key: 'rating', label: 'Rating', render: (r) => stars(r.rating), text: (r) => r.rating },
    { key: 'comment', label: 'Comment', render: (r) => <span className="line-clamp-2 max-w-xs">{r.comment || '—'}</span>, text: (r) => r.comment },
    { key: 'tags', label: 'Liked', render: (r) => (r.tags?.length ? r.tags.join(', ') : '—'), text: (r) => (r.tags || []).join(', ') },
    { key: 'updatedAt', label: 'Rated on', render: (r) => formatDateTime(r.updatedAt), text: (r) => formatDateTime(r.updatedAt) },
  ],
}

export default function AppRatings() {
  return (
    <PageShell title="App ratings" subtitle="What users say about the app, asked after they make a Kundli">
      <ResourcePage config={config} />
    </PageShell>
  )
}

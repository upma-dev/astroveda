import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'
import HoroscopeNotify from './HoroscopeNotify'

const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces']

const config = {
  title: 'Horoscope content',
  itemName: 'horoscope',
  endpoint: '/admin/astrology/horoscopes',
  searchPlaceholder: 'Search by sign or text',
  addLabel: 'Add horoscope',
  filters: [
    { key: 'period', label: 'periods', options: ['daily', 'weekly', 'monthly'] },
    { key: 'sign', label: 'signs', options: SIGNS },
  ],
  columns: [
    { key: 'sign', label: 'Sign' },
    { key: 'period', label: 'Period', type: 'badge' },
    { key: 'publishDate', label: 'Date' },
    { key: 'content', label: 'Content', render: (r) => <span className="line-clamp-2 max-w-md">{r.content}</span>, text: (r) => r.content },
  ],
  fields: [
    { name: 'sign', label: 'Zodiac sign', type: 'select', options: SIGNS.map((s) => ({ value: s, label: s })), required: true },
    { name: 'period', label: 'Period', type: 'select', options: ['daily', 'weekly', 'monthly'], required: true, defaultValue: 'daily' },
    { name: 'publishDate', label: 'Publish date', type: 'date' },
    { name: 'content', label: 'Content', type: 'textarea', rows: 5, required: true, full: true },
  ],
}

export default function Horoscope() {
  return (
    <PageShell title="Horoscope Content" subtitle="The AI writes a new one for every sign each day, and the old one is removed. Weekly and monthly come from planet positions.">
      <HoroscopeNotify />
      <ResourcePage config={config} />
    </PageShell>
  )
}

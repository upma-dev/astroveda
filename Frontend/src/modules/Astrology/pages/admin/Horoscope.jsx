import { useState } from 'react'
import { PageShell } from '@/shared/components/ui'
import { cn } from '@/shared/utils/cn'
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

const TOPICS = [['rashifal', 'Rashifal'], ['love', 'Love'], ['career', 'Career'], ['education', 'Education'], ['finance', 'Finance'], ['lalkitab', 'Lal Kitab']].map(([value, label]) => ({ value, label }))
const CEREMONIES = [['vivah', 'Vivah'], ['mundan', 'Mundan'], ['grihapravesh', 'Griha Pravesh'], ['namkaran', 'Namkaran'], ['annaprashan', 'Annaprashan'], ['karnavedh', 'Karnavedh'], ['vidyarambh', 'Vidyarambh']].map(([value, label]) => ({ value, label }))
const CHANGES = [{ value: 'add', label: 'Add this date' }, { value: 'remove', label: 'Remove this date' }]
const labelOf = (list, v) => list.find((o) => o.value === v)?.label || v
const thisYear = new Date().getFullYear()

const yearlyConfig = {
  title: 'Yearly rashifal',
  itemName: 'yearly rashifal',
  endpoint: '/admin/astrology/yearly-rashifal',
  searchPlaceholder: 'Search by sign or text',
  addLabel: 'Write rashifal',
  filters: [{ key: 'topic', label: 'topics', options: TOPICS }, { key: 'sign', label: 'signs', options: SIGNS }],
  columns: [
    { key: 'sign', label: 'Sign' },
    { key: 'topic', label: 'Topic', render: (r) => labelOf(TOPICS, r.topic) },
    { key: 'year', label: 'Year' },
    { key: 'content', label: 'Content', render: (r) => <span className="line-clamp-2 max-w-md">{r.content}</span>, text: (r) => r.content },
  ],
  fields: [
    { name: 'topic', label: 'Topic', type: 'select', options: TOPICS, required: true, defaultValue: 'rashifal' },
    { name: 'sign', label: 'Zodiac sign', type: 'select', options: SIGNS.map((s) => ({ value: s, label: s })), required: true },
    { name: 'year', label: 'Year', type: 'number', required: true, defaultValue: thisYear + 1 },
    { name: 'content', label: 'Content', type: 'textarea', rows: 8, required: true, full: true },
  ],
}

const muhuratConfig = {
  title: 'Muhurat changes',
  itemName: 'muhurat date',
  endpoint: '/admin/astrology/muhurat-dates',
  searchPlaceholder: 'Search by date (YYYY-MM-DD) or note',
  addLabel: 'Add or remove a date',
  filters: [{ key: 'ceremony', label: 'ceremonies', options: CEREMONIES }, { key: 'action', label: 'changes', options: CHANGES }],
  columns: [
    { key: 'date', label: 'Date' },
    { key: 'ceremony', label: 'Ceremony', render: (r) => labelOf(CEREMONIES, r.ceremony) },
    { key: 'action', label: 'Change', render: (r) => labelOf(CHANGES, r.action) },
    { key: 'note', label: 'Note' },
  ],
  fields: [
    { name: 'ceremony', label: 'Ceremony', type: 'select', options: CEREMONIES, required: true },
    { name: 'action', label: 'Change', type: 'select', options: CHANGES, required: true, defaultValue: 'add' },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'note', label: 'Note shown with the date', type: 'text', full: true },
  ],
}

const TABS = [['daily', 'Daily / Weekly / Monthly'], ['yearly', 'Yearly rashifal'], ['muhurat', 'Muhurat dates']]
const NOTES = {
  daily: 'The AI writes a new one for every sign each day, and the old one is removed. Weekly and monthly come from planet positions.',
  yearly: 'What you write here replaces the ready summary on that sign’s yearly page. Planet and month details stay as calculated.',
  muhurat: 'Muhurat dates are calculated automatically. Add a missing date here, or remove one you do not agree with.',
}

export default function Horoscope() {
  const [tab, setTab] = useState('daily')
  return (
    <PageShell title="Horoscope Content" subtitle={NOTES[tab]}>
      <div className="mb-4 flex w-fit max-w-full flex-wrap gap-1 rounded-xl bg-slate-200/70 p-1">
        {TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={cn('rounded-lg px-3.5 py-1.5 text-[13px] font-medium', tab === k ? 'bg-white text-indigo-900 shadow-sm' : 'text-slate-600')}>{l}</button>)}
      </div>
      {tab === 'daily' && <HoroscopeNotify />}
      <ResourcePage key={tab} config={tab === 'daily' ? config : tab === 'yearly' ? yearlyConfig : muhuratConfig} />
    </PageShell>
  )
}

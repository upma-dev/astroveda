import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { Section } from '@user/components/common'
import TopicName from '@user/components/TopicName'
import { currentLanguage } from '@/i18n/translate'
import { t as inHindi } from '@/i18n/astroTerms'
import useApi from '@/shared/hooks/useApi'
import { TOPICS, GROUPS, defaultYear, withConfig, alphabetical } from '@user/components/yearlyTopics'

const FIRST = 12

// the filter names in Hindi; "All" and "More" are ordinary words elsewhere, so they are kept here and not in astroTerms
const GROUP_HI = { All: 'सभी', Reports: 'रिपोर्ट', More: 'और' }

/** Home section with every yearly page, narrowed by the chips or the search box. */
export default function YearlyHub() {
  const [group, setGroup] = useState('All')
  const [q, setQ] = useState('')
  const [all, setAll] = useState(false)
  const year = defaultYear()
  const { data: cfg } = useApi('/user/topic-config')
  const topics = alphabetical(withConfig(TOPICS, cfg || {}))
  const word = q.trim().toLowerCase()
  const found = topics.filter((t) => (word ? `${t.label} ${t.group} ${inHindi(t.label)} ${inHindi(t.group)}`.toLowerCase().includes(word) : group === 'All' || t.group === group))
  const short = group === 'All' && !word && !all

  return (
    <Section title={`Panchang, Reports & Astrology ${year}`}>
      <label className="relative block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search panchang, reports, muhurat…" aria-label="Search panchang, reports and yearly pages" className="w-full rounded-full border border-amber-200 bg-white py-2 pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none" />
      </label>
      <div className="no-scrollbar -mx-4 mt-1 flex gap-2 overflow-x-auto px-4 py-1">
        {GROUPS.map((g) => (
          <button key={g} aria-pressed={group === g && !word} onClick={() => { setGroup(g); setQ('') }} className={cn('shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold ring-1', group === g && !word ? 'bg-amber-400 text-indigo-950 ring-amber-400' : 'bg-white text-slate-600 ring-amber-200')}>{currentLanguage() === 'hi' && GROUP_HI[g] ? <span translate="no">{GROUP_HI[g]}</span> : <TopicName name={g} />}</button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {(short ? found.slice(0, FIRST) : found).map(({ key, label, icon: Icon, to, imageUrl }) => (
          <Link key={key} to={to || `/user/astrology/yearly/${key}`} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white px-0.5 pb-2 pt-3 shadow-[0_6px_18px_-12px_rgba(120,80,20,.5)] ring-1 ring-amber-200/80">
            {imageUrl
              ? <img src={imageUrl} alt="" loading="lazy" className="h-11 w-11 rounded-xl object-cover shadow-sm ring-1 ring-amber-200" />
              : <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-100 to-amber-200 text-amber-700"><Icon className="h-5 w-5" /></span>}
            <span className="text-center text-[10px] font-semibold leading-tight text-indigo-950"><TopicName name={label} /></span>
          </Link>
        ))}
      </div>
      {!found.length && <p className="py-3 text-center text-[13px] text-slate-500">Nothing found.</p>}
      {group === 'All' && !word && (
        <button onClick={() => setAll((v) => !v)} className="mt-2 w-full rounded-xl py-2 text-[12px] font-semibold text-indigo-900 ring-1 ring-amber-300">{all ? 'Show less' : `Show all ${topics.length}`}</button>
      )}
    </Section>
  )
}

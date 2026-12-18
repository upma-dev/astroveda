import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle, MoonStar, Sparkles } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import { cn } from '@/shared/utils/cn'
import { PageHead } from '@user/components/KundliBits'
import { Spinner, ErrorNote, Empty } from '@user/components/common'

const FILTERS = ['All', 'Love', 'Relationship', 'Health', 'Career', 'Money', 'Remedies']

/** Every AI astrologer, filtered by what the person wants to ask about. */
export default function AiAstrologers() {
  const { data, loading, error, reload } = useApi('/user/ai-consult/status')
  const [filter, setFilter] = useState('All')
  const list = (data?.guides || []).filter((g) => filter === 'All' || g.categories?.includes(filter))

  return (
    <div className="pb-6">
      <PageHead title="AI Astrologers" subtitle="Choose by what is on your mind" />
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3">
        {FILTERS.map((f) => <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={cn('shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold', filter === f ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow' : 'bg-white text-slate-600 ring-1 ring-amber-200')}>{f}</button>)}
      </div>
      <div className="space-y-3 px-4">
        {loading && !data && <Spinner />}
        {error && <ErrorNote message={error} onRetry={reload} />}
        {data && list.length === 0 && <Empty>No AI astrologer for this yet. Try "All".</Empty>}
        {list.map((g) => (
          <Link key={g.id} to={`/user/astrology/ai?guide=${g.id}`} className="flex items-center gap-3 overflow-hidden rounded-3xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-orange-500 p-3.5 text-white shadow-lg">
            {g.imageUrl
              ? <img src={g.imageUrl} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover ring-4 ring-white/40" />
              : <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white/20"><MoonStar className="h-7 w-7" /></span>}
            <span className="min-w-0 flex-1">
              <b className="flex items-center gap-1 text-[15px]">{g.name}<Sparkles className="h-3.5 w-3.5 text-amber-200" /></b>
              <span className="block text-xs text-white/85">{g.topic}</span>
              <span className="mt-1.5 flex flex-wrap gap-1">{(g.categories || []).map((c) => <span key={c} className="rounded-full bg-white/20 px-2 py-px text-[10px] font-semibold">{c}</span>)}</span>
            </span>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#ffffff] text-fuchsia-700"><MessageCircle className="h-5 w-5" /></span>
          </Link>
        ))}
      </div>
    </div>
  )
}

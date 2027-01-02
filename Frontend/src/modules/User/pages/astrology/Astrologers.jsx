import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Search, SlidersHorizontal } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import usePresence from '@/shared/hooks/usePresence'
import { inputClass } from '@/shared/components/ui'
import { cn } from '@/shared/utils/cn'
import ConcernChips from '@user/components/ConcernChips'
import { VipNotice } from '@user/components/ServiceParts'
import { AstrologerCard, Spinner, ErrorNote, Empty, StaggerList, Item } from '@user/components/common'

const SORTS = [['', 'Recommended'], ['rating', 'Top rated'], ['experience', 'Experienced'], ['price_low', 'Price ↑'], ['price_high', 'Price ↓']]

export default function Astrologers() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [page, setPage] = useState(1)
  const [showFilters, setShowFilters] = useState(false)
  const category = params.get('category') || ''
  const service = params.get('service') || ''
  const topic = params.get('topic') || ''
  const language = params.get('language') || ''
  const sort = params.get('sort') || ''
  const online = params.get('online') === '1'

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(search.trim()); setPage(1) }, 350)
    return () => clearTimeout(t)
  }, [search])

  const meta = useApi('/user/meta')
  const { data, loading, error, reload, setData } = useApi('/user/astrologers', { search: debounced, category, service, topic, language, sort, page, online: online ? '1' : undefined })
  usePresence((id, isOnline) => setData((d) => (d ? { ...d, items: d.items.map((a) => (a._id === id ? { ...a, isOnline } : a)) } : d)), (id, busy) => setData((d) => (d ? { ...d, items: d.items.map((a) => (a._id === id ? { ...a, busy } : a)) } : d)))
  const set = (k, v) => { const n = new URLSearchParams(params); if (k === 'category') { n.delete('service'); n.delete('topic') } if (k === 'topic') { n.delete('service'); n.delete('category') } v ? n.set(k, v) : n.delete(k); setParams(n, { replace: true }); setPage(1) }
  const chip = (on) => cn('shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors', on ? 'bg-indigo-700 text-white shadow' : 'bg-white text-slate-600 ring-1 ring-slate-200')

  return (
    <div className="p-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className={`${inputClass} rounded-full pl-10`} placeholder="Search name, category or language" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => setShowFilters((s) => !s)} aria-label="Filters" className={cn('rounded-full p-3', showFilters || language ? 'bg-indigo-700 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200')}><SlidersHorizontal className="h-5 w-5" /></motion.button>
      </div>

      <ConcernChips
        value={topic ? topic : category ? `c:${category}` : service ? 'svc' : ''}
        onChange={(k) => (k.startsWith('c:') ? set('category', k.slice(2)) : set('topic', k))}
        lead={<button className={cn('flex shrink-0 items-center gap-1.5 rounded-2xl border-2 px-3.5 py-1.5 text-[14px] font-semibold', online ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-emerald-300 bg-white text-slate-700')} onClick={() => set('online', online ? '' : '1')}><span className={cn('inline-block h-2 w-2 rounded-full', online ? 'bg-white' : 'bg-emerald-500')} />Online now</button>}
        items={[
          { key: '', label: 'All' },
          // the chips and categories the admin made (Admin > Astrology > Consult Chips and Categories)
          ...(meta.data?.concerns || []),
          ...(meta.data?.categories || []).filter((c) => !(meta.data?.concerns || []).some((x) => x.label.toLowerCase() === c.name.toLowerCase())).map((c) => ({ key: `c:${c.name}`, label: c.name, emoji: c.access === 'subscribers' ? '👑' : '' })),
        ]}
      />

      {service && !data?.locked && <p className="mt-3 text-sm text-slate-600">Astrologers for <b className="text-indigo-800">{service}</b></p>}

      {showFilters && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Sort by</p>
          <div className="flex flex-wrap gap-2">{SORTS.map(([k, l]) => <button key={k} className={chip(sort === k)} onClick={() => set('sort', k)}>{l}</button>)}</div>
          <p className="mb-2 mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Language</p>
          <div className="flex flex-wrap gap-2">
            <button className={chip(!language)} onClick={() => set('language', '')}>Any</button>
            {meta.data?.languages.map((l) => <button key={l} className={chip(language === l)} onClick={() => set('language', l)}>{l}</button>)}
          </div>
        </motion.div>
      )}

      <div className="mt-4">
        {loading && <Spinner />}
        {error && <ErrorNote message={error} onRetry={reload} />}
        {!loading && !error && data.locked && <div className="rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-amber-200"><VipNotice name={service || category} /></div>}
        {!loading && !error && !data.locked && data.items.length === 0 && <Empty>No astrologers match your search.</Empty>}
        {!loading && data && (
          <StaggerList key={`${service}-${topic}-${category}-${language}-${sort}-${debounced}-${page}`} className="space-y-3">
            {data.items.map((a) => <Item key={a._id}><AstrologerCard a={a} service={service} /></Item>)}
          </StaggerList>
        )}
      </div>

      {data?.pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 disabled:opacity-40">Prev</button>
          <span className="text-slate-500">{page} / {data.pages}</span>
          <button disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  )
}

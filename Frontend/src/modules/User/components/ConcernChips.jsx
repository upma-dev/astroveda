import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/shared/utils/cn'

/**
 * AstroSage-style rounded chips with an emoji, in one row you can swipe, with round arrows on a wide screen.
 * `items` is [{ key, emoji, label }]; `value` is the chosen key; `lead` is shown before them (for example "Online now").
 */
export default function ConcernChips({ items, value, onChange, lead }) {
  const row = useRef(null)
  const [edge, setEdge] = useState({ left: false, right: false })
  const measure = () => { const el = row.current; if (el) setEdge({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 }) }
  useEffect(() => { measure(); window.addEventListener('resize', measure); return () => window.removeEventListener('resize', measure) }, [items.length])
  const go = (d) => row.current?.scrollBy({ left: d * row.current.clientWidth * 0.7, behavior: 'smooth' })
  const arrow = 'absolute top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-slate-700/80 text-white shadow backdrop-blur sm:flex'

  return (
    <div className="relative -mx-4 mt-3">
      {edge.left && <button onClick={() => go(-1)} aria-label="Scroll left" className={cn(arrow, 'left-2')}><ChevronLeft className="h-4 w-4" /></button>}
      <div ref={row} onScroll={measure} className="no-scrollbar flex gap-2.5 overflow-x-auto scroll-smooth px-4 pb-1.5 pt-0.5">
        {lead}
        {items.map(({ key, emoji, label }) => (
          <button key={key || 'all'} aria-pressed={value === key} onClick={() => onChange(key)} className={cn('flex shrink-0 items-center gap-1.5 rounded-2xl border-2 px-3.5 py-1.5 text-[14px] font-semibold transition-colors', value === key ? 'border-amber-500 bg-amber-100 text-indigo-950' : 'border-amber-300/80 bg-white text-slate-700 hover:border-amber-400')}>
            {emoji && <span className="text-[16px] leading-none">{emoji}</span>}{label}
          </button>
        ))}
      </div>
      {edge.right && <button onClick={() => go(1)} aria-label="Scroll right" className={cn(arrow, 'right-2')}><ChevronRight className="h-4 w-4" /></button>}
    </div>
  )
}

import { cn } from '@/shared/utils/cn'

/** The astrologer's services, one row each: tick a service, then type your own price for it (optional). */
export default function ServicePicker({ options, selected, prices, onChange }) {
  const priceOf = (name) => prices.find((p) => p.name === name)?.price ?? ''
  const without = (name) => prices.filter((p) => p.name !== name)
  const toggle = (name) => (selected.includes(name)
    ? onChange(selected.filter((s) => s !== name), without(name))
    : onChange([...selected, name], prices))
  const setPrice = (name, price) => onChange(selected, [...without(name), { name, price }])

  return (
    <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
      {options.map((name) => {
        const on = selected.includes(name)
        return (
          <div key={name} className={cn('flex min-h-12 items-center gap-3 px-3 py-2', on && 'bg-indigo-50/60')}>
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
              <input type="checkbox" className="h-4 w-4 shrink-0" checked={on} onChange={() => toggle(name)} />{name}
            </label>
            {on && (
              <span className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 focus-within:border-indigo-500">
                <span className="text-sm text-slate-500">₹</span>
                <input type="number" min={0} inputMode="numeric" aria-label={`Price for ${name}`} placeholder="Price" className="w-20 bg-transparent py-1.5 text-sm outline-none" value={priceOf(name)} onChange={(e) => setPrice(name, e.target.value)} />
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}

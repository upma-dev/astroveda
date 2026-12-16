import { formatINR } from '@/shared/utils/format'

/** The same rule the shop uses: a discount shows only when the MRP is higher than the selling price. */
export const percentOff = (price, mrp) => (Number(mrp) > Number(price) && Number(price) > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0)

/** Live preview under the price boxes: what the customer will see and how much they save. */
export default function PriceCalculator({ price, mrp }) {
  const p = Number(price) || 0
  const m = Number(mrp) || 0
  if (!(p > 0)) return <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-sm text-slate-500">🧮 Enter the selling price and MRP to see the discount the customer will get.</p>
  const off = percentOff(p, m)
  return (
    <div className="rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-950">
      <p className="mb-1 text-xs font-bold uppercase tracking-wide text-indigo-700">🧮 What the customer sees</p>
      <p className="flex flex-wrap items-center gap-2">
        <b className="text-xl">{formatINR(p)}</b>
        {off > 0 && <><span className="text-slate-400 line-through">{formatINR(m)}</span><span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-bold text-white">{off}% OFF</span></>}
      </p>
      <p className="mt-1 text-xs">
        {off > 0 ? <>Customer saves <b>{formatINR(m - p)}</b>. Calculation: ({formatINR(m)} − {formatINR(p)}) ÷ {formatINR(m)} × 100 = {off}%</>
          : m > 0 && m < p ? <span className="font-semibold text-rose-600">MRP is lower than the selling price. MRP should be the printed maximum price.</span>
            : <>No discount will show. Enter an MRP higher than the selling price to show one.</>}
      </p>
    </div>
  )
}

import { BadgeCheck } from 'lucide-react'

/** "Verified Astrologer" + the astrologer's name, shown on products an astrologer listed. Nothing is shown for store / vendor products. */
export default function AstrologerSeller({ p, compact = false }) {
  if (p?.sellerType !== 'astrologer') return null
  return (
    <p className={compact ? 'flex items-center gap-1 text-[11px] font-semibold text-emerald-700' : 'inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200'}>
      <BadgeCheck className={compact ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'} />
      <span className="truncate">{compact ? p.vendorName : `Verified Astrologer · ${p.vendorName}`}</span>
    </p>
  )
}

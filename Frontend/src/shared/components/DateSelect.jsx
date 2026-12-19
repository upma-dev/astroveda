import { useEffect, useState } from 'react'
import { cn } from '@/shared/utils/cn'
import { inputClass } from './ui'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const THIS_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: THIS_YEAR - 1899 }, (_, i) => String(THIS_YEAR - i))
const pad = (n) => String(n).padStart(2, '0')

const parse = (v) => {
  const m = /^((?:19|20)\d{2})-(\d{2})-(\d{2})$/.exec(v || '')
  return m ? { y: m[1], m: String(Number(m[2])), d: String(Number(m[3])) } : { y: '', m: '', d: '' }
}

/**
 * Date of birth as Day / Month / Year lists. A typed date box hands over nothing (or a year like 0001) when the year
 * is left half typed, without saying so. The value is "YYYY-MM-DD", or '' until all three are chosen.
 */
export default function DateSelect({ value, onChange, 'aria-label': ariaLabel = 'Date of birth' }) {
  const [t, setT] = useState(() => parse(value))
  useEffect(() => { if (value) setT(parse(value)) }, [value])

  const update = (patch) => {
    const n = { ...t, ...patch }
    // 31 February and the like become the last day of that month
    if (n.d && n.m) n.d = String(Math.min(Number(n.d), new Date(Number(n.y || 2000), Number(n.m), 0).getDate()))
    setT(n)
    onChange(n.y && n.m && n.d ? `${n.y}-${pad(n.m)}-${pad(n.d)}` : '')
  }
  const sel = cn(inputClass, 'min-w-0 px-2 py-2.5 text-center text-[13px] [text-align-last:center]')
  const partly = (t.d || t.m || t.y) && !(t.d && t.m && t.y)

  return (
    <div role="group" aria-label={ariaLabel}>
      <div className="grid grid-cols-3 gap-1.5">
        <select aria-label="Day" className={sel} value={t.d} onChange={(e) => update({ d: e.target.value })}><option value="">Day</option>{Array.from({ length: 31 }, (_, i) => String(i + 1)).map((d) => <option key={d} value={d}>{d}</option>)}</select>
        <select aria-label="Month" className={sel} value={t.m} onChange={(e) => update({ m: e.target.value })}><option value="">Month</option>{MONTHS.map((name, i) => <option key={name} value={String(i + 1)}>{name}</option>)}</select>
        <select aria-label="Year" className={sel} value={t.y} onChange={(e) => update({ y: e.target.value })}><option value="">Year</option>{YEARS.map((y) => <option key={y} value={y}>{y}</option>)}</select>
      </div>
      {partly && <p className="mt-1 text-xs font-medium text-rose-600">Choose the day, month and year</p>}
    </div>
  )
}

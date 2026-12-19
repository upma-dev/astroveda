import { useEffect, useState } from 'react'
import { cn } from '@/shared/utils/cn'
import { inputClass } from './ui'

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1))
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'))

const parse = (v) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(v || '')
  if (!m) return { h: '', m: '', p: '' }
  const H = Number(m[1])
  return { h: String(H % 12 === 0 ? 12 : H % 12), m: m[2], p: H >= 12 ? 'PM' : 'AM' }
}

/**
 * Time of day with an explicit AM / PM. The value stays a 24-hour "HH:mm" string (what the API stores),
 * and is only reported once hour, minute and AM/PM are all chosen.
 * It is used for birth times, which many people don't know, so it has an "I don't know" tick (value '').
 */
export default function TimePicker12({ value, onChange, className, 'aria-label': ariaLabel = 'Time', onUnknown }) {
  const [t, setT] = useState(() => parse(value))
  const [unknown, setUnknown] = useState(false)
  useEffect(() => { setT((cur) => (value === undefined || value === null || value === '' ? (cur.h && cur.m && cur.p ? cur : parse('')) : parse(value))) }, [value])

  const update = (patch) => {
    const n = { ...t, ...patch }
    setT(n)
    if (n.h && n.m && n.p) onChange(`${String(((Number(n.h) % 12) + (n.p === 'PM' ? 12 : 0))).padStart(2, '0')}:${n.m}`)
    else if (!n.h && !n.m && !n.p) onChange('')
  }
  const toggleUnknown = (on) => {
    setUnknown(on)
    if (on) { setT(parse('')); onChange('') }
    onUnknown?.(on)
  }
  // each box gets an equal third of the row and room for its arrow, so the chosen value is never cut off
  const sel = cn(inputClass, 'min-w-0 px-2 py-2.5 text-center text-[13px] [text-align-last:center] disabled:bg-slate-50 disabled:text-slate-400')

  return (
    <div className={className} role="group" aria-label={ariaLabel}>
      <div className="grid grid-cols-3 gap-1.5">
        <select disabled={unknown} aria-label="Hour" className={sel} value={t.h} onChange={(e) => update({ h: e.target.value })}><option value="">Hr</option>{HOURS.map((h) => <option key={h}>{h}</option>)}</select>
        <select disabled={unknown} aria-label="Minute" className={sel} value={t.m} onChange={(e) => update({ m: e.target.value })}><option value="">Min</option>{MINUTES.map((m) => <option key={m}>{m}</option>)}</select>
        <select disabled={unknown} aria-label="AM or PM" className={sel} value={t.p} onChange={(e) => update({ p: e.target.value })}><option value="">--</option><option>AM</option><option>PM</option></select>
      </div>
      <label className="mt-2 flex cursor-pointer items-center gap-2 text-[12px] font-medium text-slate-600">
        <input type="checkbox" checked={unknown} onChange={(e) => toggleUnknown(e.target.checked)} className="h-4 w-4 rounded accent-amber-500" />I don't know the time of birth
      </label>
    </div>
  )
}

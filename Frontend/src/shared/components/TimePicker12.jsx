import { useEffect, useState } from 'react'
import useDraft from '@/shared/hooks/useDraft'
import { cn } from '@/shared/utils/cn'
import { DigitBox, DigitRow } from './DigitBox'

const EMPTY = { h: '', m: '', p: '' }
const pad = (s) => (s ? s.padStart(2, '0') : '')

const parse = (v) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(v || '')
  if (!m) return EMPTY
  const H = Number(m[1])
  return { h: pad(String(H % 12 || 12)), m: m[2], p: H >= 12 ? 'PM' : 'AM' }
}

const problem = (t) => {
  if (!t.h && !t.m && !t.p) return ''
  if (t.h && !(t.h >= 1 && t.h <= 12)) return 'The hour must be from 1 to 12'
  if (t.m && t.m > 59) return 'The minutes must be from 0 to 59'
  if (!t.h || !t.m) return 'Enter the hour and minutes'
  return t.p ? '' : 'Choose AM or PM'
}

/**
 * Hour and minutes typed on the number keypad, and an explicit AM / PM. The value stays a 24-hour "HH:mm" string
 * (what the API stores), or '' until all three are given.
 */
export function TimeBoxes({ value, onChange, disabled, className, 'aria-label': label = 'Time of birth' }) {
  const [t, setT, report] = useDraft(value, parse, onChange)
  useEffect(() => { if (disabled) setT(EMPTY) }, [disabled]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (v) => {
    const n = { ...t, [k]: v }
    setT(n)
    report(n.h && !problem(n) ? `${pad(String((Number(n.h) % 12) + (n.p === 'PM' ? 12 : 0)))}:${pad(n.m)}` : '')
  }
  const tidy = (k) => () => setT((cur) => ({ ...cur, [k]: pad(cur[k]) }))
  const error = problem(t)

  return (
    <DigitRow label={label} error={error} done={t.h.length === 2 && t.m.length === 2}>
      <DigitBox aria-label="Hour" placeholder="HH" max={12} disabled={disabled} error={error} className={className} value={t.h} onChange={set('h')} onBlur={tidy('h')} />
      <DigitBox aria-label="Minutes" placeholder="MM" max={59} disabled={disabled} className={className} value={t.m} onChange={set('m')} onBlur={tidy('m')} />
      <div className="grid grid-cols-2 gap-1">
        {['AM', 'PM'].map((p) => (
          <button key={p} type="button" translate="no" disabled={disabled} aria-pressed={t.p === p} onClick={() => set('p')(p)} className={cn('rounded-lg text-[13px] font-semibold ring-1 ring-inset disabled:opacity-50', t.p === p ? 'bg-amber-400 text-[#1e1b4b] ring-amber-400' : 'bg-white text-slate-600 ring-slate-300')}>{p}</button>
        ))}
      </div>
    </DigitRow>
  )
}

/** Time of birth. Many people don't know theirs, so it has an "I don't know" tick (value ''). */
export default function TimePicker12({ value, onChange, 'aria-label': label, onUnknown }) {
  const [unknown, setUnknown] = useState(false)
  const toggle = (on) => {
    setUnknown(on)
    if (on) onChange('')
    onUnknown?.(on)
  }
  return (
    <div>
      <TimeBoxes value={value} onChange={onChange} disabled={unknown} aria-label={label} />
      <label className="mt-2 flex cursor-pointer items-center gap-2 text-[12px] font-medium text-slate-600">
        <input type="checkbox" checked={unknown} onChange={(e) => toggle(e.target.checked)} className="h-4 w-4 rounded accent-amber-500" />I don't know the time of birth
      </label>
    </div>
  )
}

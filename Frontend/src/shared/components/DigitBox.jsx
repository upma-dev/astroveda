import { useEffect, useRef, useState } from 'react'
import { cn } from '@/shared/utils/cn'
import { inputClass } from './ui'

const boxes = (el) => [...el.closest('[data-digits]').querySelectorAll('input')]

/**
 * One number of a date or a time. It opens the number keypad and moves to the next box by itself once it is full.
 * `max` is the largest number it takes: after a 4 no second digit of a day can follow, so that is full too.
 * `error` also stops the form it is in from being sent.
 */
export function DigitBox({ value, onChange, max, error = '', className, ...rest }) {
  const ref = useRef(null)
  const size = String(max).length
  useEffect(() => { ref.current.setCustomValidity(error) }, [error])

  const type = (e) => {
    const v = e.target.value.replace(/\D/g, '').slice(0, size)
    onChange(v)
    const full = v.length === size || (size === 2 && Number(v) * 10 > max)
    // typing over an old number moves on too, rubbing out a digit does not
    if (full && !e.nativeEvent.inputType?.startsWith('delete')) { const all = boxes(e.target); all[all.indexOf(e.target) + 1]?.focus() }
  }
  const back = (e) => {
    if (e.key !== 'Backspace' || value) return
    const all = boxes(e.target)
    const before = all[all.indexOf(e.target) - 1]
    if (before) { e.preventDefault(); before.focus() }
  }
  return (
    <input
      ref={ref} type="text" inputMode="numeric" autoComplete="off" translate="no" maxLength={size} value={value} onChange={type} onKeyDown={back} onFocus={(e) => e.target.select()}
      // 16px: iPhones zoom the page in on anything smaller
      className={cn(inputClass, 'min-w-0 px-1 text-center disabled:bg-slate-50', className, 'text-[16px]')} {...rest}
    />
  )
}

/** The row of boxes. The error waits until the person has left the row, or until every box is full (`done`). */
export function DigitRow({ label, error, done, hint, children }) {
  const [inside, setInside] = useState(false)
  const shown = error && (done || !inside)
  return (
    <div role="group" aria-label={label} data-digits onFocus={() => setInside(true)} onBlur={(e) => setInside(e.currentTarget.contains(e.relatedTarget))}>
      <div className="grid grid-cols-3 gap-1.5">{children}</div>
      {/* the key gives new words a new element, as Google Translate takes over the old one */}
      {shown ? <p key={error} role="alert" className="mt-1 text-xs font-medium text-rose-600">{error}</p> : hint && !error && <p key={hint} className="mt-1 text-xs font-medium text-emerald-700">{hint}</p>}
    </div>
  )
}

/** For screens without a <form>: shows the problem and returns false when a date or a time is only half filled or wrong. */
export const digitsOk = () => {
  const bad = document.querySelector('[data-digits] input:invalid')
  bad?.focus()
  return !bad
}

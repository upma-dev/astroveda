import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronLeft } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { Button } from './ui'
import { digitsOk } from './DigitBox'

/**
 * Registration questions split into sections. The header shows every section (done / current / next),
 * each section opens in turn. `steps` = [{ key, title, hint, optional, valid(), render() }].
 * Calls onDone() after the last section; onSkip() lets the person finish later from Profile.
 */
export default function Wizard({ steps, onDone, onSkip, onStepChange, saving, doneLabel = 'Finish', skipLabel }) {
  const [i, setI] = useState(0)
  useEffect(() => { onStepChange?.(steps[i], i) }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
  const step = steps[i]
  const last = i === steps.length - 1
  const ok = step.valid ? step.valid() : true
  const canSkip = onSkip && steps.slice(i).every((s) => s.optional) // never skip past a section that has to be answered

  return (
    <div>
      <ol className="mb-4 flex items-center gap-1.5" aria-label="Registration sections">
        {steps.map((s, n) => (
          <li key={s.key} className="flex flex-1 items-center gap-1.5">
            <button type="button" disabled={n > i} onClick={() => setI(n)} aria-label={s.title} className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors', n < i ? 'bg-emerald-500 text-white' : n === i ? 'bg-amber-400 text-indigo-950' : 'bg-slate-200 text-slate-500')}>
              {n < i ? <Check className="h-3.5 w-3.5" /> : n + 1}
            </button>
            {n < steps.length - 1 && <span className={cn('h-0.5 flex-1 rounded-full', n < i ? 'bg-emerald-400' : 'bg-slate-200')} />}
          </li>
        ))}
      </ol>

      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h2 className="font-[Outfit] text-lg font-semibold text-indigo-950">{step.title}{step.optional && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 align-middle text-[10px] font-medium text-slate-500">Optional</span>}</h2>
          {step.hint && <p className="mt-0.5 text-xs text-slate-500">{step.hint}</p>}
        </div>
        <span className="shrink-0 text-xs font-medium text-slate-400">{i + 1}/{steps.length}</span>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={step.key} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.18 }} className="max-h-[46vh] space-y-3 overflow-y-auto px-0.5 pb-1">
          {step.render()}
        </motion.div>
      </AnimatePresence>

      <div className="mt-4 flex items-center gap-2">
        {i > 0 && <button type="button" onClick={() => setI(i - 1)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-300 text-slate-600" aria-label="Back"><ChevronLeft className="h-5 w-5" /></button>}
        <Button type="button" variant="gold" loading={last && saving} disabled={!ok} onClick={() => digitsOk() && (last ? onDone() : setI(i + 1))} className="h-11 flex-1 rounded-xl text-base">{last ? doneLabel : step.optional ? 'Next' : 'Save & next'}</Button>
      </div>
      {canSkip && <button type="button" onClick={onSkip} className="mt-3 w-full text-center text-xs font-medium text-slate-500 underline">{skipLabel || (i === 0 ? 'I will do this later' : 'Skip the rest and finish later')}</button>}
    </div>
  )
}

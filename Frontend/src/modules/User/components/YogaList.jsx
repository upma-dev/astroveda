import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { t, tv, noTr } from '@/i18n/astroTerms'
import { say } from '@user/components/KundliExtraTabs'
import { YOGA_DETAILS } from '@user/components/yogaDetails'

const Text = ({ as: Tag = 'p', className, children }) => <Tag {...noTr(children)} className={className}>{children}</Tag>

function Details({ info, value }) {
  const present = value.startsWith('Present')
  const mine = present ? info.present : value === 'Absent' ? info.absent
    : ['This yoga is worked out from the houses, so it needs the exact time and place of birth. Add both and make the Kundli again.', 'यह योग भावों से देखा जाता है, इसलिए जन्म का सही समय और स्थान चाहिए। दोनों भरकर कुंडली दोबारा बनाएँ।']
  const parts = [[say('How it forms', 'कैसे बनता है'), say(...info.rule)], [present ? say('What it means', 'इसका फल') : say('In your chart', 'आपकी कुंडली में'), say(...mine)]]
  return (
    <div className="space-y-2 px-3 pb-3 pt-0.5 text-[12.5px] leading-relaxed text-slate-700">
      {parts.map(([title, text]) => (
        <div key={title}>
          <Text className="font-semibold text-amber-700">{title}</Text>
          <Text>{text}</Text>
        </div>
      ))}
    </div>
  )
}

/** The yogas and doshas of the chart: a tap on a row opens how it forms and what it means. */
export default function YogaList({ rows }) {
  const [open, setOpen] = useState('')
  return (
    <div className="overflow-hidden rounded-xl bg-white text-[13px] shadow-sm ring-1 ring-amber-200/70">
      <Text as="div" className="bg-amber-400 px-3 py-1.5 font-bold text-indigo-950">{say('Yoga and Dosha', 'योग और दोष')}</Text>
      {rows.map(({ label, value }, i) => {
        const info = YOGA_DETAILS[label]
        const isOpen = open === label
        return (
          <div key={label} className={i % 2 ? 'bg-amber-50/50' : ''}>
            <button type="button" disabled={!info} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? '' : label)} className="flex w-full items-start gap-2 px-3 py-2.5 text-left">
              <Text as="span" className="w-[44%] shrink-0 font-semibold text-slate-800">{t(label)}</Text>
              <Text as="span" className="min-w-0 flex-1 text-slate-700">{tv(label, value)}</Text>
              {info && <ChevronDown aria-hidden="true" className={cn('mt-0.5 h-4 w-4 shrink-0 text-amber-600 transition-transform', isOpen && 'rotate-180')} />}
            </button>
            {isOpen && <Details info={info} value={String(value)} />}
          </div>
        )
      })}
    </div>
  )
}

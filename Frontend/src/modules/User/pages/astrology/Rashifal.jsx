import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import useApi from '@/shared/hooks/useApi'
import { cn } from '@/shared/utils/cn'
import { PageHead } from '@user/components/KundliBits'
import { ZODIAC, Spinner, ErrorNote } from '@user/components/common'

const SIGNS = [['Aries', 'Aries'], ['Taurus', 'Taurus'], ['Gemini', 'Gemini'], ['Cancer', 'Cancer'], ['Leo', 'Leo'], ['Virgo', 'Virgo'], ['Libra', 'Libra'], ['Scorpio', 'Scorpio'], ['Sagittarius', 'Sagittarius'], ['Capricorn', 'Capricorn'], ['Aquarius', 'Aquarius'], ['Pisces', 'Pisces']]
const PERIODS = [['daily', 'Today'], ['weekly', 'Week'], ['monthly', 'Month']]

export default function Rashifal() {
  const [params, setParams] = useSearchParams()
  const sign = params.get('sign') || 'Aries'
  const [period, setPeriod] = useState('daily')
  const { data, loading, error, reload } = useApi(`/user/rashifal/${sign}`)

  return (
    <div className="pb-6">
      <PageHead title="Rashifal (Horoscope)" subtitle="Select your Moon sign" />
      <div className="grid grid-cols-4 gap-2 px-4">
        {SIGNS.map(([en, hi]) => {
          const Z = ZODIAC[en]
          return (
            <button key={en} onClick={() => setParams({ sign: en }, { replace: true })} className={cn('flex flex-col items-center gap-1 rounded-xl py-2.5 text-[11px] font-medium ring-1', sign === en ? 'bg-amber-100 text-indigo-950 ring-amber-400' : 'bg-white text-slate-600 ring-amber-200/70')}>
              <Z className="h-7 w-7 text-amber-600" />{hi}
            </button>
          )
        })}
      </div>
      <div className="mx-4 mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-amber-200/70">
        <div className="flex items-center justify-between">
          <h2 className="font-[Outfit] text-[16px] font-semibold text-indigo-950">{sign}</h2>
          <div className="flex rounded-lg bg-amber-100/60 p-0.5">
            {PERIODS.map(([k, l]) => <button key={k} onClick={() => setPeriod(k)} className={cn('rounded-md px-2.5 py-1 text-[11px] font-semibold', period === k ? 'bg-white text-indigo-950 shadow-sm' : 'text-slate-500')}>{l}</button>)}
          </div>
        </div>
        {loading ? <Spinner /> : error ? <ErrorNote message={error} onRetry={reload} /> : (
          <div className="mt-3 whitespace-pre-line text-[13px] leading-relaxed text-slate-700">
            {data[period] || (period === 'daily' ? data.today.text : 'The prediction for this period has not been published yet.')}
          </div>
        )}
      </div>
    </div>
  )
}

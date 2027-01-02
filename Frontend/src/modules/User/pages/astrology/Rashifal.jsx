import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import useApi from '@/shared/hooks/useApi'
import { appAPI, apiError } from '@/services/api'
import { cn } from '@/shared/utils/cn'
import { PageHead } from '@user/components/KundliBits'
import { ZODIAC, Spinner, ErrorNote } from '@user/components/common'
import SignName from '@user/components/SignName'
import { LockedTool } from '@user/components/ServiceParts'
import PageSections from '@user/components/PageSections'
import { defaultYear } from '@user/components/yearlyTopics'

const PERIODS = [['daily', 'Today'], ['weekly', 'Week'], ['love', 'Love'], ['monthly', 'Month'], ['yearly', 'Year']]
// the weekly love and the yearly rashifal are worked out by the yearly pages
const MORE = { love: 'love-week', yearly: 'rashifal' }

export default function Rashifal() {
  const [params, setParams] = useSearchParams()
  const sign = params.get('sign') || 'Aries'
  const [period, setPeriod] = useState('daily')
  const { data, loading, error, reload } = useApi(`/user/rashifal/${sign}`)
  const { data: tools, loading: checking } = useApi('/user/tools')
  const [more, setMore] = useState({ data: null, loading: false, error: '' })
  const extra = MORE[period]

  useEffect(() => {
    if (!extra) return undefined
    let live = true
    setMore({ data: null, loading: true, error: '' })
    appAPI.post(`/user/yearly/${extra}`, { sign, year: defaultYear() })
      .then((d) => live && setMore({ data: d, loading: false, error: '' }))
      .catch((e) => live && setMore({ data: null, loading: false, error: apiError(e) }))
    return () => { live = false }
  }, [extra, sign])

  if (tools?.access?.rashifal?.locked) return <LockedTool name="Rashifal" plans={tools.access.rashifal.plans} />

  return (
    <div className="pb-6">
      <PageHead title="Rashifal (Horoscope)" subtitle="Select your Moon sign" />
      <div className="grid grid-cols-4 gap-2 px-4">
        {Object.keys(ZODIAC).map((en) => {
          const Z = ZODIAC[en]
          return (
            <button key={en} onClick={() => setParams({ sign: en }, { replace: true })} className={cn('flex flex-col items-center gap-1 rounded-xl py-2.5 text-[11px] font-medium ring-1', sign === en ? 'bg-amber-100 text-indigo-950 ring-amber-400' : 'bg-white text-slate-600 ring-amber-200/70')}>
              <Z className="h-7 w-7 text-amber-600" /><SignName sign={en} />
            </button>
          )
        })}
      </div>
      <div className="mx-4 mt-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-amber-200/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-[Outfit] text-[16px] font-semibold text-indigo-950"><SignName sign={sign} /></h2>
          <div className="flex rounded-lg bg-amber-100/60 p-0.5">
            {PERIODS.map(([k, l]) => <button key={k} onClick={() => setPeriod(k)} className={cn('rounded-md px-2 py-1 text-[11px] font-semibold', period === k ? 'bg-white text-indigo-950 shadow-sm' : 'text-slate-500')}>{l}</button>)}
          </div>
        </div>
        {extra ? null : loading || (error && checking) ? <Spinner /> : error ? <ErrorNote message={error} onRetry={reload} /> : (
          <div className="mt-3 whitespace-pre-line text-[13px] leading-relaxed text-slate-700">
            {data[period] || (period === 'daily' ? data.today.text : 'The prediction for this period has not been published yet.')}
          </div>
        )}
      </div>
      {extra && (
        <div className="mt-3 space-y-3 px-4">
          {more.loading ? <Spinner /> : more.error ? <ErrorNote message={more.error} /> : more.data && <PageSections data={more.data} />}
        </div>
      )}
    </div>
  )
}

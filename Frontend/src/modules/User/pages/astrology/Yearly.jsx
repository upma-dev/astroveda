import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import { Phone } from 'lucide-react'
import { appAPI, apiError } from '@/services/api'
import { cn } from '@/shared/utils/cn'
import { PageHead, BirthFields, emptyPerson, field } from '@user/components/KundliBits'
import { ZODIAC, Spinner, ErrorNote } from '@user/components/common'
import SignName from '@user/components/SignName'
import PlaceInput from '@user/components/PlaceInput'
import SavedPeople, { rememberPerson } from '@user/components/SavedPeople'
import TopicName from '@user/components/TopicName'
import PageSections from '@user/components/PageSections'
import { askAppRating, RateAppButton } from '@user/components/AppRating'
import { t } from '@/i18n/astroTerms'
import useApi from '@/shared/hooks/useApi'
import { TOPICS, defaultYear, withConfig } from '@user/components/yearlyTopics'

const button = 'w-full rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[14px] font-bold text-indigo-950 shadow-md disabled:opacity-60'

const todayStr = () => new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10)
const NO_YEAR = ['date', 'month', 'report']

function Page({ topic }) {
  const { key, label, input } = topic
  const thisYear = new Date().getFullYear()
  const given = useLocation().state?.person // birth details sent from the Kundli screen
  const [year, setYear] = useState(defaultYear)
  const [sign, setSign] = useState(input === 'sign' ? 'Aries' : '')
  const [p, setP] = useState(given || emptyPerson)
  const [date, setDate] = useState(todayStr)
  const [month, setMonth] = useState(() => todayStr().slice(0, 7))
  const [placeText, setPlaceText] = useState('')
  const [place, setPlace] = useState('') // the place the page was asked for
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const asks = input === 'dob' || input === 'birth' || input === 'report'
  const timed = input === 'date' || input === 'month'

  const load = useCallback(async (person) => {
    setLoading(true); setError('')
    try { setData(await appAPI.post(`/user/yearly/${key}`, { year, sign, ...person, ...(timed && { date, month, place }) })); if (person) rememberPerson(person); askAppRating('yearly', 6000) } catch (e) { setData(null); setError(apiError(e)) } finally { setLoading(false) }
  }, [key, year, sign, timed, date, month, place])

  // pages that need birth details wait for the button (unless they came with them); a changed year asks for it again
  useEffect(() => { if (asks) { if (given) load(given); else { setData(null); setError('') } } else load() }, [asks, given, load])

  return (
    <div className="pb-6">
      <PageHead title={<TopicName name={label} />} subtitle={data?.title && <TopicName name={data.title} />} />
      <div className="space-y-3 px-4">
        {key !== 'kp' && !NO_YEAR.includes(input) && (
          <div className="flex rounded-xl bg-amber-100/60 p-1">
            {[thisYear, thisYear + 1].map((y) => <button key={y} onClick={() => setYear(y)} className={cn('flex-1 rounded-lg py-1.5 text-[12px] font-semibold', year === y ? 'bg-white text-indigo-950 shadow-sm' : 'text-slate-500')}>{y}</button>)}
          </div>
        )}

        {timed && (
          <form onSubmit={(e) => { e.preventDefault(); setPlace(placeText.trim()) }} className="space-y-3 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-amber-200/70">
            <div className="grid grid-cols-[1fr_auto] items-end gap-2">
              {input === 'date'
                ? <label className="block text-[11px] text-slate-500">Date<input type="date" required min="2000-01-01" className={cn(field, 'mt-1 min-w-0 appearance-none')} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></label>
                : <label className="block text-[11px] text-slate-500">Month<input type="month" required className={cn(field, 'mt-1 min-w-0 appearance-none')} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></label>}
              <button type="button" onClick={() => { const t = todayStr(); setDate(t); setMonth(t.slice(0, 7)) }} className="rounded-xl px-3 py-2.5 text-[12px] font-semibold text-indigo-900 ring-1 ring-amber-300">Today</button>
            </div>
            <div className="text-[11px] text-slate-500">Place <span className="text-slate-400">(sunrise and sunset change with it; New Delhi if empty)</span>
              <div className="mt-1 grid grid-cols-[1fr_auto] items-start gap-2">
                <PlaceInput className={field} value={placeText} onChange={setPlaceText} placeholder="Type your city" />
                <button className="rounded-xl bg-amber-400 px-3 py-2.5 text-[12px] font-bold text-indigo-950">Set</button>
              </div>
              {place && <span className="mt-1 block text-[11px] text-emerald-700">Showing for {place}</span>}
            </div>
          </form>
        )}

        {(input === 'sign' || input === 'optionalSign') && (
          <div className="grid grid-cols-4 gap-2">
            {Object.entries(ZODIAC).map(([name, Z]) => (
              <button key={name} aria-pressed={sign === name} onClick={() => setSign(sign === name && input === 'optionalSign' ? '' : name)} className={cn('flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium ring-1', sign === name ? 'bg-amber-100 text-indigo-950 ring-amber-400' : 'bg-white text-slate-600 ring-amber-200/70')}>
                <Z className="h-6 w-6 text-amber-600" /><SignName sign={name} />
              </button>
            ))}
          </div>
        )}

        {asks && (
          <form onSubmit={(e) => { e.preventDefault(); load(p) }} className="space-y-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-amber-200/70">
            {input === 'birth' || input === 'report'
              ? <BirthFields value={p} onChange={setP} withPlace />
              : <><SavedPeople onPick={(x) => setP({ ...p, name: x.name, dob: x.dob })} /><label className="block text-[11px] text-slate-500">Date of birth<input type="date" required min="1900-01-01" max={new Date().toISOString().slice(0, 10)} className={cn(field, 'mt-1 min-w-0 appearance-none')} value={p.dob} onChange={(e) => setP({ ...p, dob: e.target.value })} /></label></>}
            <button disabled={loading} className={button}>{loading ? 'Please wait…' : input === 'report' ? 'Show my report' : 'Show result'}</button>
          </form>
        )}

        {loading && (!asks || given) ? <Spinner /> : error ? <ErrorNote message={error} onRetry={asks ? undefined : () => load()} /> : data && (
          <>
            <PageSections data={{ ...data, note: topic.note || data.note, sections: [...data.sections, ...(topic.extraText ? [{ heading: topic.extraTitle || 'Note', text: topic.extraText }] : [])] }} emptyText="No dates found for this year." />
            <Link to="/user/astrology/astrologers" className="flex items-center justify-center gap-2 rounded-xl bg-brand-900 py-3 text-[14px] font-semibold text-white shadow-md"><Phone className="h-4 w-4" />Consult an astrologer</Link>
            <RateAppButton source="yearly" />
          </>
        )}
      </div>
    </div>
  )
}

export default function Yearly() {
  const { topic } = useParams()
  const { data: cfg } = useApi('/user/topic-config')
  const found = withConfig(TOPICS, cfg || {}).find((t) => t.key === topic && !t.to)
  return found ? <Page key={topic} topic={found} /> : <Navigate to="/user/astrology" replace />
}

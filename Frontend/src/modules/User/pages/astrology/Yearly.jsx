import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Phone } from 'lucide-react'
import { appAPI, apiError } from '@/services/api'
import { cn } from '@/shared/utils/cn'
import { PageHead, BirthFields, emptyPerson, field } from '@user/components/KundliBits'
import { ZODIAC, Spinner, ErrorNote } from '@user/components/common'
import SignName from '@user/components/SignName'
import { TOPICS, defaultYear } from '@user/components/yearlyTopics'

const button = 'w-full rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[14px] font-bold text-indigo-950 shadow-md disabled:opacity-60'

function Page({ topic }) {
  const { key, label, input } = topic
  const thisYear = new Date().getFullYear()
  const [year, setYear] = useState(defaultYear)
  const [sign, setSign] = useState(input === 'sign' ? 'Aries' : '')
  const [p, setP] = useState(emptyPerson)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const asks = input === 'dob' || input === 'birth'

  const load = useCallback(async (person) => {
    setLoading(true); setError('')
    try { setData(await appAPI.post(`/user/yearly/${key}`, { year, sign, ...person })) } catch (e) { setData(null); setError(apiError(e)) } finally { setLoading(false) }
  }, [key, year, sign])

  // pages that need birth details wait for the button; a changed year asks for it again
  useEffect(() => { if (asks) { setData(null); setError('') } else load() }, [asks, load])

  return (
    <div className="pb-6">
      <PageHead title={label} subtitle={data?.title} />
      <div className="space-y-3 px-4">
        {key !== 'kp' && (
          <div className="flex rounded-xl bg-amber-100/60 p-1">
            {[thisYear, thisYear + 1].map((y) => <button key={y} onClick={() => setYear(y)} className={cn('flex-1 rounded-lg py-1.5 text-[12px] font-semibold', year === y ? 'bg-white text-indigo-950 shadow-sm' : 'text-slate-500')}>{y}</button>)}
          </div>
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
            {input === 'birth'
              ? <BirthFields value={p} onChange={setP} withPlace />
              : <label className="block text-[11px] text-slate-500">Date of birth<input type="date" required min="1900-01-01" max={new Date().toISOString().slice(0, 10)} className={cn(field, 'mt-1 min-w-0 appearance-none')} value={p.dob} onChange={(e) => setP({ ...p, dob: e.target.value })} /></label>}
            <button disabled={loading} className={button}>{loading ? 'Please wait…' : 'Show result'}</button>
          </form>
        )}

        {loading && !asks ? <Spinner /> : error ? <ErrorNote message={error} onRetry={asks ? undefined : () => load()} /> : data && (
          <>
            {data.note && <p className="rounded-xl bg-amber-50 p-2.5 text-[12px] text-amber-800">{data.note}</p>}
            {data.sections.length === 0 && <p className="py-6 text-center text-[13px] text-slate-500">No dates found for this year.</p>}
            {data.sections.map((s) => (
              <section key={s.heading} className="rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-amber-200/70">
                <h2 className="font-[Outfit] text-[14px] font-semibold text-indigo-950">{s.heading}</h2>
                {s.text && <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-slate-700">{s.text}</p>}
                {s.rows?.length > 0 && (
                  <ul className="mt-1 divide-y divide-amber-100">
                    {s.rows.map((r) => (
                      <li key={r.title} className="flex items-start gap-2 py-2">
                        <span className="min-w-0 flex-1"><b className="block text-[13px] text-slate-900">{r.title}</b>{r.sub && <span className="block text-[12px] leading-snug text-slate-500">{r.sub}</span>}</span>
                        {r.badge && <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold', r.tone === 'good' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800')}>{r.badge}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
            <Link to="/user/astrology/astrologers" className="flex items-center justify-center gap-2 rounded-xl bg-brand-900 py-3 text-[14px] font-semibold text-white shadow-md"><Phone className="h-4 w-4" />Consult an astrologer</Link>
          </>
        )}
      </div>
    </div>
  )
}

export default function Yearly() {
  const { topic } = useParams()
  const found = TOPICS.find((t) => t.key === topic && !t.to)
  return found ? <Page key={topic} topic={found} /> : <Navigate to="/user/astrology" replace />
}

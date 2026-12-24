import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, Briefcase, GraduationCap, Heart, HeartPulse, IndianRupee, Send, Sparkles, X } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import { cn } from '@/shared/utils/cn'
import KundliTabs from '@user/components/KundliTabs'

// The houses an astrologer looks at first for each common question.
const AREAS = [
  { key: 'career', label: 'Career', house: 10, icon: Briefcase },
  { key: 'marriage', label: 'Marriage', house: 7, icon: Heart },
  { key: 'money', label: 'Money', house: 2, icon: IndianRupee },
  { key: 'health', label: 'Health', house: 6, icon: HeartPulse },
  { key: 'study', label: 'Education', house: 5, icon: GraduationCap },
]

const ordinal = (n) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th'}`
const day = (d) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

function Card({ title, children }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-amber-200/70">
      {title && <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-wide text-amber-700">{title}</h3>}
      {children}
    </section>
  )
}

/** A running period with how much of it is over. */
function Period({ label, d }) {
  const from = new Date(d.from).getTime()
  const done = Math.min(100, Math.max(0, ((Date.now() - from) / (new Date(d.to).getTime() - from)) * 100))
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm"><span className="text-slate-500">{label} <b className="text-indigo-950">{d.lord}</b></span><span className="text-[11px] text-slate-500">{day(d.from)} – {day(d.to)}</span></div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-amber-100"><div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-600" style={{ width: `${done}%` }} /></div>
    </div>
  )
}

/** The facts of one area of life, taken straight from the chart; the astrologer adds the meaning. */
const areaFacts = (k, a) => {
  const h = k.houses[a.house - 1]
  const lord = k.planets.find((p) => p.name === h.lord)
  return { ...h, lordHouse: lord.house, lordSign: lord.sign, retro: lord.retro }
}
const areaDraft = (k, a) => {
  const f = areaFacts(k, a)
  return `${a.label}: your ${ordinal(a.house)} house is ${f.sign}. Its lord ${f.lord} is in the ${ordinal(f.lordHouse)} house (${f.lordSign}).${f.planets.length ? ` ${f.planets.join(', ')} in this house.` : ''} `
}

function Overview({ k, onUse }) {
  const [area, setArea] = useState('career')
  const maha = k.dasha.list.find((d) => d.current)
  const antar = k.dasha.antar.find((d) => d.current)
  const present = (k.yogas || []).filter((y) => String(y.value).startsWith('Present'))
  const reliable = Boolean(k.houses)
  const a = AREAS.find((x) => x.key === area)
  const f = reliable ? areaFacts(k, a) : null
  const lucky = (label) => k.lucky.favourable.find((r) => r.label === label)?.value

  return (
    <div className="space-y-3 px-4 py-3">
      {!reliable && (
        <p className="flex gap-2 rounded-2xl bg-amber-100 p-3 text-[13px] text-amber-900"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{k.birth.timeKnown ? 'The place of birth could not be matched' : 'The time of birth is not known'}, so Lagna and houses are not reliable. Confirm it with the user.</p>
      )}

      <div className="grid grid-cols-3 gap-2">
        {[['Lagna', reliable ? k.lagna.sign : '—', reliable ? `Lord ${k.lagna.lord}` : ''], ['Rashi', k.moonSign.sign, `Lord ${k.moonSign.lord}`], ['Nakshatra', k.nakshatra.name, `Pada ${k.nakshatra.pada}`]].map(([label, value, sub]) => (
          <div key={label} className="rounded-2xl bg-gradient-to-b from-indigo-900 to-indigo-950 px-2 py-3 text-center text-white">
            <p className="text-[10px] uppercase tracking-wide text-amber-300">{label}</p>
            <p className="mt-0.5 break-words text-sm font-semibold leading-tight">{value}</p>
            <p className="mt-0.5 text-[10px] text-white/60">{sub}</p>
          </div>
        ))}
      </div>

      {maha && (
        <Card title="Running dasha">
          <div className="space-y-3"><Period label="Mahadasha" d={maha} />{antar && <Period label="Antardasha" d={antar} />}</div>
        </Card>
      )}

      {reliable && (
        <Card title="Question wise">
          <div role="tablist" className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {AREAS.map(({ key, label, icon: Icon }) => (
              <button key={key} role="tab" aria-selected={area === key} onClick={() => setArea(key)} className={cn('flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ring-1', area === key ? 'bg-amber-400 text-indigo-950 ring-amber-400' : 'text-slate-600 ring-amber-200')}><Icon className="h-3.5 w-3.5" />{label}</button>
            ))}
          </div>
          <dl className="mt-2.5 divide-y divide-amber-100 text-[13px]">
            {[[`${ordinal(a.house)} house sign`, f.sign], ['House lord', `${f.lord}${f.retro ? ' (retrograde)' : ''}`], ['Lord placed in', `${ordinal(f.lordHouse)} house, ${f.lordSign}`], ['Planets in the house', f.planets.join(', ') || 'None']].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 py-1.5"><dt className="text-slate-500">{label}</dt><dd className="text-right font-semibold text-slate-800">{value}</dd></div>
            ))}
          </dl>
          {onUse && <button onClick={() => onUse(areaDraft(k, a))} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-700 py-2.5 text-[13px] font-semibold text-white"><Send className="h-4 w-4" />Write this in chat</button>}
        </Card>
      )}

      <Card title="Yoga and dosha found">
        {present.length === 0 ? <p className="text-[13px] text-slate-500">No major yoga or dosha in the list is present.</p> : (
          <ul className="flex flex-wrap gap-1.5">
            {present.map((y) => (
              <li key={y.label} className={cn('rounded-xl px-2.5 py-1.5 text-xs', /dosh/i.test(y.label) ? 'bg-rose-50 text-rose-800 ring-1 ring-rose-200' : 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200')}>
                <b>{y.label.replace(' vivechan', '')}</b>{y.value !== 'Present' && <span className="opacity-80"> · {y.value.replace(/^Present \(|\)$/g, '')}</span>}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Remedy help">
        <div className="grid grid-cols-2 gap-2 text-[13px]">
          {[['Gemstone', lucky('Lucky gemstone')], ['Metal', lucky('Lucky metal')], ['Days', lucky('Lucky days')], ['Numbers', lucky('Lucky numbers')]].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-amber-50 px-3 py-2"><p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p><p className="font-semibold text-slate-800">{value}</p></div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-slate-400">From the Moon sign. Indicative only; check the full chart before advising.</p>
      </Card>
    </div>
  )
}

/**
 * The astrologer's full screen for studying the kundli of the person who booked, made from their saved birth details.
 * `data` is passed when the caller loads it itself (null while loading); `onUse` puts a line into the chat box; `status` shows e.g. the time left.
 */
export default function KundliDesk({ bookingId, data: given, onClose, onUse, status }) {
  const { data: fetched, error } = useApi(`/vendor/bookings/${bookingId}/kundli`, undefined, { enabled: given === undefined })
  const k = given || fetched
  const [view, setView] = useState('overview')

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const use = onUse && ((text) => { onUse(text); onClose() })

  return createPortal(
    <div className="fixed inset-0 z-[70] flex justify-center bg-slate-900/60" onMouseDown={(e) => { e.stopPropagation(); onClose() }}>
      <div role="dialog" aria-modal="true" aria-label="Kundli analysis" className="flex h-[100dvh] w-full max-w-xl flex-col bg-amber-50 text-left" onMouseDown={(e) => e.stopPropagation()}>
        <header className="bg-gradient-to-br from-indigo-950 to-indigo-800 px-4 pb-3 pt-4 text-white">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-indigo-950"><Sparkles className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-[Outfit] text-lg font-semibold leading-tight">{k?.name || 'Kundli analysis'}</p>
              {k?.complete && <p className="text-xs text-white/70">{[day(k.birth.dob), k.birth.time, k.person?.place].filter(Boolean).join(' · ')}</p>}
            </div>
            {status && <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold tabular-nums">{status}</span>}
            <button onClick={onClose} aria-label="Close" className="shrink-0 rounded-full bg-white/10 p-2 hover:bg-white/20"><X className="h-4 w-4" /></button>
          </div>
          {k?.complete && (
            <div className="mt-3 grid grid-cols-2 gap-1 rounded-full bg-white/10 p-1">
              {[['overview', 'Analysis'], ['full', 'Full kundli']].map(([key, label]) => (
                <button key={key} onClick={() => setView(key)} aria-pressed={view === key} className={cn('rounded-full py-1.5 text-xs font-semibold', view === key ? 'bg-amber-400 text-indigo-950' : 'text-white/80')}>{label}</button>
              ))}
            </div>
          )}
        </header>

        <div className="flex-1 overflow-y-auto pb-6">
          {!k && !error && <p className="py-10 text-center text-sm text-slate-500">Making the kundli…</p>}
          {!k && error && <p className="py-10 text-center text-sm text-rose-600">{error}</p>}
          {k && !k.complete && (
            <div className="m-4 rounded-2xl bg-white p-5 text-center text-sm text-slate-700 ring-1 ring-amber-200">
              <AlertTriangle className="mx-auto mb-2 h-7 w-7 text-amber-500" />
              <p>{k.failed ? 'The kundli could not be loaded right now.' : `The kundli cannot be made yet: the user has not saved their ${k.missing.join(', ')}.`}</p>
              {use && !k.failed && <button onClick={() => use(`Please tell me your ${k.missing.join(', ')}.`)} className="mt-3 rounded-xl bg-indigo-700 px-4 py-2 text-[13px] font-semibold text-white">Ask in chat</button>}
            </div>
          )}
          {k?.complete && (view === 'overview' ? <Overview k={k} onUse={use} /> : <KundliTabs k={k} person={k.person} hide={['reports', 'pdf', 'ask']} />)}
        </div>
      </div>
    </div>,
    document.body,
  )
}

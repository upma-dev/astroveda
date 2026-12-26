import PlaceInput from '@user/components/PlaceInput'
import SavedPeople from '@user/components/SavedPeople'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import { cn } from '@/shared/utils/cn'

export const field = 'w-full rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-[14px] text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-300/60'

export function PageHead({ title, subtitle }) {
  const navigate = useNavigate()
  return (
    <div className="flex items-start gap-3 px-4 pb-2 pt-3">
      <button onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/user/astrology'))} aria-label="Back" className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-indigo-950 shadow-sm ring-1 ring-amber-200"><ArrowLeft className="h-5 w-5" /></button>
      <div>
        <h1 className="font-[Cormorant_Garamond] text-[26px] font-bold leading-none text-indigo-950">{title}</h1>
        {subtitle && <p className="mt-1 text-[12px] text-slate-500">{subtitle}</p>}
      </div>
    </div>
  )
}

/** "Free" or the price, from what the admin set (Price Management). `tool` is { enabled, charge, freeUntil }. */
export function PriceBadge({ tool }) {
  if (!tool) return null
  if (!(tool.charge > 0)) return <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">Free{tool.freeUntil && tool.price > 0 ? ` till ${tool.freeUntil}` : ''}</span>
  return <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">₹{tool.charge}</span>
}

const pad = (n) => String(n).padStart(2, '0')
/** Time of birth with hour, minute and AM / PM. `value` and the result are "HH:MM" (24 hour) or ''. */
export function TimeField({ value, onChange, disabled }) {
  const [h24, m] = value ? value.split(':').map(Number) : [null, null]
  const ap = h24 == null ? 'AM' : h24 >= 12 ? 'PM' : 'AM'
  const h12 = h24 == null ? '' : h24 % 12 || 12
  const emit = (h, min, a) => onChange(h === '' ? '' : `${pad((Number(h) % 12) + (a === 'PM' ? 12 : 0))}:${pad(min)}`)
  const sel = cn(field, 'min-w-0 appearance-none px-2 text-center disabled:bg-slate-50 disabled:text-slate-400')
  return (
    <div className="mt-1 grid grid-cols-3 gap-2">
      <select aria-label="Hour" disabled={disabled} className={sel} value={h12} onChange={(e) => emit(e.target.value, m ?? 0, ap)}>
        <option value="">HH</option>{Array.from({ length: 12 }, (_, i) => i + 1).map((h) => <option key={h} value={h}>{pad(h)}</option>)}
      </select>
      <select aria-label="Minute" className={sel} value={m ?? ''} disabled={disabled || h24 == null} onChange={(e) => emit(h12, e.target.value, ap)}>
        <option value="" disabled>MM</option>{Array.from({ length: 60 }, (_, i) => i).map((x) => <option key={x} value={x}>{pad(x)}</option>)}
      </select>
      <select aria-label="AM or PM" className={sel} value={ap} disabled={disabled || h24 == null} onChange={(e) => emit(h12, m ?? 0, e.target.value)}>
        <option>AM</option><option>PM</option>
      </select>
    </div>
  )
}

const Unknown = ({ checked, onChange, children }) => (
  <label className="mt-2 flex cursor-pointer items-center gap-2 text-[12px] font-medium text-slate-600">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 rounded border-amber-300 accent-amber-500" />{children}
  </label>
)

/** Name, date of birth, time of birth (and optionally place of birth) of one person. `value` is { name, dob, time, place }.
 *  The time and the place can be skipped ("I don't know"): the chart then uses the Moon sign and noon. */
export function BirthFields({ value, onChange, withPlace = false, label, saved = true, gender, fillGender = false }) {
  const [noTime, setNoTime] = useState(false)
  const [noPlace, setNoPlace] = useState(false)
  // a saved person fills every box, so the "I don't know" ticks follow what they have
  const fill = (p) => { setNoTime(!p.time); setNoPlace(withPlace && !p.place); onChange({ ...value, name: p.name, dob: p.dob, time: p.time, place: withPlace ? p.place : value.place, ...(fillGender && { gender: p.gender }) }) }
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value })
  const today = new Date().toISOString().slice(0, 10)
  return (
    <div className="space-y-3">
      {label && <p className="text-[14px] font-semibold text-indigo-950">{label}</p>}
      {saved && <SavedPeople onPick={fill} gender={gender} />}
      <input className={field} placeholder="Full name" value={value.name} onChange={set('name')} maxLength={60} />
      <label className="block text-[11px] text-slate-500">Date of birth
        <input type="date" required max={today} className={cn(field, 'mt-1 min-w-0 appearance-none')} value={value.dob} onChange={set('dob')} />
      </label>
      <div className="text-[11px] text-slate-500">Time of birth
        <TimeField value={noTime ? '' : value.time} disabled={noTime} onChange={(time) => onChange({ ...value, time })} />
        <Unknown checked={noTime} onChange={(v) => { setNoTime(v); if (v) onChange({ ...value, time: '' }) }}>I don't know the time of birth</Unknown>
      </div>
      {withPlace && (
        <div className="text-[11px] text-slate-500">Place of birth <span className="text-slate-400">(needed for the Ascendant)</span>
          <PlaceInput disabled={noPlace} className={cn(field, 'mt-1 disabled:bg-slate-50')} value={noPlace ? '' : value.place} onChange={(place) => onChange({ ...value, place })} />
          <Unknown checked={noPlace} onChange={(v) => { setNoPlace(v); if (v) onChange({ ...value, place: '' }) }}>I don't know the place of birth</Unknown>
        </div>
      )}
    </div>
  )
}

export const emptyPerson = { name: '', dob: '', time: '', place: '' }

// ---------- North Indian chart ----------
const HI = { Sun: 'सू', Moon: 'चं', Mars: 'मं', Mercury: 'बु', Jupiter: 'गु', Venus: 'शु', Saturn: 'श', Rahu: 'रा', Ketu: 'के' }
export const planetHi = (n) => HI[n] || n
// centre of each house (1 to 12) for the sign number and the planets, in a 400 x 400 box
const POS = [[200, 95], [105, 45], [45, 105], [100, 200], [45, 295], [105, 355], [200, 305], [295, 355], [355, 295], [300, 200], [355, 105], [295, 45]]
const SIGN_POS = [[200, 150], [105, 70], [70, 105], [150, 200], [70, 295], [105, 330], [200, 250], [295, 330], [330, 295], [250, 200], [330, 105], [295, 70]]

export function NorthChart({ signsChart, ascSign }) {
  return (
    <svg viewBox="0 0 400 400" className="w-full rounded-2xl bg-[#fffaf0] ring-1 ring-amber-300" role="img" aria-label="Kundli chart">
      <g fill="none" stroke="#b45309" strokeWidth="1.6">
        <rect x="4" y="4" width="392" height="392" /><path d="M4 4L396 396M396 4L4 396M200 4L396 200L200 396L4 200Z" />
      </g>
      {POS.map(([x, y], i) => {
        const signNo = ((ascSign - 1 + i) % 12) + 1
        const pl = signsChart.find((s) => s.signNo === signNo)?.planets || []
        const [sx, sy] = SIGN_POS[i]
        return (
          <g key={i} textAnchor="middle">
            <text x={sx} y={sy} fontSize="13" fill="#9a3412" fontWeight="700">{signNo}</text>
            {pl.map((p, j) => <text key={p} x={x + (pl.length === 1 ? 0 : j % 2 ? 15 : -15)} y={y + Math.floor(j / 2) * 17 - (pl.length > 2 ? 6 : 0)} fontSize="14" fill="#1e1b4b" fontWeight="600">{planetHi(p)}</text>)}
          </g>
        )
      })}
    </svg>
  )
}

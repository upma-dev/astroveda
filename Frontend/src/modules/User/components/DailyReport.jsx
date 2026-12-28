import { Link } from 'react-router-dom'
import { Ban, Briefcase, Check, Clock, Coins, Compass, Flame, Heart, HeartPulse, MessageCircleHeart, Music, Palette, Sparkles } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import { currentLanguage } from '@/i18n/translate'
import PlanText from '@user/components/PlanText'
import SignName from '@user/components/SignName'

const TITLE = { love: 'आज का Love Meter ❤️', career: 'आज का Career Meter 💼', money: 'आज का Money Meter 💰', energy: 'आज का Health & Energy Meter' }
// icon and bar colour of each meter
const METER = { love: [Heart, 'bg-rose-500'], career: [Briefcase, 'bg-indigo-600'], money: [Coins, 'bg-amber-500'], energy: [HeartPulse, 'bg-emerald-600'] }

function Meter({ meter: { key, title, value, text } }) {
  const [icon, bar] = METER[key]
  return (
    <Part icon={icon} title={<span className="flex justify-between gap-2"><PlanText text={TITLE[key]} /><b>{value}%</b></span>}>
      <div role="meter" aria-label={title} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="my-1.5 h-2 overflow-hidden rounded-full bg-slate-200"><div className={`h-full rounded-full ${bar}`} style={{ width: `${value}%` }} /></div>
      <p>{text}</p>
    </Part>
  )
}

function Part({ icon: Icon, title, children }) {
  return (
    <div className="flex gap-3 border-t border-amber-100 px-4 py-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700"><Icon className="h-4 w-4" /></span>
      <div className="min-w-0 flex-1 text-[13px] leading-relaxed text-slate-700"><div className="font-semibold text-indigo-950">{title}</div>{children}</div>
    </div>
  )
}

/** Today's parts of the Daily Horoscope plan, and those of Smart Life for its holders. Shows nothing to people whose plan does not include it. */
export default function DailyReport({ className = '' }) {
  const { data } = useApi('/user/daily-horoscope')
  if (!data?.active) return null
  const r = data.report
  if (!r) return <Link to="/user/profile" className={`block rounded-2xl bg-amber-50 p-4 text-[13px] text-amber-900 ring-1 ring-amber-300 ${className}`}><b className="block">Your Daily Horoscope is ready to start</b>Add your date of birth in Profile to see it.</Link>

  return (
    <section aria-label="Daily Horoscope" className={`overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-amber-300 ${className}`}>
      <div className="bg-gradient-to-r from-indigo-950 to-indigo-800 px-4 py-3 text-white">
        <p className="font-[Outfit] text-[16px] font-semibold">{r.smart ? 'Smart Life' : 'Daily Horoscope'}</p>
        <p className="text-[12px] text-amber-200"><SignName sign={r.sign} /> · {r.day.split('-').reverse().join('/')}</p>
      </div>
      <Part icon={Sparkles} title={<PlanText text="रोज का राशिफल" />}><p className="whitespace-pre-line">{r.prediction}</p></Part>
      <Part icon={Palette} title={<PlanText text="शुभ रंग और शुभ अंक" />}><p>{r.colour} · <b>{r.numbers.join(', ')}</b></p></Part>
      <Part icon={Clock} title={<PlanText text="शुभ समय" />}>
        {r.good.map((t) => <p key={t.name + t.time}>{t.name}: <b>{t.time}</b></p>)}
        <p className="text-rose-700">{currentLanguage() === 'hi' ? <span translate="no">राहु काल (बचें)</span> : 'Avoid (Rahu Kaal)'}: {r.avoid}</p>
        <p className="text-[11px] text-slate-500">New Delhi time</p>
      </Part>
      <Part icon={Check} title={<PlanText text="क्या करें और क्या न करें" />}>
        <p className="flex gap-1.5"><Check className="mt-1 h-3.5 w-3.5 shrink-0 text-emerald-600" />{r.todo}</p>
        <p className="flex gap-1.5"><Ban className="mt-1 h-3.5 w-3.5 shrink-0 text-rose-600" />{r.notTodo}</p>
      </Part>
      <Part icon={MessageCircleHeart} title={<PlanText text="दिन का विशेष संदेश" />}><p>{r.message}</p><p>🪔 Remedy: {r.remedy}</p></Part>
      {r.smart && (
        <>
          {r.smart.meters.map((m) => <Meter key={m.key} meter={m} />)}
          <Part icon={Compass} title={<PlanText text="आज का Lucky Direction" />}><p>{r.smart.direction}</p></Part>
          <Part icon={Music} title={<PlanText text="आज का Lucky Mantra" />}><p translate="no" className="text-[15px] font-semibold">{r.smart.mantra}</p></Part>
          <Part icon={Flame} title="Daily Motivation"><p>{r.smart.motivation}</p></Part>
          <p className="border-t border-amber-100 px-4 py-2 text-[11px] text-slate-500">The meters are read from today's planets for your rashi. They are guidance, not medical or money advice.</p>
        </>
      )}
    </section>
  )
}

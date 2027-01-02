import { createContext, useContext } from 'react'
import { Ban, Briefcase, Check, Clock, Coins, Compass, Flame, Heart, HeartPulse, MessageCircleHeart, Music, Palette, Sparkles } from 'lucide-react'
import { currentLanguage } from '@/i18n/translate'
import useApi from '@/shared/hooks/useApi'
import PlanText from '@user/components/PlanText'

const TITLE = { love: 'आज का Love Meter ❤️', career: 'आज का Career Meter 💼', money: 'आज का Money Meter 💰', energy: 'आज का Health & Energy Meter' }
// icon and bar colour of each meter
const METER = { love: [Heart, 'bg-rose-500'], career: [Briefcase, 'bg-indigo-600'], money: [Coins, 'bg-amber-500'], energy: [HeartPulse, 'bg-emerald-600'] }

// 'paper': rows of a white card. 'glass': see-through cards over a video.
const LOOK = {
  paper: { box: 'flex gap-3 border-t border-amber-100 px-4 py-3', icon: 'bg-amber-100 text-amber-700', text: 'text-slate-700', title: 'text-indigo-950', track: 'bg-slate-200', good: 'text-emerald-600', bad: 'text-rose-700', small: 'text-slate-500', note: 'border-t border-amber-100 px-4 py-2' },
  glass: { box: 'flex gap-3 rounded-2xl bg-black/65 p-3.5 ring-1 ring-white/15', icon: 'bg-amber-400 text-indigo-950', text: 'text-white', title: 'text-amber-300', track: 'bg-white/25', good: 'text-emerald-300', bad: 'text-rose-300', small: 'text-white/75', note: 'rounded-2xl bg-black/65 px-3.5 py-2.5' },
}
const Look = createContext(LOOK.paper)

/** Today's report. In Hindi the server writes it itself, so nothing waits for (or depends on) the page translator. */
export const useDailyReport = () => useApi('/user/daily-horoscope', currentLanguage() === 'hi' ? { lang: 'hi' } : undefined)

function Part({ icon: Icon, title, children }) {
  const look = useContext(Look)
  return (
    <div className={look.box} {...look.noTr}>
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${look.icon}`}><Icon className="h-4 w-4" /></span>
      <div className={`min-w-0 flex-1 text-[13px] leading-relaxed ${look.text}`}><div className={`font-semibold ${look.title}`}>{title}</div>{children}</div>
    </div>
  )
}

function Meter({ meter: { key, title, value, text } }) {
  const look = useContext(Look)
  const [icon, bar] = METER[key]
  return (
    <Part icon={icon} title={<span className="flex justify-between gap-2"><PlanText text={TITLE[key]} /><b>{value}%</b></span>}>
      <div role="meter" aria-label={title} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className={`my-1.5 h-2 overflow-hidden rounded-full ${look.track}`}><div className={`h-full rounded-full ${bar}`} style={{ width: `${value}%` }} /></div>
      <p>{text}</p>
    </Part>
  )
}

/** Today's parts of the Daily Horoscope plan, and with `smart` those of Smart Life (when the report has them). */
export default function ReportParts({ r, look: name = 'paper', smart = true }) {
  const hi = r.lang === 'hi' // already in Hindi: the page translator must leave it alone
  const look = { ...LOOK[name], noTr: hi ? { translate: 'no' } : {} }
  return (
    <Look.Provider value={look}>
      <Part icon={Sparkles} title={<PlanText text="रोज का राशिफल" />}><p className="whitespace-pre-line">{r.prediction}</p></Part>
      <Part icon={Palette} title={<PlanText text="शुभ रंग और शुभ अंक" />}><p>{r.colour} · <b>{r.numbers.join(', ')}</b></p></Part>
      <Part icon={Clock} title={<PlanText text="शुभ समय" />}>
        {r.good.map((t) => <p key={t.name + t.time}>{t.name}: <b>{t.time}</b></p>)}
        <p className={look.bad}>{currentLanguage() === 'hi' ? <span translate="no">राहु काल (बचें)</span> : 'Avoid (Rahu Kaal)'}: {r.avoid}</p>
        <p className={`text-[11px] ${look.small}`}>{hi ? 'नई दिल्ली का समय' : 'New Delhi time'}</p>
      </Part>
      <Part icon={Check} title={<PlanText text="क्या करें और क्या न करें" />}>
        <p className="flex gap-1.5"><Check className={`mt-1 h-3.5 w-3.5 shrink-0 ${look.good}`} />{r.todo}</p>
        <p className="flex gap-1.5"><Ban className={`mt-1 h-3.5 w-3.5 shrink-0 ${look.bad}`} />{r.notTodo}</p>
      </Part>
      <Part icon={MessageCircleHeart} title={<PlanText text="दिन का विशेष संदेश" />}><p>{r.message}</p><p>🪔 {hi ? 'उपाय' : 'Remedy'}: {r.remedy}</p></Part>
      {smart && r.smart && (
        <>
          {r.smart.meters.map((m) => <Meter key={m.key} meter={m} />)}
          <Part icon={Compass} title={<PlanText text="आज का Lucky Direction" />}><p>{r.smart.direction}</p></Part>
          <Part icon={Music} title={<PlanText text="आज का Lucky Mantra" />}><p translate="no" className="text-[15px] font-semibold">{r.smart.mantra}</p></Part>
          <Part icon={Flame} title={hi ? 'आज की प्रेरणा' : 'Daily Motivation'}><p>{r.smart.motivation}</p></Part>
          <p {...look.noTr} className={`text-[11px] ${look.note} ${look.small}`}>{hi ? 'ये मीटर आपकी राशि के लिए आज के ग्रहों से निकाले गए हैं। ये केवल मार्गदर्शन हैं, चिकित्सा या धन की सलाह नहीं।' : "The meters are read from today's planets for your rashi. They are guidance, not medical or money advice."}</p>
        </>
      )}
    </Look.Provider>
  )
}

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Send } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { t, tHead, noTr } from '@/i18n/astroTerms'
import { currentLanguage } from '@/i18n/translate'
import { NorthChart } from '@user/components/KundliBits'

const hindi = () => currentLanguage() === 'hi'
/** Our own Hindi word when there is one. The element showing it also needs noTr(), or the page translator translates the Hindi again and can garble it. */
export const say = (en, hi) => (hindi() ? hi : en)

/** The box above each tab: a question about this Kundli, answered by the AI astrologer. */
export function AskBox({ about, person }) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const question = q.trim()
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (question) navigate(`/user/astrology/ai?ask=${encodeURIComponent(question)}`, { state: { kundli: person } }) }} className="flex items-center gap-2 rounded-full bg-white p-1.5 pl-4 shadow-sm ring-1 ring-amber-300">
      <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} placeholder={say(`Ask about ${about}`, `${about} के बारे में पूछें`)} aria-label={say('Ask about this Kundli', 'इस कुंडली के बारे में पूछें')} className="min-w-0 flex-1 bg-transparent text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none" />
      <button disabled={!question} aria-label={say('Send', 'भेजें')} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-amber-300 to-amber-500 text-indigo-950 disabled:opacity-40"><Send className="h-4 w-4" /></button>
    </form>
  )
}

const Name = ({ children, className }) => <span {...noTr(t(children))} className={className}>{t(children)}</span>

function Card({ title, note, children }) {
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-amber-200/70">
      <div {...noTr(title)} className="bg-amber-400 px-3 py-1.5 text-[13px] font-bold text-indigo-950">{title}</div>
      <div className="overflow-x-auto">{children}</div>
      {note && <p {...noTr(note)} className="px-3 py-2 text-[11px] text-slate-400">{note}</p>}
    </div>
  )
}

function Grid({ head, rows }) {
  return (
    <table className="w-full text-center text-[11px] text-slate-700">
      <thead><tr className="text-slate-500">{head.map((h, i) => <th key={i} {...noTr(h)} className="px-1 py-1.5 font-semibold">{h}</th>)}</tr></thead>
      <tbody>{rows.map((cells, i) => <tr key={i} className={i % 2 ? 'bg-amber-50/50' : ''}>{cells.map((c, j) => <td key={j} {...noTr(c)} className={cn('px-1 py-1.5', j === 0 && 'font-semibold text-slate-800')}>{c}</td>)}</tr>)}</tbody>
    </table>
  )
}

const NeedsTime = () => <p className="rounded-xl bg-amber-50 p-2.5 text-[12px] text-amber-800">{say('This table needs the exact time and place of birth. Add both and make the Kundli again.', 'इस तालिका के लिए जन्म का सही समय और स्थान चाहिए। दोनों भरकर कुंडली दोबारा बनाएँ।')}</p>

function Chalit({ data }) {
  if (!data) return <NeedsTime />
  const spot = (p) => <><Name>{p.sign}</Name> {p.degree}</>
  return (
    <>
      <Card title={say('Chalit table', 'चलित तालिका')} note={say('Sripati houses: the middle of the 1st house is the Ascendant and of the 10th the midheaven.', 'श्रीपति भाव: पहले भाव का मध्य लग्न है और दसवें भाव का मध्य आकाश-मध्य।')}>
        <Grid head={[tHead('House'), say('Begins', 'भाव आरम्भ'), say('Middle', 'भाव मध्य')]} rows={data.houses.map((h) => [h.house, spot(h.start), spot(h.mid)])} />
      </Card>
      <Card title={say('Planets in Chalit', 'चलित में ग्रह')}>
        <Grid head={[tHead('Planet'), say('Rashi chart house', 'लग्न कुंडली भाव'), say('Chalit house', 'चलित भाव')]} rows={data.planets.map((p) => [<Name>{p.name}</Name>, p.rashiHouse, <b className={p.rashiHouse !== p.chalitHouse ? 'text-rose-600' : ''}>{p.chalitHouse}</b>])} />
      </Card>
    </>
  )
}

/** The Lagna, Navamsa, Chandra and Chalit charts, each drawn from the planet positions. */
function Chart({ kind, k }) {
  const { positions, chalit } = k.tables
  const moon = k.planets.find((p) => p.name === 'Moon')
  if (kind === 'chalitChart') {
    if (!chalit) return <NeedsTime />
    return <NorthChart houses={chalit.houses.map((h) => ({ signNo: h.signNo, planets: positions.filter((p) => p.chalitHouse === h.house).map((p) => p.name) }))} />
  }
  if (kind === 'navamsa' && !k.lagna) return <NeedsTime />
  const key = kind === 'navamsa' ? 'navamsaNo' : 'signNo'
  const first = kind === 'chandra' ? moon.signNo : positions.find((p) => p.name === 'Lagna')?.[key] ?? moon.signNo
  // "ल" marks the first house of the chart on screen
  const houses = Array.from({ length: 12 }, (_, i) => {
    const signNo = ((first - 1 + i) % 12) + 1
    const planets = positions.filter((p) => p.name !== 'Lagna' && p[key] === signNo).map((p) => p.name)
    return { signNo, planets: i === 0 && (k.lagna || kind === 'chandra') ? ['Lagna', ...planets] : planets }
  })
  return (
    <>
      <NorthChart houses={houses} />
      {kind === 'lagna' && !k.lagna && <p className="rounded-xl bg-amber-50 p-2.5 text-[12px] text-amber-800">The time or place of birth is missing, so the chart is drawn from the Moon sign. Add both for the Lagna chart.</p>}
    </>
  )
}

/** Every position to the second, with its sign, nakshatra, sub and sub-sub lords. */
function Positions({ data }) {
  const mark = (p) => [p.retro && say('(R)', '(व)'), p.combust && say('(C)', '(अ)')].filter(Boolean).join(' ')
  return (
    <Card title={say('All planet positions', 'ग्रह स्थिति सब')} note={say('(R) retrograde, (C) combust. SL sign lord, NL nakshatra lord, SB sub lord, SS sub-sub lord.', '(व) वक्री, (अ) अस्त। रा राशि स्वामी, न नक्षत्र स्वामी, स सब स्वामी, सस सब-सब स्वामी।')}>
      <Grid
        head={[tHead('Planet'), tHead('Degree'), ...[['SL', 'रा'], ['NL', 'न'], ['SB', 'स'], ['SS', 'सस']].map(([en, hi]) => <span translate="no">{say(en, hi)}</span>)]}
        rows={data.map((p) => [
          <span className="whitespace-nowrap">{p.name === 'Lagna' ? <span translate="no">{say('Lagna', 'लग्न')}</span> : <Name>{p.name}</Name>} <span translate="no" className="text-[10px] font-normal text-rose-600">{mark(p)}</span></span>,
          <span className="whitespace-nowrap tabular-nums">{p.degree}</span>,
          ...p.lords.map((lord) => <Name>{lord}</Name>),
        ])}
      />
    </Card>
  )
}

function Drishti({ data }) {
  if (!data) return <NeedsTime />
  return (
    <Card title={say('Aspects on the house middles', 'भाव मध्य पर दृष्टि')} note={say('Parashara drishti in virupas: 60 is a full aspect, 0 is none.', 'पाराशर दृष्टि विरूपा में: 60 पूर्ण दृष्टि है, 0 यानी कोई दृष्टि नहीं।')}>
      <Grid head={[tHead('House'), ...data.planets.map((p) => <Name>{p}</Name>)]} rows={data.rows.map((r) => [r.house, ...r.values.map((v) => <span className={cn(v >= 45 && 'rounded bg-emerald-100 px-1 font-bold text-emerald-700', !v && 'text-slate-300')}>{v}</span>)])} />
    </Card>
  )
}

function Ashtak({ data }) {
  if (!data) return <NeedsTime />
  return (
    <Card title={say('Ashtakavarga', 'अष्टकवर्ग')} note={say('Points (bindu) of each planet in each sign. The last column is the Sarvashtakavarga total; 28 or more is strong.', 'हर राशि में हर ग्रह के बिंदु। आखिरी कॉलम सर्वाष्टकवर्ग का कुल है; 28 या अधिक बलवान माना जाता है।')}>
      <Grid head={[tHead('Sign'), ...data.planets.map((p) => <Name>{p}</Name>), say('Total', 'कुल')]} rows={data.rows.map((r) => [<Name>{r.sign}</Name>, ...r.points, <b className={r.total >= 28 ? 'text-emerald-700' : 'text-rose-600'}>{r.total}</b>])} />
    </Card>
  )
}

function Karakamsha({ data, signsChart }) {
  return (
    <>
      <div className="rounded-xl bg-white p-3 text-[13px] text-slate-700 shadow-sm ring-1 ring-amber-200/70">
        {say('Atmakaraka', 'आत्मकारक')}: <b><Name>{data.atma}</Name></b> · {say('Karakamsha sign', 'कारकांश राशि')}: <b><Name>{data.sign}</Name></b>
      </div>
      <NorthChart signsChart={signsChart} ascSign={data.signNo} />
      <p className="text-[11px] text-slate-400">{say('The Karakamsha sign is taken as the first house, with the planets in their birth chart signs.', 'कारकांश राशि को पहला भाव माना गया है और ग्रह जन्म कुंडली वाली राशियों में हैं।')}</p>
      <Card title={say('Chara Karakas (Jaimini)', 'चर कारक (जैमिनी)')}>
        <Grid head={[say('Karaka', 'कारक'), tHead('Planet'), tHead('Sign'), tHead('Degree')]} rows={data.karakas.map((k) => [say(k.karaka, k.karakaHi), <Name>{k.planet}</Name>, <Name>{k.sign}</Name>, k.degree])} />
      </Card>
    </>
  )
}

const RELATION = { 2: ['Best friend', 'अतिमित्र', 'अमि'], 1: ['Friend', 'मित्र', 'मि'], 0: ['Neutral', 'सम', 'सम'], '-1': ['Enemy', 'शत्रु', 'श'], '-2': ['Bitter enemy', 'अतिशत्रु', 'अश'] }
const SHORT_EN = { 2: 'BF', 1: 'F', 0: 'N', '-1': 'E', '-2': 'BE' }

function Maitri({ data }) {
  const planets = data.map((r) => r.planet)
  const rows = (kind) => data.map((r) => [<Name>{r.planet}</Name>, ...planets.map((p) => {
    const value = r.others.find((o) => o.planet === p)?.[kind]
    if (value === undefined) return <span className="text-slate-300">—</span>
    return <span translate="no" title={say(...RELATION[value])} className={value > 0 ? 'text-emerald-700' : value < 0 ? 'text-rose-600' : 'text-slate-500'}>{say(SHORT_EN[value], RELATION[value][2])}</span>
  })])
  const head = [tHead('Planet'), ...planets.map((p) => <Name>{p}</Name>)]
  const key = say('F friend, N neutral, E enemy, BF best friend, BE bitter enemy. Read across the row.', 'मि मित्र, सम, श शत्रु, अमि अतिमित्र, अश अतिशत्रु। पंक्ति की तरफ़ से पढ़ें।')
  return (
    <>
      <Card title={say('Natural friendship (Naisargik)', 'नैसर्गिक मैत्री')}><Grid head={head} rows={rows('natural')} /></Card>
      <Card title={say('Friendship in this chart (Tatkalik)', 'तात्कालिक मैत्री')}><Grid head={head} rows={rows('temporary')} /></Card>
      <Card title={say('Five-fold friendship (Panchadha)', 'पंचधा मैत्री')} note={key}><Grid head={head} rows={rows('compound')} /></Card>
    </>
  )
}

/** The chart and position screens, shown before the other tabs. */
export const CHART_TABS = [['lagna', 'Lagna'], ['navamsa', 'Navamsa'], ['chandra', 'Chandra'], ['chalitChart', 'Chalit'], ['planets', 'Planets'], ['positions', 'All Positions']]

export const EXTRA_TABS = [['chalit', 'Chalit Table'], ['drishti', 'House Aspects'], ['ashtak', 'Ashtakavarga'], ['karak', 'Karakamsha'], ['maitri', 'Friendship Chart']]

export default function ExtraTab({ tab, k }) {
  if (['lagna', 'navamsa', 'chandra', 'chalitChart'].includes(tab)) return <Chart kind={tab} k={k} />
  if (tab === 'positions') return <Positions data={k.tables.positions} />
  if (tab === 'chalit') return <Chalit data={k.tables.chalit} />
  if (tab === 'drishti') return <Drishti data={k.tables.drishti} />
  if (tab === 'ashtak') return <Ashtak data={k.tables.ashtak} />
  if (tab === 'karak') return <Karakamsha data={k.tables.karak} signsChart={k.signsChart} />
  return <Maitri data={k.tables.maitri} />
}

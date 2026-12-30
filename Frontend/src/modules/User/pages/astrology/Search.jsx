import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpLeft, Search, X } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import useAppConfig from '@/modules/auth/useAppConfig'
import TopicName from '@user/components/TopicName'
import { t as inHindi } from '@/i18n/astroTerms'
import { TOPICS, withConfig, alphabetical } from '@user/components/yearlyTopics'

const A = '/user/astrology'

// [label, to, other words people may type for it (Hindi and Hinglish), shown when]
const PAGES = [
  ['Kundli', `${A}/kundli`, 'kundali janam patri patrika horoscope birth chart कुंडली कुण्डली जन्म पत्री'],
  ['Kundli Milan', `${A}/kundli-milan`, 'matching gun milan marriage shaadi vivah porutham कुंडली मिलान शादी विवाह गुण'],
  ['Rashifal', `${A}/rashifal`, 'horoscope rashi phal aaj ka राशिफल राशि फल'],
  ['Astrologers', `${A}/astrologers`, 'jyotish jyotishi pandit paramarsh consult call chat ज्योतिषी पंडित परामर्श'],
  ['AI Astrologers', `${A}/ai-astrologers`, 'ai jyotishi ज्योतिषी', 'ai'],
  ['Ask Samadhan AI', `${A}/ai`, 'question sawal puchhe सवाल प्रश्न', 'ai'],
  ['Live', `${A}/live`, 'video लाइव', 'live'],
  ['My sessions', `${A}/sessions`, 'booking consultation सेशन बुकिंग'],
  ['Partner Sketch', `${A}/partner-sketch`, 'future partner face life partner jeevan sathi जीवनसाथी स्केच', 'sketch'],
  ['Palm Reading', `${A}/palm-reading`, 'hast rekha hath haath lines हस्त रेखा हाथ', 'palm'],
  ['Mole Meanings', `${A}/mole-meaning`, 'til vichar तिल विचार', 'mole'],
  ['Samadhan Shop', '/user/shop', 'store pooja puja gemstone ratna rudraksha दुकान पूजा रत्न रुद्राक्ष', 'shop'],
  ['My orders', '/user/shop/orders', 'order delivery ऑर्डर', 'shop'],
  ['Wallet', '/user/wallet', 'balance recharge paisa money वॉलेट पैसा रिचार्ज'],
  ['Membership plans', '/user/plans', 'subscription upgrade प्लान', 'plans'],
  ['Profile', '/user/profile', 'account प्रोफाइल खाता'],
  ['My history', '/user/history', 'past kundli इतिहास'],
  ['Help center', '/user/help', 'support contact madad मदद सहायता'],
]

// Hindi words for the yearly pages, matched against the English name
const HINDI = {
  panchang: 'पंचांग', calendar: 'कैलेंडर', muhurat: 'मुहूर्त', muhurta: 'मुहूर्त', choghadiya: 'चौघड़िया', hora: 'होरा', rahu: 'राहु', ketu: 'केतु', kaal: 'काल',
  panchak: 'पंचक', bhadra: 'भद्रा', vrat: 'व्रत', tyohar: 'त्योहार festival', lagna: 'लग्न', report: 'रिपोर्ट', sade: 'साढ़े साती शनि', dosh: 'दोष', mangal: 'मंगल manglik',
  kaalsarp: 'कालसर्प', pitra: 'पितृ', moon: 'चंद्र chandra rashi', dasha: 'दशा', graha: 'ग्रह planet', gemstone: 'रत्न ratna', name: 'नाम naam', 'lal kitab': 'लाल किताब upay उपाय',
  rashifal: 'राशिफल', love: 'प्रेम प्यार', career: 'करियर नौकरी', education: 'शिक्षा पढ़ाई', finance: 'धन पैसा', guru: 'गुरु बृहस्पति', shani: 'शनि', gochar: 'गोचर',
  vakri: 'वक्री', mercury: 'बुध budh', vivah: 'विवाह शादी', mundan: 'मुंडन', griha: 'गृह प्रवेश', namkaran: 'नामकरण', grahan: 'ग्रहण', numerology: 'अंक ज्योतिष ank',
}

/** Search over every feature of the app: the list narrows with each letter typed. */
export default function FeatureSearch() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams() // kept in the address, so "back" returns to the same results
  const q = params.get('q') || ''
  const setQ = (v) => setParams(v ? { q: v } : {}, { replace: true })
  const control = useAppConfig().control || {}
  const { data: home } = useApi('/user/home')
  const { data: tools } = useApi('/user/tools')
  const { data: topicCfg } = useApi('/user/topic-config')

  const cfg = home?.homeConfig || {}
  const shown = {
    ai: cfg.showAi !== false && home?.ai?.enabled,
    live: control.liveVideo !== false,
    shop: control.shop !== false,
    plans: control.userPlans !== false,
    sketch: cfg.showSketch !== false && tools?.sketch?.enabled,
    palm: cfg.showPalm !== false && tools?.palm?.enabled,
    mole: cfg.showMole !== false,
  }
  const pages = PAGES.filter(([, , , when]) => !when || shown[when]).map(([label, to, words]) => ({ label, to, words }))
  const topics = alphabetical(withConfig(TOPICS, topicCfg || {})).map((t) => {
    const name = t.label.toLowerCase()
    const hindi = Object.entries(HINDI).filter(([k]) => name.includes(k)).map(([, v]) => v).join(' ')
    return { label: t.label, to: t.to || `${A}/yearly/${t.key}`, words: `${t.group} ${t.key} ${hindi} ${inHindi(t.label)}` }
  })
  const services = (home?.services || []).map((s) => ({ label: s.name, to: `${A}/astrologers?service=${encodeURIComponent(s.name)}`, words: `${s.category || ''} ${s.tagline || ''}` }))

  const typed = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  // names with a word starting with the typed letters come first, then names containing them, then the other words
  const rank = ({ label, words }) => {
    const name = label.toLowerCase()
    const all = `${name} ${words.toLowerCase()}`
    if (!typed.every((w) => all.includes(w))) return 9
    if (typed.every((w) => ` ${name}`.includes(` ${w}`))) return 0
    return typed.every((w) => name.includes(w)) ? 1 : 2
  }
  const found = [...pages, ...topics, ...services]
    .map((item) => ({ ...item, rank: typed.length ? rank(item) : 0 }))
    .filter((item) => item.rank < 9)
    .sort((a, b) => a.rank - b.rank)

  return (
    <div>
      <div className="sticky top-0 z-10 flex items-center gap-1 border-b border-amber-200 bg-white px-2 py-2">
        <button onClick={() => navigate(-1)} aria-label="Back" className="rounded-full p-2 text-slate-600"><ArrowLeft className="h-5 w-5" /></button>
        <input type="text" inputMode="search" enterKeyHint="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && typed.length && found[0]) navigate(found[0].to) }} placeholder="Search kundli, panchang, muhurat…" aria-label="Search the app" className="min-w-0 flex-1 bg-transparent py-1.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none" />
        {q && <button onClick={() => setQ('')} aria-label="Clear search" className="rounded-full p-2 text-slate-600"><X className="h-5 w-5" /></button>}
      </div>
      <ul className="divide-y divide-amber-100 bg-white">
        {found.map((item) => (
          <li key={`${item.label}-${item.to}`}>
            <Link to={item.to} className="flex items-center gap-3 px-4 py-3.5">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="min-w-0 flex-1 text-[14px] text-slate-800"><TopicName name={item.label} /></span>
              <ArrowUpLeft className="h-4 w-4 shrink-0 text-slate-300" />
            </Link>
          </li>
        ))}
      </ul>
      {!found.length && <p className="py-8 text-center text-[13px] text-slate-500">Nothing found.</p>}
    </div>
  )
}

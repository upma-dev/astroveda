import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle, Phone } from 'lucide-react'
import { cn } from '@/shared/utils/cn'
import { t, tv, tHead, noTr } from '@/i18n/astroTerms'
import { currentLanguage } from '@/i18n/translate'
import ExtraTab, { AskBox, say, CHART_TABS, EXTRA_TABS } from '@user/components/KundliExtraTabs'
import YogaList from '@user/components/YogaList'
import { TOPICS } from '@user/components/yearlyTopics'

const NO_ASK = ['reports', 'pdf', 'ask']
// every tab here except 'planets' is drawn from k.tables
const FROM_TABLES = [...CHART_TABS, ...EXTRA_TABS].map(([key]) => key).filter((key) => key !== 'planets')
const TABS = [['traditional', 'Traditional'], ...CHART_TABS, ['birth', 'Birth Details'], ['panchang', 'Panchang'], ['person', 'Personal Details'], ...EXTRA_TABS, ['avakhada', 'Avakhada'], ['lucky', 'Shubh & Ashubh'], ['yogas', 'Yoga & Dosha'], ['dasha', 'Dasha'], ['reading', 'Prediction'], ['reports', 'Reports'], ['pdf', 'Download PDF'], ['ask', 'Ask']]

// the tab and report names in Hindi: the browser translator leaves some of them in English
const TAB_HI = { traditional: 'पारम्परिक', lagna: 'लग्न', navamsa: 'नवमांश', chandra: 'चन्द्र', chalitChart: 'चलित', planets: 'ग्रह स्थिति', positions: 'ग्रह स्थिति सब', birth: 'जन्म विवरण', panchang: 'पंचांग', person: 'व्यक्तिगत विवरण', chalit: 'चलित तालिका', drishti: 'भाव दृष्टि', ashtak: 'अष्टकवर्ग', karak: 'कारकांश', maitri: 'मैत्री चक्र', avakhada: 'अवकहड़ा', lucky: 'शुभ और अशुभ', yogas: 'योग और दोष', dasha: 'दशा', reading: 'फलादेश', reports: 'रिपोर्ट', pdf: 'पीडीएफ डाउनलोड', ask: 'प्रश्न पूछें' }
const REPORT_HI = { life: 'जीवन रिपोर्ट', monthly: 'मासिक रिपोर्ट', daily: 'दैनिक रिपोर्ट', 'annual-report': 'वार्षिक रिपोर्ट', 'sade-sati': 'साढ़े साती', lagna: 'लग्न फलादेश', 'mangal-dosh': 'मंगल दोष', kaalsarp: 'कालसर्प दोष', 'pitra-dosh': 'पितृ दोष', 'chandra-rashi': 'चंद्र राशि', 'dasha-report': 'दशा रिपोर्ट', 'graha-vichar': 'ग्रह विचार', ratna: 'रत्न रिपोर्ट', naamkaran: 'नामाक्षर', 'lalkitab-rin': 'लाल किताब ऋण', 'lalkitab-teva': 'लाल किताब टेवा', 'lalkitab-upay': 'लाल किताब उपाय' }
const tabName = (key, label) => say(label, TAB_HI[key] || label)

const Band = ({ children }) => <div {...noTr(children)} className="bg-amber-400 px-3 py-1.5 text-[13px] font-bold text-indigo-950">{children}</div>

/** A table of label and value rows under an orange band, like the AstroSage Kundli screens. */
function Table({ title, rows }) {
  const label = (r) => (currentLanguage() === 'hi' && r.labelHi) || t(r.label)
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-amber-200/70">
      <Band>{title}</Band>
      <table className="w-full text-[13px]"><tbody>
        {rows.map((r, i) => (
          <tr key={`${r.label}-${i}`} className={i % 2 ? 'bg-amber-50/50' : ''}>
            <th {...noTr(label(r))} className="w-[46%] px-3 py-2 text-left align-top font-semibold text-slate-800">{label(r)}</th>
            <td {...noTr(tv(r.label, r.value, r.hi))} className="px-3 py-2 text-slate-700">{tv(r.label, r.value, r.hi)}</td>
          </tr>
        ))}
      </tbody></table>
    </div>
  )
}

/** **bold** headings and paragraphs of the written reading. */
function Reading({ text }) {
  return (
    <div className="space-y-2.5 rounded-xl bg-white p-3.5 text-[13px] leading-relaxed text-slate-700 shadow-sm ring-1 ring-amber-200/70">
      {t(String(text || '')).split(/\n{2,}/).map((para, i) => (
        <p key={i} className="whitespace-pre-line">{para.split(/(\*\*[^*]+\*\*)/g).map((tx, j) => (tx.startsWith('**') ? <b key={j} className="text-indigo-950">{tx.slice(2, -2)}</b> : tx))}</p>
      ))}
    </div>
  )
}

/** The first page of a hand written janm patrika: the invocation, the birth and panchang details and the two main charts. */
function Traditional({ k }) {
  const birth = k.details.birth.filter((r) => ['Name', 'Date', 'Time', 'Birth place', 'Gender'].includes(r.label))
  const heading = (en, hi) => <p className="text-center text-[13px] font-bold text-indigo-950" translate="no">{currentLanguage() === 'hi' ? hi : en}</p>
  return (
    <div className="space-y-3">
      <div translate="no" lang="hi" className="rounded-xl border-2 border-double border-amber-500 bg-[#fffaf0] px-3 py-4 text-center text-orange-800">
        <p className="text-[15px] font-bold">॥ श्री गणेशाय नमः ॥</p>
        <p className="mt-2 text-[12px] leading-relaxed">जननी जन्मसौख्यानां वर्धनी कुलसम्पदाम्।<br />पदवी पूर्वपुण्यानां लिख्यते जन्मपत्रिका॥</p>
      </div>
      <Table title={say('Birth Details', 'जन्म विवरण')} rows={birth} />
      <Table title={say('Panchang at birth', 'जन्म समय का पंचांग')} rows={k.details.panchang} />
      {heading('Lagna chart', 'लग्न कुंडली')}
      <ExtraTab tab="lagna" k={k} />
      {k.lagna && <>{heading('Navamsa chart', 'नवमांश कुंडली')}<ExtraTab tab="navamsa" k={k} /></>}
      <Table title={say('Avakhada Chakra', 'अवकहड़ा चक्र')} rows={k.avakhada} />
      <p translate="no" lang="hi" className="text-center text-[13px] font-bold text-orange-800">॥ शुभं भवतु ॥</p>
    </div>
  )
}

function PlanetsTab({ k }) {
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-amber-200/70">
        <Band>{tHead('Planets')}</Band>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[320px] text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="px-2.5 py-1.5">{tHead('Planet')}</th><th className="px-1 py-1.5">{tHead('Sign')}</th><th className="px-1 py-1.5">{tHead('Degree')}</th><th className="px-1 py-1.5">{tHead('House')}</th><th className="px-1 py-1.5">{tHead('Nakshatra')}</th></tr></thead>
            <tbody>
              {k.planets.map((p, i) => (
                <tr key={p.name} className={i % 2 ? 'bg-amber-50/50' : ''}>
                  <td {...noTr(t(p.name))} className="px-2.5 py-1.5 font-semibold text-slate-800">{t(p.name)}{p.retro && !['Rahu', 'Ketu'].includes(p.name) ? ` ${say('(R)', '(व)')}` : ''}</td>
                  <td {...noTr(t(p.sign))} className="px-1 py-1.5">{t(p.sign)}</td><td className="px-1 py-1.5">{p.degree}°</td><td className="px-1 py-1.5">{p.house ?? '-'}</td><td {...noTr(t(p.nakshatra))} className="px-1 py-1.5">{t(p.nakshatra)}-{p.pada}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {k.houses && (
        <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-amber-200/70">
          <Band>{say('Houses (Bhava)', 'भाव')}</Band>
          <table className="w-full text-[12px]">
            <thead><tr className="text-left text-slate-500"><th className="px-2.5 py-1.5">{tHead('House')}</th><th className="px-1 py-1.5">{tHead('Sign')}</th><th className="px-1 py-1.5">{tHead('Lord')}</th><th className="px-1 py-1.5">{tHead('Planets')}</th></tr></thead>
            <tbody>
              {k.houses.map((h, i) => (
                <tr key={h.house} className={i % 2 ? 'bg-amber-50/50' : ''}><td className="px-2.5 py-1.5 font-semibold text-slate-800">{h.house}</td><td {...noTr(t(h.sign))} className="px-1 py-1.5">{t(h.sign)}</td><td {...noTr(t(h.lord))} className="px-1 py-1.5">{t(h.lord)}</td><td {...noTr(t(h.planets.join(', ')))} className="px-1 py-1.5">{t(h.planets.join(', ')) || '-'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function DashaTab({ k }) {
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-amber-200/70">
        <Band>{say('Vimshottari Mahadasha', 'विंशोत्तरी महादशा')}</Band>
        <ul className="divide-y divide-amber-100">
          {k.dasha.list.map((d) => (
            <li key={d.from} className={cn('flex items-center justify-between gap-2 px-3 py-2 text-[13px]', d.current && 'bg-emerald-50')}>
              <span><b {...noTr(t(d.lord))} className="text-slate-900">{t(d.lord)}</b> <span className="text-slate-500">({d.years} {say('yrs', 'वर्ष')})</span></span>
              <span className="text-right text-[12px] text-slate-600">{d.from} {say('to', 'से')} {d.to}{d.current && <b className="ml-1.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] text-emerald-700">{say('Now', 'अभी')}</b>}</span>
            </li>
          ))}
        </ul>
      </div>
      {k.dasha.antar.length > 0 && (
        <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-amber-200/70">
          <Band>{say('Antardasha of the running Mahadasha', 'चल रही महादशा की अंतर्दशा')}</Band>
          <ul className="divide-y divide-amber-100">
            {k.dasha.antar.map((d) => (
              <li key={d.from} className={cn('flex items-center justify-between gap-2 px-3 py-2 text-[13px]', d.current && 'bg-emerald-50')}>
                <b {...noTr(t(d.lord))} className="text-slate-900">{t(d.lord)}</b>
                <span className="text-[12px] text-slate-600">{d.from} {say('to', 'से')} {d.to}{d.current && <b className="ml-1.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] text-emerald-700">{say('Now', 'अभी')}</b>}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

/** The Kundli screens as tabs. `pdf` is what the Download PDF tab shows; `person` is the birth details, sent on to the report pages.
 * `tab` and `onTab` when the page keeps the open tab itself (in the browser history, for Back). */
export default function KundliTabs({ k, person, pdf, hide = [], tab: asked, onTab }) {
  const first = k.tables ? 'lagna' : 'planets'
  const shown = TABS.filter(([key]) => !hide.includes(key) && (!['traditional', 'birth', 'panchang', 'person'].includes(key) || k.details) && (key !== 'traditional' || k.tables) && (!FROM_TABLES.includes(key) || k.tables))
  const [own, setOwn] = useState(first)
  const wanted = onTab ? asked : own
  const tab = shown.some(([key]) => key === wanted) ? wanted : first
  const [seen, setSeen] = useState(() => new Set([tab]))
  const open = (t) => { if (t === tab) return; (onTab || setOwn)(t); setSeen((s) => new Set(s).add(t)) }
  // Back can open a tab that is scrolled out of the strip
  const strip = useRef(null)
  useEffect(() => { if (onTab) strip.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }) }, [tab]) // eslint-disable-line react-hooks/exhaustive-deps
  const reports = TOPICS.filter((t) => t.group === 'Reports')

  return (
    <div>
      <div ref={strip} role="tablist" className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 py-2">
        {shown.map(([key, label]) => (
          <button key={key} {...noTr(tabName(key, label))} role="tab" aria-selected={tab === key} onClick={() => open(key)} className={cn('shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold ring-1', tab === key ? 'bg-amber-400 text-indigo-950 ring-amber-400' : 'bg-white text-slate-600 ring-amber-200')}>{tabName(key, label)}</button>
        ))}
      </div>
      <div className="space-y-3 px-4 pt-2">
        {!hide.includes('ask') && !NO_ASK.includes(tab) && <AskBox about={tabName(...TABS.find(([key]) => key === tab))} person={person} />}
        {FROM_TABLES.includes(tab) && <ExtraTab tab={tab} k={k} />}
        {tab === 'traditional' && <Traditional k={k} />}
        {tab === 'planets' && <PlanetsTab k={k} />}
        {tab === 'birth' && <Table title={say('Birth Details', 'जन्म विवरण')} rows={k.details.birth} />}
        {tab === 'panchang' && <Table title={say('Panchang at birth', 'जन्म समय का पंचांग')} rows={k.details.panchang} />}
        {tab === 'person' && <Table title={say('Personal Details', 'व्यक्तिगत विवरण')} rows={k.details.person} />}
        {tab === 'avakhada' && <Table title={say('Avakhada Chakra', 'अवकहड़ा चक्र')} rows={k.avakhada} />}
        {tab === 'yogas' && (
          <>
            <YogaList rows={k.yogas || []} />
            <p className="text-center text-[11px] text-slate-400">{say('Worked out from the planets of your chart by the classical Parashari rules. Indicative only; ask an astrologer for what it means for you.', 'आपकी कुंडली के ग्रहों से पाराशरी नियमों के अनुसार निकाला गया। यह केवल संकेत है; आपके लिए इसका अर्थ किसी ज्योतिषी से पूछें।')}</p>
          </>
        )}
        {tab === 'lucky' && (
          <>
            <Table title={say('Favourable points (Anukool Bindu)', 'अनुकूल बिंदु')} rows={k.lucky.favourable} />
            <Table title={say('Unfavourable points (Ashubh)', 'अशुभ बिंदु')} rows={k.lucky.unfavourable} />
            <p className="text-center text-[11px] text-slate-400">{say(k.lucky.note, `चंद्र राशि ${t(k.moonSign.sign)} (स्वामी ${t(k.moonSign.lord)}) के आधार पर। केवल संकेत के लिए।`)}</p>
          </>
        )}
        {tab === 'dasha' && <DashaTab k={k} />}
        {tab === 'reading' && <Reading text={k.reading} />}
        {tab === 'reports' && (
          <div className="grid grid-cols-3 gap-1.5">
            {reports.map(({ key, label, icon: Icon, to }) => (
              <Link key={key} to={to || `/user/astrology/yearly/${key}`} state={{ person }} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white px-1 pb-2 pt-3 shadow-[0_6px_18px_-12px_rgba(120,80,20,.5)] ring-1 ring-amber-200/80">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-100 to-amber-200 text-amber-700"><Icon className="h-5 w-5" /></span>
                <span {...noTr(say(label, REPORT_HI[key] || label))} className="text-center text-[11px] font-semibold leading-tight text-indigo-950">{say(label, REPORT_HI[key] || label)}</span>
              </Link>
            ))}
          </div>
        )}
        {(tab === 'pdf' || seen.has('pdf')) && <div className={cn('space-y-3', tab !== 'pdf' && 'hidden')}>{pdf}</div>}
        {tab === 'ask' && (
          <div className="space-y-2">
            <Link to="/user/astrology/ai" className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[14px] font-bold text-indigo-950 shadow-md"><MessageCircle className="h-4 w-4" />{say('Ask the Kundli AI a question', 'कुंडली एआई से प्रश्न पूछें')}</Link>
            <Link to="/user/astrology/astrologers" className="flex items-center justify-center gap-2 rounded-xl bg-brand-900 py-3 text-[14px] font-semibold text-white shadow-md"><Phone className="h-4 w-4" />{say('Talk to an astrologer', 'ज्योतिषी से बात करें')}</Link>
          </div>
        )}
      </div>
    </div>
  )
}

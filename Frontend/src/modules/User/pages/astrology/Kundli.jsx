import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Sunrise, Loader2, Moon, Star, Phone, Download } from 'lucide-react'
import KundliIcon from '@user/components/KundliIcon'
import { toast } from 'sonner'
import { appAPI, apiError } from '@/services/api'
import api from '@/services/api/axios'
import useApi from '@/shared/hooks/useApi'
import { cn } from '@/shared/utils/cn'
import { PageHead, PriceBadge, BirthFields, NorthChart, emptyPerson, planetHi, field } from '@user/components/KundliBits'

const Chip = ({ icon: Icon, label, value }) => (
  <div className="rounded-xl bg-white p-2.5 text-center shadow-sm ring-1 ring-amber-200/70">
    <Icon className="mx-auto h-4 w-4 text-amber-500" />
    <p className="mt-1 text-[10px] uppercase tracking-wide text-slate-400">{label}</p>
    <p className="text-[13px] font-semibold text-indigo-950">{value}</p>
  </div>
)

/** **bold** parts and line breaks of the reading. */
const Rich = ({ text }) => text.split(/\n{2,}/).map((para, i) => (
  <p key={i} className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-slate-700">
    {para.split(/(\*\*[^*]+\*\*)/).map((t, j) => (t.startsWith('**') ? <b key={j} className="text-indigo-950">{t.slice(2, -2)}</b> : t))}
  </p>
))

const Card = ({ title, children, className }) => (
  <section className={cn('rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-amber-200/70', className)}>
    <h2 className="font-[Outfit] text-[14px] font-semibold text-indigo-950">{title}</h2>{children}
  </section>
)

export default function Kundli() {
  const [p, setP] = useState(emptyPerson)
  const [busy, setBusy] = useState(false)
  const [k, setK] = useState(null)
  const [tab, setTab] = useState('chart')
  const { data: tools } = useApi('/user/tools')
  const tool = tools?.kundli
  const pdf = tools?.kundliPdf
  const [saving, setSaving] = useState(false)

  const download = async () => {
    setSaving(true)
    try {
      const { data } = await api.post('/user/kundli/pdf', p, { responseType: 'blob', timeout: 90000 })
      const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(data), download: `kundli-${p.dob}.pdf` })
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    } catch (e) {
      // an error also arrives as a blob here, so read the message out of it
      const message = await e.response?.data?.text?.().then((t) => JSON.parse(t).message).catch(() => '')
      toast.error(message || apiError(e, 'Could not download the PDF'))
    } finally {
      setSaving(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!p.dob) return toast.error('Please enter the date of birth')
    setBusy(true)
    try { setK(await appAPI.post('/user/kundli', p)); setTab('chart') } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  if (k) {
    const asc = k.lagna?.signNo ?? ({ Aries: 1, Taurus: 2, Gemini: 3, Cancer: 4, Leo: 5, Virgo: 6, Libra: 7, Scorpio: 8, Sagittarius: 9, Capricorn: 10, Aquarius: 11, Pisces: 12 })[k.moonSign.sign]
    const curDasha = k.dasha.list.find((d) => d.current)
    return (
      <div className="space-y-3 pb-6">
        <PageHead title={k.name ? `Kundli of ${k.name}` : 'Kundli'} subtitle={`${k.birth.dob}${k.birth.time ? ` · ${k.birth.time}` : ''}${k.birth.place ? ` · ${k.birth.place}` : ''}`} />
        <div className="space-y-3 px-4">
          <div className="grid grid-cols-3 gap-2">
            <Chip icon={Sunrise} label="Lagna" value={k.lagna ? k.lagna.signHi : '—'} />
            <Chip icon={Moon} label="Moon sign" value={k.moonSign.signHi} />
            <Chip icon={Star} label="Nakshatra" value={`${k.nakshatra.name} ${k.nakshatra.pada}`} />
          </div>
          {!k.lagna && <p className="rounded-xl bg-amber-50 p-2.5 text-[12px] text-amber-800">Place of birth was not given, so this chart is drawn from the Moon sign. Select a city to get the Ascendant (Lagna).</p>}

          <div className="flex rounded-xl bg-amber-100/60 p-1">
            {[['chart', 'Chart'], ['planets', 'Planets'], ['dasha', 'Dasha'], ['reading', 'Reading']].map(([id, l]) => (
              <button key={id} onClick={() => setTab(id)} className={cn('flex-1 rounded-lg py-1.5 text-[12px] font-semibold', tab === id ? 'bg-white text-indigo-950 shadow-sm' : 'text-slate-500')}>{l}</button>
            ))}
          </div>

          {tab === 'chart' && (
            <>
              <NorthChart signsChart={k.signsChart} ascSign={asc} />
              <Card title="Mangal Dosha">
                <p className={cn('mt-1 text-[13px]', k.manglik.isManglik ? 'text-rose-700' : 'text-emerald-700')}>
                  {k.manglik.isManglik ? 'Mangal Dosha is present from the Lagna.' : k.manglik.moon ? 'No Mangal Dosha from the Lagna; mild from the Moon.' : 'No Mangal Dosha.'}
                </p>
              </Card>
            </>
          )}

          {tab === 'planets' && (
            <Card title="Planetary positions">
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[300px] text-left text-[12px]">
                  <thead className="text-[10px] uppercase text-slate-400"><tr><th className="py-1">Planet</th><th>Sign</th><th>Degree</th><th>House</th><th>Nakshatra</th></tr></thead>
                  <tbody>
                    {k.planets.map((g) => (
                      <tr key={g.name} className="border-t border-amber-100">
                        <td className="py-1.5 font-semibold text-indigo-950">{planetHi(g.name)} {g.name}{g.retro && g.name !== 'Rahu' && g.name !== 'Ketu' ? ' (V)' : ''}</td>
                        <td>{g.signHi}</td><td>{g.degree}°</td><td>{g.house ?? '—'}</td><td>{g.nakshatra} {g.pada}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {tab === 'dasha' && (
            <>
              <Card title="Vimshottari Mahadasha">
                <ul className="mt-2 divide-y divide-amber-100">
                  {k.dasha.list.map((d) => (
                    <li key={d.lord + d.from} className={cn('flex items-center justify-between py-1.5 text-[12px]', d.current && 'font-semibold text-amber-700')}>
                      <span>{d.lord}{d.current && ' · current'}</span><span className="text-slate-500">{d.from} → {d.to}</span>
                    </li>
                  ))}
                </ul>
              </Card>
              {curDasha && (
                <Card title={`Antardasha within ${curDasha.lord} Mahadasha`}>
                  <ul className="mt-2 divide-y divide-amber-100">
                    {k.dasha.antar.map((d) => (
                      <li key={d.lord} className={cn('flex items-center justify-between py-1.5 text-[12px]', d.current && 'font-semibold text-amber-700')}>
                        <span>{d.lord}{d.current && ' · current'}</span><span className="text-slate-500">{d.from} → {d.to}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </>
          )}

          {tab === 'reading' && (
            <Card title={k.ai ? 'Kundli AI analysis' : 'Kundli summary'}>
              <Rich text={k.reading} />
              <p className="mt-3 text-[11px] text-slate-400">Astrology is guidance, not a guarantee.</p>
            </Card>
          )}

          {pdf?.enabled && (
            <button onClick={download} disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[14px] font-bold text-indigo-950 shadow-md disabled:opacity-60">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}{saving ? 'Preparing PDF…' : `Download PDF · ${pdf.charge > 0 ? `₹${pdf.charge}` : 'Free'}`}
            </button>
          )}
          <Link to="/user/astrology/astrologers" className="flex items-center justify-center gap-2 rounded-xl bg-brand-900 py-3 text-[14px] font-semibold text-white shadow-md"><Phone className="h-4 w-4" />Consult an astrologer</Link>
          <button onClick={() => setK(null)} className="w-full rounded-xl py-2 text-[13px] font-medium text-indigo-900 ring-1 ring-amber-300">Create another Kundli</button>
        </div>
      </div>
    )
  }

  return (
    <div className="pb-6">
      <PageHead title="Kundli AI" subtitle="Generate a birth chart for anyone" />
      <form onSubmit={submit} className="mx-4 mt-2 space-y-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-amber-200/70">
        <div className="flex items-center justify-between"><span className="text-[12px] text-slate-500">Enter your own or anyone else's birth details</span><PriceBadge tool={tool} /></div>
        <BirthFields value={p} onChange={setP} withPlace />
        <motion.button whileTap={{ scale: 0.97 }} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[14px] font-bold text-indigo-950 shadow-md disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KundliIcon className="h-4 w-4" />}{busy ? 'Generating Kundli…' : tool?.charge > 0 ? `Generate Kundli · ₹${tool.charge}` : 'Generate Kundli'}
        </motion.button>
        <p className="text-center text-[11px] text-slate-400">Birth details are used only to prepare the Kundli.</p>
      </form>
    </div>
  )
}

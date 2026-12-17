import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Heart, Loader2, Phone } from 'lucide-react'
import { toast } from 'sonner'
import { appAPI, apiError } from '@/services/api'
import useApi from '@/shared/hooks/useApi'
import { cn } from '@/shared/utils/cn'
import { PageHead, PriceBadge, BirthFields, emptyPerson } from '@user/components/KundliBits'

function Score({ total, max }) {
  const r = 52, c = 2 * Math.PI * r, pct = total / max
  const color = pct >= 0.7 ? '#059669' : pct >= 0.5 ? '#d97706' : '#e11d48'
  return (
    <div className="relative mx-auto h-36 w-36">
      <svg viewBox="0 0 120 120" className="-rotate-90"><circle cx="60" cy="60" r={r} fill="none" stroke="#fde68a" strokeWidth="10" /><motion.circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - pct) }} transition={{ duration: 0.9, ease: 'easeOut' }} /></svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center"><b className="font-[Outfit] text-[30px] leading-none text-indigo-950">{total}</b><span className="text-[12px] text-slate-500">/ {max} Guna</span></div>
    </div>
  )
}

export default function KundliMilan() {
  const [boy, setBoy] = useState(emptyPerson)
  const [girl, setGirl] = useState(emptyPerson)
  const [busy, setBusy] = useState(false)
  const [r, setR] = useState(null)
  const { data: tools } = useApi('/user/tools')
  const tool = tools?.milan

  const submit = async (e) => {
    e.preventDefault()
    if (!boy.dob || !girl.dob) return toast.error('Please enter both dates of birth')
    setBusy(true)
    try { setR(await appAPI.post('/user/kundli/match', { boy, girl })) } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  if (r) {
    const pct = r.total / r.max
    return (
      <div className="space-y-3 pb-6">
        <PageHead title="Kundli Milan" subtitle={`${r.boy.name || 'Male'} ♥ ${r.girl.name || 'Female'}`} />
        <div className="space-y-3 px-4">
          <div className="rounded-2xl bg-white p-4 text-center shadow-sm ring-1 ring-amber-200/70">
            <Score total={r.total} max={r.max} />
            <p className={cn('mt-2 font-[Outfit] text-[17px] font-semibold', pct >= 0.7 ? 'text-emerald-700' : pct >= 0.5 ? 'text-amber-700' : 'text-rose-700')}>{r.verdict} match</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-left text-[12px]">
              {[['Male', r.boy], ['Female', r.girl]].map(([l, x]) => (
                <div key={l} className="rounded-xl bg-amber-50 p-2.5"><p className="text-[10px] uppercase text-slate-400">{l}</p><p className="font-semibold text-indigo-950">{x.moonSign}</p><p className="text-slate-500">{x.nakshatra}</p></div>
              ))}
            </div>
          </div>

          <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-amber-200/70">
            <table className="w-full text-left text-[12px]">
              <thead className="bg-amber-50 text-[10px] uppercase text-slate-500"><tr><th className="px-3 py-2">Koota</th><th>Male</th><th>Female</th><th className="pr-3 text-right">Score</th></tr></thead>
              <tbody>
                {r.kootas.map((k) => (
                  <tr key={k.key} className="border-t border-amber-100">
                    <td className="px-3 py-2"><b className="text-indigo-950">{k.name}</b><br /><span className="text-[10px] text-slate-400">{k.meaning}</span></td>
                    <td>{k.boy}</td><td>{k.girl}</td>
                    <td className={cn('pr-3 text-right font-semibold', k.got === 0 ? 'text-rose-600' : k.got === k.max ? 'text-emerald-600' : 'text-slate-700')}>{k.got}/{k.max}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="rounded-2xl bg-white p-3.5 text-[13px] shadow-sm ring-1 ring-amber-200/70">
            <h2 className="font-[Outfit] text-[14px] font-semibold text-indigo-950">Mangal Dosha</h2>
            <p className="mt-1 text-slate-600">Male: <b>{r.manglik.boy ? 'Yes' : 'No'}</b> · Female: <b>{r.manglik.girl ? 'Yes' : 'No'}</b> <span className="text-[11px] text-slate-400">(checked from the Moon)</span></p>
            {r.notes.map((n) => <p key={n} className="mt-2 rounded-lg bg-amber-50 p-2 text-[12px] text-amber-800">{n}</p>)}
          </section>

          <Link to="/user/astrology/astrologers" className="flex items-center justify-center gap-2 rounded-xl bg-brand-900 py-3 text-[14px] font-semibold text-white shadow-md"><Phone className="h-4 w-4" />Consult an astrologer</Link>
          <button onClick={() => setR(null)} className="w-full rounded-xl py-2 text-[13px] font-medium text-indigo-900 ring-1 ring-amber-300">Match another couple</button>
        </div>
      </div>
    )
  }

  return (
    <div className="pb-6">
      <PageHead title="Kundli Milan" subtitle="Ashtakoota (36 Guna) compatibility for any couple" />
      <form onSubmit={submit} className="mx-4 mt-2 space-y-5 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-amber-200/70">
        <div className="flex items-center justify-between"><span className="text-[12px] text-slate-500">Enter the birth details of both partners</span><PriceBadge tool={tool} /></div>
        <BirthFields label="Male" value={boy} onChange={setBoy} />
        <div className="h-px bg-amber-100" />
        <BirthFields label="Female" value={girl} onChange={setGirl} />
        <motion.button whileTap={{ scale: 0.97 }} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[14px] font-bold text-indigo-950 shadow-md disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Heart className="h-4 w-4" />}{busy ? 'Matching…' : tool?.charge > 0 ? `Check compatibility · ₹${tool.charge}` : 'Check compatibility'}
        </motion.button>
      </form>
    </div>
  )
}

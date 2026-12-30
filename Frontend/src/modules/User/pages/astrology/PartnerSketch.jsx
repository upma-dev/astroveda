import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Loader2, Pencil, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { appAPI, apiError } from '@/services/api'
import api from '@/services/api/axios'
import useApi from '@/shared/hooks/useApi'
import { cn } from '@/shared/utils/cn'
import { PageHead, PriceBadge, BirthFields, emptyPerson } from '@user/components/KundliBits'
import { rememberPerson } from '@user/components/SavedPeople'

export default function PartnerSketch() {
  const [person, setPerson] = useState(emptyPerson)
  const [partner, setPartner] = useState('')
  const [busy, setBusy] = useState(false)
  const [needMoney, setNeedMoney] = useState(false)
  const [r, setR] = useState(null)
  const [saving, setSaving] = useState(false)
  const { data: tools } = useApi('/user/tools')
  const { data: specials } = useApi('/user/specials')
  const heading = specials?.cards?.sketchTitle || 'Partner Sketch'
  const { data: past, reload } = useApi('/user/partner-sketch')
  const tool = tools?.sketch

  const submit = async (e) => {
    e.preventDefault()
    if (!person.dob) return toast.error('Please enter the date of birth')
    if (!partner) return toast.error('Choose whose sketch you want')
    setBusy(true)
    setNeedMoney(false)
    // drawing a picture takes much longer than an ordinary request
    try { setR(await appAPI.post('/user/partner-sketch', { ...person, partner }, { timeout: 130000 })); rememberPerson(person); reload() } catch (err) { setNeedMoney(err?.response?.status === 402); toast.error(apiError(err)); reload() } finally { setBusy(false) }
  }
  const open = async (id) => {
    try { setR(await appAPI.get(`/user/partner-sketch/${id}`)) } catch (err) { toast.error(apiError(err)) }
  }

  // a real link, not the picture itself (data:): the mobile app cannot save that
  const download = async () => {
    setSaving(true)
    try {
      const { key, fileName } = await appAPI.get(`/user/partner-sketch/${r._id}/download-key`)
      const href = new URL(`${api.defaults.baseURL}/public/sketch/${key}/${fileName}`, window.location.origin).href
      const link = Object.assign(document.createElement('a'), { href, download: fileName })
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) { toast.error(apiError(err, 'Could not download the sketch')) } finally { setSaving(false) }
  }

  if (r) {
    return (
      <div className="space-y-3 pb-6">
        <PageHead title={heading} subtitle={r.name ? `For ${r.name}` : 'Your future partner'} />
        <div className="space-y-3 px-4">
          <img src={r.image} alt="Sketch of your future partner" className="w-full rounded-2xl shadow-md ring-1 ring-amber-300" />
          <div className="divide-y divide-amber-100 rounded-2xl bg-white px-4 py-1 ring-1 ring-amber-200">
            {r.traits.map((t) => (
              <div key={t.label} className="py-2.5">
                <p className="text-[11px] text-slate-500">{t.label}</p>
                <p className="text-[13.5px] font-semibold text-indigo-950">{t.value}</p>
              </div>
            ))}
          </div>
          <p className="text-[11.5px] text-slate-500">This is an imagined picture made by AI from astrological traits. It is not a real person or a prediction of anyone's actual face.</p>
          <button onClick={download} disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-900 py-3 text-[14px] font-semibold text-white shadow-md disabled:opacity-60">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Download</button>
          <button onClick={() => setR(null)} className="w-full rounded-xl py-2 text-[13px] font-medium text-indigo-900 ring-1 ring-amber-300">Back</button>
        </div>
      </div>
    )
  }

  return (
    <div className="pb-6">
      <PageHead title={heading} subtitle="An AI pencil sketch of your future partner, from your Kundli" />
      <form onSubmit={submit} className="mx-4 mt-2 space-y-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-amber-200/70">
        <div className="flex items-center justify-between"><span className="text-[12px] text-slate-500">Your birth details (age 18+)</span><PriceBadge tool={tool} /></div>
        <BirthFields value={person} onChange={setPerson} withPlace />
        <div>
          <p className="mb-1 text-[11px] text-slate-500">Whose sketch do you want?</p>
          <div className="grid grid-cols-2 gap-2">
            {[['female', 'Female partner'], ['male', 'Male partner']].map(([k, label]) => (
              <button key={k} type="button" aria-pressed={partner === k} onClick={() => setPartner(k)} className={cn('rounded-xl py-2.5 text-[13px] font-semibold ring-1', partner === k ? 'bg-amber-400 text-indigo-950 ring-amber-400' : 'bg-white text-slate-700 ring-amber-200')}>{label}</button>
            ))}
          </div>
        </div>
        <button disabled={busy || (tool && !tool.enabled)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[14px] font-bold text-indigo-950 shadow-md disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}{busy ? 'Drawing… up to a minute' : tool?.charge > 0 ? `Make my sketch · ₹${tool.charge}` : 'Make my sketch'}
        </button>
        {tool && !tool.enabled && <p className="text-center text-[12px] text-rose-600">Partner sketch is not available right now.</p>}
        {needMoney && <Link to="/user/wallet" className="flex items-center justify-center gap-2 rounded-xl py-2.5 text-[13px] font-semibold text-indigo-900 ring-1 ring-amber-300"><Wallet className="h-4 w-4" />Add money to wallet</Link>}
      </form>
      {past?.length > 0 && (
        <div className="mx-4 mt-4">
          <p className="mb-2 text-[13px] font-semibold text-indigo-950">Your sketches</p>
          <div className="space-y-2">
            {past.map((s) => (
              <button key={s._id} onClick={() => open(s._id)} className="flex w-full items-center justify-between rounded-xl bg-white px-4 py-3 text-left ring-1 ring-amber-200">
                <span className="text-[13px] font-semibold text-slate-900">{s.name || 'Sketch'} · {s.partner} partner</span>
                <span className="text-[11px] text-slate-500">{new Date(s.createdAt).toLocaleDateString('en-IN')}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

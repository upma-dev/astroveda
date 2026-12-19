import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Heart, Loader2, Phone } from 'lucide-react'
import { toast } from 'sonner'
import { appAPI, apiError } from '@/services/api'
import useApi from '@/shared/hooks/useApi'
import { PageHead, PriceBadge, BirthFields, emptyPerson } from '@user/components/KundliBits'
import PdfButton from '@user/components/PdfButton'
import PdfViewer from '@user/components/PdfViewer'
import PastKundlis from '@user/components/PastKundlis'

export default function KundliMilan() {
  const [boy, setBoy] = useState(emptyPerson)
  const [girl, setGirl] = useState(emptyPerson)
  const [busy, setBusy] = useState(false)
  const [params, setParams] = useSearchParams()
  const savedId = params.get('saved')
  const [r, setR] = useState(null)
  const { data: tools } = useApi('/user/tools')
  const tool = tools?.milan

  useEffect(() => {
    if (!savedId) return
    appAPI.get(`/user/kundli/saved/${savedId}`).then(({ input, result }) => { setBoy({ ...emptyPerson, ...input.boy }); setGirl({ ...emptyPerson, ...input.girl }); setR(result) }).catch((e) => toast.error(apiError(e)))
  }, [savedId])

  const submit = async (e) => {
    e.preventDefault()
    if (!boy.dob || !girl.dob) return toast.error('Please enter both dates of birth')
    setBusy(true)
    try { setR(await appAPI.post('/user/kundli/match', { boy, girl })) } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  if (r) {
    return (
      <div className="space-y-3 pb-6">
        <PageHead title="Kundli Milan" subtitle={`${r.boy.name || 'Male'} ♥ ${r.girl.name || 'Female'} · ${r.total} / ${r.max} Guna`} />
        <div className="space-y-3 px-4">
          <PdfViewer url="/user/kundli/match/preview" body={{ boy, girl }} />
          <PdfButton url="/user/kundli/match/pdf" body={{ boy, girl }} fileName="kundli-milan.pdf" />
          <Link to="/user/astrology/astrologers" className="flex items-center justify-center gap-2 rounded-xl bg-brand-900 py-3 text-[14px] font-semibold text-white shadow-md"><Phone className="h-4 w-4" />Consult an astrologer</Link>
          <button onClick={() => { setR(null); setParams({}, { replace: true }) }} className="w-full rounded-xl py-2 text-[13px] font-medium text-indigo-900 ring-1 ring-amber-300">Check another match</button>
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
      <PastKundlis kind="milan" />
    </div>
  )
}

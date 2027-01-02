import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Heart, Loader2, Phone, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { appAPI, apiError } from '@/services/api'
import useApi from '@/shared/hooks/useApi'
import useResultHistory from '@/shared/hooks/useResultHistory'
import { PageHead, PriceBadge, BirthFields, emptyPerson } from '@user/components/KundliBits'
import PdfButton from '@user/components/PdfButton'
import PdfViewer from '@user/components/PdfViewer'
import ShareButton from '@user/components/ShareButton'
import PastKundlis from '@user/components/PastKundlis'
import { rememberPerson } from '@user/components/SavedPeople'
import { LockedTool } from '@user/components/ServiceParts'
import SavedCouples from '@user/components/SavedCouples'
import { askAppRating, RateAppButton } from '@user/components/AppRating'

export default function KundliMilan() {
  const { result: r, input: pair, savedId, show, fill, openSaved, startNew } = useResultHistory()
  const [boy, setBoy] = useState(pair?.boy || emptyPerson)
  const [girl, setGirl] = useState(pair?.girl || emptyPerson)
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const { data: tools } = useApi('/user/tools')
  const tool = tools?.milan

  useEffect(() => {
    if (!savedId || r) return undefined
    let left = false
    appAPI.get(`/user/kundli/saved/${savedId}`).then(({ input, result }) => {
      if (left) return
      const both = { boy: { ...emptyPerson, ...input.boy }, girl: { ...emptyPerson, ...input.girl } }
      setBoy(both.boy)
      setGirl(both.girl)
      fill(both, result)
    }).catch((e) => { if (!left) toast.error(apiError(e)) })
    return () => { left = true }
  }, [savedId, r]) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e) => {
    e.preventDefault()
    if (!boy.dob || !girl.dob) return toast.error('Please enter both dates of birth')
    setBusy(true)
    try { show({ boy, girl }, await appAPI.post('/user/kundli/match', { boy, girl })); rememberPerson({ ...boy, gender: 'male' }); rememberPerson({ ...girl, gender: 'female' }); askAppRating('milan') } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  if (r) {
    return (
      <div className="space-y-3 pb-6">
        <PageHead title="Kundli Milan" subtitle={`${r.boy.name || 'Male'} ♥ ${r.girl.name || 'Female'} · ${r.total} / ${r.max} Guna`} />
        <div className="space-y-3 px-4">
          {/* the same two charts go to the AI, which starts the analysis by itself */}
          <button onClick={() => navigate('/user/astrology/ai', { state: { match: pair, ask: 'Please analyse this Kundli Milan: the score, the strong and weak points, any dosha and what to do about it.' } })} className="flex w-full items-center gap-3 rounded-2xl bg-gradient-to-br from-indigo-950 via-indigo-800 to-violet-700 p-3.5 text-left text-white shadow-lg ring-1 ring-amber-300/50">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-300 text-indigo-950"><Sparkles className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1"><b className="block text-[14px]">Analyse this match with Kundli AI</b><span className="block text-[11.5px] text-indigo-100">Doshas, strengths and remedies from the same birth details</span></span>
            <span className="shrink-0 rounded-full bg-amber-300 px-3 py-1.5 text-[12px] font-bold text-indigo-950">Ask AI</span>
          </button>
          <PdfViewer url="/user/kundli/match/preview" body={pair} />
          <PdfButton url="/user/kundli/match/pdf" body={pair} fileName="kundli-milan.pdf" />
          <ShareButton body={pair} kind="milan" text="Check our Kundli Milan report on Astro Samadhan" />
          <Link to="/user/astrology/astrologers" className="flex items-center justify-center gap-2 rounded-xl bg-brand-900 py-3 text-[14px] font-semibold text-white shadow-md"><Phone className="h-4 w-4" />Consult an astrologer</Link>
          <RateAppButton source="milan" />
          <button onClick={startNew} className="w-full rounded-xl py-2 text-[13px] font-medium text-indigo-900 ring-1 ring-amber-300">Check another match</button>
        </div>
      </div>
    )
  }

  // one made earlier (savedId) still opens
  if (tools?.access?.milan?.locked && !savedId) return <LockedTool name="Kundli Milan" plans={tools.access.milan.plans} />

  return (
    <div className="pb-6">
      <PageHead title="Kundli Milan" subtitle="Ashtakoota (36 Guna) compatibility for any couple" />
      <form onSubmit={submit} className="mx-4 mt-2 space-y-5 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-amber-200/70">
        <SavedCouples onOpen={openSaved} />
        <div className="flex items-center justify-between"><span className="text-[12px] text-slate-500">Enter the birth details of both partners</span><PriceBadge tool={tool} /></div>
        <BirthFields label="Male" gender="male" value={boy} onChange={setBoy} />
        <div className="h-px bg-amber-100" />
        <BirthFields label="Female" gender="female" value={girl} onChange={setGirl} />
        <motion.button whileTap={{ scale: 0.97 }} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[14px] font-bold text-indigo-950 shadow-md disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Heart className="h-4 w-4" />}{busy ? 'Matching…' : tool?.charge > 0 ? `Check compatibility · ₹${tool.charge}` : 'Check compatibility'}
        </motion.button>
      </form>
      <PastKundlis kind="milan" />
    </div>
  )
}

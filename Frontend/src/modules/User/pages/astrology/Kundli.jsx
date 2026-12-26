import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Loader2, Phone, Trash2 } from 'lucide-react'
import KundliIcon from '@user/components/KundliIcon'
import PdfButton from '@user/components/PdfButton'
import PdfViewer from '@user/components/PdfViewer'
import ShareButton from '@user/components/ShareButton'
import PastKundlis from '@user/components/PastKundlis'
import { rememberPerson } from '@user/components/SavedPeople'
import KundliTabs from '@user/components/KundliTabs'
import { say } from '@user/components/KundliExtraTabs'
import { askAppRating, RateAppButton } from '@user/components/AppRating'
import { toast } from 'sonner'
import { appAPI, apiError } from '@/services/api'
import useApi from '@/shared/hooks/useApi'
import { PageHead, PriceBadge, BirthFields, emptyPerson, field } from '@user/components/KundliBits'

export default function Kundli() {
  const [p, setP] = useState(emptyPerson)
  const [params, setParams] = useSearchParams()
  const savedId = params.get('saved')
  const [busy, setBusy] = useState(false)
  const [k, setK] = useState(null)
  const { data: tools } = useApi('/user/tools')
  const tool = tools?.kundli
  useEffect(() => {
    if (!savedId) return
    appAPI.get(`/user/kundli/saved/${savedId}`).then(({ input, result }) => { setP({ name: input.name, dob: input.dob, time: input.time, place: input.place, gender: input.gender || '' }); setK(result) }).catch((e) => toast.error(apiError(e)))
  }, [savedId])

  const [deleting, setDeleting] = useState(false)
  // a Kundli opened from "My past Kundlis" can be deleted from its own screen
  const deleteSaved = async () => {
    if (!window.confirm('Delete this Kundli? It will be removed from your history.')) return
    setDeleting(true)
    try { await appAPI.delete(`/user/kundli/saved/${savedId}`); toast.success('Kundli deleted'); setK(null); setParams({}, { replace: true }) } catch (err) { toast.error(apiError(err)) } finally { setDeleting(false) }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!p.dob) return toast.error('Please enter the date of birth')
    setBusy(true)
    try { setK(await appAPI.post('/user/kundli', p)); rememberPerson(p); askAppRating('kundli') } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  if (k) {
    return (
      <div className="space-y-3 pb-6">
        <PageHead title={k.name ? say(`Kundli of ${k.name}`, `${k.name} की कुंडली`) : say('Kundli', 'कुंडली')} subtitle={`${k.birth.dob}${k.birth.time ? ` · ${k.birth.time}` : ''}${k.birth.place ? ` · ${k.birth.place}` : ''}`} />
        <KundliTabs k={k} person={p} pdf={(
          <>
            <PdfViewer url="/user/kundli/preview" body={p} />
            <PdfButton url="/user/kundli/pdf" body={p} fileName={`kundli-${p.dob}.pdf`} />
            <ShareButton body={p} kind="kundli" text="Check my Kundli report on Astro Samadhan" />
          </>
        )} />
        <div className="space-y-3 px-4 pt-3">
          <Link to="/user/astrology/astrologers" className="flex items-center justify-center gap-2 rounded-xl bg-brand-900 py-3 text-[14px] font-semibold text-white shadow-md"><Phone className="h-4 w-4" />{say('Consult an astrologer', 'ज्योतिषी से परामर्श लें')}</Link>
          <button onClick={() => { setK(null); setParams({}, { replace: true }) }} className="w-full rounded-xl py-2 text-[13px] font-medium text-indigo-900 ring-1 ring-amber-300">{say('Create another Kundli', 'दूसरी कुंडली बनाएँ')}</button>
          <RateAppButton source="kundli" />
          {savedId && <button onClick={deleteSaved} disabled={deleting} className="flex w-full items-center justify-center gap-2 rounded-xl py-2 text-[13px] font-medium text-rose-600 ring-1 ring-rose-200 disabled:opacity-50">{deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}{say('Delete this Kundli', 'यह कुंडली हटाएँ')}</button>}
        </div>
      </div>
    )
  }

  return (
    <div className="pb-6">
      <PageHead title="Kundli AI" subtitle="Generate a birth chart for anyone" />
      <form onSubmit={submit} className="mx-4 mt-2 space-y-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-amber-200/70">
        <div className="flex items-center justify-between"><span className="text-[12px] text-slate-500">Enter your own or anyone else's birth details</span><PriceBadge tool={tool} /></div>
        <BirthFields value={p} onChange={setP} withPlace fillGender />
        <select className={field} aria-label="Gender" value={p.gender || ''} onChange={(e) => setP({ ...p, gender: e.target.value })}><option value="">Gender (optional)</option><option value="male">Male</option><option value="female">Female</option></select>
        <motion.button whileTap={{ scale: 0.97 }} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[14px] font-bold text-indigo-950 shadow-md disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KundliIcon className="h-4 w-4" />}{busy ? 'Generating Kundli…' : tool?.charge > 0 ? `Generate Kundli · ₹${tool.charge}` : 'Generate Kundli'}
        </motion.button>
        <p className="text-center text-[11px] text-slate-400">Saved in your history so you can open it again; you can delete it there.</p>
      </form>
      <PastKundlis kind="kundli" />
    </div>
  )
}

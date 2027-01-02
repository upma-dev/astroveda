import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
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
import useResultHistory from '@/shared/hooks/useResultHistory'
import { LockedTool } from '@user/components/ServiceParts'
import { PageHead, PriceBadge, BirthFields, emptyPerson, field } from '@user/components/KundliBits'

export default function Kundli() {
  const { result: k, input, savedId, tab, show, fill, openTab, startNew, leave } = useResultHistory()
  const [p, setP] = useState(input || emptyPerson)
  const [busy, setBusy] = useState(false)
  const { data: tools } = useApi('/user/tools')
  const tool = tools?.kundli
  useEffect(() => {
    if (!savedId || k) return undefined
    let left = false
    appAPI.get(`/user/kundli/saved/${savedId}`).then(({ input: i, result }) => {
      if (left) return
      const person = { name: i.name, dob: i.dob, time: i.time, place: i.place, gender: i.gender || '' }
      setP(person)
      fill(person, result)
    }).catch((e) => { if (!left) toast.error(apiError(e)) })
    return () => { left = true }
  }, [savedId, k]) // eslint-disable-line react-hooks/exhaustive-deps

  const [deleting, setDeleting] = useState(false)
  // a Kundli opened from "My past Kundlis" can be deleted from its own screen
  const deleteSaved = async () => {
    if (!window.confirm('Delete this Kundli? It will be removed from your history.')) return
    setDeleting(true)
    try { await appAPI.delete(`/user/kundli/saved/${savedId}`); toast.success('Kundli deleted'); leave() } catch (err) { toast.error(apiError(err)) } finally { setDeleting(false) }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!p.dob) return toast.error('Please enter the date of birth')
    setBusy(true)
    try { show(p, await appAPI.post('/user/kundli', p)); rememberPerson(p); askAppRating('kundli') } catch (err) { toast.error(apiError(err)) } finally { setBusy(false) }
  }

  if (k) {
    return (
      <div className="space-y-3 pb-6">
        <PageHead title={k.name ? say(`Kundli of ${k.name}`, `${k.name} की कुंडली`) : say('Kundli', 'कुंडली')} subtitle={`${k.birth.dob}${k.birth.time ? ` · ${k.birth.time}` : ''}${k.birth.place ? ` · ${k.birth.place}` : ''}`} />
        <KundliTabs k={k} person={input} tab={tab} onTab={openTab} pdf={(
          <>
            <PdfViewer url="/user/kundli/preview" body={input} />
            <PdfButton url="/user/kundli/pdf" body={input} fileName={`kundli-${input.dob}.pdf`} />
            <ShareButton body={input} kind="kundli" text="Check my Kundli report on Astro Samadhan" />
          </>
        )} />
        <div className="space-y-3 px-4 pt-3">
          <Link to="/user/astrology/astrologers" className="flex items-center justify-center gap-2 rounded-xl bg-brand-900 py-3 text-[14px] font-semibold text-white shadow-md"><Phone className="h-4 w-4" />{say('Consult an astrologer', 'ज्योतिषी से परामर्श लें')}</Link>
          <button onClick={startNew} className="w-full rounded-xl py-2 text-[13px] font-medium text-indigo-900 ring-1 ring-amber-300">{say('Create another Kundli', 'दूसरी कुंडली बनाएँ')}</button>
          <RateAppButton source="kundli" />
          {savedId && <button onClick={deleteSaved} disabled={deleting} className="flex w-full items-center justify-center gap-2 rounded-xl py-2 text-[13px] font-medium text-rose-600 ring-1 ring-rose-200 disabled:opacity-50">{deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}{say('Delete this Kundli', 'यह कुंडली हटाएँ')}</button>}
        </div>
      </div>
    )
  }

  // one made earlier (savedId) still opens
  if (tools?.access?.kundli?.locked && !savedId) return <LockedTool name="Kundli AI" plans={tools.access.kundli.plans} />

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

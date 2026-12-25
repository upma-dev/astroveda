import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Camera, Hand, Image, Loader2, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { appAPI, apiError } from '@/services/api'
import useApi from '@/shared/hooks/useApi'
import { cn } from '@/shared/utils/cn'
import { PageHead, PriceBadge } from '@user/components/KundliBits'
import PalmCamera from '@user/components/PalmCamera'

/** Phone photos are large: shrink to at most 1280px JPEG before sending. */
async function shrink(file) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
  return { blob, url: canvas.toDataURL('image/jpeg', 0.6) }
}

/** The AI writes **bold** headings; show them as bold. */
const Text = ({ children }) => <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-slate-800">{children.split('**').map((part, i) => (i % 2 ? <b key={i} className="text-indigo-950">{part}</b> : part))}</p>

export default function PalmReading() {
  const [hand, setHand] = useState('right')
  const [photo, setPhoto] = useState(null)
  const [busy, setBusy] = useState(false)
  const [camera, setCamera] = useState(false)
  const [needMoney, setNeedMoney] = useState(false)
  const [r, setR] = useState(null)
  const { data: tools } = useApi('/user/tools')
  const { data: specials } = useApi('/user/specials')
  const heading = specials?.cards?.palmTitle || 'Palm Reading'
  const { data: past, reload } = useApi('/user/palm-reading')
  const tool = tools?.palm

  const use = async (file) => {
    if (!file) return
    try { setPhoto(await shrink(file)) } catch { toast.error('This photo could not be opened. Please try another one.') }
  }
  const pick = (e) => {
    use(e.target.files?.[0])
    e.target.value = ''
  }
  const submit = async () => {
    const body = new FormData()
    body.append('file', photo.blob, 'palm.jpg')
    body.append('hand', hand)
    setBusy(true)
    setNeedMoney(false)
    try { setR(await appAPI.post('/user/palm-reading', body, { timeout: 90000 })); setPhoto(null); reload() } catch (err) { setNeedMoney(err?.response?.status === 402); toast.error(apiError(err)) } finally { setBusy(false) }
  }

  if (r) {
    return (
      <div className="space-y-3 pb-6">
        <PageHead title={heading} subtitle={`Your ${r.hand} hand`} />
        <div className="space-y-3 px-4">
          <div className="rounded-2xl bg-white p-4 ring-1 ring-amber-200"><Text>{r.reading}</Text></div>
          <button onClick={() => setR(null)} className="w-full rounded-xl py-2 text-[13px] font-medium text-indigo-900 ring-1 ring-amber-300">Back</button>
        </div>
      </div>
    )
  }

  return (
    <div className="pb-6">
      <PageHead title={heading} subtitle="An AI reading from a photo of your palm" />
      <div className="mx-4 mt-2 space-y-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-amber-200/70">
        <div className="flex items-center justify-between"><span className="text-[12px] text-slate-500">Open your hand fully, in good light</span><PriceBadge tool={tool} /></div>
        <div className="grid grid-cols-2 gap-2">
          {[['right', 'Right hand'], ['left', 'Left hand']].map(([k, label]) => (
            <button key={k} type="button" aria-pressed={hand === k} onClick={() => setHand(k)} className={cn('rounded-xl py-2.5 text-[13px] font-semibold ring-1', hand === k ? 'bg-amber-400 text-indigo-950 ring-amber-400' : 'bg-white text-slate-700 ring-amber-200')}>{label}</button>
          ))}
        </div>
        <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/60 p-4 text-[13px] font-semibold text-amber-800">
          {photo ? <img src={photo.url} alt="Your palm" className="max-h-72 rounded-xl" /> : <Hand className="h-8 w-8" />}
          <span>{photo ? 'Change photo' : 'Add a photo of your palm'}</span>
          <div className="grid w-full grid-cols-2 gap-2">
            <button type="button" onClick={() => setCamera(true)} className="flex items-center justify-center gap-1.5 rounded-xl bg-white py-2.5 ring-1 ring-amber-300"><Camera className="h-4 w-4" />Take photo</button>
            <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white py-2.5 ring-1 ring-amber-300">
              <Image className="h-4 w-4" />Gallery
              <input type="file" accept="image/*" className="sr-only" onChange={pick} />
            </label>
          </div>
        </div>
        {camera && <PalmCamera onClose={() => setCamera(false)} onCapture={(blob) => { setCamera(false); use(blob) }} />}
        <p className="text-[11px] text-slate-500">Your photo is sent to an AI service to be read. We do not save it.</p>
        <button onClick={submit} disabled={!photo || busy || (tool && !tool.enabled)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3 text-[14px] font-bold text-indigo-950 shadow-md disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Hand className="h-4 w-4" />}{busy ? 'Reading your palm…' : tool?.charge > 0 ? `Read my palm · ₹${tool.charge}` : 'Read my palm'}
        </button>
        {tool && !tool.enabled && <p className="text-center text-[12px] text-rose-600">Palm reading is not available right now.</p>}
        {needMoney && <Link to="/user/wallet" className="flex items-center justify-center gap-2 rounded-xl py-2.5 text-[13px] font-semibold text-indigo-900 ring-1 ring-amber-300"><Wallet className="h-4 w-4" />Add money to wallet</Link>}
      </div>
      {past?.length > 0 && (
        <div className="mx-4 mt-4">
          <p className="mb-2 text-[13px] font-semibold text-indigo-950">Your readings</p>
          <div className="space-y-2">
            {past.map((p) => (
              <button key={p._id} onClick={() => setR(p)} className="flex w-full items-center justify-between rounded-xl bg-white px-4 py-3 text-left ring-1 ring-amber-200">
                <span className="text-[13px] font-semibold capitalize text-slate-900">{p.hand} hand</span>
                <span className="text-[11px] text-slate-500">{new Date(p.createdAt).toLocaleDateString('en-IN')}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

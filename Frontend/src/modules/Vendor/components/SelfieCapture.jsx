import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, RefreshCw, ShieldCheck, X } from 'lucide-react'
import { appAPI, apiError } from '@/services/api'
import { Button } from '@/shared/components/ui'

const TEXT = {
  login: ['Verify it is you', 'Take a live selfie to continue to your account.'],
  online: ['Go online', 'Take a live selfie to start receiving requests.'],
  offline: ['Go offline', 'Take a live selfie to stop receiving requests.'],
}

/** Full-screen live camera. Only the camera can be used, never a saved photo. `onDone(selfieId)` after it is stored. */
export default function SelfieCapture({ purpose, onDone, onClose, closeLabel, endpoint = '/vendor/selfie' }) {
  const video = useRef(null)
  const stream = useRef(null)
  const attempt = useRef(0) // only the newest camera start may use the screen
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const stop = () => { attempt.current += 1; stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null }
  const start = useCallback(async () => {
    stop()
    const mine = attempt.current
    setError(''); setReady(false)
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('The camera works only on https (or localhost) in a browser with camera support')
      const camera = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } }, audio: false })
      // closed or restarted while the browser was opening the camera: switch this one off again
      if (mine !== attempt.current || !video.current) return camera.getTracks().forEach((t) => t.stop())
      stream.current = camera
      video.current.srcObject = camera
      await video.current.play()
      if (mine === attempt.current) setReady(true)
    } catch (e) {
      if (mine !== attempt.current) return
      setError(e.name === 'NotAllowedError' ? 'Camera permission was refused. Allow the camera in your browser settings and try again.' : e.name === 'NotFoundError' ? 'No camera was found on this device.' : e.name === 'NotReadableError' ? 'The camera is being used by another app. Close it and try again.' : e.message)
    }
  }, [])
  useEffect(() => { start(); return stop }, [start])

  const capture = async () => {
    setBusy(true); setError('')
    try {
      const v = video.current
      const scale = Math.min(1, 720 / v.videoWidth)
      const canvas = document.createElement('canvas')
      canvas.width = v.videoWidth * scale
      canvas.height = v.videoHeight * scale
      canvas.getContext('2d').drawImage(v, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.85))
      const form = new FormData()
      form.append('purpose', purpose)
      form.append('file', blob, 'selfie.jpg')
      const { _id } = await appAPI.post(endpoint, form)
      stop()
      await onDone(_id)
    } catch (e) {
      setError(apiError(e))
    } finally {
      setBusy(false)
    }
  }

  const [title, sub] = TEXT[purpose]
  return (
    <div className="fixed inset-0 z-[90] flex justify-center bg-slate-950" role="dialog" aria-modal="true" aria-label={title}>
      <div className="flex h-full w-full max-w-md flex-col items-center gap-3 overflow-y-auto px-5 py-4 text-center text-white">
        <div className="flex w-full items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-400"><ShieldCheck className="h-4 w-4" />Live selfie</span>
          <button onClick={() => { stop(); onClose() }} className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold"><X className="h-4 w-4" />{closeLabel || 'Cancel'}</button>
        </div>
        <div><h2 className="text-xl font-bold">{title}</h2><p className="text-sm text-slate-400">{sub}</p></div>
        <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-3xl bg-slate-900">
          <video ref={video} autoPlay playsInline muted className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />
          <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center"><div className="h-[62%] w-[62%] rounded-[50%] border-2 border-dashed border-emerald-400/80" /></div>
        </div>
        {error && <p className="w-full rounded-xl bg-rose-950/70 px-3 py-2 text-sm text-rose-200">{error}</p>}
        {ready
          ? <Button variant="gold" className="w-full py-3.5" loading={busy} onClick={capture}><Camera className="h-4 w-4" />Take selfie</Button>
          : <Button variant="outline" className="w-full py-3.5" onClick={start}><RefreshCw className="h-4 w-4" />{error ? 'Try the camera again' : 'Starting camera…'}</Button>}
        <p className="text-[11px] text-slate-500">Your photo is seen only by the admin, to confirm it is really you.</p>
      </div>
    </div>
  )
}

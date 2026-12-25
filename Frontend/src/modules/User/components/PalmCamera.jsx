import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, RefreshCw, X } from 'lucide-react'

/** Full-screen live camera (back camera on phones). `onCapture(blob)` gets the clicked JPEG. */
export default function PalmCamera({ onCapture, onClose }) {
  const video = useRef(null)
  const stream = useRef(null)
  const attempt = useRef(0) // only the newest camera start may use the screen
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  const stop = () => { attempt.current += 1; stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null }
  const start = useCallback(async () => {
    stop()
    const mine = attempt.current
    setError(''); setReady(false)
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('The camera works only on https (or localhost). Please choose a photo from the gallery.')
      const camera = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false })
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

  const capture = () => {
    const v = video.current
    const canvas = document.createElement('canvas')
    canvas.width = v.videoWidth
    canvas.height = v.videoHeight
    canvas.getContext('2d').drawImage(v, 0, 0)
    canvas.toBlob((blob) => { stop(); onCapture(blob) }, 'image/jpeg', 0.9)
  }

  return (
    <div className="fixed inset-0 z-[90] flex justify-center bg-slate-950" role="dialog" aria-modal="true" aria-label="Take a photo of your palm">
      <div className="flex h-full w-full max-w-md flex-col items-center gap-3 px-5 py-4 text-center text-white">
        <div className="flex w-full items-center justify-between">
          <span className="text-[13px] font-semibold">Show your open palm</span>
          <button type="button" onClick={onClose} className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold"><X className="h-4 w-4" />Cancel</button>
        </div>
        <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-3xl bg-slate-900">
          <video ref={video} autoPlay playsInline muted className="absolute inset-0 h-full w-full object-cover" />
        </div>
        {error && <p className="w-full rounded-xl bg-rose-950/70 px-3 py-2 text-sm text-rose-200">{error}</p>}
        <button type="button" onClick={ready ? capture : start} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 py-3.5 text-[14px] font-bold text-indigo-950">
          {ready ? <><Camera className="h-4 w-4" />Click photo</> : <><RefreshCw className="h-4 w-4" />{error ? 'Try the camera again' : 'Starting camera…'}</>}
        </button>
      </div>
    </div>
  )
}

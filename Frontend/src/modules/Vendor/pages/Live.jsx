import { useEffect, useRef, useState } from 'react'
import { Radio, Square } from 'lucide-react'
import { toast } from 'sonner'
import { appAPI, apiError } from '@/services/api'
import useApi from '@/shared/hooks/useApi'
import { PageShell, Card, Button, inputClass } from '@/shared/components/ui'
import { broadcast, MAX_VIEWERS } from '@/modules/live/rtc'

export default function Live() {
  const { data } = useApi('/vendor/live')
  const [title, setTitle] = useState('')
  const [live, setLive] = useState(false)
  const [busy, setBusy] = useState(false)
  const [viewers, setViewers] = useState(0)
  const video = useRef(null)
  const session = useRef(null) // { client, tracks, timer }

  const stop = async () => {
    const s = session.current
    session.current = null
    if (!s) return
    clearInterval(s.timer)
    s.stopSending?.()
    s.tracks?.forEach((t) => { t.stop(); t.close?.() })
    if (video.current) video.current.innerHTML = ''
    setViewers(0)
    await s.client?.leave().catch(() => {})
    await appAPI.post('/vendor/live/end').catch(() => {})
    setLive(false)
  }
  useEffect(() => () => { stop() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const start = async () => {
    setBusy(true)
    try {
      // ask for camera and microphone first, so users never see a live with nothing in it
      if (data?.provider === 'agora') {
        const AgoraRTC = (await import('agora-rtc-sdk-ng')).default
        const tracks = await AgoraRTC.createMicrophoneAndCameraTracks()
        session.current = { tracks }
        const { agora } = await appAPI.post('/vendor/live/start', { title })
        const client = AgoraRTC.createClient({ mode: 'live', codec: 'vp8' })
        session.current.client = client
        await client.setClientRole('host')
        await client.join(agora.appId, agora.channel, agora.token, agora.uid)
        await client.publish(tracks)
        tracks[1].play(video.current)
      } else {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: { width: 480, height: 360, frameRate: 20 } })
        session.current = { tracks: stream.getTracks() }
        const d = await appAPI.post('/vendor/live/start', { title })
        const own = Object.assign(document.createElement('video'), { muted: true, autoplay: true, playsInline: true, className: 'h-full w-full object-cover', srcObject: stream })
        video.current.replaceChildren(own)
        session.current.stopSending = broadcast({ liveId: d.id, stream, iceServers: d.iceServers, onCount: setViewers })
      }
      session.current.timer = setInterval(() => appAPI.post('/vendor/live/ping').catch(() => {}), 30000)
      setLive(true)
    } catch (e) {
      await stop()
      toast.error(apiError(e, 'Could not start. Allow the camera and microphone, then try again.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageShell title="Go Live" subtitle="Talk to many users at once on video">
      <Card>
        {data?.provider === 'webrtc' && <p className="mb-3 rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-900">Up to {MAX_VIEWERS} people can watch. Use good Wi-Fi and keep this screen open.</p>}
        {/* never taller than the screen; the camera picture is kept inside this box, whatever its size */}
        <div className="relative h-[55vh] max-h-[460px] min-h-[220px] w-full overflow-hidden rounded-xl bg-slate-900">
          <div ref={video} className="absolute inset-0 [&>*]:!h-full [&>*]:!w-full" />
          {live && (
            <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 bg-gradient-to-b from-black/70 to-transparent p-3">
              <span className="rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white">● LIVE{data?.provider === 'webrtc' && ` · ${viewers} watching`}</span>
              <Button variant="danger" onClick={stop}><Square className="h-4 w-4" />End live</Button>
            </div>
          )}
        </div>
        {!live && <div className="mt-3 flex flex-col gap-3 sm:flex-row"><input className={inputClass} maxLength={80} placeholder="What is today's live about?" value={title} onChange={(e) => setTitle(e.target.value)} /><Button variant="gold" loading={busy} disabled={!data} onClick={start}><Radio className="h-4 w-4" />Go live</Button></div>}
      </Card>
    </PageShell>
  )
}

import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Mic, MicOff, PhoneOff, Sparkles, Video, VideoOff } from 'lucide-react'
import { appAPI } from '@/services/api'
import { emitAck, getSocket } from '@/realtime/socket'
import { startRingback, stopRingtone } from '@/realtime/sounds'
import { cn } from '@/shared/utils/cn'
import { partnerBase } from '@/shared/utils/partnerBase'
import KundliDesk from '@/modules/Vendor/components/KundliDesk'

const backPath = (role) => (role === 'vendor' ? `${partnerBase()}/consultations` : '/user/astrology/sessions')
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
const mediaError = (e) =>
  e?.name === 'NotAllowedError' ? 'Allow microphone / camera access in your browser, then try again.'
  : e?.name === 'NotFoundError' ? 'No microphone or camera was found on this device.'
  : e?.message || 'Could not start the call.'

/** Put a media element into a container, replacing whatever was there. */
const mount = (box, el) => { if (!box) return; box.replaceChildren(el) }
const videoEl = (stream, muted) => {
  const v = document.createElement('video')
  v.autoplay = true; v.playsInline = true; v.muted = muted; v.srcObject = stream
  v.className = 'h-full w-full object-cover'
  return v
}

/**
 * Audio / video call screen for the user and vendor apps.
 * Agora is the primary provider; if it can't connect (or isn't configured) the call runs peer-to-peer over WebRTC,
 * signalled through the same Socket.IO connection.
 */
export default function CallScreen({ role }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const base = `/${role}`
  const [phase, setPhase] = useState('loading') // loading | ringing | connecting | live | ended | error
  const [info, setInfo] = useState(null)
  const [note, setNote] = useState('')
  const [remoteHere, setRemoteHere] = useState(false)
  const [muted, setMuted] = useState(false)
  const [camOff, setCamOff] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [via, setVia] = useState('')
  const [kundli, setKundli] = useState(false)
  const engineRef = useRef(null)
  const localBox = useRef(null)
  const remoteBox = useRef(null)
  const goBack = useCallback(() => navigate(backPath(role), { replace: true }), [navigate, role])

  useEffect(() => {
    let dead = false
    const socket = getSocket(role)
    let engine = null
    const buffered = []

    const closeEngine = async () => { const e = engine; engine = null; engineRef.current = null; try { await e?.close?.() } catch { /* already closed */ } }
    const finish = (text) => { if (dead) return; stopRingtone(); setNote(text); setPhase('ended'); closeEngine(); setTimeout(() => !dead && goBack(), 2200) }
    const deliver = (d) => (engine?.signal ? engine.signal(d) : buffered.push(d))

    // ---------- Agora ----------
    const startAgora = async (j) => {
      const AgoraRTC = (await import('agora-rtc-sdk-ng')).default
      AgoraRTC.setLogLevel(3)
      const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' })
      client.on('user-published', async (user, type) => {
        await client.subscribe(user, type)
        if (type === 'video') { const el = document.createElement('div'); el.className = 'h-full w-full'; mount(remoteBox.current, el); user.videoTrack.play(el) }
        if (type === 'audio') user.audioTrack.play()
        if (!dead) setRemoteHere(true)
      })
      client.on('user-left', () => !dead && setRemoteHere(false))
      await client.join(j.agora.appId, j.agora.channel, j.agora.token, j.agora.uid)
      const tracks = []
      const mic = await AgoraRTC.createMicrophoneAudioTrack(); tracks.push(mic)
      let cam = null
      if (j.mode === 'video') {
        cam = await AgoraRTC.createCameraVideoTrack(); tracks.push(cam)
        const el = document.createElement('div'); el.className = 'h-full w-full'; mount(localBox.current, el); cam.play(el)
      }
      await client.publish(tracks)
      return {
        setMuted: (m) => mic.setEnabled(!m), setCamOff: (o) => cam?.setEnabled(!o),
        close: async () => { tracks.forEach((t) => { t.stop(); t.close() }); await client.leave() },
      }
    }

    // ---------- WebRTC fallback ----------
    const startWebrtc = async (j) => {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: j.mode === 'video' })
      const pc = new RTCPeerConnection({ iceServers: j.iceServers })
      stream.getTracks().forEach((t) => pc.addTrack(t, stream))
      if (j.mode === 'video') mount(localBox.current, videoEl(stream, true))
      const remote = videoEl(null, false) // a <video> plays audio-only streams too
      mount(remoteBox.current, remote)
      // the real incoming stream is attached when it arrives: an empty one filled later stays paused (silent audio calls)
      pc.ontrack = (e) => {
        const stream = e.streams[0] || new MediaStream([e.track])
        if (remote.srcObject !== stream) remote.srcObject = stream
        remote.play().catch(() => {})
        if (!dead) setRemoteHere(true)
      }
      const send = (data) => emitAck(socket, 'webrtc:signal', { callId: id, data }).catch(() => {})
      pc.onicecandidate = (e) => e.candidate && send({ candidate: e.candidate })
      pc.onconnectionstatechange = () => {
        if (dead) return
        if (pc.connectionState === 'connected') { setNote(''); setPhase('live') }
        if (pc.connectionState === 'disconnected') setNote('Reconnecting…')
        if (pc.connectionState === 'failed') { setNote('Connection failed. This network may block direct calls.'); pc.restartIce?.() }
      }
      let peerReady = false, offered = false
      const queued = []
      const flush = async () => { while (queued.length) await pc.addIceCandidate(queued.shift()).catch(() => {}) }
      const maybeOffer = async () => {
        if (j.me !== 'caller' || !peerReady || offered) return
        offered = true
        const o = await pc.createOffer(); await pc.setLocalDescription(o); send({ type: 'offer', sdp: o.sdp })
      }
      const api = {
        signal: async (d) => {
          if (d.type === 'ready') { peerReady = true; await maybeOffer() }
          else if (d.type === 'offer') { await pc.setRemoteDescription({ type: 'offer', sdp: d.sdp }); await flush(); const a = await pc.createAnswer(); await pc.setLocalDescription(a); send({ type: 'answer', sdp: a.sdp }) }
          else if (d.type === 'answer') { await pc.setRemoteDescription({ type: 'answer', sdp: d.sdp }); await flush() }
          else if (d.candidate) { if (pc.remoteDescription) await pc.addIceCandidate(d.candidate).catch(() => {}); else queued.push(d.candidate) }
        },
        setMuted: (m) => stream.getAudioTracks().forEach((t) => { t.enabled = !m }),
        setCamOff: (o) => stream.getVideoTracks().forEach((t) => { t.enabled = !o }),
        close: () => { stream.getTracks().forEach((t) => t.stop()); pc.close() },
      }
      if (j.me === 'callee') send({ type: 'ready' }) // the caller sends the offer once the callee is listening
      return api
    }

    const connect = async (j) => {
      stopRingtone()
      setPhase('connecting'); setNote('Connecting…'); setVia(j.provider)
      try {
        engine = j.provider === 'agora' ? await startAgora(j) : await startWebrtc(j)
        if (dead) return closeEngine()
        engineRef.current = engine
        while (buffered.length) engine.signal?.(buffered.shift())
        if (j.provider === 'agora') { setNote(''); setPhase('live') }
      } catch (e) {
        if (dead) return
        if (j.provider === 'agora') {
          // Agora failed on this device: tell the server, both sides then switch to WebRTC (see call:fallback below).
          setNote('Switching to backup connection…')
          await closeEngine()
          appAPI.post(`${base}/calls/${id}/fallback`).catch(() => { setPhase('error'); setNote(mediaError(e)) })
        } else {
          setPhase('error'); setNote(mediaError(e))
          appAPI.post(`${base}/calls/${id}/end`).catch(() => {})
        }
      }
    }

    const boot = async () => {
      try {
        const j = await appAPI.get(`${base}/calls/${id}/join`)
        if (dead) return
        setInfo(j)
        if (j.status === 'ringing' && j.me === 'caller') { setPhase('ringing'); setNote('Calling…'); startRingback() }
        else await connect(j)
      } catch (e) {
        if (!dead) { setPhase('error'); setNote(e?.response?.data?.message || 'This call has ended.') }
      }
    }

    const onAnswered = () => boot()
    const onDeclined = () => finish('Call declined')
    const onMissed = () => finish('No answer')
    const onEnded = () => finish('Call ended')
    const onFallback = async () => { await closeEngine(); setRemoteHere(false); boot() }
    const onSignal = (p) => p.callId === id && deliver(p.data)
    socket.on('call:answered', onAnswered)
    socket.on('call:declined', onDeclined)
    socket.on('call:missed', onMissed)
    socket.on('call:ended', onEnded)
    socket.on('call:fallback', onFallback)
    socket.on('webrtc:signal', onSignal)
    boot()

    return () => {
      dead = true
      stopRingtone()
      socket.off('call:answered', onAnswered); socket.off('call:declined', onDeclined); socket.off('call:missed', onMissed)
      socket.off('call:ended', onEnded); socket.off('call:fallback', onFallback); socket.off('webrtc:signal', onSignal)
      closeEngine()
    }
  }, [id, role, base, goBack])

  useEffect(() => {
    if (phase !== 'live') return undefined
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [phase])

  const hangUp = async () => {
    stopRingtone()
    await appAPI.post(`${base}/calls/${id}/end`).catch(() => {})
    goBack()
  }
  const toggleMute = () => { engineRef.current?.setMuted(!muted); setMuted((m) => !m) }
  const toggleCam = () => { engineRef.current?.setCamOff(!camOff); setCamOff((c) => !c) }

  const video = info?.mode === 'video'
  const status = phase === 'live' ? (remoteHere ? mmss(seconds) : 'Waiting for the other person…') : note || 'Loading…'

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-brand-950 text-white">
      {/* remote video fills the screen; audio calls show the avatar instead */}
      <div ref={remoteBox} className={cn('absolute inset-0', !(video && remoteHere) && 'hidden')} />
      {!(video && remoteHere) && (
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="relative flex h-44 w-44 items-center justify-center">
            {(phase === 'ringing' || phase === 'connecting') && [0, 0.6].map((d) => <motion.span key={d} className="absolute inset-0 rounded-full border border-amber-400/50" animate={{ scale: [0.7, 1.4], opacity: [0.6, 0] }} transition={{ duration: 2, repeat: Infinity, delay: d }} />)}
            <span className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 font-[Outfit] text-5xl font-semibold text-indigo-950">{(info?.peer?.name || '?')[0].toUpperCase()}</span>
          </div>
          <h1 className="mt-6 font-[Outfit] text-2xl font-semibold">{info?.peer?.name || ' '}</h1>
          <p className={cn('mt-2 text-sm', phase === 'error' ? 'text-rose-300' : 'text-white/70')}>{status}</p>
        </div>
      )}

      {video && remoteHere && (
        <div className="relative z-10 p-4 text-center"><p className="font-[Outfit] text-lg font-semibold drop-shadow">{info?.peer?.name}</p><p className="text-sm text-white/80 drop-shadow">{status}</p></div>
      )}
      {video && <div ref={localBox} className={cn('absolute bottom-28 right-4 z-10 h-36 w-24 overflow-hidden rounded-xl border border-white/20 bg-black shadow-xl', camOff && 'opacity-40')} />}

      <div className="relative z-10 mt-auto pb-10">
        {role === 'vendor' && info?.booking && phase !== 'ended' && phase !== 'error' && (
          <div className="mb-4 flex justify-center"><button onClick={() => setKundli(true)} className="flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 text-sm font-semibold text-indigo-950 shadow-lg"><Sparkles className="h-4 w-4" />Analyze Kundli</button></div>
        )}
        {kundli && <KundliDesk bookingId={info.booking} onClose={() => setKundli(false)} status={phase === 'live' ? mmss(seconds) : null} />}
        {via && phase === 'live' && <p className="mb-3 text-center text-[11px] uppercase tracking-widest text-white/40">{via === 'agora' ? 'Agora' : 'Backup connection (WebRTC)'}</p>}
        <div className="flex items-center justify-center gap-5">
          {phase === 'error' || phase === 'ended' ? (
            <button onClick={goBack} className="rounded-full bg-white/15 px-8 py-3 text-sm font-medium">Back</button>
          ) : (
            <>
              <button onClick={toggleMute} disabled={phase !== 'live'} aria-label={muted ? 'Unmute' : 'Mute'} className={cn('flex h-14 w-14 items-center justify-center rounded-full disabled:opacity-40', muted ? 'bg-white text-indigo-950' : 'bg-white/15')}>{muted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}</button>
              {video && <button onClick={toggleCam} disabled={phase !== 'live'} aria-label="Toggle camera" className={cn('flex h-14 w-14 items-center justify-center rounded-full disabled:opacity-40', camOff ? 'bg-white text-indigo-950' : 'bg-white/15')}>{camOff ? <VideoOff className="h-6 w-6" /> : <Video className="h-6 w-6" />}</button>}
              <button onClick={hangUp} aria-label="End call" className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-600 shadow-lg shadow-rose-900/50"><PhoneOff className="h-7 w-7" /></button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

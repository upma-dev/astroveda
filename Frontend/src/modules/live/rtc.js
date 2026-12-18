/**
 * Free live video without any video service: the astrologer's phone sends the picture straight to each viewer (WebRTC).
 * Our server only passes the small connection messages. Good for about 10 viewers.
 */
import { getSocket, emitAck } from '@/realtime/socket'

export const MAX_VIEWERS = 10

/** Runs one message after another, so a candidate is never handled before the offer or answer it belongs to. */
const queue = () => { let chain = Promise.resolve(); return (job) => { chain = chain.then(job).catch((e) => console.error('live:', e)) } }

/** Astrologer side. Returns stop(). */
export const broadcast = ({ liveId, stream, iceServers, onCount }) => {
  const socket = getSocket('vendor')
  const peers = new Map() // viewer id -> RTCPeerConnection
  const run = queue()
  const send = (to, data) => emitAck(socket, 'live:signal', { liveId, to, data }).catch(() => {})
  const drop = (id) => { peers.get(id)?.close(); peers.delete(id); onCount?.(peers.size) }

  const onSignal = ({ liveId: of, from, data }) => run(async () => {
    if (of !== liveId) return
    if (data.type === 'hello') {
      drop(from)
      if (peers.size >= MAX_VIEWERS) { send(from, { type: 'full' }); return }
      const pc = new RTCPeerConnection({ iceServers })
      peers.set(from, pc)
      onCount?.(peers.size)
      stream.getTracks().forEach((t) => pc.addTrack(t, stream))
      pc.onicecandidate = (e) => e.candidate && send(from, { type: 'ice', candidate: e.candidate })
      pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState) && peers.get(from) === pc) drop(from) }
      await pc.setLocalDescription(await pc.createOffer())
      send(from, { type: 'offer', sdp: pc.localDescription })
    } else if (data.type === 'answer') await peers.get(from)?.setRemoteDescription(data.sdp)
    else if (data.type === 'ice') await peers.get(from)?.addIceCandidate(data.candidate)
    else if (data.type === 'bye') drop(from)
  })
  socket.on('live:signal', onSignal)

  return () => {
    for (const id of peers.keys()) send(id, { type: 'end' })
    peers.forEach((pc) => pc.close())
    peers.clear()
    socket.off('live:signal', onSignal)
  }
}

/** Viewer side. Returns stop(). */
export const watch = ({ liveId, iceServers, onStream, onNote }) => {
  const socket = getSocket('user')
  const run = queue()
  let pc = null
  const send = (data) => emitAck(socket, 'live:signal', { liveId, data })

  const onSignal = ({ liveId: of, data }) => run(async () => {
    if (of !== liveId) return
    if (data.type === 'offer') {
      pc?.close()
      pc = new RTCPeerConnection({ iceServers })
      pc.ontrack = (e) => onStream(e.streams[0])
      pc.onicecandidate = (e) => e.candidate && send({ type: 'ice', candidate: e.candidate }).catch(() => {})
      pc.onconnectionstatechange = () => { if (pc?.connectionState === 'failed') onNote('Could not connect on this network. Try Wi-Fi.') }
      await pc.setRemoteDescription(data.sdp)
      await pc.setLocalDescription(await pc.createAnswer())
      await send({ type: 'answer', sdp: pc.localDescription })
    } else if (data.type === 'ice') await pc?.addIceCandidate(data.candidate)
    else if (data.type === 'full') onNote('This live is full right now. Please try again in a while.')
    else if (data.type === 'end') { pc?.close(); onNote('This live has ended.') }
  })
  socket.on('live:signal', onSignal)
  send({ type: 'hello' }).catch((e) => onNote(e.message || 'Could not join this live'))

  return () => {
    send({ type: 'bye' }).catch(() => {})
    socket.off('live:signal', onSignal)
    pc?.close()
  }
}

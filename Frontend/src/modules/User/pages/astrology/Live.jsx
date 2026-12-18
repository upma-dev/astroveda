import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { appAPI, apiError } from '@/services/api'
import useApi from '@/shared/hooks/useApi'
import { Avatar, Spinner, ErrorNote, Empty } from '@user/components/common'
import { PageHead } from '@user/components/KundliBits'
import { watch } from '@/modules/live/rtc'

/** Everyone who is live right now. The list is read again every 20 seconds while the page is open. */
function LiveList() {
  const { data, loading, error, reload } = useApi('/user/live')
  useEffect(() => { const t = setInterval(reload, 20000); return () => clearInterval(t) }, [reload])
  return (
    <div className="pb-6">
      <PageHead title="Live" subtitle="Astrologers on video right now" />
      <div className="space-y-3 px-4">
        {loading && !data && <Spinner />}
        {error && <ErrorNote message={error} onRetry={reload} />}
        {data?.length === 0 && <Empty>No astrologer is live right now. Please check again later.</Empty>}
        {data?.map((l) => (
          <Link key={l._id} to={`/user/astrology/live/${l._id}`} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-amber-200/70">
            <Avatar src={l.astrologer.imageUrl} name={l.astrologer.name} size={56} className="!rounded-full ring-2 ring-rose-500" />
            <span className="min-w-0 flex-1"><b className="block truncate text-sm text-slate-900">{l.astrologer.name}</b><span className="block truncate text-xs text-slate-500">{l.title || l.astrologer.category}</span></span>
            <span className="rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white">Watch</span>
          </Link>
        ))}
      </div>
    </div>
  )
}

export default function Live() {
  const { id } = useParams()
  return id ? <Watch id={id} /> : <LiveList />
}

function Watch({ id }) {
  const video = useRef(null)
  const [info, setInfo] = useState(null)
  const [note, setNote] = useState('Joining…')

  useEffect(() => {
    let gone = false
    let client = null
    let stopWatching = null
    ;(async () => {
      try {
        const d = await appAPI.post(`/user/live/${id}/join`)
        if (gone) return
        setInfo(d)
        if (d.provider === 'webrtc') {
          const el = Object.assign(document.createElement('video'), { autoplay: true, playsInline: true, controls: true, className: 'h-full w-full object-cover' })
          video.current.replaceChildren(el)
          stopWatching = watch({ liveId: id, iceServers: d.iceServers, onStream: (stream) => { if (el.srcObject !== stream) el.srcObject = stream; setNote(''); el.play().catch(() => setNote('')) }, onNote: setNote })
          return
        }
        const AgoraRTC = (await import('agora-rtc-sdk-ng')).default
        client = AgoraRTC.createClient({ mode: 'live', codec: 'vp8' })
        await client.setClientRole('audience')
        client.on('user-published', async (user, type) => {
          await client.subscribe(user, type)
          if (type === 'video') { setNote(''); user.videoTrack.play(video.current) } else user.audioTrack.play()
        })
        client.on('user-left', () => setNote('This live has ended.'))
        await client.join(d.agora.appId, d.agora.channel, d.agora.token, d.agora.uid)
        if (gone) client.leave()
      } catch (e) {
        if (!gone) setNote(apiError(e, 'Could not join this live'))
      }
    })()
    return () => { gone = true; stopWatching?.(); client?.leave().catch(() => {}) }
  }, [id])

  return (
    <div className="pb-6">
      <PageHead title={info?.astrologer?.name || 'Live'} subtitle={info?.title || 'Live video'} />
      <div className="relative mx-4 aspect-[3/4] overflow-hidden rounded-2xl bg-slate-900">
        <div ref={video} className="h-full w-full" />
        {note && <p className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-white">{note}</p>}
      </div>
      {info && <Link to={`/user/astrology/astrologers/${info.astrologer._id}`} className="mx-4 mt-3 block rounded-xl bg-amber-400 py-3 text-center text-sm font-bold text-indigo-950">Consult {info.astrologer.name} privately</Link>}
    </div>
  )
}

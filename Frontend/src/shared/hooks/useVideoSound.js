import { useEffect, useRef, useState } from 'react'

const open = [] // videos on the screen; only the one opened last plays, so two are never heard together

/**
 * Plays a <video ref={video}> with its sound on, until the user turns it off. Without a tap first (the page was just opened)
 * the browser refuses sound: then it plays silently and the first tap anywhere turns the sound on.
 */
export default function useVideoSound(src, startMuted = false) {
  const video = useRef(null)
  const [muted, setMuted] = useState(startMuted)
  const blocked = useRef(false) // the browser refused the sound

  useEffect(() => {
    const v = video.current
    if (!v) return undefined
    open.at(-1)?.pause()
    open.push(v)
    return () => {
      open.splice(open.indexOf(v), 1)
      if (!document.hidden) open.at(-1)?.play().catch(() => {})
    }
  }, [src])

  useEffect(() => {
    const v = video.current
    if (!v) return undefined
    let gone = false
    const play = () => {
      v.muted = muted
      if (open.at(-1) !== v) return
      v.play().catch((e) => { if (!gone && !muted && e.name === 'NotAllowedError') { blocked.current = true; setMuted(true) } })
    }
    const seen = () => (document.hidden ? v.pause() : play()) // no sound from an app that is in the background
    if (!document.hidden) play()
    document.addEventListener('visibilitychange', seen)
    return () => { gone = true; document.removeEventListener('visibilitychange', seen) }
  }, [muted, src])

  useEffect(() => {
    const tap = () => { if (blocked.current) { blocked.current = false; setMuted(false) } }
    window.addEventListener('click', tap)
    return () => window.removeEventListener('click', tap)
  }, [])

  return { video, muted, toggle: () => setMuted((m) => !m) }
}

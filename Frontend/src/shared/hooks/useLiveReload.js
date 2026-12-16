import { useEffect, useRef } from 'react'
import { useRealtime } from '@/realtime/RealtimeProvider'

/**
 * Re-runs `reload` when something happens on the server (a new notification arrives through the socket),
 * at most once every `wait` ms. This replaces timers that asked the API again and again.
 */
export default function useLiveReload(reload, wait = 1500) {
  const rt = useRealtime()
  const latest = rt?.items?.[0]?._id
  const first = useRef(true)
  const fn = useRef(reload)
  fn.current = reload
  useEffect(() => {
    if (first.current) { first.current = false; return }
    const t = setTimeout(() => fn.current?.(), wait)
    return () => clearTimeout(t)
  }, [latest, wait])
}

import { useEffect, useRef } from 'react'
import { getSocket } from '@/realtime/socket'

/** Calls `onChange(astrologerId, isOnline)` when an astrologer goes online / offline, and `onBusy(astrologerId, busy)` when they start or end a live consultation. Lists update by themselves, no polling. */
export default function usePresence(onChange, onBusy) {
  const fn = useRef(onChange)
  fn.current = onChange
  const busy = useRef(onBusy)
  busy.current = onBusy
  useEffect(() => {
    const s = getSocket('user')
    const h = (p) => fn.current?.(p.id, p.isOnline)
    const b = (p) => busy.current?.(p.id, p.busy)
    s.on('astrologer:presence', h)
    s.on('astrologer:busy', b)
    return () => { s.off('astrologer:presence', h); s.off('astrologer:busy', b) }
  }, [])
}

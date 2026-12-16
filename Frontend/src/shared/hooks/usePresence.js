import { useEffect, useRef } from 'react'
import { getSocket } from '@/realtime/socket'

/** Calls `onChange(astrologerId, isOnline)` when an astrologer goes online / offline. Lists update by themselves, no polling. */
export default function usePresence(onChange) {
  const fn = useRef(onChange)
  fn.current = onChange
  useEffect(() => {
    const s = getSocket('user')
    const h = (p) => fn.current?.(p.id, p.isOnline)
    s.on('astrologer:presence', h)
    return () => s.off('astrologer:presence', h)
  }, [])
}

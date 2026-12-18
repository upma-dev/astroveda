import { useEffect } from 'react'

// only trouble on the server or the network can fix itself; "not found" or "not allowed" never will
const PASSING = /reach the server|status code 5\d\d|timeout|network/i

/** Calls `retry` again every 5 seconds while the screen shows a server or network error. */
export default function useAutoRetry(message, retry) {
  useEffect(() => {
    if (!retry || !PASSING.test(message || '')) return undefined
    const t = setTimeout(retry, 5000)
    return () => clearTimeout(t)
  }, [message, retry])
}

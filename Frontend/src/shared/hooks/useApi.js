import { useCallback, useEffect, useRef, useState } from 'react'
import { appAPI, apiError } from '@/services/api'

/** GET a path; re-fetches when `path` or the serialised params change. */
export default function useApi(path, params, { enabled = true } = {}) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState('')
  const seq = useRef(0)
  const key = JSON.stringify(params || {})

  const load = useCallback(async () => {
    if (!enabled) return
    const id = ++seq.current
    setLoading(true)
    setError('')
    try {
      const d = await appAPI.get(path, JSON.parse(key))
      if (id === seq.current) setData(d)
    } catch (e) {
      if (id === seq.current) setError(apiError(e, 'Failed to load'))
    } finally {
      if (id === seq.current) setLoading(false)
    }
  }, [path, key, enabled])

  useEffect(() => { load() }, [load])
  return { data, loading, error, reload: load, setData }
}

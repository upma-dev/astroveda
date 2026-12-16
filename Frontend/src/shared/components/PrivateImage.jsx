import { useEffect, useState } from 'react'
import api from '@/services/api/axios'

/**
 * The address to show a picture with. An encrypted document ("enc:…") is fetched with the person's login and turned
 * into a temporary address; anything else is used as it is. `base`: '/admin', '/vendor' or '/auth/partner'.
 */
function useImageSrc(value, base, token) {
  const secret = typeof value === 'string' && value.startsWith('enc:')
  const [src, setSrc] = useState('')
  useEffect(() => {
    if (!secret) return
    let alive = true
    let made = ''
    setSrc('')
    api.get(`${base}/private/${value.slice(4)}`, { responseType: 'blob', ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}) })
      .then((r) => { if (alive) { made = URL.createObjectURL(r.data); setSrc(made) } })
      .catch(() => {})
    return () => { alive = false; if (made) URL.revokeObjectURL(made) }
  }, [value, base, token, secret])
  return secret ? src : value
}

export default function PrivateImage({ value, base, token, alt = '', className }) {
  const src = useImageSrc(value, base, token)
  return src ? <img src={src} alt={alt} className={className} /> : <span className={`block animate-pulse bg-slate-200 ${className || ''}`} />
}

/** A link (with any content) that opens the picture in a new tab. */
export function PrivateLink({ value, base, className, children }) {
  const src = useImageSrc(value, base)
  return <a href={src || undefined} target="_blank" rel="noreferrer" className={className}>{typeof children === 'function' ? children(src) : children}</a>
}

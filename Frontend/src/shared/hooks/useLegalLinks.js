import { useEffect, useState } from 'react'
import { publicAPI } from '@/services/api'

const FALLBACK = [{ slug: 'terms', title: 'Terms & Conditions' }, { slug: 'privacy', title: 'Privacy Policy' }, { slug: 'refund', title: 'Refund & Cancellation Policy' }]
let cache = null

/** The legal pages the admin manages (Terms, Privacy, Refund), as [{ slug, title }] for links in footers and menus. */
export default function useLegalLinks() {
  const [links, setLinks] = useState(cache || FALLBACK)
  useEffect(() => {
    if (cache) return undefined
    let alive = true
    publicAPI.legalList().then((l) => { cache = l; if (alive) setLinks(l) }).catch(() => {})
    return () => { alive = false }
  }, [])
  return links
}

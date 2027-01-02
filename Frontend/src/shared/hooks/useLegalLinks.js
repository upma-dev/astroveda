import { useEffect, useState } from 'react'
import { publicAPI } from '@/services/api'

const FALLBACK = [{ slug: 'terms', title: 'Terms & Conditions' }, { slug: 'privacy', title: 'Privacy Policy' }, { slug: 'refund', title: 'Refund & Cancellation Policy' }, { slug: 'support', title: 'Contact us' }]
const cache = {}
const asked = {}

// each app shows its own set of pages
const audienceHere = () => {
  const path = window.location.pathname
  if (path.startsWith('/user')) return 'customer'
  if (path.startsWith('/astrologer')) return 'astrologer'
  if (path.startsWith('/vendor')) return 'vendor'
  return 'website'
}
const withLinks = (list, audience) => list.map((l) => ({ ...l, to: audience === 'website' ? `/${l.slug}` : `/legal/${audience}/${l.slug}` }))

/** The legal pages the admin manages (Terms, Privacy, Refund, Support) for this app, as [{ slug, title, to }]. */
export default function useLegalLinks() {
  const audience = audienceHere()
  const [links, setLinks] = useState(() => withLinks(cache[audience] || FALLBACK, audience))
  useEffect(() => {
    let alive = true
    if (cache[audience]) { setLinks(withLinks(cache[audience], audience)); return undefined }
    asked[audience] ||= publicAPI.legalList(audience).finally(() => { delete asked[audience] })
    asked[audience].then((l) => { cache[audience] = l; if (alive) setLinks(withLinks(l, audience)) }).catch(() => {})
    return () => { alive = false }
  }, [audience])
  return links
}

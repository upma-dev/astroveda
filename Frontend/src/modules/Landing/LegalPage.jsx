import { useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { publicAPI } from '@/services/api'
import LegalText from '@/shared/components/LegalText'
import PublicPage from './PublicPage'
import { formatDate } from '@/shared/utils/format'

const HOMES = { customer: '/user', astrologer: '/astrologer', vendor: '/vendor' }

/** /terms, /privacy, /refund and /support (SupportPage): the text is written in Admin > Global > Legal pages. */
export default function LegalPage({ slug: fixed, audience: whose, children }) {
  const params = useParams()
  const { hash } = useLocation()
  const slug = fixed || params.slug
  const audience = whose || params.audience || 'website'
  const inApp = Boolean(params.audience) // /legal/customer/… is opened from inside an app: no website footer there
  const [page, setPage] = useState(null)
  const [footer, setFooter] = useState({})
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    setPage(null); setError('')
    publicAPI.legalPage(slug, audience).then((p) => { if (alive) { setPage(p); document.title = `${p.title} · Astro Samadhan` } }).catch(() => alive && setError('This page could not be found.'))
    if (!inApp) publicAPI.landing().then((d) => alive && setFooter(d.content?.footer || {})).catch(() => {})
    window.scrollTo(0, 0)
    return () => { alive = false }
  }, [slug, audience, inApp])

  useEffect(() => { if (page && hash) document.getElementById(hash.slice(1))?.scrollIntoView() }, [page, hash])

  return (
    <PublicPage footer={inApp ? null : footer} home={inApp ? HOMES[audience] : undefined}>
      {children}
      {!page && !error && <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>}
      {error && <p className="py-20 text-center text-slate-500">{error}</p>}
      {page && (
        <article className="rounded-3xl bg-white p-6 shadow-[0_14px_40px_-24px_rgba(120,80,20,.5)] ring-1 ring-amber-200/70 sm:p-10">
          <h1 className=" text-4xl font-semibold text-indigo-950">{page.title}</h1>
          {page.updatedAt && <p className="mt-1 text-xs text-slate-400">Last updated {formatDate(page.updatedAt)}</p>}
          <div className="mt-6"><LegalText text={page.content} /></div>
        </article>
      )}
    </PublicPage>
  )
}

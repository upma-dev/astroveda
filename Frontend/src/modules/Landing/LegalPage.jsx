import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { publicAPI } from '@/services/api'
import { LogoEmblem } from '@/shared/components/Logo'
import LegalText from '@/shared/components/LegalText'
import SiteFooter from './SiteFooter'
import { formatDate } from '@/shared/utils/format'

/** /terms, /privacy and /refund: the text is written in Admin > Global > Legal pages. */
export default function LegalPage({ slug: fixed }) {
  const params = useParams()
  const slug = fixed || params.slug
  const audience = params.audience || 'website'
  const navigate = useNavigate()
  const [page, setPage] = useState(null)
  const [footer, setFooter] = useState({})
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    setPage(null); setError('')
    publicAPI.legalPage(slug, audience).then((p) => { if (alive) { setPage(p); document.title = `${p.title} · Astro Samadhan` } }).catch(() => alive && setError('This page could not be found.'))
    publicAPI.landing().then((d) => alive && setFooter(d.content?.footer || {})).catch(() => {})
    window.scrollTo(0, 0)
    return () => { alive = false }
  }, [slug, audience])

  return (
    <div className="flex min-h-screen flex-col bg-[#fdf8ee] font-[Poppins]">
      <header className="bg-brand-950">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-3">
          <Link to="/" className="flex items-center gap-2.5"><LogoEmblem size={36} className="!rounded-full" /><span className=" text-lg font-semibold text-cream">Astro <span className="text-gold">Samadhan</span></span></Link>
          <button onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))} className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 px-4 py-1.5 text-sm font-medium text-amber-100 hover:bg-white/10"><ArrowLeft className="h-4 w-4" />Back</button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10">
        {!page && !error && <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>}
        {error && <p className="py-20 text-center text-slate-500">{error}</p>}
        {page && (
          <article className="rounded-3xl bg-white p-6 shadow-[0_14px_40px_-24px_rgba(120,80,20,.5)] ring-1 ring-amber-200/70 sm:p-10">
            <h1 className=" text-4xl font-semibold text-indigo-950">{page.title}</h1>
            {page.updatedAt && <p className="mt-1 text-xs text-slate-400">Last updated {formatDate(page.updatedAt)}</p>}
            <div className="mt-6"><LegalText text={page.content} /></div>
          </article>
        )}
      </main>
      <SiteFooter footer={footer} />
    </div>
  )
}

import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { LogoEmblem } from '@/shared/components/Logo'
import SiteFooter from './SiteFooter'

/** The frame of the public text pages (legal pages, support): open to everyone, no login. Without `footer` the website's footer is left out. */
export default function PublicPage({ footer, home = '/', children }) {
  const navigate = useNavigate()
  return (
    <div className="flex min-h-screen flex-col bg-[#fdf8ee] font-[Poppins]">
      <header className="bg-brand-950">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-3">
          <Link to={home} className="flex items-center gap-2.5"><LogoEmblem size={36} className="!rounded-full" /><span className=" text-lg font-semibold text-cream">Astro <span className="text-gold">Samadhan</span></span></Link>
          <button onClick={() => (window.history.length > 1 ? navigate(-1) : navigate(home))} className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 px-4 py-1.5 text-sm font-medium text-amber-100 hover:bg-white/10"><ArrowLeft className="h-4 w-4" />Back</button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10">{children}</main>
      {footer && <SiteFooter footer={footer} />}
    </div>
  )
}

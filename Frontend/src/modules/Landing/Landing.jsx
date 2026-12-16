import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, BadgeCheck, CalendarClock, Crown, Gem, Menu, MessageCircle, PackageCheck, Phone, ShieldCheck, Sparkles, Star, Store, Video, Wallet, X } from 'lucide-react'
import { LogoEmblem } from '@/shared/components/Logo'
import ServiceIcon from '@user/components/ServiceIcon'
import AssistantChat from '@/shared/components/AssistantChat'
import { PageLoader } from '@/shared/components/Loader'
import { publicAPI } from '@/services/api'
import StoreBadges from './StoreBadges'
import SiteFooter from './SiteFooter'
import { formatINR } from '@/shared/utils/format'

const fade = { hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } } }
const Reveal = ({ children, className, delay = 0 }) => (
  <motion.div className={className} variants={fade} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} transition={{ delay }}>{children}</motion.div>
)

const Heading = ({ kicker, title, sub, center = true }) => (
  <Reveal className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
    <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-600">{kicker}</p>
    <h2 className="mt-2 font-[Cormorant_Garamond] text-4xl font-bold leading-tight text-indigo-950 sm:text-5xl">{title}</h2>
    {sub && <p className="mt-3 text-[15px] leading-relaxed text-slate-600">{sub}</p>}
  </Reveal>
)

const NAV = [['#services', 'Services'], ['#astrologers', 'Astrologers'], ['#store', 'Store'], ['#partners', 'For Astrologers']]

function Nav({ show }) {
  const links = NAV.filter(([h]) => show[h.slice(1)] !== false)
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-all ${solid || open ? 'bg-brand-950/95 shadow-lg shadow-black/20 backdrop-blur' : 'bg-transparent'}`}>
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
        <a href="#top" className="flex items-center gap-2.5">
          <LogoEmblem size={40} className="!rounded-full" />
          <span className="font-[Cormorant_Garamond] text-xl font-bold leading-[0.95]"><span className="block text-cream">Astrology</span><span className="block text-gold">Samadhan</span></span>
        </a>
        <nav className="hidden items-center gap-7 md:flex">
          {links.map(([h, l]) => <a key={h} href={h} className="text-sm font-medium text-cream/80 transition-colors hover:text-gold">{l}</a>)}
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/user" className="rounded-full bg-gradient-to-br from-amber-300 to-amber-500 px-5 py-2 text-sm font-bold text-indigo-950 shadow-lg shadow-amber-500/30 transition-transform hover:scale-105">Open App</Link>
          <button onClick={() => setOpen((o) => !o)} aria-label="Menu" className="rounded-full p-2 text-cream md:hidden">{open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}</button>
        </div>
      </div>
      {open && (
        <nav className="space-y-1 border-t border-white/10 px-5 pb-4 pt-2 md:hidden">
          {links.map(([h, l]) => <a key={h} href={h} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 text-cream/90 hover:bg-white/5">{l}</a>)}
        </nav>
      )}
    </header>
  )
}

/** A golden ॐ, gently glowing: what sits inside the ring unless the admin uploads a picture. */
const Om = () => (
  <div role="img" aria-label="Om" className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_50%_40%,#2b2170,#0b0924_75%)]">
    <motion.svg viewBox="0 0 100 100" className="h-[82%] w-[82%]" animate={{ filter: ['drop-shadow(0 0 4px rgba(251,191,36,.45))', 'drop-shadow(0 0 16px rgba(251,191,36,.9))', 'drop-shadow(0 0 4px rgba(251,191,36,.45))'] }} transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}>
      <defs><linearGradient id="omGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1bd" /><stop offset="0.55" stopColor="#f5b940" /><stop offset="1" stopColor="#d9861c" /></linearGradient></defs>
      <text x="50" y="54" textAnchor="middle" dominantBaseline="middle" fontSize="68" fontWeight="700" fontFamily="'Nirmala UI', 'Noto Sans Devanagari', 'Mangal', serif" fill="url(#omGold)">ॐ</text>
    </motion.svg>
  </div>
)

/** The rotating zodiac ring around the brand emblem. */
function Orbit({ image }) {
  const dots = Array.from({ length: 12 })
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[420px]">
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-amber-300/25 via-indigo-500/20 to-transparent blur-3xl" />
      <motion.div animate={{ rotate: 360 }} transition={{ duration: 60, repeat: Infinity, ease: 'linear' }} className="absolute inset-0 rounded-full border border-dashed border-amber-300/50">
        {dots.map((_, i) => <span key={i} className="absolute inset-0" style={{ transform: `rotate(${i * 30}deg)` }}><i className="absolute left-1/2 top-0 -ml-[5px] -mt-[5px] h-2.5 w-2.5 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(240,180,64,.9)]" /></span>)}
      </motion.div>
      <motion.div animate={{ rotate: -360 }} transition={{ duration: 90, repeat: Infinity, ease: 'linear' }} className="absolute inset-[13%] rounded-full border border-amber-200/30" />
      <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }} className="absolute inset-[24%] overflow-hidden rounded-full ring-4 ring-amber-300/60 shadow-[0_0_60px_rgba(240,180,64,.35)]">
        {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : <Om />}
      </motion.div>
      {[['left-2 top-[18%]', 0], ['right-4 top-[10%]', 0.8], ['bottom-[16%] right-1', 1.6]].map(([p, d], i) => (
        <motion.span key={i} animate={{ opacity: [0.2, 1, 0.2], scale: [0.8, 1.2, 0.8] }} transition={{ duration: 3, repeat: Infinity, delay: d }} className={`absolute ${p} text-amber-300`}><Sparkles className="h-6 w-6" /></motion.span>
      ))}
    </div>
  )
}

function Hero({ h }) {
  return (
    <section id="top" className="relative overflow-hidden bg-gradient-to-b from-brand-950 via-brand-900 to-brand-800 pb-24 pt-28 text-cream">
      <div className="pointer-events-none absolute inset-0 opacity-40" style={{ backgroundImage: 'radial-gradient(circle at 15% 20%, rgba(240,180,64,.18), transparent 40%), radial-gradient(circle at 85% 70%, rgba(133,116,200,.25), transparent 45%)' }} />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 md:grid-cols-2">
        <div>
          <motion.span initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-amber-200 ring-1 ring-amber-300/30"><BadgeCheck className="h-4 w-4" />{h.badge}</motion.span>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-5 font-[Cormorant_Garamond] text-5xl font-bold leading-[1.05] sm:text-6xl lg:text-7xl">{h.titleLead} <span className="bg-gradient-to-r from-amber-200 to-amber-400 bg-clip-text text-transparent">{h.titleHighlight}</span> {h.titleTail}</motion.h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-5 max-w-lg text-[17px] leading-relaxed text-cream/75">{h.subtitle}</motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-8 flex flex-wrap gap-3">
            <Link to="/user/astrology" className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 px-7 py-3.5 font-bold text-indigo-950 shadow-xl shadow-amber-500/30 transition-transform hover:scale-105">{h.primaryCta}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link>
            <Link to="/user/shop" className="inline-flex items-center gap-2 rounded-full border border-amber-300/50 px-7 py-3.5 font-semibold text-amber-100 transition-colors hover:bg-white/10"><Gem className="h-4 w-4" />{h.secondaryCta}</Link>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-cream/70">
            {[[MessageCircle, 'Chat'], [Phone, 'Audio call'], [Video, 'Video call'], [ShieldCheck, 'Secure wallet']].map(([I, t]) => <span key={t} className="inline-flex items-center gap-1.5"><I className="h-4 w-4 text-amber-300" />{t}</span>)}
          </motion.div>
        </div>
        <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }}><Orbit image={h.image} /></motion.div>
      </div>
      <svg className="absolute inset-x-0 bottom-0 h-14 w-full text-[#fdf8ee]" viewBox="0 0 1440 56" preserveAspectRatio="none" fill="currentColor"><path d="M0 56V22C240 -6 480 -6 720 22s480 28 720 0v34z" /></svg>
    </section>
  )
}

const STEP_ICONS = [CalendarClock, Wallet, MessageCircle]
const PARTNER_ICONS = [CalendarClock, PackageCheck, Crown]

function Skeleton({ n = 4, className }) {
  return Array.from({ length: n }).map((_, i) => <div key={i} className={`animate-pulse rounded-2xl bg-slate-200/70 ${className}`} />)
}

export default function Landing() {
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let alive = true
    publicAPI.landing().then((d) => alive && setData(d)).catch(() => alive && setFailed(true))
    return () => { alive = false }
  }, [])

  // everything the admin edits (texts, sections, footer) comes in `content`
  const c = data?.content
  if (failed) return <div className="flex h-screen flex-col items-center justify-center gap-4 bg-brand-950 px-6 text-center text-cream"><p>We could not load the website right now.</p><Link to="/user" className="rounded-full bg-gradient-to-br from-amber-300 to-amber-500 px-6 py-2.5 font-bold text-indigo-950">Open the App</Link></div>
  if (!c) return <PageLoader full tone="dark" className="bg-brand-950" />
  const show = c.show

  return (
    <div className="min-h-screen scroll-smooth bg-[#fdf8ee] font-[Poppins] text-slate-800" style={{ overflowX: 'hidden' }}>
      <Nav show={show} />
      <Hero h={c.hero} />

      {/* how it works */}
      {show.how && (
        <section className="mx-auto max-w-6xl px-5 py-20">
          <Heading kicker={c.how.kicker} title={c.how.title} />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {c.how.steps.map((st, i) => { const Icon = STEP_ICONS[i]; return (
              <Reveal key={i} delay={i * 0.1} className="relative rounded-3xl bg-white p-7 shadow-[0_14px_40px_-24px_rgba(120,80,20,.6)] ring-1 ring-amber-200/70">
                <span className="absolute right-6 top-4 font-[Cormorant_Garamond] text-6xl font-bold text-amber-100">{i + 1}</span>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-950 to-indigo-700 text-amber-300"><Icon className="h-6 w-6" /></span>
                <h3 className="mt-5 font-[Outfit] text-lg font-semibold text-indigo-950">{st.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{st.text}</p>
              </Reveal>
            ) })}
          </div>
        </section>
      )}

      {/* services */}
      {show.services && <section id="services" className="bg-gradient-to-b from-white to-[#fdf3dc] py-20">
        <div className="mx-auto max-w-6xl px-5">
          <Heading kicker={c.services.kicker} title={c.services.title} sub={c.services.subtitle} />
          <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {!data && <Skeleton n={8} className="h-40" />}
            {data?.services.map((s, i) => (
              <Reveal key={s._id} delay={(i % 4) * 0.06}>
                <Link to={`/user/astrology/astrologers${s.category ? `?category=${encodeURIComponent(s.category)}` : ''}`} className="group flex h-full flex-col items-center rounded-3xl bg-white p-5 text-center shadow-[0_10px_30px_-20px_rgba(120,80,20,.7)] ring-1 ring-amber-300/60 transition-all hover:-translate-y-1.5 hover:shadow-xl">
                  <span className={`flex items-center justify-center overflow-hidden rounded-2xl bg-amber-50 text-indigo-900 ring-1 ring-amber-200 ${s.imageUrl ? 'h-20 w-20' : 'h-16 w-16'}`}><ServiceIcon icon={s.icon} imageUrl={s.imageUrl} className="h-8 w-8" /></span>
                  <p className="mt-3 font-[Outfit] font-semibold text-indigo-950">{s.name}</p>
                  {s.tagline && <p className="mt-1 text-xs text-slate-500">{s.tagline}</p>}
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-amber-600">Consult now<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>}

      {/* astrologers */}
      {show.astrologers && <section id="astrologers" className="mx-auto max-w-6xl px-5 py-20">
        <Heading kicker={c.astrologers.kicker} title={c.astrologers.title} sub={c.astrologers.subtitle} />
        <div className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {!data && <Skeleton n={4} className="h-64" />}
          {data?.astrologers.map((a, i) => (
            <Reveal key={a._id} delay={(i % 4) * 0.07}>
              <Link to={`/user/astrology/astrologers/${a._id}`} className="group block overflow-hidden rounded-3xl bg-white shadow-[0_14px_40px_-24px_rgba(30,27,75,.6)] ring-1 ring-slate-200 transition-all hover:-translate-y-1.5 hover:shadow-xl">
                <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-indigo-800 to-brand-950">
                  {a.imageUrl ? <img src={a.imageUrl} alt={a.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" /> : <span className="flex h-full items-center justify-center font-[Cormorant_Garamond] text-5xl font-bold text-amber-300">{a.name?.[0]}</span>}
                  {a.isOnline && <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-emerald-700"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />Online</span>}
                </div>
                <div className="p-4">
                  <p className="flex items-center gap-1 font-[Outfit] font-semibold text-indigo-950"><span className="truncate">{a.name}</span><BadgeCheck className="h-4 w-4 shrink-0 fill-sky-500 text-white" /></p>
                  <p className="truncate text-xs text-slate-500">{a.category || 'Astrologer'}{a.experience ? ` · ${a.experience} yrs` : ''}</p>
                  <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-amber-600"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{a.rating ? a.rating.toFixed(1) : 'New'}</p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
        {data && data.astrologers.length === 0 && <p className="mt-8 text-center text-slate-500">Astrologers will appear here soon.</p>}
        <Reveal className="mt-10 text-center"><Link to="/user/astrology/astrologers" className="inline-flex items-center gap-2 rounded-full bg-indigo-950 px-7 py-3 font-semibold text-amber-300 transition-transform hover:scale-105">See all astrologers<ArrowRight className="h-4 w-4" /></Link></Reveal>
      </section>}

      {/* store */}
      {show.store && <section id="store" className="bg-gradient-to-br from-[#2a0a17] via-[#4a1228] to-[#2a0a17] py-20 text-cream">
        <div className="mx-auto max-w-6xl px-5">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">{c.store.kicker}</p>
            <h2 className="mt-2 font-[Cormorant_Garamond] text-4xl font-bold sm:text-5xl">{c.store.title}</h2>
            <p className="mt-3 text-[15px] text-cream/70">{c.store.subtitle}</p>
          </Reveal>
          {data?.categories?.length > 0 && (
            <Reveal className="mt-8 flex flex-wrap justify-center gap-2.5">
              {data.categories.map((c) => <Link key={c._id} to={`/user/shop?category=${c._id}`} className="rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium text-amber-100 ring-1 ring-amber-300/30 transition-colors hover:bg-amber-400 hover:text-indigo-950">{c.name}</Link>)}
            </Reveal>
          )}
          <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {!data && <Skeleton n={4} className="h-64 !bg-white/10" />}
            {data?.products.slice(0, 4).map((p, i) => (
              <Reveal key={p._id} delay={i * 0.07}>
                <Link to={`/user/shop/product/${p._id}`} className="group block overflow-hidden rounded-3xl bg-white text-slate-800 shadow-xl transition-transform hover:-translate-y-1.5">
                  <div className="aspect-square overflow-hidden bg-amber-50">{p.imageUrl ? <img src={p.imageUrl} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" /> : <span className="flex h-full items-center justify-center text-amber-400"><Gem className="h-10 w-10" /></span>}</div>
                  <div className="p-4"><p className="text-[10px] font-semibold uppercase tracking-wide text-amber-600">{p.category}</p><p className="line-clamp-1 font-semibold text-slate-900">{p.name}</p><p className="mt-1 font-[Outfit] font-bold text-indigo-900">{formatINR(p.price)}{p.mrp > p.price && <span className="ml-2 text-xs font-normal text-slate-400 line-through">{formatINR(p.mrp)}</span>}</p></div>
                </Link>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-10 text-center"><Link to="/user/shop" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 px-7 py-3 font-bold text-indigo-950 transition-transform hover:scale-105"><Store className="h-4 w-4" />Open the store</Link></Reveal>
        </div>
      </section>}

      {/* partners */}
      {show.partners && (
        <section id="partners" className="mx-auto max-w-6xl px-5 py-20">
          <Heading kicker={c.partners.kicker} title={c.partners.title} sub={c.partners.subtitle} />
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {c.partners.items.map((it, i) => { const I = PARTNER_ICONS[i]; return (
              <Reveal key={i} delay={i * 0.1} className="rounded-3xl bg-white p-7 ring-1 ring-slate-200"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700"><I className="h-6 w-6" /></span><h3 className="mt-4 font-[Outfit] text-lg font-semibold text-indigo-950">{it.title}</h3><p className="mt-2 text-sm leading-relaxed text-slate-600">{it.text}</p></Reveal>
            ) })}
          </div>
          <Reveal className="mt-10 flex flex-wrap justify-center gap-3">
            <Link to="/astrologer/login" className="rounded-full bg-indigo-950 px-7 py-3 font-semibold text-amber-300 transition-transform hover:scale-105">{c.partners.astrologerCta}</Link>
            <Link to="/vendor/login" className="rounded-full border border-indigo-950/30 px-7 py-3 font-semibold text-indigo-950 transition-colors hover:bg-white">{c.partners.vendorCta}</Link>
          </Reveal>
        </section>
      )}

      {/* final call */}
      {show.finalCta && (
        <section className="px-5 pb-20">
          <Reveal className="relative mx-auto max-w-5xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-950 to-indigo-800 px-6 py-14 text-center text-cream shadow-2xl">
            <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-amber-300/20 blur-3xl" />
            <h2 className="font-[Cormorant_Garamond] text-4xl font-bold sm:text-5xl">{c.finalCta.title}</h2>
            <p className="mx-auto mt-3 max-w-md text-cream/70">{c.finalCta.text}</p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link to="/user" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 px-8 py-3.5 font-bold text-indigo-950 transition-transform hover:scale-105">{c.finalCta.button}<ArrowRight className="h-4 w-4" /></Link>
              <StoreBadges apps={c.apps} />
            </div>
          </Reveal>
        </section>
      )}

      <SiteFooter footer={c.footer} />

      <AssistantChat section="landing" />
    </div>
  )
}

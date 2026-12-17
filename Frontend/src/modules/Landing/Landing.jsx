import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, BadgeCheck, CalendarClock, Crown, Gem, Gift, Heart, Menu, MoonStar, MessageCircle, PackageCheck, Phone, ShieldCheck, Sparkles, Star, Store, Video, Wallet, X } from 'lucide-react'
import { LogoEmblem } from '@/shared/components/Logo'
import ServiceIcon from '@user/components/ServiceIcon'
import AssistantChat from '@/shared/components/AssistantChat'
import { PageLoader } from '@/shared/components/Loader'
import { publicAPI } from '@/services/api'
import KundliIcon from '@user/components/KundliIcon'
import StoreBadges from './StoreBadges'
import SiteFooter from './SiteFooter'
import { formatINR } from '@/shared/utils/format'

const fade = { hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } } }
const Reveal = ({ children, className, delay = 0 }) => (
  <motion.div className={className} variants={fade} initial="hidden" whileInView="show" viewport={{ once: false, amount: 0.3 }} transition={{ delay }}>{children}</motion.div>
)

/** A turning circle with a dot going round it, in the top right corner of a card. */
const Orb = ({ className = 'right-2.5 top-2.5 h-10 w-10' }) => (
  <span aria-hidden className={`pointer-events-none absolute z-10 animate-spin rounded-full border-2 border-dashed border-amber-400/70 [animation-duration:7s] motion-reduce:animate-none ${className}`}>
    <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-amber-500" />
  </span>
)

// cards swing in from the right along a curve, one after another, each time they scroll into view
const swing = {
  away: { opacity: 0, x: 90, y: 50, rotate: 14, transition: { duration: 0.2 } },
  here: (i) => ({ opacity: 1, x: 0, y: 0, rotate: 0, transition: { type: 'spring', stiffness: 90, damping: 13, delay: i * 0.13 } }),
}
const Swing = ({ children, className = '', i = 0, orb }) => (
  <motion.div className={`relative ${className}`} custom={i} variants={swing} initial="away" whileInView="here" viewport={{ amount: 0.2 }} whileHover={{ y: -6 }}>
    {children}
    <Orb className={orb} />
  </motion.div>
)

const Heading = ({ kicker, title, sub, center = true }) => (
  <Reveal className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-600">{kicker}</p>
    <h2 className="mt-2 text-3xl font-semibold leading-tight text-indigo-950 sm:text-4xl">{title}</h2>
    {sub && <p className="mt-3 text-[15px] leading-relaxed text-slate-600">{sub}</p>}
  </Reveal>
)

const TOOL_ICONS = [KundliIcon, Heart, MoonStar, Gift]
const TOOL_LINKS = ['/user/astrology/kundli', '/user/astrology/kundli-milan', '/user/astrology/ai', '/user/astrology/astrologers']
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
          <span className=" text-xl font-semibold leading-[0.95]"><span className="block text-cream">Astrology</span><span className="block text-gold">Samadhan</span></span>
        </a>
        <nav className="hidden items-center gap-7 md:flex">
          {links.map(([h, l]) => <a key={h} href={h} className="text-sm font-medium text-cream/80 transition-colors hover:text-gold">{l}</a>)}
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/user" className="rounded-full bg-gradient-to-br from-amber-300 to-amber-500 px-5 py-2 text-sm font-semibold text-indigo-950 shadow-lg shadow-amber-500/30 transition-transform hover:scale-105">Open App</Link>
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
    <section id="top" className="relative overflow-hidden bg-gradient-to-b from-brand-950 via-brand-900 to-brand-800 pb-16 pt-24 text-cream">
      <div className="pointer-events-none absolute inset-0 opacity-40" style={{ backgroundImage: 'radial-gradient(circle at 15% 20%, rgba(240,180,64,.18), transparent 40%), radial-gradient(circle at 85% 70%, rgba(133,116,200,.25), transparent 45%)' }} />
      <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-5 md:grid-cols-2">
        <div>
          <motion.span initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-amber-200 ring-1 ring-amber-300/30"><BadgeCheck className="h-4 w-4" />{h.badge}</motion.span>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-5 text-4xl font-semibold leading-[1.05] sm:text-5xl lg:text-6xl">{h.titleLead} <span className="bg-gradient-to-r from-amber-200 to-amber-400 bg-clip-text text-transparent">{h.titleHighlight}</span> {h.titleTail}</motion.h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-5 max-w-lg text-[17px] leading-relaxed text-cream/75">{h.subtitle}</motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-8 flex flex-wrap gap-3">
            <Link to="/user/astrology" className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 px-7 py-3.5 font-semibold text-indigo-950 shadow-xl shadow-amber-500/30 transition-transform hover:scale-105">{h.primaryCta}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link>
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
  if (failed) return <div className="flex h-screen flex-col items-center justify-center gap-4 bg-brand-950 px-6 text-center text-cream"><p>We could not load the website right now.</p><Link to="/user" className="rounded-full bg-gradient-to-br from-amber-300 to-amber-500 px-6 py-2.5 font-semibold text-indigo-950">Open the App</Link></div>
  if (!c) return <PageLoader full tone="dark" className="bg-brand-950" />
  const show = c.show

  return (
    <div className="min-h-screen scroll-smooth bg-[#fdf8ee] font-[Poppins] text-slate-800" style={{ overflowX: 'hidden' }}>
      <Nav show={show} />
      <Hero h={c.hero} />

      {/* how it works */}
      {show.how && (
        <section className="mx-auto max-w-6xl px-5 py-12">
          <Heading kicker={c.how.kicker} title={c.how.title} />
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {c.how.steps.map((st, i) => { const Icon = STEP_ICONS[i]; return (
              <Swing key={i} i={i} orb="right-3 top-2 h-16 w-16" className="rounded-3xl bg-white p-7 shadow-[0_14px_40px_-24px_rgba(120,80,20,.6)] ring-1 ring-amber-200/70">
                <span className="absolute right-6 top-4 text-5xl font-semibold text-amber-100">{i + 1}</span>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-950 to-indigo-700 text-amber-300"><Icon className="h-6 w-6" /></span>
                <h3 className="mt-5 text-lg font-semibold text-indigo-950">{st.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{st.text}</p>
              </Swing>
            ) })}
          </div>
        </section>
      )}

      {/* free tools */}
      {show.tools && (
        <section id="tools" className="mx-auto max-w-6xl px-5 py-12">
          <Heading kicker={c.tools.kicker} title={c.tools.title} sub={c.tools.subtitle} />
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {c.tools.items.map((t, i) => { const Icon = TOOL_ICONS[i]; return (
              <Swing key={i} i={i} orb="right-3 top-3 h-10 w-10" className="rounded-3xl bg-white p-6 shadow-[0_14px_40px_-24px_rgba(120,80,20,.6)] ring-1 ring-amber-200/70">
                <Link to={TOOL_LINKS[i]} className="block">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-200 to-amber-400 text-indigo-950"><Icon className="h-6 w-6" /></span>
                  <h3 className="mt-4 text-lg font-semibold text-indigo-950">{t.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{t.text}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-amber-700">Try it <ArrowRight className="h-4 w-4" /></span>
                </Link>
              </Swing>
            ) })}
          </div>
        </section>
      )}

      {/* services */}
      {show.services && <section id="services" className="overflow-x-clip bg-gradient-to-b from-white to-[#fdf3dc] py-12">
        <div className="mx-auto max-w-6xl px-5">
          <Heading kicker={c.services.kicker} title={c.services.title} sub={c.services.subtitle} />
          <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {!data && <Skeleton n={4} className="h-44" />}
            {data?.services.map((s, i) => (
              <motion.div key={s._id} initial="away" whileInView="here" viewport={{ amount: 0.25 }} whileHover={{ y: -8 }} whileTap={{ scale: 0.97 }} style={{ transformPerspective: 900 }} className="relative"
                // drops in and flips open, one after another, every time the section scrolls into view
                variants={{ away: { opacity: 0, y: -60, rotateX: -55, scale: 0.85, transition: { duration: 0.2 } }, here: { opacity: 1, y: 0, rotateX: 0, scale: 1, transition: { type: 'spring', stiffness: 110, damping: 12, delay: i * 0.15 } } }}>
                <Link to={`/user/astrology/astrologers${s.category ? `?category=${encodeURIComponent(s.category)}` : ''}`} className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white text-center shadow-[0_10px_30px_-20px_rgba(120,80,20,.7)] ring-1 ring-amber-300/60 transition-shadow hover:shadow-[0_18px_36px_-18px_rgba(120,80,20,.8)]">
                  <span className="relative block h-28 overflow-hidden bg-amber-50">
                    {s.imageUrl
                      ? <motion.img src={s.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: i * 0.8 }} />
                      : <span className="flex h-full items-center justify-center text-indigo-900"><ServiceIcon icon={s.icon} className="h-9 w-9" /></span>}
                    {/* a light that sweeps across the picture on hover */}
                    <span aria-hidden className="absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/40 opacity-0 transition-all duration-700 group-hover:left-full group-hover:opacity-100" />
                  </span>
                  <span className="flex flex-1 flex-col items-center p-3">
                    <span className="text-sm font-semibold text-indigo-950">{s.name}</span>
                    {s.tagline && <span className="mt-1 line-clamp-2 text-xs text-slate-500">{s.tagline}</span>}
                    <span className="mt-auto inline-flex items-center gap-1 pt-2 text-xs font-semibold text-amber-600">Consult now<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></span>
                  </span>
                </Link>
                <Orb />
              </motion.div>
            ))}
          </div>
        </div>
      </section>}

      {/* astrologers */}
      {show.astrologers && <section id="astrologers" className="overflow-x-clip mx-auto max-w-6xl px-5 py-12">
        <Heading kicker={c.astrologers.kicker} title={c.astrologers.title} sub={c.astrologers.subtitle} />
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {!data && <Skeleton n={4} className="h-64" />}
          {data?.astrologers.map((a, i) => (
            <Swing key={a._id} i={i % 4}>
              <Link to={`/user/astrology/astrologers/${a._id}`} className="group block overflow-hidden rounded-3xl bg-white shadow-[0_14px_40px_-24px_rgba(30,27,75,.6)] ring-1 ring-slate-200 transition-all hover:-translate-y-1.5 hover:shadow-xl">
                <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-indigo-800 to-brand-950">
                  {a.imageUrl ? <img src={a.imageUrl} alt={a.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" /> : <span className="flex h-full items-center justify-center text-4xl font-semibold text-amber-300">{a.name?.[0]}</span>}
                  {a.isOnline && <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />Online</span>}
                </div>
                <div className="p-4">
                  <p className="flex items-center gap-1 font-semibold text-indigo-950"><span className="truncate">{a.name}</span><BadgeCheck className="h-4 w-4 shrink-0 fill-sky-500 text-white" /></p>
                  <p className="truncate text-xs text-slate-500">{a.category || 'Astrologer'}{a.experience ? ` · ${a.experience} yrs` : ''}</p>
                  <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-amber-600"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{a.rating ? a.rating.toFixed(1) : 'New'}</p>
                </div>
              </Link>
            </Swing>
          ))}
        </div>
        {data && data.astrologers.length === 0 && <p className="mt-8 text-center text-slate-500">Astrologers will appear here soon.</p>}
        <Reveal className="mt-7 text-center"><Link to="/user/astrology/astrologers" className="inline-flex items-center gap-2 rounded-full bg-indigo-950 px-7 py-3 font-semibold text-amber-300 transition-transform hover:scale-105">See all astrologers<ArrowRight className="h-4 w-4" /></Link></Reveal>
      </section>}

      {/* store */}
      {show.store && <section id="store" className="bg-gradient-to-br from-[#2a0a17] via-[#4a1228] to-[#2a0a17] py-16 text-cream">
        <div className="mx-auto max-w-5xl px-5">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">{c.store.kicker}</p>
            <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">{c.store.title}</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-cream/70">{c.store.subtitle}</p>
          </Reveal>
          {data?.categories?.length > 0 && (
            <Reveal className="mt-8 flex flex-wrap justify-center gap-3">
              {data.categories.map((c) => <Link key={c._id} to={`/user/shop?category=${c._id}`} className="rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium text-amber-100 ring-1 ring-amber-300/30 transition-colors hover:bg-amber-400 hover:text-indigo-950">{c.name}</Link>)}
            </Reveal>
          )}
          <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-7 lg:grid-cols-4">
            {!data && <Skeleton n={4} className="h-64 !bg-white/10" />}
            {data?.products.slice(0, 4).map((p, i) => (
              <Swing key={p._id} i={i} orb="right-2 top-2 h-6 w-6">
                <Link to={`/user/shop/product/${p._id}`} className="group block overflow-hidden rounded-2xl bg-white text-slate-800 shadow-xl transition-transform hover:-translate-y-1.5">
                  <div className="aspect-[5/4] overflow-hidden bg-amber-50">{p.imageUrl ? <img src={p.imageUrl} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" /> : <span className="flex h-full items-center justify-center text-amber-400"><Gem className="h-10 w-10" /></span>}</div>
                  <div className="space-y-1.5 p-4"><p className="text-[10px] font-semibold uppercase tracking-wide text-amber-600">{p.category}</p><p className="line-clamp-1 text-sm font-semibold text-slate-900">{p.name}</p><p className="pt-0.5 font-semibold text-indigo-900">{formatINR(p.price)}{p.mrp > p.price && <span className="ml-2 text-xs font-normal text-slate-400 line-through">{formatINR(p.mrp)}</span>}</p></div>
                </Link>
              </Swing>
            ))}
          </div>
          <Reveal className="mt-10 text-center"><Link to="/user/shop" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 px-7 py-3 font-semibold text-indigo-950 transition-transform hover:scale-105"><Store className="h-4 w-4" />Open the store</Link></Reveal>
        </div>
      </section>}

      {/* partners */}
      {show.partners && (
        <section id="partners" className="overflow-x-clip mx-auto max-w-6xl px-5 py-12">
          <Heading kicker={c.partners.kicker} title={c.partners.title} sub={c.partners.subtitle} />
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {c.partners.items.map((it, i) => { const I = PARTNER_ICONS[i]; return (
              <Swing key={i} i={i} className="rounded-3xl bg-white p-7 ring-1 ring-slate-200"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700"><I className="h-6 w-6" /></span><h3 className="mt-4 text-lg font-semibold text-indigo-950">{it.title}</h3><p className="mt-2 text-sm leading-relaxed text-slate-600">{it.text}</p></Swing>
            ) })}
          </div>
          <Reveal className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/astrologer/login" className="rounded-full bg-indigo-950 px-7 py-3 font-semibold text-amber-300 transition-transform hover:scale-105">{c.partners.astrologerCta}</Link>
            <Link to="/vendor/login" className="rounded-full border border-indigo-950/30 px-7 py-3 font-semibold text-indigo-950 transition-colors hover:bg-white">{c.partners.vendorCta}</Link>
          </Reveal>
        </section>
      )}

      {/* final call */}
      {show.finalCta && (
        <section className="px-5 pb-12">
          <Reveal className="relative mx-auto max-w-5xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-950 to-indigo-800 px-6 py-10 text-center text-cream shadow-2xl">
            <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-amber-300/20 blur-3xl" />
            <Orb className="-right-12 top-6 h-40 w-40" />
            <Orb className="-right-4 top-14 h-24 w-24 [animation-direction:reverse]" />
            <h2 className=" text-3xl font-semibold sm:text-4xl">{c.finalCta.title}</h2>
            <p className="mx-auto mt-3 max-w-md text-cream/70">{c.finalCta.text}</p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link to="/user" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 px-8 py-3.5 font-semibold text-indigo-950 transition-transform hover:scale-105">{c.finalCta.button}<ArrowRight className="h-4 w-4" /></Link>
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

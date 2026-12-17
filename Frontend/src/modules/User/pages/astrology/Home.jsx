import { useState } from 'react'
import AutoScrollRow from '@/shared/components/AutoScrollRow'
import AstrologerSeller from '@/shared/components/AstrologerSeller'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight, Phone, Star, BadgeCheck, MoonStar, Gift, Heart, Scale, Orbit, Briefcase, Gem, TrendingUp, CalendarDays, Baby, Home as HomeIcon } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import usePresence from '@/shared/hooks/usePresence'
import { formatINR } from '@/shared/utils/format'
import { cn } from '@/shared/utils/cn'
import Posters from '@user/components/Posters'
import KundliIcon from '@user/components/KundliIcon'
import ServiceIcon from '@user/components/ServiceIcon'
import { Section, SeeAll, Spinner, ErrorNote, Avatar, ZODIAC, StaggerList, Item } from '@user/components/common'

const PERIODS = [['daily', 'Today'], ['weekly', 'This week'], ['monthly', 'This month']]

/** The signed-in user's own sign only (worked out on the server from their date of birth). */
function MyHoroscope({ horoscope, needsDob }) {
  const [period, setPeriod] = useState('daily')

  if (needsDob) {
    const Leo = ZODIAC.Leo
    return (
      <Link to="/user/profile" className="mx-4 flex items-center gap-3 rounded-xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600"><Leo className="h-6 w-6" /></span>
        <span className="min-w-0 flex-1"><b className="block text-[13px] text-slate-900">See your daily horoscope</b><span className="text-xs text-slate-500">Add your date of birth in Profile</span></span>
        <ChevronRight className="h-4 w-4 text-slate-400" />
      </Link>
    )
  }
  if (!horoscope) return null
  const Z = ZODIAC[horoscope.sign]
  const text = horoscope[period]

  return (
    <div className="mx-4 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
      <div className="flex items-center gap-3 border-b border-slate-100 px-3.5 py-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-700">{Z && <Z className="h-6 w-6" />}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] text-slate-500">Your horoscope</p>
          <p className="font-[Outfit] text-[15px] font-semibold text-slate-900">{horoscope.sign}</p>
        </div>
        <div className="flex rounded-lg bg-slate-100 p-0.5">
          {PERIODS.map(([k, l]) => (
            <button key={k} onClick={() => setPeriod(k)} className={cn('relative rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors', period === k ? 'text-indigo-900' : 'text-slate-500')}>
              {period === k && <motion.span layoutId="horoPeriod" className="absolute inset-0 rounded-md bg-white shadow-sm" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="relative">{l}</span>
            </button>
          ))}
        </div>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.p key={period} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="px-3.5 py-3 text-[13px] leading-relaxed text-slate-700">
          {text || 'Prediction for this period has not been published yet.'}
        </motion.p>
      </AnimatePresence>
    </div>
  )
}

/** Decorative zodiac compass for the Daily Horoscope card (used when the admin has not uploaded artwork). */
function Compass({ className }) {
  const ticks = Array.from({ length: 12 }, (_, n) => n * 30)
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" stroke="currentColor" aria-hidden>
      <circle cx="60" cy="60" r="56" strokeWidth="1.2" /><circle cx="60" cy="60" r="44" strokeWidth="1" opacity=".7" /><circle cx="60" cy="60" r="20" strokeWidth="1" opacity=".7" />
      {ticks.map((d) => <line key={d} x1="60" y1="4" x2="60" y2="16" strokeWidth="1.2" transform={`rotate(${d} 60 60)`} />)}
      <path d="M60 22 L66 54 L98 60 L66 66 L60 98 L54 66 L22 60 L54 54 Z" strokeWidth="1.4" fill="currentColor" fillOpacity=".18" />
      <path d="M60 36 L63 57 L84 60 L63 63 L60 84 L57 63 L36 60 L57 57 Z" strokeWidth="1" />
    </svg>
  )
}

const compact = (n = 0) => (n >= 1000 ? `${Math.floor(n / 1000)}k+` : `${n}`)

function DailyCard({ cfg, onRead }) {
  return (
    <div className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#fff9ec] via-[#fdf3da] to-[#e3ecfa] p-4 shadow-[0_10px_26px_-14px_rgba(60,70,130,.45)] ring-1 ring-amber-300/60 dark:from-[#2a1f7a] dark:via-[#1d1650] dark:to-[#0f0a33] dark:shadow-[0_14px_30px_-12px_rgba(74,47,150,.6)] dark:ring-amber-400/40">
      {cfg.dailyImage
        ? <img src={cfg.dailyImage} alt="" loading="lazy" className="absolute inset-y-0 right-0 h-full w-1/2 object-cover [mask-image:linear-gradient(to_left,black_55%,transparent)]" />
        : <Compass className="absolute -right-5 top-1/2 h-40 w-40 -translate-y-1/2 text-amber-500/70 dark:text-gold/80" />}
      <div className="relative max-w-[62%]">
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-400/20 dark:text-gold"><Star className="h-3 w-3" />{cfg.dailyBadge || 'Popular'}</span>
        <h3 className="mt-2 font-[Cormorant_Garamond] text-[25px] font-bold leading-none text-indigo-950 dark:text-cream">{cfg.dailyTitle || 'Daily Horoscope'}</h3>
        <p className="mt-1.5 text-[12px] leading-snug text-slate-600 dark:text-white/75">{cfg.dailySubtitle || 'Know what the stars have in store for you today.'}</p>
        <button onClick={onRead} className="mt-3 inline-flex items-center gap-1 rounded-full bg-brand-900 px-4 py-2 text-[12px] font-semibold text-white shadow-md dark:bg-gradient-to-b dark:from-amber-300 dark:to-amber-500 dark:text-indigo-950 dark:shadow-black/30">
          {cfg.dailyCta || 'Read Now'}<ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}

function ExpertRow({ a }) {
  const tags = (a.servicesOffered?.length ? a.servicesOffered : [a.category]).filter(Boolean).slice(0, 3)
  return (
    <motion.div whileTap={{ scale: 0.985 }}>
      <Link to={`/user/astrology/astrologers/${a._id}`} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-[0_6px_20px_-12px_rgba(120,80,20,.4)] ring-1 ring-amber-200/70 dark:ring-amber-400/20">
        <div className="relative shrink-0">
          <Avatar src={a.imageUrl} name={a.name} size={58} className="!rounded-full ring-2 ring-amber-300/70" />
          {a.isOnline && <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500 dark:border-[#15103a]" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 text-[14px] font-semibold text-slate-900"><span className="truncate">{a.name}</span><BadgeCheck className="h-4 w-4 shrink-0 fill-sky-500 text-white" />{a.premium && <span className="shrink-0 rounded-full bg-amber-400 px-1.5 py-px text-[9px] font-bold uppercase text-indigo-950">Premium</span>}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500"><Star className="h-3 w-3 fill-amber-400 text-amber-400" /><b className="text-slate-700">{a.rating ? a.rating.toFixed(1) : 'New'}</b>{a.totalConsultations > 0 && <span>({compact(a.totalConsultations)} Consultations)</span>}</p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {tags.map((t) => <span key={t} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">{t}</span>)}
          </div>
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-900 text-gold shadow-md dark:bg-gradient-to-b dark:from-amber-300 dark:to-amber-500 dark:text-indigo-950" aria-label="Consult"><Phone className="h-5 w-5" /></span>
      </Link>
    </motion.div>
  )
}


/** AstroSage-style shortcuts: the four free tools first, then topics that open the matching astrologers. */
const TOOLS = [
  { label: 'Kundli AI', tool: 'kundli', to: '/user/astrology/kundli', icon: KundliIcon },
  { label: 'Kundli Milan', tool: 'milan', to: '/user/astrology/kundli-milan', icon: Heart },
  { label: 'Rashifal', badge: 'Free', to: '/user/astrology/rashifal', icon: Scale },
  { label: 'Predictions', to: '/user/astrology/astrologers', icon: Orbit },
]
const TOPICS = [
  { label: 'Career', match: /career|job/i, icon: Briefcase },
  { label: 'Marriage', match: /marri|vivah|love/i, icon: Gem },
  { label: 'Finance', match: /share|stock|financ|money|business/i, icon: TrendingUp },
  { label: 'Today', to: '/user/astrology/rashifal', icon: CalendarDays },
  { label: 'Children', match: /child|santaan|baby/i, icon: Baby },
  { label: 'Vastu', match: /vastu/i, icon: HomeIcon },
]

function QuickActions({ categories, ai, tools }) {
  const navigate = useNavigate()
  const topicTo = (t) => {
    if (t.to) return t.to
    const c = categories.find((x) => t.match.test(x.name))
    return `/user/astrology/astrologers${c ? `?category=${encodeURIComponent(c.name)}` : ''}`
  }
  return (
    <div className="px-4 pt-3">
      <div className="grid grid-cols-4 gap-2">
        {TOOLS.map(({ label, badge: fixed, tool, to, icon: Icon }) => {
          const t = tool ? tools?.[tool] : null
          const badge = fixed || (t ? (t.charge > 0 ? `₹${t.charge}` : 'Free') : '')
          return (
          <motion.button key={label} whileTap={{ scale: 0.94 }} onClick={() => navigate(to)} className="relative flex flex-col items-center gap-1.5 rounded-2xl bg-white px-1 pb-2 pt-3 shadow-[0_6px_18px_-12px_rgba(120,80,20,.5)] ring-1 ring-amber-200/80">
            {badge && <span className="absolute -top-1.5 right-1 rounded-full bg-emerald-500 px-1.5 py-px text-[8px] font-bold uppercase text-white shadow">{badge}</span>}
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-amber-100 to-amber-200 text-amber-700"><Icon className="h-6 w-6" /></span>
            <span className="text-[11px] font-semibold leading-tight text-indigo-950">{label}</span>
          </motion.button>
          )
        })}
      </div>
      {ai?.enabled && (
        <motion.button whileTap={{ scale: 0.98 }} onClick={() => navigate('/user/astrology/ai')} className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-gradient-to-r from-indigo-950 to-indigo-800 p-3 text-left shadow-lg ring-1 ring-amber-300/60">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-300 text-indigo-950"><MoonStar className="h-5 w-5" /></span>
          <span className="min-w-0 flex-1"><b className="block text-[14px] text-white">Ask the AI Astrologer</b><span className="text-[11.5px] text-indigo-200">Answers from your own birth chart · {ai.dailyFree} free questions a day</span></span>
          <ChevronRight className="h-5 w-5 text-amber-300" />
        </motion.button>
      )}
      <div className="no-scrollbar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-1">
        {TOPICS.map((t) => (
          <motion.button key={t.label} whileTap={{ scale: 0.94 }} onClick={() => navigate(topicTo(t))} className="flex w-16 shrink-0 flex-col items-center gap-1">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-200"><t.icon className="h-6 w-6" /></span>
            <span className="text-[11px] font-medium text-slate-700">{t.label}</span>
          </motion.button>
        ))}
      </div>
    </div>
  )
}

/** Call and chat: astrologers with an online dot, one tap to their profile. */
function CallChatRow({ astrologers }) {
  const list = [...astrologers].sort((a, b) => Number(b.isOnline) - Number(a.isOnline)).slice(0, 8)
  if (!list.length) return null
  return (
    <Section title="Call & Chat" action={<SeeAll to="/user/astrology/astrologers">View all</SeeAll>}>
      <div className="no-scrollbar -mx-4 flex gap-3.5 overflow-x-auto px-4 pb-1">
        {list.map((a) => (
          <Link key={a._id} to={`/user/astrology/astrologers/${a._id}`} className="flex w-[74px] shrink-0 flex-col items-center gap-1 text-center">
            <span className="relative">
              <Avatar src={a.imageUrl} name={a.name} size={64} className="!rounded-full ring-2 ring-amber-300/70" />
              {a.isOnline && <span className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />}
            </span>
            <span className="w-full truncate text-[11.5px] font-semibold text-slate-800">{a.name}</span>
            <span className={cn('text-[10px] font-medium', a.isOnline ? 'text-emerald-600' : 'text-slate-400')}>{a.isOnline ? 'Online' : 'Offline'}</span>
          </Link>
        ))}
      </div>
    </Section>
  )
}

export default function Home() {
  const navigate = useNavigate()
  const { data, loading, error, reload, setData } = useApi('/user/home')
  const toolsApi = useApi('/user/tools')
  usePresence((id, isOnline) => setData((d) => (d ? { ...d, topAstrologers: (d.topAstrologers || []).map((a) => (a._id === id ? { ...a, isOnline } : a)) } : d)))
  const [showHoro, setShowHoro] = useState(false)

  if (loading) return <Spinner />
  if (error) return <ErrorNote message={error} onRetry={reload} />
  const { services = [], banners = [], topAstrologers = [], myHoroscope = null, needsDob = false, featuredProducts = [], homeConfig: cfg = {}, freeChat = null, ai = null } = data
  const { data: tools } = toolsApi

  const readDaily = () => {
    if (cfg.dailyLink) return /^https?:/.test(cfg.dailyLink) ? window.open(cfg.dailyLink, '_blank', 'noopener') : navigate(cfg.dailyLink)
    setShowHoro((v) => !v)
  }

  return (
    <div className="pb-6 pt-1">
      {freeChat?.available && (
        <Link to="/user/astrology/astrologers" className="mx-4 mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-[12.5px] font-semibold text-emerald-800 ring-1 ring-emerald-200"><Gift className="h-4 w-4 shrink-0" />Your first chat is FREE ({freeChat.minutes} min). Start with any astrologer<ChevronRight className="ml-auto h-4 w-4" /></Link>
      )}
      <QuickActions categories={data.categories || []} ai={ai} tools={tools} />

      {/* Hero slider: managed in Admin > Banners */}
      <Posters banners={banners.filter((b) => ['astrology', 'home'].includes(b.placement))} />

      {/* Services: managed in Admin > Services (icon, name, order, which astrologers they open) */}
      {cfg.showServices !== false && services.length > 0 && (
        <Section title={cfg.servicesTitle || 'Our Services'} action={<SeeAll to="/user/astrology/astrologers">View All</SeeAll>} className="pt-4">
          <AutoScrollRow className="-mx-4 gap-2.5 px-4 pb-1" items={services} render={(sv) => (
            <motion.button key={sv._id} whileTap={{ scale: 0.95 }} onClick={() => navigate(`/user/astrology/astrologers${sv.category ? `?category=${encodeURIComponent(sv.category)}` : ''}`)} className="flex w-[82px] shrink-0 flex-col items-center gap-1.5 rounded-2xl bg-gradient-to-b from-white to-[#fdf3dc] px-1 pb-2 pt-3 text-center shadow-[0_6px_18px_-12px_rgba(120,80,20,.5)] ring-1 ring-amber-300/60 dark:from-[#15103a] dark:to-[#15103a] dark:ring-amber-400/20">
              <span className={`flex items-center justify-center rounded-xl text-indigo-950 dark:bg-gradient-to-br dark:from-indigo-800 dark:to-indigo-900 dark:text-gold ${sv.imageUrl ? 'h-14 w-14 overflow-hidden shadow-sm ring-1 ring-amber-200' : 'h-10 w-10'}`}><ServiceIcon icon={sv.icon} imageUrl={sv.imageUrl} className="h-6 w-6" /></span>
              <span className="line-clamp-2 text-[10.5px] font-medium leading-tight text-slate-700">{sv.name}</span>
            </motion.button>
          )} />
        </Section>
      )}

      {/* Daily horoscope promo: text, badge, artwork and link in Admin > Settings > Home screen */}
      {cfg.showDaily !== false && (
        <div className="px-4 py-2">
          <DailyCard cfg={cfg} onRead={readDaily} />
          <AnimatePresence initial={false}>
            {showHoro && !cfg.dailyLink && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="-mx-4 overflow-hidden">
                <div className="pt-3"><MyHoroscope horoscope={myHoroscope} needsDob={needsDob} /></div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <CallChatRow astrologers={topAstrologers} />

      {/* Experts: the admin approves astrologers and sets their photo, rating, services and online status */}
      {cfg.showExperts !== false && (
        <Section title={cfg.expertsTitle || 'Our Expert Astrologers'} action={<SeeAll to="/user/astrology/astrologers">View All</SeeAll>}>
          <StaggerList className="space-y-3">
            {topAstrologers.length === 0 && <p className="text-sm text-slate-500">No astrologers available yet.</p>}
            {topAstrologers.slice(0, 4).map((a) => <Item key={a._id}><ExpertRow a={a} /></Item>)}
          </StaggerList>
        </Section>
      )}

      {/* Store teaser */}
      {cfg.showStore !== false && featuredProducts.length > 0 && (
        <Section title="From the spiritual store" action={<SeeAll to="/user/shop">Open shop</SeeAll>}>
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
            {featuredProducts.map((p) => (
              <motion.div key={p._id} whileTap={{ scale: 0.96 }} className="w-36 shrink-0">
                <Link to="/user/shop" className="block overflow-hidden rounded-2xl bg-white shadow-[0_6px_18px_-12px_rgba(120,80,20,.5)] ring-1 ring-amber-200/70 dark:ring-amber-400/20">
                  <img src={p.imageUrl} alt={p.name} loading="lazy" className="h-24 w-full object-cover" />
                  <div className="p-2.5"><AstrologerSeller p={p} compact /><p className="line-clamp-1 text-xs font-semibold text-slate-800">{p.name}</p><p className="text-sm font-bold text-indigo-700">{formatINR(p.price)}</p></div>
                </Link>
              </motion.div>
            ))}
          </div>
        </Section>
      )}
    </div>
  )
}

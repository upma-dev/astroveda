import { useState } from 'react'
import AstrologerSeller from '@/shared/components/AstrologerSeller'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight, Phone, Star, BadgeCheck, MoonStar, Crown, Check, Hand, Heart, Scale, Orbit, Search } from 'lucide-react'
import useApi from '@/shared/hooks/useApi'
import usePresence from '@/shared/hooks/usePresence'
import { formatINR, planDuration } from '@/shared/utils/format'
import { cn } from '@/shared/utils/cn'
import AutoScrollRow from '@/shared/components/AutoScrollRow'
import Posters from '@user/components/Posters'
import TopicName from '@user/components/TopicName'
import PlanText from '@user/components/PlanText'
import DailyReport from '@user/components/DailyReport'
import FreeChatPopup from '@user/components/FreeChatPopup'
import AiSearchBar from '@user/components/AiSearchBar'
import KundliIcon from '@user/components/KundliIcon'
import ServiceIcon from '@user/components/ServiceIcon'
import { ServiceList, VipBadge, VipPopup, groupServices } from '@user/components/ServiceParts'
import YearlyHub from '@user/components/YearlyHub'
import { Section, SeeAll, Spinner, ErrorNote, Avatar, ZODIAC, StaggerList, Item } from '@user/components/common'
import SignName from '@user/components/SignName'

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
  if (!horoscope) return <p className="px-4 text-[13px] text-slate-500">Your horoscope is not available right now.</p>
  const Z = ZODIAC[horoscope.sign]
  const text = horoscope[period]

  return (
    <div className="mx-4 overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-3.5 py-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-700">{Z && <Z className="h-6 w-6" />}</span>
        <div className="min-w-[110px] flex-1">
          <p className="text-[11px] text-slate-500">Your horoscope</p>
          <p className="font-[Outfit] text-[15px] font-semibold text-slate-900"><SignName sign={horoscope.sign} /></p>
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

const compact = (n = 0) => (n >= 1000 ? `${Math.floor(n / 1000)}k+` : `${n}`)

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
          {a.consultationCharge > 0 && <p className="mt-0.5 text-[12px] font-bold text-indigo-700">{a.offerRate != null && <s className="mr-1 text-[11px] font-normal text-slate-400">{formatINR(a.consultationCharge)}</s>}{formatINR(a.offerRate ?? a.consultationCharge)}<span className="text-[10px] font-normal text-slate-500"> / min</span></p>}
          <div className="mt-1.5 flex flex-wrap gap-1">
            {tags.map((t) => <span key={t} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">{t}</span>)}
          </div>
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-900 text-gold shadow-md dark:bg-gradient-to-b dark:from-amber-300 dark:to-amber-500 dark:text-indigo-950" aria-label="Consult"><Phone className="h-5 w-5" /></span>
      </Link>
    </motion.div>
  )
}


/** Round category buttons; tapping one opens its services, and a service opens the astrologers with their price for it. */
function ServiceBrowser({ categories, services, title }) {
  const [open, setOpen] = useState('')
  const [blocked, setBlocked] = useState('') // the locked VIP category that was tapped
  const groups = groupServices(categories, services)
  if (!groups.length) return null
  const current = groups.find((g) => g.name === open)
  return (
    <div className="mt-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-[Cormorant_Garamond] text-[21px] font-bold text-indigo-950 dark:text-cream">{title || 'Our Services'}</h2>
        <SeeAll to="/user/astrology/services">View All</SeeAll>
      </div>
      {/* drifts sideways on its own; stops while touched, and while a category is open */}
      <AutoScrollRow speed={current ? 0 : 0.5} className="-mx-4 gap-3 px-4 pb-1 pt-0.5" items={groups} render={(g) => (
        <motion.button whileTap={{ scale: 0.94 }} aria-expanded={open === g.name} onClick={() => (g.locked ? setBlocked(g.name) : setOpen(open === g.name ? '' : g.name))} className="relative flex w-[68px] shrink-0 flex-col items-center gap-1 text-center">
          {g.vip && <VipBadge className="absolute right-0 top-0 z-10 shadow" />}
          <span className={cn('flex h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-amber-50 text-amber-600', open === g.name ? 'ring-2 ring-indigo-600' : 'ring-1 ring-amber-200')}><ServiceIcon icon={g.items[0].icon} imageUrl={g.imageUrl || g.items[0].imageUrl} className="h-6 w-6" /></span>
          <span className="line-clamp-2 text-[11px] font-medium leading-tight text-slate-700">{g.name}</span>
        </motion.button>
      )} />
      {blocked && <VipPopup name={blocked} onClose={() => setBlocked('')} />}
      {current && (
        <motion.div key={current.name} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="mt-2">
          <ServiceList items={current.items} />
        </motion.div>
      )}
    </div>
  )
}

/** AstroSage-style shortcuts: the free tools, the AI astrologer and the admin's services. */
const TOOLS = [
  { key: 'kundli', label: 'Kundli AI', tool: 'kundli', to: '/user/astrology/kundli', icon: KundliIcon },
  { key: 'milan', label: 'Kundli Milan', tool: 'milan', to: '/user/astrology/kundli-milan', icon: Heart },
  { key: 'rashifal', label: 'Rashifal', badge: 'Free', to: '/user/astrology/rashifal', icon: Scale },
  { key: 'predictions', label: 'Predictions', to: '/user/astrology/astrologers', icon: Orbit },
]
/** The admin's picture for a shortcut (Admin > App customization > Poster & home sections); the icon is the fallback. */
const Pic = ({ src, className }) => <img src={src} alt="" loading="lazy" className={cn('object-cover', className)} />

/** `access`: the shortcuts only some plans open (Admin > Astrology > Home Icons & Images); a locked one tells which plan to purchase. */
function QuickActions({ categories, services, ai, tools, cfg, access, onDaily, dailyOpen, daily }) {
  const navigate = useNavigate()
  const [blocked, setBlocked] = useState(null) // { name, plans } of the locked shortcut that was tapped
  const shortcuts = cfg.showTools !== false ? TOOLS.filter((t) => cfg[`show_${t.key}`] !== false) : []
  const open = (key, name, go) => (access[key]?.locked ? setBlocked({ name, plans: access[key].plans }) : go())
  const count = shortcuts.length + (onDaily ? 1 : 0)
  return (
    <div className="px-4 pt-3">
      <Link to="/user/astrology/search" className="mb-3 flex items-center gap-2.5 rounded-full bg-white px-4 py-2.5 text-[13px] text-slate-400 shadow-sm ring-1 ring-amber-200">
        <Search className="h-4 w-4 shrink-0 text-amber-600" />Search kundli, panchang, muhurat…
      </Link>
      {count > 0 && <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.max(3, count)}, minmax(0, 1fr))` }}>
        {shortcuts.map(({ key, label, badge: fixed, tool, to, icon: Icon }) => {
          const img = cfg[`tile_${key}`]
          const name = cfg[`name_${key}`]
          const t = tool ? tools?.[tool] : null
          const badge = fixed || (t ? (t.charge > 0 ? `₹${t.charge}` : 'Free') : '')
          return (
          <motion.button key={label} whileTap={{ scale: 0.94 }} onClick={() => open(key, name || label, () => navigate(to))} className="relative flex flex-col items-center gap-1.5 rounded-2xl bg-white px-0.5 pb-2 pt-3 shadow-[0_6px_18px_-12px_rgba(120,80,20,.5)] ring-1 ring-amber-200/80">
            {access[key]?.vip ? <VipBadge className="absolute -top-1.5 right-1 shadow" /> : badge && <span className="absolute -top-1.5 right-1 rounded-full bg-emerald-500 px-1.5 py-px text-[8px] font-bold uppercase text-white shadow">{badge}</span>}
            {img
              ? <Pic src={img} className="h-12 w-12 rounded-xl shadow-sm ring-1 ring-amber-200" />
              : <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-amber-100 to-amber-200 text-amber-700"><Icon className="h-6 w-6" /></span>}
            <span className="text-center text-[10px] font-semibold leading-tight text-indigo-950">{name || <TopicName name={label} />}</span>
          </motion.button>
          )
        })}
        {onDaily && (
          <motion.button whileTap={{ scale: 0.94 }} onClick={() => open('daily', cfg.dailyTitle || 'Daily Horoscope', onDaily)} aria-expanded={cfg.dailyLink ? undefined : dailyOpen} className="relative flex flex-col items-center gap-1.5 rounded-2xl bg-white px-0.5 pb-2 pt-3 shadow-[0_6px_18px_-12px_rgba(120,80,20,.5)] ring-1 ring-amber-200/80">
            {access.daily?.vip && <VipBadge className="absolute -top-1.5 right-1 shadow" />}
            {cfg.dailyImage
              ? <Pic src={cfg.dailyImage} className="h-12 w-12 rounded-xl shadow-sm ring-1 ring-amber-200" />
              : <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-amber-100 to-amber-200 text-amber-700"><Star className="h-6 w-6" /></span>}
            <span className="text-center text-[10px] font-semibold leading-tight text-indigo-950">{cfg.dailyTitle || 'Daily Horoscope'}</span>
          </motion.button>
        )}
      </div>}
      {blocked && <VipPopup {...blocked} onClose={() => setBlocked(null)} />}
      {/* the Daily Horoscope opens right under its tile, where the person is looking */}
      <AnimatePresence initial={false}>
        {dailyOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="-mx-4 overflow-hidden">
            <div className="py-3">{daily}</div>
          </motion.div>
        )}
      </AnimatePresence>
      {cfg.showAi !== false && ai?.enabled && <AiSearchBar questions={cfg.aiQuestions} image={cfg.tile_ai} />}
      {/* Category -> its services -> astrologers with their price. Made in Admin > Categories and Services */}
      {cfg.showServices !== false && <ServiceBrowser categories={categories} services={services} title={cfg.servicesTitle} />}
    </div>
  )
}

/** Membership plans on the home screen: swipe through them; each card shows the admin's description and the main perks. */
function PlansStrip({ plans, activeIds, title }) {
  const navigate = useNavigate()
  if (!plans.length) return null
  return (
    <Section title={title || 'Membership Plans'} action={<SeeAll to="/user/plans">All plans</SeeAll>}>
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2">
        {plans.map((p) => {
          const mine = activeIds.includes(String(p._id))
          return (
            <motion.button key={p._id} whileTap={{ scale: 0.98 }} onClick={() => navigate('/user/plans')} className="relative w-[78%] max-w-[300px] shrink-0 snap-start overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-indigo-900 to-indigo-700 p-4 text-left text-white shadow-[0_16px_34px_-16px_rgba(30,27,75,.9)] ring-1 ring-amber-300/50">
              {p.imageUrl && <img src={p.imageUrl} alt="" loading="lazy" className="absolute inset-y-0 right-0 h-full w-2/5 object-cover opacity-70 [mask-image:linear-gradient(to_left,black_40%,transparent)]" />}
              <span className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full border border-amber-300/30" />
              <div className="relative">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-300 text-indigo-950"><Crown className="h-4 w-4" /></span>
                  {p.popular && <span className="rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-950">Popular</span>}
                  {mine && <span className="rounded-full bg-emerald-400 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-950">Active</span>}
                </div>
                <p className="mt-3 font-[Cormorant_Garamond] text-[24px] font-bold leading-none">{p.name}</p>
                {p.tagline && <p className="mt-1 text-[11.5px] font-medium text-amber-200"><PlanText text={p.tagline} /></p>}
                <p className="mt-2 font-[Outfit] text-[26px] font-bold leading-none text-amber-300">{formatINR(p.price)}<span className="ml-1 text-[12px] font-medium text-white/70">/ {planDuration(p)}</span></p>
                {p.description && <p className="mt-2 line-clamp-3 text-[12px] leading-snug text-white/80">{p.description}</p>}
                <ul className="mt-2.5 space-y-1">
                  {p.features.slice(0, 5).map((f) => <li key={f._id} className="flex items-start gap-1.5 text-[11.5px] text-white/90"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" /><span className="line-clamp-1"><PlanText text={f.name} /></span></li>)}
                  {p.features.length > 5 && <li className="pl-5 text-[11px] text-white/60">+{p.features.length - 5} more benefits</li>}
                </ul>
                <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 px-4 py-1.5 text-[12px] font-bold text-indigo-950">{mine ? 'Renew' : 'Get this plan'}<ChevronRight className="h-3.5 w-3.5" /></span>
              </div>
            </motion.button>
          )
        })}
      </div>
    </Section>
  )
}

/** AI astrologers: the same AI with a different focus. Labelled AI so nobody takes one for a person. */
function AiRow() {
  const { data } = useApi('/user/ai-consult/status')
  if (!data?.enabled || !data.guides?.length) return null
  return (
    <Section title="AI Astrologers" action={<SeeAll to="/user/astrology/ai-astrologers">View all</SeeAll>}>
      <div className="no-scrollbar -mx-4 flex gap-3.5 overflow-x-auto px-4 py-1">
        {data.guides.map((g) => (
          <Link key={g.id} to={`/user/astrology/ai?guide=${g.id}`} className="flex w-[74px] shrink-0 flex-col items-center gap-1 text-center">
            {g.imageUrl
              ? <img src={g.imageUrl} alt="" loading="lazy" className="h-16 w-16 rounded-full object-cover ring-2 ring-amber-300/70" />
              : <span className="flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-2 ring-amber-300/70"><MoonStar className="h-7 w-7" /></span>}
            <span className="w-full truncate text-[11.5px] font-semibold text-slate-800">{g.name}</span>
            <span className="w-full truncate text-[10px] text-slate-500">{g.topic}</span>
          </Link>
        ))}
      </div>
    </Section>
  )
}

/** Astrologers who are live on video right now (nothing is shown when nobody is). */
function LiveRow() {
  const { data } = useApi('/user/live')
  if (!data?.length) return null
  return (
    <Section title="Live now">
      <div className="no-scrollbar -mx-4 flex gap-3.5 overflow-x-auto px-4 pb-1">
        {data.map((l) => (
          <Link key={l._id} to={`/user/astrology/live/${l._id}`} className="flex w-[74px] shrink-0 flex-col items-center gap-1 text-center">
            <span className="relative">
              <Avatar src={l.astrologer.imageUrl} name={l.astrologer.name} size={64} className="!rounded-full ring-2 ring-rose-500" />
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-rose-600 px-1.5 py-px text-[8px] font-bold text-white">LIVE</span>
            </span>
            <span className="w-full truncate text-[11.5px] font-semibold text-slate-800">{l.astrologer.name}</span>
          </Link>
        ))}
      </div>
    </Section>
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
            <span className={cn('text-[10px] font-medium', a.busy ? 'text-amber-600' : a.isOnline ? 'text-emerald-600' : 'text-slate-400')}>{a.busy ? 'Busy' : a.isOnline ? 'Online' : 'Offline'}</span>
          </Link>
        ))}
      </div>
    </Section>
  )
}

/** A face with a mole on the cheek. */
const MoleIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 2.5c-4.7 0-7.5 3.2-7.5 8 0 5.800 4 11 7.500 11s7.500-5.200 7.500-11c0-4.800-2.800-8-7.500-8z" />
    <path d="M8 10h1.500M14.500 10H16M10 17c1.300.8 2.700.8 4 0" />
    <circle cx="15.500" cy="14" r="1.500" fill="currentColor" stroke="none" />
  </svg>
)

/** The two AI services with a picture each; one alone takes the full width. */
const SPECIALS = [
  { key: 'sketch', title: 'Partner Sketch', text: 'See your future partner, from your Kundli', cta: 'Draw now', to: '/user/astrology/partner-sketch', img: '/seed/ai/partner-sketch.jpg', icon: Heart },
  { key: 'palm', title: 'Palm Reading', text: 'What the lines of your hand say', cta: 'Scan palm', to: '/user/astrology/palm-reading', img: '/seed/ai/palm-reading.jpg', icon: Hand },
]

function AiSpecials({ tools, cfg }) {
  // the admin's words and pictures (Admin > Astrology > Sketch, Palm & Mole) win over the built-in ones
  const list = SPECIALS.filter((s) => tools?.[s.key]?.enabled && cfg[`show${s.key[0].toUpperCase()}${s.key.slice(1)}`] !== false)
    .map((s) => ({ ...s, title: cfg[`${s.key}Title`] || s.title, text: cfg[`${s.key}Text`] || s.text, cta: cfg[`${s.key}Button`] || s.cta, img: cfg[`${s.key}Image`] || s.img }))
  const mole = cfg.showMole !== false
  const alone = list.length === 1 // one card lies flat, or its picture would fill the screen
  if (!list.length && !mole) return null
  return (
    <Section title={cfg.specialsTitle || 'Specials'}>
      <div className={cn('grid gap-3', list.length > 1 && 'grid-cols-2')}>
        {list.map(({ key, title, text, cta, to, img, icon: Icon }) => (
          <Link key={key} to={to} className={cn('group flex overflow-hidden rounded-3xl bg-white shadow-[0_14px_30px_-18px_rgba(30,27,75,.7)] ring-1 ring-amber-200 transition-transform active:scale-[0.97]', alone ? 'items-stretch' : 'flex-col')}>
            <span className={cn('relative block overflow-hidden bg-amber-50', alone ? 'w-32 shrink-0' : 'aspect-[4/3]')}>
              <img src={img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <span className="absolute right-2 top-2 rounded-full bg-amber-300 px-2.5 py-0.5 text-[11px] font-bold text-indigo-950 shadow">{tools[key].charge > 0 ? `₹${tools[key].charge}` : 'Free'}</span>
              <span className="absolute bottom-2 left-2 flex h-8 w-8 items-center justify-center rounded-full bg-indigo-950/85 text-amber-300 ring-1 ring-amber-300/60"><Icon className="h-4 w-4" /></span>
            </span>
            <span className="flex min-w-0 flex-1 flex-col p-3">
              <b className="font-[Cormorant_Garamond] text-[19px] font-bold leading-none text-indigo-950">{title}</b>
              <span className="mt-1 flex-1 text-[11px] leading-snug text-slate-500">{text}</span>
              <span className="mt-2.5 flex items-center justify-center gap-1 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 py-1.5 text-[12px] font-bold text-indigo-950">{cta}<ChevronRight className="h-3.5 w-3.5" /></span>
            </span>
          </Link>
        ))}
      </div>
      {/* fixed text, free */}
      {mole && <Link to="/user/astrology/mole-meaning" className="group mt-3 flex items-stretch overflow-hidden rounded-3xl bg-white shadow-[0_14px_30px_-18px_rgba(30,27,75,.7)] ring-1 ring-amber-200 transition-transform active:scale-[0.98]">
        <span className="relative w-28 shrink-0 overflow-hidden bg-indigo-950">
          <img src={cfg.moleImage || '/seed/ai/mole.jpg'} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
          <span className="absolute bottom-2 left-2 flex h-8 w-8 items-center justify-center rounded-full bg-indigo-950/85 text-amber-300 ring-1 ring-amber-300/60"><MoleIcon className="h-5 w-5" /></span>
        </span>
        <span className="min-w-0 flex-1 p-3">
          <span className="flex items-center justify-between gap-2">
            <b className="font-[Cormorant_Garamond] text-[19px] font-bold leading-none text-indigo-950">{cfg.moleTitle || 'Mole Meanings'}</b>
            <span className="shrink-0 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">Free</span>
          </span>
          <span className="mt-1 block text-[12px] font-semibold text-amber-700" >{cfg.moleSubtitle || 'तिल विचार'}</span>
          <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">{cfg.moleText || 'What your moles say, by where they are'}</span>
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 px-3.5 py-1.5 text-[12px] font-bold text-indigo-950">{cfg.moleButton || 'Find your mole'}<ChevronRight className="h-3.5 w-3.5" /></span>
        </span>
      </Link>}
    </Section>
  )
}

export default function Home() {
  const navigate = useNavigate()
  const { data, loading, error, reload, setData } = useApi('/user/home')
  const toolsApi = useApi('/user/tools')
  usePresence((id, isOnline) => setData((d) => (d ? { ...d, topAstrologers: (d.topAstrologers || []).map((a) => (a._id === id ? { ...a, isOnline } : a)) } : d)), (id, busy) => setData((d) => (d ? { ...d, topAstrologers: (d.topAstrologers || []).map((a) => (a._id === id ? { ...a, busy } : a)) } : d)))
  const [showHoro, setShowHoro] = useState(false)

  if (loading) return <Spinner />
  if (error) return <ErrorNote message={error} onRetry={reload} />
  const { services = [], banners = [], topAstrologers = [], myHoroscope = null, needsDob = false, featuredProducts = [], homeConfig: cfg = {}, ai = null, plans = [], activePlanIds = [] } = data
  const { data: tools } = toolsApi

  const readDaily = () => {
    if (cfg.dailyLink) return /^https?:/.test(cfg.dailyLink) ? window.open(cfg.dailyLink, '_blank', 'noopener') : navigate(cfg.dailyLink)
    setShowHoro((v) => !v)
  }

  return (
    <div className="pb-6 pt-1">
      <FreeChatPopup cfg={cfg} />
      <QuickActions categories={data.categories || []} services={services} ai={ai} tools={tools} cfg={cfg} access={data.shortcuts || {}} onDaily={cfg.showDaily !== false ? readDaily : null} dailyOpen={showHoro && !cfg.dailyLink} daily={<MyHoroscope horoscope={myHoroscope} needsDob={needsDob} />} />

      <AiSpecials tools={tools} cfg={cfg} />

      {activePlanIds.length > 0 && <DailyReport className="mx-4 mt-3" />}

      {/* Hero slider: managed in Admin > Global > Home slider & banners */}
      {cfg.showSlider !== false && <Posters banners={banners.filter((b) => ['astrology', 'home'].includes(b.placement))} />}

      {cfg.showAi !== false && ai?.enabled && <AiRow />}

      <LiveRow />

      {cfg.showCallChat !== false && <CallChatRow astrologers={topAstrologers} />}

      {/* Experts: the admin approves astrologers and sets their photo, rating, services and online status */}
      {cfg.showExperts !== false && (
        <Section title={cfg.expertsTitle || 'Our Expert Astrologers'} action={<SeeAll to="/user/astrology/astrologers">View All</SeeAll>}>
          <StaggerList className="space-y-3">
            {topAstrologers.length === 0 && <p className="text-sm text-slate-500">No astrologers available yet.</p>}
            {topAstrologers.slice(0, 4).map((a) => <Item key={a._id}><ExpertRow a={a} /></Item>)}
          </StaggerList>
        </Section>
      )}

      {cfg.showYearly !== false && <YearlyHub />}

      {cfg.showPlans !== false && <PlansStrip plans={plans} activeIds={activePlanIds} title={cfg.plansTitle} />}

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

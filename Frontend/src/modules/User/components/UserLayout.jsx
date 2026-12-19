import { Suspense, useEffect, useRef, useState } from 'react'
import { NavLink, Link, useLocation, useNavigate, useOutlet } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Radio, Home, MoonStar, ShoppingBag, CalendarClock, User, ShoppingCart, Wallet, Loader2, Package, Users, Menu, Bell, Moon, Sun, X, FileText, Crown, Globe, MessageSquarePlus, Star, Share2, Info, FilePen, LayoutGrid, History, Headphones, HelpCircle, ScrollText } from 'lucide-react'
import { toast } from 'sonner'
import { publicAPI } from '@/services/api'
import { enablePush, pushSupported } from '@/realtime/push'
import { LogoEmblem } from '@/shared/components/Logo'
import { ThemeProvider, useTheme } from '@user/context/ThemeContext'
import useAppConfig from '@/modules/auth/useAppConfig'
import { themeVars } from '@/shared/utils/palette'
import { CartProvider, useCart } from '@user/context/CartContext'
import useApi from '@/shared/hooks/useApi'
import NotificationBell from '@/realtime/NotificationBell'
import { getProfile } from '@/core/auth/auth.store'
import { cn } from '@/shared/utils/cn'
import { PageLoader } from '@/shared/components/Loader'
import useLegalLinks from '@/shared/hooks/useLegalLinks'
import AssistantChat from '@/shared/components/AssistantChat'
import AppClosed from '@/shared/components/AppClosed'
import LanguagePicker from '@user/components/LanguagePicker'
import { startTranslating, hasChosenLanguage } from '@/i18n/translate'
import { appAPI } from '@/services/api'
import { isTouch } from '@/shared/utils/touch'

// The user app has two sides, like Eqosy's Food / Taxi switch: Astrology consultations and the E-commerce store.
const SECTIONS = {
  astrology: {
    label: 'Astrology',
    icon: MoonStar,
    home: '/user/astrology',
    tabs: [
      { to: '/user/astrology', label: 'Home', icon: Home, end: true },
      { to: '/user/astrology/astrologers', label: 'Astrologers', icon: Users },
      { to: '/user/astrology/live', label: 'Live', icon: Radio },
      { to: '/user/astrology/sessions', label: 'Sessions', icon: CalendarClock },
      { to: '/user/profile', label: 'Profile', icon: User },
    ],
  },
  shop: {
    label: 'Samadhan Shop',
    icon: ShoppingBag,
    home: '/user/shop',
    tabs: [
      { to: '/user/shop', label: 'Shop', icon: ShoppingBag, end: true },
      { to: '/user/shop/cart', label: 'Cart', icon: ShoppingCart, badge: true },
      { to: '/user/shop/orders', label: 'Orders', icon: Package },
      { to: '/user/profile', label: 'Profile', icon: User },
    ],
  },
}
/** Hand-drawn icons for the switch. `live` animates them: the zodiac ring turns, the bag sways. */
const ZodiacIcon = ({ live, ...props }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <motion.g animate={live ? { rotate: 360 } : { rotate: 0 }} transition={live ? { duration: 14, repeat: Infinity, ease: 'linear' } : { duration: 0.3 }} style={{ transformOrigin: '12px 12px', transformBox: 'view-box' }}>
      <circle cx="12" cy="12" r="10" strokeDasharray="1.2 2.6" />
      <path d="M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4" />
    </motion.g>
    <motion.path d="M12 6l1.6 4.4L18 12l-4.4 1.6L12 18l-1.6-4.4L6 12l4.4-1.6z" fill="currentColor" fillOpacity=".3" animate={live ? { scale: [1, 1.12, 1] } : { scale: 1 }} transition={{ duration: 2.2, repeat: live ? Infinity : 0 }} style={{ transformOrigin: '12px 12px', transformBox: 'view-box' }} />
  </svg>
)
const BagIcon = ({ live, ...props }) => (
  <motion.svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" animate={live ? { rotate: [0, -8, 8, -4, 0] } : { rotate: 0 }} transition={live ? { duration: 2.4, repeat: Infinity, repeatDelay: 1.2, ease: 'easeInOut' } : { duration: 0.3 }} style={{ transformOrigin: '12px 4px' }} {...props}>
    <path d="M5 8h14l-1 12H6z" fill="currentColor" fillOpacity=".2" />
    <path d="M9 8V6.5a3 3 0 016 0V8" />
    <path d="M9.5 13a2.5 2.5 0 005 0" />
  </motion.svg>
)
const SWITCH = [
  { k: 'astrology', title: 'Astrologer', sub: 'Consult & chat', Icon: ZodiacIcon },
  { k: 'shop', title: 'Samadhan Shop', sub: 'Pooja & gemstones', Icon: BagIcon },
]
const SECTION_KEY = 'as_user_section'
const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }

function useSection() {
  const { pathname } = useLocation()
  // Wallet / Profile belong to both sides, so remember which side the user came from.
  const fromPath = pathname.startsWith('/user/shop') ? 'shop' : pathname.startsWith('/user/astrology') ? 'astrology' : null
  const section = fromPath || sessionStorage.getItem(SECTION_KEY) || 'astrology'
  useEffect(() => { sessionStorage.setItem(SECTION_KEY, section) }, [section])
  return section
}

/** Who is signed in, and the plan they are on. Mounted only while the menu is open, so the plan is read then. */
function DrawerHead({ user }) {
  const { data } = useApi('/user/subscription-plans')
  return (
    <span className="flex min-w-0 items-center gap-3">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-900 font-[Outfit] text-lg font-semibold text-gold ring-1 ring-gold/60">{user?.photoUrl ? <img src={user.photoUrl} alt="" className="h-full w-full object-cover" /> : (user?.name || 'G')[0].toUpperCase()}</span>
      <span className="min-w-0 leading-tight">
        <span className="block truncate font-[Outfit] text-[16px] font-semibold text-slate-900">{user?.name || user?.phone || 'Guest'}</span>
        <span className="block truncate text-[12px] text-slate-500">{data?.current?.[0]?.planName || 'Basic'}</span>
      </span>
    </span>
  )
}

const MenuItem = ({ icon: Icon, label, onClick }) => (
  <button onClick={onClick} className="flex w-full items-center gap-4 rounded-xl px-3 py-3 text-left text-[14px] font-medium text-slate-700 hover:bg-slate-100"><Icon className="h-5 w-5 shrink-0 text-slate-600" />{label}</button>
)

function Drawer({ open, onClose, user, balance, sectionKey, navigate, theme, onLanguage }) {
  const go = (to) => { onClose(); navigate(to) }
  const legal = useLegalLinks()
  const [playStore, setPlayStore] = useState('') // set by the admin with the website's app links
  useEffect(() => { publicAPI.landing().then((d) => setPlayStore(d?.apps?.playStore || '')).catch(() => {}) }, [])

  const notifications = async () => {
    onClose()
    if (!pushSupported()) return toast.error('This device cannot receive notifications here.')
    try { await enablePush('user'); toast.success('Notifications are on') } catch (e) { toast.error(e.message) }
  }
  const share = async () => {
    onClose()
    const url = playStore || window.location.origin
    try {
      if (navigator.share) await navigator.share({ title: 'Astro Samadhan', url })
      else { await navigator.clipboard.writeText(url); toast.success('App link copied') }
    } catch { /* the person closed the share sheet */ }
  }

  const items = [
    { icon: Bell, label: 'Notification settings', onClick: notifications },
    { icon: Globe, label: 'Change language', onClick: () => { onClose(); onLanguage() } },
    { icon: Crown, label: 'Upgrade plan', onClick: () => go('/user/plans') },
    { icon: MessageSquarePlus, label: 'Give a suggestion', onClick: () => go('/user/shop/support?subject=Suggestion') },
    playStore && { icon: Star, label: 'Rate the app', onClick: () => window.open(playStore, '_blank', 'noopener') },
    { icon: Share2, label: 'Share the app', onClick: share },
    { icon: Info, label: 'About us', onClick: () => go('/') },
    { icon: FilePen, label: 'Astrologer registration', onClick: () => go('/astrologer/login') },
    { icon: LayoutGrid, label: 'My Kundli', onClick: () => go('/user/astrology/kundli') },
    { icon: ScrollText, label: 'Past Kundlis', onClick: () => go('/user/history?tab=kundli') },
    { icon: CalendarClock, label: 'My sessions', onClick: () => go('/user/astrology/sessions') },
    { icon: Package, label: 'My orders', onClick: () => go('/user/shop/orders') },
    { icon: History, label: 'My history', onClick: () => go('/user/history') },
    { icon: User, label: 'My account', onClick: () => go('/user/profile') },
    { icon: HelpCircle, label: 'Help center', onClick: () => go('/user/help') },
    { icon: Headphones, label: 'Contact us', onClick: () => go('/user/shop/support') },
  ].filter(Boolean)

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 z-40 bg-black/50" />
          <motion.aside key="panel" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'tween', duration: 0.25 }} className="absolute inset-y-0 left-0 z-50 flex w-[82%] max-w-xs flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 p-4">
              <DrawerHead user={user} />
              <button onClick={onClose} aria-label="Close menu" className="shrink-0 rounded-full p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              <button onClick={() => go('/user/wallet')} className="flex w-full items-center justify-between rounded-xl bg-amber-50 px-4 py-3 text-left ring-1 ring-amber-200">
                <span className="flex items-center gap-2 text-sm font-medium text-slate-700"><Wallet className="h-4 w-4 text-amber-600" />Wallet balance</span>
                <b className="text-slate-900">{balance == null ? '₹—' : `₹${Number(balance).toLocaleString('en-IN')}`}</b>
              </button>

              <div className="mt-3 flex rounded-xl bg-slate-100 p-0.5">
                {Object.entries(SECTIONS).map(([k, sec]) => (
                  <button key={k} onClick={() => go(sec.home)} className={cn('flex-1 rounded-[10px] py-2 text-xs font-semibold transition-colors', sectionKey === k ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-indigo-950 shadow' : 'text-slate-500')}>{sec.label}</button>
                ))}
              </div>

              <nav className="mt-2">
                {items.map((i) => <MenuItem key={i.label} {...i} />)}
                <p className="px-3 pb-1 pt-4 text-[10px] font-bold uppercase tracking-wider text-slate-400">Legal</p>
                {legal.map((l) => <MenuItem key={l.slug} icon={FileText} label={l.title} onClick={() => go(l.to)} />)}
              </nav>
            </div>

            <button onClick={theme.toggle} className="m-3 flex items-center justify-between rounded-xl bg-slate-100 px-4 py-3 text-sm font-medium text-slate-700">
              <span className="flex items-center gap-2">{theme.dark ? <Moon className="h-4 w-4 text-gold" /> : <Sun className="h-4 w-4 text-amber-600" />}{theme.dark ? 'Dark theme' : 'Light theme'}</span>
              <span className={cn('relative h-5 w-9 rounded-full transition-colors', theme.dark ? 'bg-amber-500' : 'bg-slate-300')}><span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all', theme.dark ? 'left-[18px]' : 'left-0.5')} /></span>
            </button>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

function Shell() {
  const { count } = useCart()
  const navigate = useNavigate()
  const key = useSection()
  const prevKey = useRef(key)
  const dir = prevKey.current === key ? 0 : key === 'shop' ? 1 : -1 // astrology -> shop slides in from the right, and back
  useEffect(() => { prevKey.current = key }, [key])
  const app = useAppConfig() // admin-chosen colours (Admin > Global > App customization)
  const section = SECTIONS[key]
  const user = getProfile('user')
  const theme = useTheme()
  const outlet = useOutlet()
  const { pathname } = useLocation()
  const [menu, setMenu] = useState(false)
  // asked only if it was never chosen: not on this device (the login screen asks too) and not in the account
  const [askLanguage, setAskLanguage] = useState(false)
  useEffect(() => {
    if (localStorage.getItem('as_lang_asked') || hasChosenLanguage()) return
    appAPI.get('/user/language').then((r) => (r?.lang ? localStorage.setItem('as_lang_asked', '1') : setAskLanguage(true))).catch(() => {})
  }, [])
  // the user's language, applied to the fixed text of every screen
  useEffect(() => {
    let stop = null
    let left = false
    startTranslating('user').then((s) => { if (left) s(); else stop = s })
    return () => { left = true; stop?.() }
  }, [])
  // refetched on every navigation so the balance stays current after a top-up or booking
  const { data: wallet } = useApi('/user/wallet', { limit: 1, at: pathname })
  const balance = wallet?.balance
  const scroller = useRef(null)
  useEffect(() => { scroller.current?.scrollTo({ top: 0 }); setMenu(false) }, [pathname])

  const iconBtn = 'relative flex h-9 w-8 items-center justify-center rounded-full text-indigo-950 transition-colors hover:bg-amber-100/70 dark:text-gold dark:hover:bg-white/10'

  const control = app.control || {}
  if (control.userApp === false) return <AppClosed message={control.message} />
  const hidden = [control.liveVideo === false && '/user/astrology/live'].filter(Boolean)
  const tabs = section.tabs.filter((t) => !hidden.includes(t.to))

  return (
    // data-section re-points the colour variables (see global.css): navy + gold for Astrology, wine + saffron for E-commerce.
    // The `dark` class switches the whole user app to the night theme.
    <div data-section={key} style={themeVars(app.theme?.[theme.dark ? 'dark' : 'light']?.[key])} className={cn('min-h-screen bg-brand-950 transition-colors duration-300 sm:py-4', theme.dark && 'dark')}>
      <div className="relative mx-auto flex h-screen w-full max-w-md flex-col supports-[height:100dvh]:h-[100dvh] overflow-hidden bg-gradient-to-b from-[#e4edfa] via-[#fdf9f1] to-[#fdf4df] sm:!h-[calc(100vh-2rem)] sm:rounded-[2rem] sm:shadow-2xl sm:shadow-black/60 sm:ring-1 sm:ring-amber-400/30 dark:from-[#0a0722] dark:via-[#0a0722] dark:to-[#0a0722]">
        <header className="relative z-20 shrink-0 bg-gradient-to-b from-white/70 to-transparent px-3.5 pb-2 pt-3 dark:from-brand-800/60">
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="flex items-center justify-between">
            <button onClick={() => setMenu(true)} className={iconBtn} aria-label="Open menu"><Menu className="h-6 w-6" /></button>

            <Link to={section.home} translate="no" className="flex flex-col items-center leading-none" aria-label="Astro Samadhan home">
              <span className="flex items-center gap-2">
                <LogoEmblem size={38} className="!rounded-full" />
                <span className="text-left font-[Cormorant_Garamond] text-[21px] font-bold leading-[0.95]">
                  <span className="block text-indigo-950 dark:text-cream">Astro</span>
                  <span className="block text-amber-600 dark:text-gold">Samadhan</span>
                </span>
              </span>
              <span className="mt-2 text-[8px] font-medium tracking-wider max-[419px]:hidden text-slate-500 dark:text-white/55">Consult • Explore • Find Your Solution</span>
            </Link>

            <div className="flex items-center gap-1">
              {key === 'shop' && (
                <button onClick={() => navigate('/user/shop/cart')} className={iconBtn} aria-label="Cart">
                  <ShoppingCart className="h-5 w-5" />
                  <AnimatePresence>{count > 0 && <motion.span key={count} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-indigo-950">{count}</motion.span>}</AnimatePresence>
                </button>
              )}
              {key !== 'shop' && (
                <button onClick={() => navigate('/user/plans')} className={cn(iconBtn, 'h-11 flex-col gap-0.5 rounded-xl')} aria-label="Membership plans">
                  <Crown className="h-5 w-5" />
                  <span className="text-[9px] font-semibold leading-none">Plans</span>
                </button>
              )}
              <button onClick={() => navigate('/user/wallet')} className={cn(iconBtn, 'h-11 flex-col gap-0.5 rounded-xl')} aria-label="Wallet">
                <Wallet className="h-5 w-5" />
                <span className="text-[9px] font-semibold leading-none">Wallet</span>
              </button>
              <button onClick={theme.toggle} className={cn(iconBtn, 'h-11 flex-col gap-0.5 rounded-xl')} aria-label={theme.dark ? 'Switch to light theme' : 'Switch to dark theme'}>
                {theme.dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                <span className="text-[9px] font-semibold leading-none">{theme.dark ? 'Light' : 'Dark'}</span>
              </button>
              <NotificationBell buttonClass={iconBtn} />
            </div>
          </motion.div>

          {/* always-visible switch between the two sides of the app */}
          <div role="tablist" aria-label="Choose section" className="relative mt-3 grid auto-cols-fr grid-flow-col rounded-full bg-white/80 p-1.5 shadow-[inset_0_1px_3px_rgba(30,27,75,.12)] ring-1 ring-amber-300/60 backdrop-blur dark:bg-white/5 dark:ring-white/10">
            {SWITCH.filter((x) => x.k !== 'shop' || control.shop !== false).map(({ k, title, sub, Icon }) => {
              const on = key === k
              return (
                <motion.button key={k} role="tab" aria-selected={on} whileTap={{ scale: 0.93 }} transition={{ type: 'spring', stiffness: 500, damping: 22 }} onClick={() => !on && navigate(SECTIONS[k].home)} className="relative flex items-center justify-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-3 text-left">
                  {on && (
                    <motion.span layoutId="sectionPill" transition={{ type: 'spring', stiffness: 340, damping: 28 }} className="absolute inset-0 overflow-hidden rounded-full bg-gradient-to-r from-indigo-950 via-indigo-900 to-indigo-800 ring-1 ring-amber-300/70">
                      {!isTouch && <motion.span aria-hidden animate={{ boxShadow: ['0 0 0 0 rgba(251,191,36,0)', '0 0 16px 2px rgba(251,191,36,.45)', '0 0 0 0 rgba(251,191,36,0)'] }} transition={{ duration: 2.6, repeat: Infinity }} className="absolute inset-0 rounded-full" />}
                      {!isTouch && <motion.span aria-hidden initial={{ x: '-100%' }} animate={{ x: '300%' }} transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 2.5, ease: 'easeInOut' }} className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/20 to-transparent" />}
                    </motion.span>
                  )}
                  <span className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center">
                    <motion.span key={on ? 'on' : 'off'} initial={on ? { scale: 0.3, rotate: -120, opacity: 0 } : false} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 240, damping: 13 }} className={cn('flex h-9 w-9 items-center justify-center rounded-full', on ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-indigo-950 shadow-md' : 'bg-amber-100 text-amber-700 dark:bg-white/10 dark:text-gold')}>
                      <Icon live={on && !isTouch} className="h-5 w-5" />
                    </motion.span>
                    {on && [0, 1, 2].map((i) => (
                      <motion.span key={i} aria-hidden initial={{ opacity: 1, scale: 0.4, x: 0, y: 0 }} animate={{ opacity: 0, scale: 1, x: [14, -14, 4][i], y: [-14, -10, 16][i] }} transition={{ duration: 0.7, ease: 'easeOut' }} className="absolute h-1.5 w-1.5 rounded-full bg-amber-300" />
                    ))}
                  </span>
                  <span className="relative z-10 min-w-0 leading-tight">
                    <span className={cn('block truncate font-[Outfit] text-[13px] font-semibold transition-colors', on ? 'text-white' : 'text-slate-700 dark:text-white/75')}>{title}</span>
                    <span className={cn('block truncate text-[10px] transition-colors', on ? 'text-amber-200' : 'text-slate-400 dark:text-white/45')}>{sub}</span>
                  </span>
                </motion.button>
              )
            })}
          </div>
        </header>

        <main ref={scroller} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
          <Suspense fallback={<PageLoader />}>
            <AnimatePresence mode="wait" initial={false}>
              {/* room at the end, so the floating assistant button never covers the last lines */}
              <motion.div key={pathname} className={pathname.startsWith('/user/shop/product/') ? '' : 'pb-32'} initial={{ opacity: 0, y: dir ? 0 : 12, x: dir * 60 }} animate={{ opacity: 1, y: 0, x: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: dir ? 0.28 : 0.18, ease: 'easeOut' }}>
                {outlet}
              </motion.div>
            </AnimatePresence>
          </Suspense>
        </main>

        <nav style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))`, paddingBottom: 'max(env(safe-area-inset-bottom), 14px)' }} className="grid shrink-0 border-t border-amber-200/70 bg-white/95 backdrop-blur dark:border-amber-400/15 dark:bg-[#0f0b30]/95">
          {tabs.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('relative flex min-h-[64px] flex-col items-center justify-center gap-1 py-3 text-[12px] font-medium', isActive ? 'text-indigo-950 dark:text-gold' : 'text-slate-500 dark:text-white/55')}>
              {({ isActive }) => (
                <>
                  <motion.span animate={{ scale: isActive ? 1.12 : 1 }}><Icon className={cn('h-6 w-6', isActive && 'text-amber-500 dark:text-gold')} /></motion.span>
                  {label}
                  {isActive && <motion.span layoutId="navIndicator" className="absolute inset-x-6 bottom-0 h-0.5 rounded-full bg-amber-500" transition={{ type: 'spring', stiffness: 400, damping: 30 }} />}
                  {badge && count > 0 && <span className="absolute right-4 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-indigo-950">{count}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* not on a product page: the floating button would cover the description and "Add to cart" */}
        {!pathname.startsWith('/user/shop/product/') && <AssistantChat section={key} contained bottomOffset="bottom-28" />}
        {askLanguage && <LanguagePicker onDone={() => { localStorage.setItem('as_lang_asked', '1'); setAskLanguage(false) }} />}
        <Drawer open={menu} onClose={() => setMenu(false)} user={user} balance={balance} sectionKey={key} navigate={navigate} theme={theme} onLanguage={() => setAskLanguage(true)} />
      </div>
    </div>
  )
}

export default function UserLayout() {
  return (
    <ThemeProvider>
      <CartProvider>
        <Shell />
      </CartProvider>
    </ThemeProvider>
  )
}

import { useEffect, useState } from 'react'
import { Bell, CalendarClock, Home, ShoppingBag, ShoppingCart, Sparkles, User, Users, Wallet } from 'lucide-react'
import { themeVars } from '@/shared/utils/palette'
import { cn } from '@/shared/utils/cn'

const DEFAULT_LOGIN = ['/seed/store/yearly-horoscope.jpg', '/seed/store/navagraha-puja.jpg', '/seed/store/deep-daan.jpg']

/** Cycles through `count` items every `seconds`; stays on the first when there is nothing to cycle. */
function useCycle(count, seconds, enabled = true) {
  const [i, setI] = useState(0)
  useEffect(() => { setI(0) }, [count])
  useEffect(() => {
    if (count < 2 || !enabled) return undefined
    const t = setInterval(() => setI((n) => (n + 1) % count), seconds * 1000)
    return () => clearInterval(t)
  }, [count, seconds, enabled])
  return i % Math.max(count, 1)
}

const Dots = ({ n, i }) => n > 1 && (
  <div className="absolute bottom-1.5 left-0 right-0 flex justify-center gap-1">
    {Array.from({ length: n }, (_, k) => <span key={k} className={cn('h-1 rounded-full transition-all', k === i ? 'w-3 bg-amber-400' : 'w-1 bg-white/50')} />)}
  </div>
)

function Header({ shop }) {
  return (
    <div className="shrink-0 bg-brand-900 px-3 pb-2 pt-3 text-white">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-800 text-[10px] font-semibold text-gold ring-1 ring-gold/60">P</span>
          <span className="leading-tight"><span className="block text-[8px] text-white/60">Good evening</span><span className="block text-[10px] font-medium">Preview user</span></span>
        </div>
        <span className="flex items-center gap-2"><Wallet className="h-3.5 w-3.5 text-gold" /><Bell className="h-3.5 w-3.5" /></span>
      </div>
      <div className="mt-2 flex rounded-lg bg-black/25 p-0.5 text-[9px] font-semibold">
        <span className={cn('flex-1 rounded-md py-1 text-center', !shop ? 'bg-amber-400 text-indigo-950' : 'text-white/60')}>Astrology</span>
        <span className={cn('flex-1 rounded-md py-1 text-center', shop ? 'bg-amber-400 text-indigo-950' : 'text-white/60')}>E-commerce</span>
      </div>
    </div>
  )
}

function BottomNav({ shop }) {
  const tabs = shop ? [ShoppingBag, ShoppingCart, Sparkles, Wallet, User] : [Home, Users, CalendarClock, Wallet, User]
  return (
    <div className="grid shrink-0 grid-cols-5 border-t border-slate-200 bg-white py-1.5 dark:border-amber-400/15 dark:bg-[#0f0b30]">
      {tabs.map((Icon, n) => <Icon key={n} className={cn('mx-auto h-3.5 w-3.5', n === 0 ? 'text-indigo-700 dark:text-gold' : 'text-slate-400')} />)}
    </div>
  )
}

function Slide({ banner, i, n, fallback }) {
  return (
    <div className="relative h-[96px] overflow-hidden rounded-xl bg-gradient-to-br from-brand-900 to-brand-800 text-white shadow">
      {banner?.imageUrl && <img src={banner.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      <div className="absolute inset-0 bg-gradient-to-r from-brand-950/90 via-brand-950/55 to-transparent" />
      <div className="relative flex h-full max-w-[75%] flex-col justify-center px-3">
        <p className="text-[11px] font-semibold leading-tight">{banner?.title || fallback}</p>
        {banner?.subtitle && <p className="mt-0.5 line-clamp-2 text-[8px] leading-snug text-white/75">{banner.subtitle}</p>}
        {banner?.cta && <span className="mt-1.5 w-fit rounded-full bg-amber-400 px-2 py-0.5 text-[8px] font-semibold text-indigo-950">{banner.cta}</span>}
      </div>
      <Dots n={n} i={i} />
    </div>
  )
}

function HomeScreen({ cfg, banners, services, shop }) {
  const slides = banners.filter((b) => (shop ? ['ecommerce', 'home'] : ['astrology', 'home']).includes(b.placement))
  const i = useCycle(slides.length, cfg.slider.autoplaySeconds || 4.5, cfg.slider.autoplay !== false)
  const home = cfg.home
  const show = (k) => home[k] !== false && home[k] !== 'false'
  return (
    <>
      <Header shop={shop} />
      <div className="min-h-0 flex-1 space-y-3 overflow-hidden bg-slate-50 p-3 dark:bg-[#0a0722]">
        <Slide banner={slides[i]} i={i} n={slides.length} fallback={shop ? 'Gemstones, Rudraksha & Puja' : 'Your slider title'} />
        {shop ? (
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((n) => (
              <div key={n} className="overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200 dark:bg-[#15103a] dark:ring-white/10">
                <div className="h-12 bg-gradient-to-br from-indigo-100 to-amber-100" />
                <div className="p-1.5"><p className="text-[8px] font-medium text-slate-700 dark:text-white/80">Product {n + 1}</p><div className="mt-1 flex items-center justify-between"><span className="text-[9px] font-bold text-indigo-700">₹{(n + 1) * 450}</span><span className="h-4 w-4 rounded-full bg-amber-400" /></div></div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {show('showServices') && (
              <div>
                <p className="mb-1.5 text-[10px] font-semibold text-indigo-950 dark:text-cream">{home.servicesTitle || 'Our Services'}</p>
                <div className="flex gap-1.5 overflow-hidden">
                  {(services.length ? services : [{ _id: 1, name: 'Service' }, { _id: 2, name: 'Service' }, { _id: 3, name: 'Service' }, { _id: 4, name: 'Service' }]).slice(0, 5).map((s) => (
                    <div key={s._id} className="flex w-[44px] shrink-0 flex-col items-center gap-1 rounded-lg bg-white p-1 ring-1 ring-amber-200/70 dark:bg-[#15103a] dark:ring-amber-400/20">
                      {s.imageUrl ? <img src={s.imageUrl} alt="" className="h-8 w-8 rounded-md object-cover" /> : <span className="h-8 w-8 rounded-md bg-indigo-100" />}
                      <span className="line-clamp-2 text-center text-[6.5px] leading-tight text-slate-700 dark:text-white/75">{s.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {show('showDaily') && (
              <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-amber-50 to-white p-3 ring-1 ring-amber-200 dark:from-brand-900 dark:to-brand-800 dark:ring-amber-400/30">
                {home.dailyImage && <img src={home.dailyImage} alt="" className="absolute -right-2 top-0 h-full w-20 object-cover opacity-80" />}
                <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[7px] font-semibold text-amber-700">{home.dailyBadge || 'Popular'}</span>
                <p className="mt-1 max-w-[70%] text-[12px] font-semibold leading-tight text-indigo-950 dark:text-cream">{home.dailyTitle || 'Daily Horoscope'}</p>
                <p className="mt-0.5 max-w-[65%] text-[8px] leading-snug text-slate-600 dark:text-white/65">{home.dailySubtitle || 'Know what the stars have in store for you today.'}</p>
                <span className="mt-2 inline-block rounded-full bg-brand-900 px-2.5 py-1 text-[8px] font-semibold text-white dark:bg-amber-400 dark:text-indigo-950">{home.dailyCta || 'Read Now'}</span>
              </div>
            )}
          </>
        )}
      </div>
      <BottomNav shop={shop} />
    </>
  )
}

function LoginScreen({ cfg }) {
  const images = [cfg.login.userLoginImage1, cfg.login.userLoginImage2, cfg.login.userLoginImage3].filter(Boolean)
  const list = images.length ? images : DEFAULT_LOGIN
  const i = useCycle(list.length, 2.8)
  return (
    <div className="relative flex h-full flex-col bg-brand-900">
      <img key={list[i]} src={list[i]} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-brand-950/70 via-brand-950/30 to-brand-950/90" />
      <div className="relative flex flex-1 flex-col justify-between p-4 pt-6 text-white">
        <p className="text-[8px] font-semibold uppercase tracking-[0.3em] text-cream/90">Astrology Samadhan</p>
        <p className="text-[17px] font-semibold leading-tight">Clarity in your<br /><span className="text-gold">Career, Marriage, Health</span></p>
      </div>
      <div className="relative rounded-t-2xl bg-white/95 p-4">
        <div className="mb-2 flex rounded-lg bg-slate-100 p-0.5 text-[9px] font-semibold"><span className="flex-1 rounded-md bg-white py-1 text-center text-indigo-950 shadow">Login</span><span className="flex-1 py-1 text-center text-slate-500">Sign up</span></div>
        <p className="text-[12px] font-semibold text-indigo-950">Welcome back</p>
        <div className="mt-2 flex gap-1.5"><span className="rounded-md border border-slate-300 bg-slate-50 px-1.5 py-1.5 text-[8px] text-slate-600">+91</span><span className="flex-1 rounded-md border border-slate-300 px-2 py-1.5 text-[8px] text-slate-400">Mobile number</span></div>
        <span className="mt-2 block rounded-lg bg-amber-400 py-2 text-center text-[10px] font-semibold text-indigo-950">Continue</span>
      </div>
    </div>
  )
}

function PartnerLoginScreen({ cfg, kind }) {
  const vendor = kind === 'vendor'
  const img = (vendor ? cfg.login.vendorLoginImage : cfg.login.astrologerLoginImage) || (vendor ? '/seed/store/blue-sapphire.jpg' : '/seed/signup/gender.jpg')
  return (
    <div className="flex h-full flex-col bg-slate-100">
      <div className="relative h-[44%] overflow-hidden bg-brand-900">
        <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-950/70 to-brand-950/85" />
        <div className="relative flex h-full flex-col justify-between p-4 text-white">
          <p className="text-[8px] font-semibold uppercase tracking-[0.3em] text-cream/90">Astrology Samadhan</p>
          <div><p className="text-[8px] font-bold uppercase tracking-widest text-amber-300">{vendor ? 'Vendor partner' : 'Astrologer partner'}</p><p className="mt-1 text-[15px] font-bold leading-tight">{vendor ? 'Sell to thousands of spiritual seekers.' : 'Share your wisdom. Grow your practice.'}</p></div>
        </div>
      </div>
      <div className="-mt-3 flex-1 rounded-t-2xl bg-white p-4 shadow-lg">
        <div className="mb-2 flex items-center justify-between rounded-lg bg-indigo-50 px-2 py-1.5 text-[8px] font-semibold text-indigo-900"><span>Logging in as {vendor ? 'Vendor' : 'Astrologer'}</span><span className="text-indigo-600 underline">Change</span></div>
        <div className="mb-2 flex rounded-lg bg-slate-100 p-0.5 text-[9px] font-semibold"><span className="flex-1 rounded-md bg-white py-1 text-center text-indigo-900 shadow">Login</span><span className="flex-1 py-1 text-center text-slate-500">Register</span></div>
        <p className="text-[12px] font-bold text-indigo-950">Welcome back</p>
        <div className="mt-2 flex gap-1.5"><span className="rounded-md border border-slate-300 bg-slate-50 px-1.5 py-1.5 text-[8px] text-slate-600">+91</span><span className="flex-1 rounded-md border border-slate-300 px-2 py-1.5 text-[8px] text-slate-400">10-digit number</span></div>
        <span className="mt-2 block rounded-lg bg-amber-400 py-2 text-center text-[10px] font-semibold text-indigo-950">Send OTP</span>
      </div>
    </div>
  )
}

/** A phone showing what the user app will look like with the settings currently on screen (saved or not). */
export default function PhonePreview({ screen, cfg, banners, services, mode = 'light' }) {
  const shop = screen === 'shop'
  const section = shop ? 'shop' : 'astrology'
  return (
    <div data-section={section} style={themeVars(cfg.theme[mode]?.[section])} className={cn('mx-auto h-[590px] w-[292px] overflow-hidden rounded-[2.2rem] border-[7px] border-slate-900 bg-slate-50 shadow-2xl dark:bg-[#0a0722]', mode === 'dark' && 'dark')}>
      <div className="flex h-full flex-col">
        {screen === 'login' ? <LoginScreen cfg={cfg} /> : screen === 'vendorLogin' || screen === 'astrologerLogin' ? <PartnerLoginScreen cfg={cfg} kind={screen === 'vendorLogin' ? 'vendor' : 'astrologer'} /> : <HomeScreen cfg={cfg} banners={banners} services={services} shop={shop} />}
      </div>
    </div>
  )
}

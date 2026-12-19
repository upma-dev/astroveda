import { Suspense, useEffect, useState } from 'react'
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { partnerBase } from '@/shared/utils/partnerBase'
import { useRealtime } from '@/realtime/RealtimeProvider'
import { getSocket } from '@/realtime/socket'
import { Radio, LayoutDashboard, CalendarClock, Package, ShoppingBag, Wallet, UserCog, Menu, X, LogOut, Loader2, Clock, Crown } from 'lucide-react'
import { toast } from 'sonner'
import useApi from '@/shared/hooks/useApi'
import { appAPI, apiError } from '@/services/api'
import { clearSession } from '@/core/auth/auth.store'
import { Badge, Switch } from '@/shared/components/ui'
import { LogoEmblem, BrandName } from '@/shared/components/Logo'
import NotificationBell from '@/realtime/NotificationBell'
import { cn } from '@/shared/utils/cn'
import { PageLoader } from '@/shared/components/Loader'
import { themeVars } from '@/shared/utils/palette'
import useAppConfig from '@/modules/auth/useAppConfig'
import LegalLinks from '@/shared/components/LegalLinks'
import useTranslation from '@/i18n/useTranslation'
import AppClosed from '@/shared/components/AppClosed'
import LanguageSelect from '@user/components/LanguageSelect'
import SelfieCapture from './SelfieCapture'
import AssistantChat from '@/shared/components/AssistantChat'

const LINKS = [
  { to: '/vendor', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/vendor/consultations', label: 'Consultations', icon: CalendarClock },
  { to: '/vendor/live', label: 'Go Live', icon: Radio },
  { to: '/vendor/products', label: 'My Products', icon: Package },
  { to: '/vendor/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/vendor/earnings', label: 'Earnings & Wallet', icon: Wallet },
  { to: '/vendor/subscription', label: 'Subscription', icon: Crown },
  { to: '/vendor/profile', label: 'Profile & Availability', icon: UserCog },
]

export default function VendorLayout() {
  const navigate = useNavigate()
  useTranslation('vendor')
  const app = useAppConfig() // colours chosen in Admin > Global > Partner app
  const [open, setOpen] = useState(false)
  const { data: me, setData: setMe, loading, reload } = useApi('/vendor/me')
  const rt = useRealtime()
  // The profile is re-read only when the server says something changed (a notification, or the online flag flipping), never on a timer.
  const latest = rt?.items?.[0]?._id
  useEffect(() => { if (latest) reload() }, [latest]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const s = getSocket('vendor')
    const onUpdate = (p) => setMe((m) => (m ? { ...m, ...p } : m))
    s.on('partner:update', onUpdate)
    s.io.on('reconnect', reload) // the server may have set us offline while the connection was down
    return () => { s.off('partner:update', onUpdate); s.io.off('reconnect', reload) }
  }, [setMe, reload])
  const isVendor = me?.accountType === 'vendor' // product-only partners: no consultations, price or timings
  const base = partnerBase() // /astrologer for astrologers, /vendor for vendors
  const { pathname } = useLocation()
  const here = (to) => base + to.slice('/vendor'.length)
  // vendors only sell products; astrologers give consultations and can also sell products
  const links = (isVendor ? LINKS.filter((l) => !['/vendor/consultations', '/vendor/subscription', '/vendor/live'].includes(l.to)).map((l) => (l.to === '/vendor/profile' ? { ...l, label: 'Profile' } : l)) : LINKS).map((l) => ({ ...l, to: here(l.to) }))
  // a vendor opening the astrologer app (or the other way round) is sent to the app that matches the account
  const right = me ? (isVendor ? '/vendor' : '/astrologer') : null
  if (right && right !== base) return <Navigate to={pathname.replace(/^\/(vendor|astrologer)/, right)} replace />

  // five buttons on a phone, the middle one raised; everything else is one tap away on Home and Profile
  const byEnd = (s) => links.find((l) => l.to.endsWith(s))
  const tabs = isVendor
    ? [{ ...links[0], label: 'Home' }, { ...byEnd('/products'), label: 'Products' }, { ...byEnd('/orders'), label: 'Orders', main: true }, { ...byEnd('/earnings'), label: 'Earnings' }, { ...byEnd('/profile'), label: 'Profile' }]
    : [{ ...links[0], label: 'Home' }, { ...byEnd('/consultations'), label: 'Consults' }, { ...byEnd('/live'), label: 'Go Live', main: true }, { ...byEnd('/earnings'), label: 'Earnings' }, { ...byEnd('/profile'), label: 'Profile' }]

  const logout = async () => {
    await appAPI.post('/vendor/logout').catch(() => {}) // the server forgets the session; offline we still sign out here
    clearSession('vendor')
    navigate(isVendor ? '/vendor/login' : '/astrologer/login', { replace: true })
  }
  // the switch opens the camera first; the change is saved only with that selfie
  const [switching, setSwitching] = useState(null) // true / false: the state being asked for
  const toggleOnline = (isOnline) => setSwitching(isOnline)
  const saveOnline = async (selfieId) => {
    try { const saved = await appAPI.patch('/vendor/me', { isOnline: switching, selfieId }); setMe((m) => ({ ...m, ...saved })) } catch (e) { toast.error(apiError(e)) }
    setSwitching(null)
  }

  const control = app.control || {}
  if (me && control[isVendor ? 'vendorApp' : 'astrologerApp'] === false) return <AppClosed message={control.message} />

  return (
    <div style={themeVars(app.theme?.light?.partner)} className="flex h-screen overflow-hidden bg-neutral-200 supports-[height:100dvh]:h-[100dvh]">
      <aside className="fixed left-0 top-0 z-50 hidden h-screen w-72 flex-col border-r border-white/10 bg-brand-950 lg:flex">
        <div className="flex items-center justify-between border-b border-white/10 bg-brand-900 px-4 py-3">
          <div className="flex items-center gap-3"><LogoEmblem size={44} /><BrandName /></div>
        </div>
        <p className="px-6 pb-1 pt-5 text-xs font-bold uppercase tracking-wider text-amber-300">{isVendor ? 'Vendor' : 'Astrologer'}</p>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => cn('flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition-all', isActive ? 'border border-white/15 bg-white/10 font-semibold text-white' : 'text-indigo-100/80 hover:bg-white/5 hover:text-white')}>
              {({ isActive }) => (<><Icon className={cn('h-4 w-4', isActive ? 'text-amber-300' : 'text-indigo-200/80')} />{label}</>)}
            </NavLink>
          ))}
        </nav>
        <LegalLinks className="px-3 !text-left !text-[11px] text-white/40 [&_a]:!text-white/55 [&_a:hover]:!text-amber-300" />
        <button onClick={logout} className="m-3 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-rose-300 hover:bg-white/5"><LogOut className="h-4 w-4" />Log out</button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:ml-72">
        {/* phone header: photo, greeting, online switch and notifications */}
        <header className="z-30 shrink-0 rounded-b-[26px] bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 px-4 pb-3.5 pt-3.5 text-white shadow-lg lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <button onClick={() => navigate(`${base}/profile`)} className="flex min-w-0 items-center gap-3 text-left" aria-label="My profile">
              {me?.imageUrl
                ? <img src={me.imageUrl} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-amber-300" />
                : <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-base font-bold text-gold ring-2 ring-amber-300">{(me?.name || 'P')[0].toUpperCase()}</span>}
              <span className="min-w-0 leading-tight"><span className="block text-[11px] text-white/65">Namaste 🙏</span><span className="block truncate text-[16px] font-semibold">{me?.name || 'Partner'}</span></span>
            </button>
            <div className="flex shrink-0 items-center gap-2">
              {me?.status === 'approved' && !isVendor && (
                <label className="flex items-center gap-2 rounded-full bg-white/10 py-1 pl-3 pr-1.5 text-[11px] font-bold"><span className={me.isOnline ? 'text-emerald-300' : 'text-white/60'}>{me.isOnline ? 'Online' : 'Offline'}</span><Switch checked={me.isOnline} onChange={toggleOnline} /></label>
              )}
              <NotificationBell tone="dark" />
            </div>
          </div>
        </header>
        <header className="sticky top-0 z-30 hidden items-center justify-between border-b border-neutral-200 bg-white px-6 py-3 shadow-sm lg:flex">
          <div className="flex items-center gap-3">
            <div>
              <p className="font-[Cormorant_Garamond] text-xl font-bold leading-tight text-indigo-950">{me?.name || 'Vendor panel'}</p>
              <p className="text-xs text-neutral-500">{isVendor ? 'Vendor' : me?.category || 'Astrologer'} {me && me.status !== 'approved' && <Badge value={me.status} />}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
          <LanguageSelect />
          <NotificationBell />
          {me?.status === 'approved' && !isVendor && (
            <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
              <span className={me.isOnline ? 'text-emerald-600' : 'text-slate-500'}>{me.isOnline ? 'Online' : 'Offline'}</span>
              <Switch checked={me.isOnline} onChange={toggleOnline} />
            </label>
          )}
          </div>
        </header>
        {me && me.status !== 'approved' && (
          <div className={cn('flex items-start gap-3 border-b px-4 py-3 text-sm lg:px-6', me.status === 'pending' ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-rose-200 bg-rose-50 text-rose-900')}>
            <Clock className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="min-w-0 leading-snug">
              {me.status === 'pending'
                ? <><b>Under review.</b> Our team is checking your details. You can use the app as soon as you are approved.</>
                : <><b>{me.status === 'rejected' ? 'Profile not approved.' : 'Account suspended.'}</b> Please contact support.</>}
            </p>
          </div>
        )}
        <main className="min-h-0 flex-1 overflow-y-auto bg-neutral-100">
          {loading && !me ? <PageLoader /> : (
            <Suspense fallback={<PageLoader />}><Outlet context={{ me, setMe }} /></Suspense>
          )}
        </main>

        {me?.selfieRequired && <SelfieCapture purpose="login" closeLabel="Log out" onClose={logout} onDone={() => setMe((m) => ({ ...m, selfieRequired: false }))} />}
        {switching !== null && !me?.selfieRequired && <SelfieCapture purpose={switching ? 'online' : 'offline'} onClose={() => setSwitching(null)} onDone={saveOnline} />}

        <AssistantChat section="partner" bottomOffset="bottom-28 lg:bottom-5" />

        {/* phone bottom bar */}
        <nav className="relative z-30 grid shrink-0 grid-cols-5 rounded-t-[22px] bg-white pb-[max(env(safe-area-inset-bottom),14px)] shadow-[0_-6px_24px_-12px_rgba(30,27,75,.35)] lg:hidden" aria-label="Main">
          {tabs.map(({ to, label, icon: Icon, end, main }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('flex min-h-[64px] flex-col items-center justify-center gap-1 py-3 text-[12px] font-semibold', isActive ? 'text-indigo-800' : 'text-slate-400')}>
              {({ isActive }) => (main
                ? <><span className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg ring-4 ring-white"><Icon className="h-6 w-6" /></span>{label}</>
                : <><span className={cn('flex h-7 w-12 items-center justify-center rounded-full transition-colors', isActive && 'bg-amber-100')}><Icon className={cn('h-6 w-6', isActive && 'text-amber-600')} /></span>{label}</>)}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}

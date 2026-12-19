import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, CalendarClock, ClipboardList, IndianRupee, Moon, Package, ShieldCheck, Store } from 'lucide-react'
import { getProfile, isAuthenticated } from '@/core/auth/auth.store'
import useOtpLogin from '@/modules/auth/useOtpLogin'
import useAppConfig from '@/modules/auth/useAppConfig'
import AccountNotice from '@/shared/components/AccountNotice'
import { Button, inputClass } from '@/shared/components/ui'
import { cn } from '@/shared/utils/cn'
import LegalLinks from '@/shared/components/LegalLinks'
import { themeVars } from '@/shared/utils/palette'
import VendorOnboarding from '@vendor/components/VendorOnboarding'

// The astrologer app and the vendor app are two separate logins:
//   /astrologer/login   /vendor/login   and /partner/login (the box that lets you pick one)
const KINDS = {
  astrologer: {
    label: 'Astrologer', icon: Moon, eyebrow: 'Astrologer partner', headline: 'Share your wisdom. Grow your practice.',
    pitch: 'Consult users over chat, audio and video and earn per minute.',
    perks: [[CalendarClock, 'Accept consultations', 'Chat, audio and video sessions on your own timings'], [IndianRupee, 'Track your earnings', 'Transparent commission and quick withdrawal requests'], [Package, 'Sell spiritual products', 'List gemstones, rudraksha and yantras too'], [ShieldCheck, 'Verified profile', 'Admin-approved astrologers earn more user trust']],
    joinTitle: 'Join as an astrologer', nameLabel: 'Full name', namePlaceholder: 'e.g. Pt. Rajesh Joshi', image: 'astrologerLoginImage',
  },
  vendor: {
    label: 'Vendor', icon: Store, eyebrow: 'Vendor partner', headline: 'Sell to thousands of spiritual seekers.',
    pitch: 'List gemstones, rudraksha, yantras and puja items and we handle the customers.',
    perks: [[Package, 'List your products', 'Gemstones, rudraksha, yantras, puja samagri'], [ClipboardList, 'Manage orders and stock', 'Confirm, ship and deliver from one panel'], [IndianRupee, 'Track your earnings', 'Clear commission and quick withdrawal requests'], [ShieldCheck, 'Verified store', 'Every listing is approved by our team']],
    joinTitle: 'Open your vendor account', nameLabel: 'Owner / business name', namePlaceholder: 'e.g. Shree Gems Store', image: 'vendorLoginImage',
  },
}

/** First screen of the partner portal: the first question, "who are you?". Each card shows that login's own photo. */
function Chooser({ onPick }) {
  const cfg = useAppConfig()
  return (
    <div className="relative min-h-screen overflow-hidden bg-brand-950">
      {/* slow drifting light behind everything */}
      <motion.div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-amber-400/15 blur-3xl" animate={{ x: [0, 70, 0], y: [0, 50, 0] }} transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-indigo-500/25 blur-3xl" animate={{ x: [0, -60, 0], y: [0, -40, 0] }} transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }} />
      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-5 py-10">
        <motion.p initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="glow-text font-[Outfit] text-xs font-semibold uppercase tracking-[0.4em] text-cream/90">Astro Samadhan</motion.p>
        <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="shine-text mt-4 text-center font-[Outfit] text-4xl font-bold sm:text-6xl">Who are you?</motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mt-3 text-center text-sm text-indigo-200/85">Choose how you want to continue and we will open the right login.</motion.p>
        <div className="mt-9 grid w-full gap-5 sm:grid-cols-2">
          {Object.entries(KINDS).map(([k, c], n) => (
            <motion.button key={k} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + n * 0.12, type: 'spring', stiffness: 110, damping: 16 }} whileHover={{ y: -6 }} whileTap={{ scale: 0.98 }} onClick={() => onPick(k)} className="group relative h-64 overflow-hidden rounded-3xl text-left shadow-2xl shadow-black/50 ring-1 ring-white/15 sm:h-80">
              <img src={cfg[c.image]} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1400ms] group-hover:scale-110" />
              <span className="absolute inset-0 bg-gradient-to-t from-brand-950 via-brand-950/55 to-brand-950/10" />
              <span className="pointer-events-none absolute inset-y-0 left-0 w-1/3 overflow-hidden"><span className="light-sweep absolute inset-y-0 w-full bg-gradient-to-r from-transparent via-white/25 to-transparent" /></span>
              <span className="absolute inset-x-0 bottom-0 p-6">
                <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400 text-indigo-950 shadow-[0_0_28px_rgba(240,180,64,0.65)]"><c.icon className="h-6 w-6" /></span>
                <span className="glow-soft block font-[Outfit] text-2xl font-semibold text-white">I am {k === 'astrologer' ? 'an' : 'a'} {c.label}</span>
                <span className="glow-soft mt-1 block text-sm text-white/80">{c.pitch}</span>
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-4 py-2 text-xs font-bold text-indigo-950 transition-all group-hover:gap-3">Continue<ArrowRight className="h-3.5 w-3.5" /></span>
              </span>
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  )
}

function PartnerLogin({ kind, onSwitchKind, onBack }) {
  const c = KINDS[kind]
  const other = kind === 'astrologer' ? 'vendor' : 'astrologer'
  const home = kind === 'vendor' ? '/vendor' : '/astrologer' // each kind has its own app
  const f = useOtpLogin({ mode: 'vendor', role: 'VENDOR', home, onboarding: true, accountType: kind })
  const cfg = useAppConfig()
  const tab = f.intent === 'signup' ? 'register' : 'login'
  const needName = tab === 'register'
  const verifyDisabled = f.otp.length < 4 || (needName && f.name.trim().length < 2)
  if (isAuthenticated('vendor') && f.step !== 'onboarding') return <Navigate to={home} replace />

  // a number that belongs to the other kind of partner: offer to go to that login
  const confirmNotice = f.notice?.code === 'WRONG_ACCOUNT_TYPE' ? () => { f.dismissNotice(); onSwitchKind(other) } : f.switchFromNotice

  return (
    <div style={themeVars(cfg.theme?.light?.partner)} className="min-h-screen bg-brand-950 lg:grid lg:grid-cols-5">
      {/* Photo: a banner on phones, the whole left side on desktop. The photo itself is set in Admin > Global > Login screens. */}
      <div className="relative flex h-[40vh] min-h-[250px] flex-col justify-between overflow-hidden p-6 lg:col-span-3 lg:h-auto lg:min-h-screen lg:p-12">
        <AnimatePresence initial={false}>
          <motion.img key={kind} src={cfg[c.image]} alt="" initial={{ opacity: 0, scale: 1.02 }} animate={{ opacity: 1, scale: 1.14 }} exit={{ opacity: 0 }} transition={{ opacity: { duration: 0.7 }, scale: { duration: 16, ease: 'linear' } }} className="absolute inset-0 h-full w-full object-cover" />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-brand-950/75 via-brand-950/40 to-brand-950/90 lg:bg-gradient-to-br lg:from-brand-950/90 lg:via-brand-900/70 lg:to-brand-950/85" />
        <span className="pointer-events-none absolute inset-0 overflow-hidden"><span className="light-sweep absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent" /></span>
        <p className="glow-text relative font-[Outfit] text-xs font-semibold uppercase tracking-[0.35em] text-cream/90 lg:text-sm">Astro Samadhan</p>
        <div className="relative">
          <motion.p key={`e-${kind}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glow-text text-[11px] font-bold uppercase tracking-[0.25em] text-amber-300 lg:text-xs">{c.eyebrow}</motion.p>
          <motion.h2 key={`h-${kind}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.5 }} className="shine-text mt-2 max-w-lg font-[Outfit] text-[28px] font-bold leading-tight lg:mt-3 lg:text-5xl">{c.headline}</motion.h2>
          <motion.ul key={`p-${kind}`} initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.12, delayChildren: 0.25 } } }} className="mt-10 hidden max-w-xl gap-5 sm:grid-cols-2 lg:grid">
            {c.perks.map(([Icon, t, d]) => (
              <motion.li key={t} variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }} className="flex gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300"><Icon className="h-5 w-5" /></span>
                <span><b className="block text-cream">{t}</b><span className="text-sm text-indigo-200/80">{d}</span></span>
              </motion.li>
            ))}
          </motion.ul>
        </div>
        <p className="relative hidden text-xs text-indigo-200/70 lg:block">Consult · Explore · Find Your Solution</p>
      </div>

      {/* Sheet: slides over the photo on phones */}
      <div className="relative -mt-6 flex justify-center rounded-t-[1.75rem] bg-slate-100 px-5 pb-10 pt-5 shadow-[0_-12px_30px_rgba(0,0,0,0.25)] lg:col-span-2 lg:mt-0 lg:items-center lg:rounded-none lg:p-6 lg:shadow-none">
        <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 110, damping: 18 }} className="w-full max-w-sm">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            {f.step === 'onboarding' ? <VendorOnboarding name={f.name} accountType={kind} registration={f.registration} onDone={f.finish} /> : <>
            <div className="mb-5 flex items-center justify-between rounded-xl bg-indigo-50 px-3.5 py-2.5">
              <span className="flex items-center gap-2 text-sm font-semibold text-indigo-900"><c.icon className="h-4 w-4" />Logging in as {kind === 'astrologer' ? 'an' : 'a'} {c.label}</span>
              <button type="button" onClick={onBack} className="text-xs font-semibold text-indigo-600 underline">Change</button>
            </div>
            <div className="mb-5 flex rounded-xl bg-slate-100 p-1">
              {[['login', 'Login'], ['register', 'Register']].map(([k, l]) => (
                <button key={k} onClick={() => f.setIntent(k === 'register' ? 'signup' : 'login')} className={cn('relative flex-1 rounded-lg py-2 text-sm font-semibold transition-colors', tab === k ? 'text-indigo-900' : 'text-slate-500')}>
                  {tab === k && <motion.span layoutId="partnerTab" className="absolute inset-0 rounded-lg bg-white shadow" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                  <span className="relative">{l}</span>
                </button>
              ))}
            </div>
            <h1 className="bg-gradient-to-r from-indigo-600 via-fuchsia-500 to-amber-500 bg-clip-text font-[Outfit] text-[28px] font-extrabold leading-tight text-transparent">{tab === 'login' ? 'Welcome back!' : c.joinTitle}</h1>
            <p className="mb-5 mt-1 text-sm font-medium text-slate-600">{tab === 'login' ? 'Sign in with your registered mobile number' : 'New profiles are reviewed and approved by our admin team'}</p>

            {f.step === 'phone' ? (
              <form onSubmit={f.sendOtp}>
                {needName && (
                  <>
                    <label htmlFor="vname" className="mb-2 block text-sm font-semibold text-slate-700">{c.nameLabel}</label>
                    <input id="vname" className={`${inputClass} mb-4`} placeholder={c.namePlaceholder} value={f.name} onChange={(e) => f.setName(e.target.value)} />
                  </>
                )}
                <label htmlFor="vphone" className="mb-2 block text-sm font-semibold text-slate-700">Mobile number</label>
                <div className="flex gap-2">
                  <span className="flex items-center rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm text-slate-600">+91</span>
                  <input id="vphone" inputMode="numeric" className={inputClass} placeholder="10-digit number" value={f.phone} onChange={(e) => f.setPhone(e.target.value)} />
                </div>
                {f.phoneError && <p className="mt-2 text-xs font-medium text-rose-600">{f.phoneError}</p>}
                <Button type="submit" variant="gold" loading={f.loading} disabled={f.phone.length !== 10 || Boolean(f.phoneError) || (needName && f.name.trim().length < 2)} className="mt-5 w-full">Send OTP</Button>
              </form>
            ) : (
              <form onSubmit={f.verify}>
                <p className="mb-3 text-sm text-slate-600">OTP sent to <b>+91 {f.phone}</b> <button type="button" className="ml-1 text-indigo-600 underline" onClick={f.backToPhone}>Change</button></p>
                <input aria-label="OTP" inputMode="numeric" autoFocus className={`${inputClass} text-center text-xl font-bold tracking-[0.4em]`} value={f.otp} onChange={(e) => f.setOtp(e.target.value)} />
                {f.hint && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">{f.hint}</p>}
                <Button type="submit" variant="gold" loading={f.loading} disabled={verifyDisabled} className="mt-5 w-full">{tab === 'login' ? 'Verify & sign in' : 'Verify & register'}</Button>
              </form>
            )}
            </>}
            <LegalLinks lead="By continuing you agree to" className="mt-5 !text-[11px]" />
          </div>
          {/* on phones the perks sit under the form, so the page scrolls on */}
          <div className="mt-8 lg:hidden">
            <p className="mb-3 text-center text-xs font-bold uppercase tracking-[0.25em] text-indigo-700">Why join us</p>
            <div className="grid gap-3">
              {c.perks.map(([Icon, t, d]) => (
                <div key={t} className="flex gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-fuchsia-500 text-white"><Icon className="h-5 w-5" /></span>
                  <span><b className="block text-sm text-slate-900">{t}</b><span className="text-xs text-slate-600">{d}</span></span>
                </div>
              ))}
            </div>
            <p className="mt-6 text-center text-xs text-slate-500">Consult · Explore · Find Your Solution</p>
          </div>
        </motion.div>
      </div>
      <AccountNotice notice={f.notice} phone={f.phone} onConfirm={confirmNotice} onClose={f.dismissNotice} />
    </div>
  )
}

/** /partner/login shows the two boxes; /astrologer/login and /vendor/login open that login directly. */
export default function VendorLogin({ kind }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const legacy = KINDS[params.get('as')] ? params.get('as') : null // old links like /vendor/login?as=astrologer
  if (!kind && legacy) return <Navigate to={`/${legacy}/login`} replace />
  // a signed-in partner has no use for the chooser (the direct logins handle themselves, incl. the sign-up questions)
  if (!kind && isAuthenticated('vendor')) return <Navigate to={getProfile('vendor')?.accountType === 'vendor' ? '/vendor' : '/astrologer'} replace />
  return (
    <AnimatePresence mode="wait">
      {kind
        ? <PartnerLogin key={kind} kind={kind} onSwitchKind={(k) => navigate(`/${k}/login`, { replace: true })} onBack={() => navigate('/partner/login')} />
        : <Chooser key="chooser" onPick={(k) => navigate(`/${k}/login`)} />}
    </AnimatePresence>
  )
}

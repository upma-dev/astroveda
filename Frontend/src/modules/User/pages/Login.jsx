import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { isAuthenticated } from '@/core/auth/auth.store'
import useOtpLogin from '@/modules/auth/useOtpLogin'
import useAppConfig from '@/modules/auth/useAppConfig'
import useSignupConfig from '@/modules/auth/useSignupConfig'
import { themeVars } from '@/shared/utils/palette'
import Slideshow from '@/shared/components/Slideshow'
import { Button, inputClass } from '@/shared/components/ui'
import UserOnboarding from '@user/components/UserOnboarding'
import AccountNotice from '@/shared/components/AccountNotice'
import { cn } from '@/shared/utils/cn'
import LegalLinks from '@/shared/components/LegalLinks'
import LanguagePicker from '@user/components/LanguagePicker'
import { hasChosenLanguage, startTranslating } from '@/i18n/translate'

const WORDS = ['Career', 'Marriage', 'Health', 'Money']

/** Height of the part of the screen not covered by the on-screen keyboard (null while the keyboard is closed). */
function useKeyboardHeight() {
  const [h, setH] = useState(null)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return undefined
    const update = () => setH(window.innerHeight - vv.height > 120 ? vv.height : null)
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    update()
    return () => { vv.removeEventListener('resize', update); vv.removeEventListener('scroll', update) }
  }, [])
  return h
}

/** User app sign-in: photo slideshow (set by the admin) behind a bottom sheet. */
export default function UserLogin() {
  const [chooseLanguage, setChooseLanguage] = useState(() => !hasChosenLanguage())
  useEffect(() => {
    let stop = null
    let left = false
    startTranslating().then((x) => { if (left) x(); else stop = x })
    return () => { left = true; stop?.() }
  }, [])
  const f = useOtpLogin({ mode: 'user', role: 'USER', home: '/user/astrology/ai', onboarding: true })
  const { userLoginImages, theme } = useAppConfig()
  const signup = useSignupConfig()
  const [stepImage, setStepImage] = useState('') // photo of the registration section being shown
  const kb = useKeyboardHeight() // when the keyboard is up, fit the screen to what is visible so the form rides above it
  if (isAuthenticated('user') && f.step !== 'onboarding') return <Navigate to="/user" replace />

  return (
    <div style={themeVars(theme?.light?.astrology)} className="min-h-screen bg-brand-950 sm:py-4">
      {chooseLanguage && <LanguagePicker onDone={() => setChooseLanguage(false)} />}
      <div style={kb ? { height: kb, minHeight: 0 } : undefined} className="relative mx-auto flex min-h-screen w-full max-w-md flex-col overflow-hidden bg-brand-900 sm:min-h-[calc(100vh-2rem)] sm:rounded-[2rem] sm:shadow-2xl sm:shadow-black/60 sm:ring-1 sm:ring-amber-400/30">
        <Slideshow images={f.step === 'onboarding' && stepImage ? [stepImage] : userLoginImages} />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-950/70 via-brand-950/30 to-brand-950/90" />

        <div className="relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden p-7 pt-10 text-white">
          <motion.p initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="font-[Outfit] text-sm font-semibold uppercase tracking-[0.35em] text-cream/90">Astro Samadhan</motion.p>
          <AnimatePresence initial={false}>
          {!kb && <motion.div key="pitch" exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }}>
            <motion.h2 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.6 }} className="font-[Outfit] text-3xl font-semibold leading-tight">
              Clarity in your<br /><span className="text-gold">{WORDS.map((w, n) => <motion.span key={w} className="mr-2 inline-block" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + n * 0.18 }}>{w}{n < WORDS.length - 1 ? ',' : ''}</motion.span>)}</span>
            </motion.h2>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="mt-3 text-sm text-white/80">Talk to verified astrologers and shop energised remedies, all in one app.</motion.p>
          </motion.div>}
          </AnimatePresence>
        </div>

        <motion.div initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 110, damping: 18, delay: 0.25 }} layout className="relative shrink-0 rounded-t-[2rem] bg-white/95 px-7 pb-8 pt-7 max-h-full overflow-y-auto shadow-[0_-10px_30px_rgba(0,0,0,0.3)] backdrop-blur">
          {f.step === 'onboarding' ? <UserOnboarding config={signup} onDone={f.finish} onImage={setStepImage} /> : <>
          {f.step === 'phone' && (
            <div className="mb-4 flex rounded-xl bg-slate-100 p-1">
              {[['login', 'Login'], ['signup', 'Sign up']].map(([k, l]) => (
                <button key={k} type="button" onClick={() => f.setIntent(k)} className={cn('relative flex-1 rounded-lg py-2 text-sm font-semibold transition-colors', f.intent === k ? 'text-indigo-950' : 'text-slate-500')}>
                  {f.intent === k && <motion.span layoutId="authTab" className="absolute inset-0 rounded-lg bg-white shadow" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                  <span className="relative">{l}</span>
                </button>
              ))}
            </div>
          )}
          <h1 className="font-[Outfit] text-xl font-semibold text-indigo-950">{f.step === 'phone' ? (f.intent === 'login' ? 'Welcome back' : 'Create your account') : 'Verify OTP'}</h1>
          <p className="mb-5 mt-1 text-sm text-slate-500">{f.step === 'phone' ? (f.intent === 'login' ? 'Log in with your registered mobile number' : 'Enter your mobile number to get started') : <>Code sent to <b>+91 {f.phone}</b> <button type="button" className="ml-1 text-indigo-600 underline" onClick={f.backToPhone}>Change</button></>}</p>

          {f.step === 'phone' ? (
            <form onSubmit={f.sendOtp} onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250)}>
              <div className="flex gap-2">
                <span className="flex items-center rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm font-medium text-slate-600">+91</span>
                <input aria-label="Mobile number" inputMode="numeric" autoFocus className={`${inputClass} rounded-xl py-3 text-base tracking-wider`} placeholder="Mobile number" value={f.phone} onChange={(e) => f.setPhone(e.target.value)} />
              </div>
              <Button type="submit" variant="gold" loading={f.loading} disabled={f.phone.length !== 10} className="mt-4 w-full rounded-xl py-3 text-base">Continue</Button>
            </form>
          ) : (
            <form onSubmit={f.verify} onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250)}>
              <input aria-label="OTP" inputMode="numeric" autoFocus className={`${inputClass} rounded-xl py-3 text-center text-2xl font-bold tracking-[0.5em]`} placeholder="••••" value={f.otp} onChange={(e) => f.setOtp(e.target.value)} />
              {f.hint && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">{f.hint}</p>}
              <Button type="submit" variant="gold" loading={f.loading} disabled={f.otp.length < 4} className="mt-4 w-full rounded-xl py-3 text-base">Verify &amp; continue</Button>
            </form>
          )}
          <LegalLinks lead="By continuing you agree to" className="mt-5 !text-[11px]" />
          </>}
        </motion.div>
      </div>
      <AccountNotice notice={f.notice} phone={f.phone} onConfirm={f.switchFromNotice} onClose={f.dismissNotice} />
    </div>
  )
}

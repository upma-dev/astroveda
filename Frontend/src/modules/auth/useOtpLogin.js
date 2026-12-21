import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { authAPI, apiError } from '@/services/api'
import { setSession } from '@/core/auth/auth.store'

const POPUP_CODES = ['NOT_REGISTERED', 'ALREADY_REGISTERED', 'WRONG_ACCOUNT_TYPE']

/**
 * Shared mobile + OTP flow for the user and vendor apps.
 * - intent 'login'  : only works for numbers that already have an account.
 * - intent 'signup' : creates the account, then (when `onboarding`) shows the registration questions.
 * A number that does not match the chosen intent raises `notice` so the screen can offer to switch.
 */
export default function useOtpLogin({ mode, role, home, onboarding = false, accountType }) {
  const navigate = useNavigate()
  const [intent, setIntentState] = useState('login')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [name, setName] = useState('')
  const [step, setStep] = useState('phone')
  const [hint, setHint] = useState('')
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState(null) // { code, message }
  const [registration, setRegistration] = useState(null) // partner sign-up: { token, accountType, name } until the profile is submitted

  const run = async (fn) => {
    setLoading(true)
    try { await fn() } catch (err) {
      const code = err?.response?.data?.code
      if (POPUP_CODES.includes(code)) { setStep('phone'); setOtp(''); setNotice({ code, message: apiError(err) }) } else toast.error(apiError(err))
    } finally { setLoading(false) }
  }

  const setIntent = (next) => { setIntentState(next); setStep('phone'); setOtp(''); setNotice(null) }

  return {
    registration, intent, setIntent, notice, dismissNotice: () => setNotice(null),
    // the popup's button: move to the other option, keeping the typed number
    switchFromNotice: () => setIntent(notice?.code === 'NOT_REGISTERED' ? 'signup' : 'login'),
    phone, otp, name, step, hint, loading,
    // Indian mobile numbers start with 6, 7, 8 or 9: said as soon as the first digit is typed
    phoneError: phone && !/^[6-9]/.test(phone) ? 'A mobile number starts with 6, 7, 8 or 9' : '',
    setPhone: (v) => setPhone(v.replace(/\D/g, '').slice(0, 10)),
    setOtp: (v) => setOtp(v.replace(/\D/g, '').slice(0, 6)),
    setName,
    finish: () => navigate(home, { replace: true }),
    backToPhone: () => { setStep('phone'); setOtp('') },
    sendOtp: (e) => { e?.preventDefault(); return run(async () => { const d = await authAPI.sendOtp(phone, role, intent, accountType); setHint(d?.hint || ''); setStep('otp') }) },
    verify: (e) => {
      e?.preventDefault()
      return run(async () => {
        const res = await authAPI.verifyOtp(phone, role, otp, name, intent, accountType)
        if (res.registrationToken) {
          // number verified, but no account exists yet: nothing is saved until the whole form is submitted
          setRegistration({ token: res.registrationToken, accountType: res.accountType, name: res.name })
          setStep('onboarding')
          return
        }
        const { token, refreshToken, profile, isNew } = res
        setSession(token, profile, mode, refreshToken)
        // only a freshly created account answers the registration questions; existing accounts go straight in
        if (onboarding && isNew) { setStep('onboarding'); return }
        navigate(home, { replace: true })
      })
    },
  }
}

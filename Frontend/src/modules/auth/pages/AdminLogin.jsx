import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Eye, EyeOff } from 'lucide-react'
import { authAPI, apiError } from '@/services/api'
import { isAuthenticated, setSession } from '@/core/auth/auth.store'
import { Button, inputClass } from '@/shared/components/ui'

export default function AdminLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [show, setShow] = useState(false) // the password is hidden until the eye is pressed

  if (isAuthenticated()) return <Navigate to="/admin" replace />

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { token, refreshToken, admin } = await authAPI.login(email, password)
      setSession(token, admin, 'admin', refreshToken)
      navigate('/admin', { replace: true })
    } catch (err) {
      toast.error(apiError(err, 'Login failed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen bg-brand-950 lg:grid-cols-2">
      {/* the full logo (name and tag line included) as the cover picture */}
      <div className="relative min-h-[20rem] overflow-hidden bg-[#0a0c26]">
        <img src="/logo.png" alt="Astro Samadhan: Consult, Explore, Find Your Solution" className="absolute inset-0 h-full w-full object-contain lg:object-cover" />
      </div>

      <div className="flex items-center justify-center bg-gradient-to-br from-brand-900 to-brand-950 p-6">
        <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-amber-400/20 bg-white p-8 shadow-2xl">
          <h1 className="font-[Cormorant_Garamond] text-3xl font-bold text-indigo-950">Master Admin</h1>
          <p className="mb-6 mt-1 text-sm text-slate-500">Sign in to manage consultations and the store</p>
          <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">Email</label>
          <input id="email" type="email" required autoComplete="username" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
          <label htmlFor="password" className="mb-2 mt-4 block text-sm font-semibold text-slate-700">Password</label>
          <div className="relative">
            <input id="password" type={show ? 'text' : 'password'} required autoComplete="current-password" className={`${inputClass} pr-12`} value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-slate-500 hover:text-indigo-700">
              {show ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
            </button>
          </div>
          <Button variant="gold" type="submit" loading={loading} className="mt-6 w-full">Sign in</Button>
        </form>
      </div>
    </div>
  )
}

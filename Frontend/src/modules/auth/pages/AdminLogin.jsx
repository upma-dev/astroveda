import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { authAPI, apiError } from '@/services/api'
import { isAuthenticated, setSession } from '@/core/auth/auth.store'
import { Button, inputClass } from '@/shared/components/ui'
import { LogoEmblem } from '@/shared/components/Logo'

export default function AdminLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  if (isAuthenticated()) return <Navigate to="/admin" replace />

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { token, admin } = await authAPI.login(email, password)
      setSession(token, admin)
      navigate('/admin', { replace: true })
    } catch (err) {
      toast.error(apiError(err, 'Login failed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen bg-brand-950 lg:grid-cols-2">
      <div className="relative min-h-[16rem] overflow-hidden">
        <img src="/seed/brand/person.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-950 via-brand-950/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-4 p-6 lg:p-10">
          <LogoEmblem size={64} className="!rounded-full" />
          <div>
            <p className="font-[Cormorant_Garamond] text-3xl font-bold text-cream">Astrology <span className="text-gold">Samadhan</span></p>
            <p className="text-sm text-cream/80">Consult • Explore • Find Your Solution</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center bg-gradient-to-br from-brand-900 to-brand-950 p-6">
        <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-amber-400/20 bg-white p-8 shadow-2xl">
          <h1 className="font-[Cormorant_Garamond] text-3xl font-bold text-indigo-950">Master Admin</h1>
          <p className="mb-6 mt-1 text-sm text-slate-500">Sign in to manage consultations and the store</p>
          <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">Email</label>
          <input id="email" type="email" required autoComplete="username" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
          <label htmlFor="password" className="mb-2 mt-4 block text-sm font-semibold text-slate-700">Password</label>
          <input id="password" type="password" required autoComplete="current-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button variant="gold" type="submit" loading={loading} className="mt-6 w-full">Sign in</Button>
        </form>
      </div>
    </div>
  )
}

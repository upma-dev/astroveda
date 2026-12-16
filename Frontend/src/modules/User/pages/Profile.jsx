import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Trash2, LogOut, Crown, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import useApi from '@/shared/hooks/useApi'
import { appAPI, apiError } from '@/services/api'
import { clearSession, updateProfile } from '@/core/auth/auth.store'
import { Button, inputClass } from '@/shared/components/ui'
import TimePicker12 from '@/shared/components/TimePicker12'
import { Spinner, ErrorNote } from '@user/components/common'
import FamilyEditor from '@user/components/FamilyEditor'
import LegalLinks from '@/shared/components/LegalLinks'

const F = ({ label, children }) => <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</label>{children}</div>

export default function Profile() {
  const navigate = useNavigate()
  const { data, loading, error, reload } = useApi('/user/me')
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => { if (data) setForm({ ...data, addresses: data.addresses || [], familyMembers: data.familyMembers || [] }) }, [data])

  if (loading || !form) return error ? <ErrorNote message={error} onRetry={reload} /> : <Spinner />

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const setAddr = (i, k, v) => setForm((f) => ({ ...f, addresses: f.addresses.map((a, n) => (n === i ? { ...a, [k]: v } : a)) }))

  const save = async () => {
    setBusy(true)
    try {
      const saved = await appAPI.patch('/user/me', form)
      updateProfile(saved, 'user')
      toast.success('Profile saved')
    } catch (e) {
      toast.error(apiError(e))
    } finally {
      setBusy(false)
    }
  }
  const logout = () => { clearSession('user'); localStorage.removeItem('as_cart'); navigate('/user/login', { replace: true }) }

  return (
    <div className="space-y-4 p-4 pb-8">
      <h1 className="font-[Outfit] text-xl font-semibold text-indigo-950">My profile</h1>
      <Link to="/user/plans" className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-indigo-950 to-indigo-800 p-4 text-white shadow">
        <span className="flex items-center gap-3 font-semibold"><Crown className="h-5 w-5 text-amber-300" />Membership plans</span>
        <ChevronRight className="h-5 w-5" />
      </Link>
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <F label="Name"><input className={inputClass} value={form.name || ''} onChange={(e) => set('name', e.target.value)} /></F>
        <F label="Mobile"><input className={`${inputClass} bg-slate-50`} value={form.phone} disabled /></F>
        <F label="Email"><input type="email" className={inputClass} value={form.email || ''} onChange={(e) => set('email', e.target.value)} /></F>
        <h2 className="pt-2 font-semibold text-slate-900">Birth details (used for Kundli)</h2>
        <div className="space-y-3">
          <F label="Date of birth"><input type="date" className={inputClass} value={form.dob || ''} onChange={(e) => set('dob', e.target.value)} /></F>
          <F label="Time of birth"><TimePicker12 value={form.birthTime || ''} onChange={(v) => set('birthTime', v)} /></F>
        </div>
        <F label="Birth place"><input className={inputClass} value={form.birthPlace || ''} onChange={(e) => set('birthPlace', e.target.value)} /></F>
        <F label="Gender">
          <select className={inputClass} value={form.gender || ''} onChange={(e) => set('gender', e.target.value)}>
            <option value="">Prefer not to say</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
          </select>
        </F>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-2 font-semibold text-slate-900">Family members</h2>
        <FamilyEditor members={form.familyMembers} onChange={(m) => set('familyMembers', m)} />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Saved addresses</h2>
          <button onClick={() => set('addresses', [...form.addresses, { label: 'Home', line: '', city: '', pincode: '' }])} className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600"><Plus className="h-4 w-4" />Add</button>
        </div>
        {form.addresses.length === 0 && <p className="text-sm text-slate-500">No saved addresses.</p>}
        {form.addresses.map((a, i) => (
          <div key={i} className="mb-3 space-y-2 rounded-xl border border-slate-200 p-3">
            <div className="flex gap-2">
              <input className={inputClass} placeholder="Label (Home, Office)" value={a.label || ''} onChange={(e) => setAddr(i, 'label', e.target.value)} />
              <button onClick={() => set('addresses', form.addresses.filter((_, n) => n !== i))} className="text-rose-500" aria-label="Remove address"><Trash2 className="h-5 w-5" /></button>
            </div>
            <input className={inputClass} placeholder="Address" value={a.line || ''} onChange={(e) => setAddr(i, 'line', e.target.value)} />
            <div className="grid grid-cols-2 gap-2">
              <input className={inputClass} placeholder="City" value={a.city || ''} onChange={(e) => setAddr(i, 'city', e.target.value)} />
              <input className={inputClass} placeholder="Pincode" value={a.pincode || ''} onChange={(e) => setAddr(i, 'pincode', e.target.value)} />
            </div>
          </div>
        ))}
      </div>

      <Button variant="gold" className="w-full" loading={busy} onClick={save}>Save profile</Button>
      <button onClick={() => navigate('/user/shop/orders')} className="w-full rounded-lg border border-slate-300 bg-white py-2.5 text-sm font-medium text-slate-700">My orders</button>
      <LegalLinks className="pt-2" />
      <button onClick={logout} className="flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium text-rose-600"><LogOut className="h-4 w-4" />Log out</button>
    </div>
  )
}

import PlaceInput from '@user/components/PlaceInput'
import LanguageSelect from '@user/components/LanguageSelect'
import AddressInput from '@user/components/AddressInput'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Trash2, LogOut, Crown, ChevronRight, Camera, Loader2, Pencil, Package, LifeBuoy, FileText, UserX } from 'lucide-react'
import { toast } from 'sonner'
import useApi from '@/shared/hooks/useApi'
import useLegalLinks from '@/shared/hooks/useLegalLinks'
import useAppConfig from '@/modules/auth/useAppConfig'
import { appAPI, apiError, uploadImage } from '@/services/api'
import { clearSession, updateProfile } from '@/core/auth/auth.store'
import { Button, Modal, inputClass } from '@/shared/components/ui'
import TimePicker12 from '@/shared/components/TimePicker12'
import DateSelect from '@/shared/components/DateSelect'
import { digitsOk } from '@/shared/components/DigitBox'
import shrinkImage from '@/shared/utils/shrinkImage'
import { cn } from '@/shared/utils/cn'
import { Spinner, ErrorNote, Avatar } from '@user/components/common'
import FamilyEditor from '@user/components/FamilyEditor'

const F = ({ label, children }) => <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</label>{children}</div>
const Row = ({ icon: Icon, label, hint, onClick, to, tone }) => {
  const cls = cn('flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm font-medium', tone === 'danger' ? 'text-rose-600' : 'text-slate-800')
  const body = <><Icon className={cn('h-5 w-5 shrink-0', tone === 'danger' ? 'text-rose-500' : 'text-amber-600')} /><span className="min-w-0 flex-1">{label}{hint && <span className="block text-xs font-normal text-slate-500">{hint}</span>}</span><ChevronRight className="h-4 w-4 text-slate-300" /></>
  return to ? <Link to={to} className={cls}>{body}</Link> : <button onClick={onClick} className={cls}>{body}</button>
}
const View = ({ label, value }) => <div className="flex items-start justify-between gap-4 py-2 text-sm"><span className="text-slate-500">{label}</span><span className="text-right font-medium text-slate-800">{value || '—'}</span></div>
const GENDERS = { male: 'Male', female: 'Female', other: 'Other' }

export default function Profile() {
  const navigate = useNavigate()
  const { data, loading, error, reload } = useApi('/user/me')
  const legal = useLegalLinks()
  const plansOn = useAppConfig().control?.userPlans !== false
  const [form, setForm] = useState(null)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [del, setDel] = useState(null) // null | { text: '' }
  const fileRef = useRef(null)

  useEffect(() => { if (data) setForm({ ...data, addresses: data.addresses || [], familyMembers: data.familyMembers || [] }) }, [data])

  if (loading || !form) return error ? <ErrorNote message={error} onRetry={reload} /> : <Spinner />

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const fillAddr = (i, p) => setForm((f) => ({ ...f, addresses: f.addresses.map((a, n) => (n === i ? { ...a, line: p.line || a.line, city: p.city || a.city, pincode: p.pincode || a.pincode } : a)) }))
  const setAddr = (i, k, v) => setForm((f) => ({ ...f, addresses: f.addresses.map((a, n) => (n === i ? { ...a, [k]: v } : a)) }))

  const save = async (patch = form) => {
    if (!digitsOk()) return toast.error('Please check the date and time of birth') // a half-typed one would be saved as empty
    setBusy(true)
    try {
      const saved = await appAPI.patch('/user/me', patch)
      updateProfile(saved, 'user')
      setForm({ ...saved, addresses: saved.addresses || [], familyMembers: saved.familyMembers || [] })
      setEditing(false)
      toast.success('Profile saved')
    } catch (e) {
      toast.error(apiError(e))
    } finally {
      setBusy(false)
    }
  }
  const cancel = () => { setForm({ ...data, addresses: data.addresses || [], familyMembers: data.familyMembers || [] }); setEditing(false) }

  const pickPhoto = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhotoBusy(true)
    try {
      const { url } = await uploadImage(await shrinkImage(file, 800), '/user/uploads')
      const saved = await appAPI.patch('/user/me', { photoUrl: url })
      updateProfile(saved, 'user')
      set('photoUrl', saved.photoUrl)
      toast.success('Profile photo updated')
    } catch (err) {
      toast.error(apiError(err))
    } finally {
      setPhotoBusy(false)
    }
  }
  const removePhoto = async () => { try { const saved = await appAPI.patch('/user/me', { photoUrl: '' }); updateProfile(saved, 'user'); set('photoUrl', '') } catch (err) { toast.error(apiError(err)) } }

  const logout = async () => {
    await appAPI.post('/user/logout').catch(() => {}) // the server forgets the session; offline we still sign out here
    clearSession('user'); localStorage.removeItem('as_cart'); navigate('/user/login', { replace: true })
  }
  const deleteAccount = async () => {
    setBusy(true)
    try {
      await appAPI.delete('/user/me', { confirm: 'DELETE' })
      toast.success('Your account has been deleted')
      logout()
    } catch (e) {
      toast.error(apiError(e))
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4 p-4 pb-8">
      {/* photo, name and the edit switch */}
      <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-indigo-950 to-indigo-800 p-4 text-white shadow">
        <div className="relative shrink-0">
          <Avatar key={form.photoUrl} src={form.photoUrl} name={form.name} size={72} className="!rounded-full ring-2 ring-amber-300" />
          <button onClick={() => fileRef.current?.click()} disabled={photoBusy} aria-label="Change profile photo" className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-amber-300 text-indigo-950 shadow ring-2 ring-indigo-950">
            {photoBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickPhoto} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-[Outfit] text-lg font-semibold">{form.name || 'Your name'}</p>
          <p className="text-xs text-white/70">{form.phone}</p>
          {form.photoUrl && <button onClick={removePhoto} className="mt-1 text-[11px] text-amber-200 underline">Remove photo</button>}
        </div>
        {!editing && <button onClick={() => setEditing(true)} className="flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-xs font-semibold ring-1 ring-white/30"><Pencil className="h-3.5 w-3.5" />Edit</button>}
      </div>

      {/* personal and birth details */}
      <div className={cn('space-y-3 rounded-2xl border bg-white p-4', editing ? 'border-amber-400 ring-2 ring-amber-200' : 'border-slate-200')}>
        {editing ? (
          <>
            <F label="Name"><input className={inputClass} value={form.name || ''} onChange={(e) => set('name', e.target.value)} /></F>
            <F label="Mobile"><input className={`${inputClass} bg-slate-50`} value={form.phone} disabled /><p className="mt-1 text-[11px] text-slate-400">Your mobile number is your login, so it cannot be changed here. Contact support to change it.</p></F>
            <F label="Email"><input type="email" className={inputClass} value={form.email || ''} onChange={(e) => set('email', e.target.value)} /></F>
            <h2 className="pt-2 font-semibold text-slate-900">Birth details (used for Kundli)</h2>
            <F label="Date of birth"><DateSelect value={form.dob || ''} onChange={(d) => set('dob', d)} /></F>
            <F label="Time of birth"><TimePicker12 value={form.birthTime || ''} onChange={(v) => set('birthTime', v)} /></F>
            <F label="Birth place">
              <PlaceInput className={inputClass} value={form.birthPlace || ''} onChange={(v) => set('birthPlace', v)} />
            </F>
            <F label="Gender">
              <select className={inputClass} value={form.gender || ''} onChange={(e) => set('gender', e.target.value)}>
                <option value="">Prefer not to say</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
              </select>
            </F>
          </>
        ) : (
          <div className="divide-y divide-slate-100">
            <View label="Name" value={form.name} />
            <View label="Mobile" value={form.phone} />
            <View label="Email" value={form.email} />
            <View label="Date of birth" value={form.dob && form.dob.split('-').reverse().join('-')} />
            <View label="Time of birth" value={form.birthTime && new Date(`1970-01-01T${form.birthTime}`).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })} />
            <View label="Birth place" value={form.birthPlace} />
            <View label="Gender" value={GENDERS[form.gender]} />
            <View label="Interested in" value={(form.interests || []).join(', ')} />
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-2 font-semibold text-slate-900">Family members</h2>
        {editing
          ? <FamilyEditor members={form.familyMembers} onChange={(m) => set('familyMembers', m)} />
          : form.familyMembers.length === 0 ? <p className="text-sm text-slate-500">No family members added yet.</p>
            : <ul className="divide-y divide-slate-100">{form.familyMembers.map((m, i) => <li key={i} className="flex justify-between py-2 text-sm"><span className="font-medium text-slate-800">{m.name}</span><span className="text-slate-500">{m.relation}{m.dob ? ` · ${m.dob}` : ''}</span></li>)}</ul>}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Saved addresses</h2>
          {editing && <button onClick={() => set('addresses', [...form.addresses, { label: 'Home', line: '', city: '', pincode: '' }])} className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600"><Plus className="h-4 w-4" />Add</button>}
        </div>
        {form.addresses.length === 0 && <p className="text-sm text-slate-500">No saved addresses.</p>}
        {form.addresses.map((a, i) => editing ? (
          <div key={i} className="mb-3 space-y-2 rounded-xl border border-slate-200 p-3">
            <div className="flex gap-2">
              <input className={inputClass} placeholder="Label (Home, Office)" value={a.label || ''} onChange={(e) => setAddr(i, 'label', e.target.value)} />
              <button onClick={() => set('addresses', form.addresses.filter((_, n) => n !== i))} className="text-rose-500" aria-label="Remove address"><Trash2 className="h-5 w-5" /></button>
            </div>
            <AddressInput className={inputClass} placeholder="Address" value={a.line || ''} near={a.city || ''} onChange={(t) => setAddr(i, 'line', t)} onPick={(p) => fillAddr(i, p)} />
            <AddressInput className={inputClass} placeholder="City" value={a.city || ''} onChange={(t) => setAddr(i, 'city', t)} onPick={(p) => fillAddr(i, { ...p, line: '' })} />
            <input className={inputClass} placeholder="Pincode" value={a.pincode || ''} onChange={(e) => setAddr(i, 'pincode', e.target.value)} />
          </div>
        ) : (
          <div key={i} className="mb-2 rounded-xl bg-slate-50 p-3 text-sm"><p className="font-semibold text-slate-800">{a.label}</p><p className="text-slate-600">{[a.line, a.city, a.pincode].filter(Boolean).join(', ')}</p></div>
        ))}
      </div>

      {editing && (
        <div className="sticky bottom-2 z-10 grid grid-cols-2 gap-3 rounded-2xl bg-white/95 p-2 shadow-lg ring-1 ring-amber-200 backdrop-blur">
          <Button variant="outline" onClick={cancel} disabled={busy}>Cancel</Button>
          <Button variant="gold" loading={busy} onClick={() => save()}>Save changes</Button>
        </div>
      )}

      <div className="mx-4 mb-3 flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-amber-200/70" translate="no">
        <span className="text-sm font-semibold text-slate-800">Language / भाषा</span>
        <LanguageSelect />
      </div>

      <Link to="/user/history" className="mx-4 mb-3 flex items-center justify-between rounded-2xl bg-white px-4 py-3.5 text-sm font-semibold text-slate-800 shadow-sm ring-1 ring-amber-200/70">
        <span>My history (consultations, AI chats, payments)</span><span className="text-amber-600">›</span>
      </Link>

      {/* shortcuts, help and legal */}
      <div className={cn('divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white', editing && 'opacity-60')}>
        {plansOn && <Row icon={Crown} label="Membership plans" to="/user/plans" />}
        <Row icon={Package} label="My orders" to="/user/shop/orders" />
        <Row icon={LifeBuoy} label="Help center" hint="Questions, complaints and order problems" to="/user/help" />
        {legal.map((l) => <Row key={l.slug} icon={FileText} label={l.title} to={l.to} />)}
      </div>

      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <Row icon={LogOut} label="Log out" onClick={logout} tone="danger" />
        <Row icon={UserX} label="Delete account" hint="Erases your details permanently" onClick={() => setDel({ text: '' })} tone="danger" />
      </div>

      {del && (
        <Modal
          title="Delete your account?"
          onClose={() => setDel(null)}
          footer={<><Button variant="outline" onClick={() => setDel(null)}>Keep my account</Button><button disabled={del.text !== 'DELETE' || busy} onClick={deleteAccount} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">{busy && <Loader2 className="h-4 w-4 animate-spin" />}Delete forever</button></>}
        >
          <p className="text-sm text-slate-700">This permanently erases your profile, photo, birth details, family members, saved addresses and AI chats. It cannot be undone.</p>
          <p className="mt-2 text-sm text-slate-600">Your wallet balance cannot be used after deletion. Past orders and payments are kept in anonymous form for our records.</p>
          <label className="mt-4 block text-sm font-semibold text-slate-700">Type <b className="text-rose-600">DELETE</b> to confirm</label>
          <input autoFocus className={`${inputClass} mt-1.5`} value={del.text} onChange={(e) => setDel({ text: e.target.value.trim() })} placeholder="DELETE" />
        </Modal>
      )}
    </div>
  )
}

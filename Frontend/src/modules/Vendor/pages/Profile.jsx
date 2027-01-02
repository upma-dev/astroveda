import { currentLocation } from '@/shared/utils/location'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom'
import { Plus, Trash2, User, IndianRupee, CalendarClock, MapPin, FileText, ShieldCheck, RotateCcw, Star, Save, ArrowLeft, MessagesSquare, Radio, Package, ShoppingBag, Wallet, Crown, ChevronRight, LogOut, UserX, History as HistoryIcon, Pencil, Camera, Loader2, Headphones } from 'lucide-react'
import { toast } from 'sonner'
import useApi from '@/shared/hooks/useApi'
import { clearSession } from '@/core/auth/auth.store'
import { appAPI, apiError, uploadImage } from '@/services/api'
import { Card, Button, Modal, inputClass } from '@/shared/components/ui'
import { cn } from '@/shared/utils/cn'
import { formatINR } from '@/shared/utils/format'
import useLegalLinks from '@/shared/hooks/useLegalLinks'
import { partnerBase } from '@/shared/utils/partnerBase'
import LanguageSelect from '@user/components/LanguageSelect'
import ServicePicker from '@vendor/components/ServicePicker'

const LEGAL_ICONS = { terms: FileText, privacy: ShieldCheck, refund: RotateCcw, support: Headphones }
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const F = ({ label, help, children, full }) => <div className={full ? 'sm:col-span-2' : ''}><label className="mb-2 block text-sm font-semibold text-slate-700">{label}</label>{children}{help && <p className="mt-1 text-xs text-slate-500">{help}</p>}</div>

export default function Profile() {
  const { me, setMe } = useOutletContext()
  const services = useApi('/vendor/service-options')
  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [del, setDel] = useState(null) // the text typed in the delete box, null while it is closed
  const navigate = useNavigate()
  const [query, setQuery] = useSearchParams()
  const section = query.get('section') || '' // '' = the menu; each entry opens on its own screen
  const legal = useLegalLinks()

  useEffect(() => { if (me) setForm({ ...me, requestedCharge: '', servicesOffered: me.servicesOffered || [], servicePrices: me.servicePrices || [], availability: me.availability || [] }) }, [me])
  if (!form) return null
  const isVendor = me.accountType === 'vendor'

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const setSlot = (i, k, v) => set('availability', form.availability.map((s, n) => (n === i ? { ...s, [k]: v } : s)))

  // where parcels are collected from: delivery charges are measured from here
  const saveLocation = async () => {
    try {
      const [lat, lng] = await currentLocation()
      setMe(await appAPI.patch('/vendor/me', { lat, lng }))
      toast.success('Pickup location saved')
    } catch (e) {
      toast.error(apiError(e))
    }
  }

  const save = async () => {
    setBusy(true)
    try {
      const payload = { name: form.name, email: form.email, bio: form.bio, languages: form.languages, experience: form.experience, servicesOffered: form.servicesOffered, servicePrices: form.servicePrices, availability: form.availability }
      if (form.requestedCharge !== '') payload.requestedCharge = form.requestedCharge
      setMe(await appAPI.patch('/vendor/me', payload))
      toast.success(form.requestedCharge !== '' ? 'Saved. New price is sent to admin for approval.' : 'Profile saved')
    } catch (e) {
      toast.error(apiError(e))
    } finally {
      setBusy(false)
    }
  }

  const base = partnerBase()
  const own = (key, label, icon) => ({ key, label, icon })
  const page = (path, label, icon) => ({ to: `${base}/${path}`, label, icon })
  const groups = [
    { title: 'My profile', items: [own('about', 'About me', User), ...(isVendor ? [] : [own('price', 'Price & services', IndianRupee), own('time', 'Timings', CalendarClock)]), own('pickup', 'Pickup location', MapPin)] },
    { title: 'My work', items: [...(isVendor ? [] : [page('consultations', 'Consultations', MessagesSquare), page('live', 'Go live', Radio)]), page('products', 'My products', Package), page('orders', 'My orders', ShoppingBag), page('history', 'History', HistoryIcon)] },
    { title: 'Money', items: [page('earnings', 'Earnings & wallet', Wallet), ...(isVendor ? [] : [page('subscription', 'Subscription', Crown)])] },
    { title: 'Help & legal', items: legal.map((l) => ({ to: l.to, label: l.title, icon: LEGAL_ICONS[l.slug] || FileText })) },
  ]
  const current = groups[0].items.find((x) => x.key === section)
  // a new photo is saved at once
  const changePhoto = async (file) => {
    if (!file) return
    setUploading(true)
    try {
      const { url } = await uploadImage(file, '/vendor/uploads')
      setMe(await appAPI.patch('/vendor/me', { imageUrl: url }))
      toast.success('Photo updated')
    } catch (e) {
      toast.error(apiError(e))
    } finally {
      setUploading(false)
    }
  }
  const leave = () => { clearSession('vendor'); navigate(isVendor ? '/vendor/login' : '/astrologer/login', { replace: true }) }
  const deleteAccount = async () => {
    setBusy(true)
    try {
      await appAPI.delete('/vendor/me', { confirm: 'DELETE' })
      toast.success('Your account has been deleted')
      leave()
    } catch (e) {
      toast.error(apiError(e))
      setBusy(false)
    }
  }
  const saveButton = <Button variant="gold" loading={busy} onClick={save}><Save className="h-4 w-4" />Save changes</Button>

  // one line under each entry, so the list itself already tells what is set
  const hints = {
    about: me.email || 'Name, email, experience, languages',
    price: isVendor ? '' : <>{formatINR(me.consultationCharge)} <span>per minute</span> · {(me.servicesOffered || []).length} <span>services</span></>,
    time: (me.availability || []).length ? <>{me.availability.length} <span>time slots</span></> : 'Not set',
    pickup: me.lat != null ? 'Saved' : 'Not set',
  }
  const rowStyle = 'flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors active:bg-amber-50 hover:bg-slate-50'
  const inside = (x) => (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-orange-600"><x.icon className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] font-semibold text-slate-800">{x.label}</span>{hints[x.key] && <span className="block truncate text-xs text-slate-500">{hints[x.key]}</span>}</span>
      <ChevronRight className="h-4.5 w-4.5 shrink-0 text-slate-300" />
    </>
  )

  // the menu: who you are in the middle, then everything as a list
  if (!current) {
    return (
      <div className="mx-auto max-w-2xl pb-6">
        <section className="flex flex-col items-center bg-gradient-to-b from-amber-100 to-transparent px-4 pb-3 pt-6 text-center">
          <label className="relative cursor-pointer" aria-label="Change photo">
            {me.imageUrl
              ? <img src={me.imageUrl} alt="" className="h-28 w-28 rounded-full bg-white object-cover shadow-lg ring-4 ring-white" />
              : <span className="flex h-28 w-28 items-center justify-center rounded-full bg-indigo-100 text-4xl font-bold text-indigo-700 shadow-lg ring-4 ring-white">{(me.name || '?')[0].toUpperCase()}</span>}
            <span className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-amber-500 text-white shadow ring-4 ring-white">{uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={uploading} onChange={(e) => { changePhoto(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">{me.name}</h1>
          <p className="text-sm text-slate-500">{me.phone}</p>
          <button onClick={() => setQuery({ section: 'about' })} className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2 text-sm font-bold text-indigo-900 shadow-sm ring-1 ring-indigo-200"><Pencil className="h-4 w-4" />Edit profile</button>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold">
            <span className="rounded-full bg-indigo-950 px-3 py-1 text-white">{isVendor ? 'Vendor' : me.category || 'Astrologer'}</span>
            {!isVendor && <span className="rounded-full bg-white px-3 py-1 text-slate-600 ring-1 ring-slate-200">{me.experience} yrs experience</span>}
            {me.rating > 0 && <span className="flex items-center gap-1 rounded-full bg-white px-3 py-1 text-amber-700 ring-1 ring-amber-200"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{me.rating.toFixed(1)}</span>}
          </div>
        </section>

        <div className="mt-3 flex items-center justify-between gap-3 px-4">
          <div className="flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200" translate="no">
            <span className="text-sm font-semibold text-slate-800">Language / भाषा</span>
            <LanguageSelect />
          </div>
        </div>

        {groups.map((g) => (
          <section key={g.title} className="mt-3 px-4">
            <h2 className="mb-1.5 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">{g.title}</h2>
            <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
              {g.items.map((x) => (x.to
                ? <Link key={x.label} to={x.to} className={rowStyle}>{inside(x)}</Link>
                : <button key={x.key} onClick={() => setQuery({ section: x.key })} className={rowStyle}>{inside(x)}</button>))}
            </div>
          </section>
        ))}

        <div className="mt-4 px-4">
          <button onClick={leave} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-sm font-bold text-rose-600 shadow-sm ring-1 ring-rose-200"><LogOut className="h-4.5 w-4.5" />Log out</button>
          <button onClick={() => setDel('')} className="mt-2 flex w-full items-center justify-center gap-2 py-3 text-sm font-semibold text-slate-400"><UserX className="h-4.5 w-4.5" />Delete account</button>
        </div>
        {del !== null && (
          <Modal title="Delete your account?" onClose={() => setDel(null)} footer={<><Button variant="outline" onClick={() => setDel(null)}>Keep my account</Button><button disabled={del !== 'DELETE' || busy} onClick={deleteAccount} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Delete forever</button></>}>
            <p className="text-sm text-slate-600">Your profile, photo, KYC, services and timings are erased and your products are hidden. This cannot be undone. Past bills are kept.</p>
            <label className="mt-4 block text-sm font-semibold text-slate-700">Type <b className="text-rose-600">DELETE</b> to confirm
              <input className={`${inputClass} mt-1.5`} value={del} onChange={(e) => setDel(e.target.value.toUpperCase())} />
            </label>
          </Modal>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4">
      <div className="flex items-center gap-3">
        <button onClick={() => setQuery({})} aria-label="Back" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm ring-1 ring-slate-200"><ArrowLeft className="h-5 w-5" /></button>
        <h1 className="text-xl font-bold text-slate-900">{current.label}</h1>
      </div>

      {section === 'about' && (
        <Card title="About me">
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Full name" full><input className={inputClass} value={form.name || ''} onChange={(e) => set('name', e.target.value)} /></F>
            <F label="Mobile"><input className={`${inputClass} bg-slate-50`} value={form.phone} disabled /></F>
            <F label="Email"><input type="email" className={inputClass} value={form.email || ''} onChange={(e) => set('email', e.target.value)} /></F>
            <F label="Experience (years)"><input type="number" min={0} className={inputClass} value={form.experience ?? 0} onChange={(e) => set('experience', e.target.value)} /></F>
            <F label="Languages"><input className={inputClass} placeholder="Hindi, English" value={form.languages || ''} onChange={(e) => set('languages', e.target.value)} /></F>
            <F label="About you" full help="Customers read this before booking."><textarea rows={4} className={inputClass} value={form.bio || ''} onChange={(e) => set('bio', e.target.value)} /></F>
          </div>
        </Card>
      )}

      {section === 'price' && !isVendor && (
        <div className="space-y-4">
          <Card title="Chat & call price">
            <p className="text-sm text-slate-600">Current price: <b>{formatINR(form.consultationCharge)}</b> per minute · Platform commission {form.commissionPercent}%</p>
            {form.requestedCharge === '' && me.requestedCharge != null && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">A change to {formatINR(me.requestedCharge)} / min is waiting for admin approval.</p>}
            <F label="Request a new price (₹ / min)" help="Price changes are applied after admin approval."><input type="number" min={0} className={`${inputClass} mt-2`} value={form.requestedCharge} onChange={(e) => set('requestedCharge', e.target.value)} /></F>
          </Card>
          <Card title="Services you offer">
            {services.data?.length === 0 && <p className="text-sm text-slate-500">Admin has not published any services yet.</p>}
            {services.data?.length > 0 && <>
              <p className="mb-3 text-sm text-slate-500">Tick the services you offer and set your charge. Platform fee and GST are added for the customer.</p>
              <ServicePicker options={services.data.map((s) => s.name)} selected={form.servicesOffered} prices={form.servicePrices} onChange={(servicesOffered, servicePrices) => setForm((f) => ({ ...f, servicesOffered, servicePrices }))} />
            </>}
          </Card>
        </div>
      )}

      {section === 'time' && !isVendor && (
        <Card title="Weekly availability" action={<Button size="sm" variant="outline" onClick={() => set('availability', [...form.availability, { day: 'Mon', from: '10:00', to: '18:00' }])}><Plus className="h-4 w-4" />Add slot</Button>}>
          {form.availability.length === 0 && <p className="text-sm text-slate-500">No time slots set. Users see you as available whenever you are online.</p>}
          <div className="space-y-2">
            {form.availability.map((s, i) => (
              <div key={i} className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-2.5">
                <select className={`${inputClass} w-28`} value={s.day} onChange={(e) => setSlot(i, 'day', e.target.value)}>{DAYS.map((d) => <option key={d}>{d}</option>)}</select>
                <input type="time" className={`${inputClass} w-36`} value={s.from} onChange={(e) => setSlot(i, 'from', e.target.value)} />
                <span className="text-slate-500">to</span>
                <input type="time" className={`${inputClass} w-36`} value={s.to} onChange={(e) => setSlot(i, 'to', e.target.value)} />
                <button onClick={() => set('availability', form.availability.filter((_, n) => n !== i))} className="ml-auto text-rose-500" aria-label="Remove slot"><Trash2 className="h-5 w-5" /></button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {section === 'pickup' && (
        <Card title="Pickup location">
          <p className="text-sm text-slate-600">{me.lat != null ? '✅ Saved. Delivery charges for your products are measured from this place.' : 'Stand where parcels are collected from and save it. Delivery charges are measured from there.'}</p>
          <Button variant="outline" className="mt-3" onClick={saveLocation}>📍 {me.lat != null ? 'Update to my current location' : 'Use my current location'}</Button>
        </Card>
      )}

      {section !== 'pickup' && <div className="flex justify-end">{saveButton}</div>}
    </div>
  )
}

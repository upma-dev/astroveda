import ServicePicker from '@vendor/components/ServicePicker'
import { useRef, useState } from 'react'
import { Camera, FileUp, Loader2, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import useApi from '@/shared/hooks/useApi'
import { appAPI, authAPI, apiError, uploadImage } from '@/services/api'
import { getProfile, setSession, updateProfile } from '@/core/auth/auth.store'
import { inputClass } from '@/shared/components/ui'
import Wizard from '@/shared/components/Wizard'
import PrivateImage from '@/shared/components/PrivateImage'

const Field = ({ label, children }) => <div><label className="mb-1 block text-xs font-semibold text-slate-600">{label}</label>{children}</div>

// identity documents go to the encrypted store; only the profile photo is public
const docBase = (token) => (token ? '/auth/partner' : '/vendor')

function useUpload(token, secret) {
  const [busy, setBusy] = useState(false)
  const run = async (file) => {
    if (!file) return null
    setBusy(true)
    try { return (await uploadImage(file, secret ? `${docBase(token)}/private` : `${docBase(token)}/uploads`, token)).url } catch (e) { toast.error(apiError(e)); return null } finally { setBusy(false) }
  }
  return [busy, run]
}

function PhotoPick({ url, onChange, token }) {
  const ref = useRef(null)
  const [busy, up] = useUpload(token)
  return (
    <div className="flex items-center gap-4">
      <button type="button" onClick={() => ref.current?.click()} className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-slate-100 ring-2 ring-amber-300" aria-label="Upload photo">
        {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : busy ? <Loader2 className="h-6 w-6 animate-spin text-slate-400" /> : <Camera className="h-7 w-7 text-slate-400" />}
      </button>
      <div className="text-xs text-slate-500"><b className="block text-sm text-slate-700">Profile photo</b>Clear face photo. JPG, PNG or WebP up to 3 MB.</div>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async (e) => { const u = await up(e.target.files?.[0]); if (u) onChange(u); e.target.value = '' }} />
    </div>
  )
}

/** A titled list of uploaded images (certificates, ID proof …). */
function DocList({ items, onChange, titlePlaceholder, addLabel, token }) {
  const [busy, up] = useUpload(token, true)
  const ref = useRef(null)
  const [title, setTitle] = useState('')
  const add = async (file) => {
    const url = await up(file)
    if (url) { onChange([...items, { title: title.trim() || 'Document', url }]); setTitle('') }
  }
  return (
    <div className="space-y-2">
      {items.map((d, i) => (
        <div key={d.url} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2">
          <PrivateImage value={d.url} base={docBase(token)} token={token} className="h-12 w-12 rounded-lg object-cover" />
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700">{d.title}</span>
          <button type="button" onClick={() => onChange(items.filter((_, n) => n !== i))} className="text-rose-500" aria-label="Remove"><Trash2 className="h-5 w-5" /></button>
        </div>
      ))}
      <div className="flex gap-2">
        <input className={inputClass} placeholder={titlePlaceholder} value={title} onChange={(e) => setTitle(e.target.value)} />
        <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-600 px-3 text-sm font-semibold text-white disabled:opacity-60">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : items.length ? <Plus className="h-4 w-4" /> : <FileUp className="h-4 w-4" />}{addLabel}</button>
        <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { add(e.target.files?.[0]); e.target.value = '' }} />
      </div>
    </div>
  )
}

/** One required photo (PAN card, Aadhaar front …): shows a thumbnail once uploaded. */
function ImageSlot({ label, url, onChange, token }) {
  const ref = useRef(null)
  const [busy, up] = useUpload(token, true)
  return (
    <div>
      <p className="mb-1 text-xs font-semibold text-slate-600">{label}</p>
      <button type="button" onClick={() => ref.current?.click()} className="relative flex h-24 w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-indigo-300">
        {url ? <PrivateImage value={url} base={docBase(token)} token={token} alt={label} className="h-full w-full object-cover" /> : busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <span className="flex flex-col items-center gap-1 text-xs"><FileUp className="h-5 w-5" />Tap to upload</span>}
        {url && <span className="absolute bottom-1 right-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white">Change</span>}
      </button>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async (e) => { const u = await up(e.target.files?.[0]); if (u) onChange(u); e.target.value = '' }} />
    </div>
  )
}

// formats are re-checked by the server; these just give an instant hint
const KYC_RULES = {
  panNumber: [/^[A-Z]{5}[0-9]{4}[A-Z]$/, 'PAN must look like ABCDE1234F'],
  aadhaarNumber: [/^[2-9][0-9]{11}$/, 'Aadhaar must be 12 digits'],
  gstin: [/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'GSTIN must look like 23ABCDE1234F1Z5'],
  bankIfsc: [/^[A-Z]{4}0[A-Z0-9]{6}$/, 'IFSC must look like SBIN0001234'],
  bankAccount: [/^[0-9]{9,18}$/, 'Account number must be 9 to 18 digits'],
  upi: [/^[\w.-]{2,}@[A-Za-z]{2,}$/, 'UPI ID must look like name@bank'],
}
const kycClean = (k, v) => (k === 'aadhaarNumber' ? v.replace(/[\s-]/g, '') : k === 'bankAccount' ? v.replace(/\s/g, '') : ['panNumber', 'gstin', 'bankIfsc'].includes(k) ? v.toUpperCase().replace(/\s/g, '') : v)
const kycBad = (k, v) => (v && KYC_RULES[k] && !KYC_RULES[k][0].test(kycClean(k, v)) ? KYC_RULES[k][1] : '')

const STAR = <span className="text-rose-500"> *</span>

/**
 * Partner registration (SOW 2A). The account is created only when this form is submitted and every item the admin marked
 * compulsory (Admin > Global > Signup questions) is filled: leaving half way creates nothing and tells the admin nothing.
 */
export default function VendorOnboarding({ name, accountType = 'astrologer', registration, onDone }) {
  const options = useApi('/public/partner-options') // specializations + services (public: the person has no account yet)
  const rules = useApi('/public/partner-signup')
  const [saving, setSaving] = useState(false)
  const me = registration ? {} : getProfile('vendor') || {}
  const [f, setF] = useState({ name: me.name || name || '', email: me.email || '', city: me.city || '', imageUrl: me.imageUrl || '', category: me.category || '', experience: me.experience ?? '', languages: me.languages || '', bio: me.bio || '', servicesOffered: me.servicesOffered || [], servicePrices: me.servicePrices || [], requestedCharge: '', certifications: me.certifications || [], documents: me.documents || [], kyc: { ...(me.kyc || {}) } })
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const kyc = (k, v) => setF((x) => ({ ...x, kyc: { ...x.kyc, [k]: v } }))
  const token = registration?.token

  const required = new Set(rules.data?.[accountType]?.required || [])
  const need = (k) => required.has(k)
  const star = (k) => (need(k) ? STAR : null)
  const vendor = accountType === 'vendor' // a vendor also uploads the Aadhaar back side and a cheque / passbook
  const KYC_PARTS = { pan: ['panNumber', 'panImageUrl'], aadhaar: ['aadhaarNumber', 'aadhaarFrontUrl', ...(vendor ? ['aadhaarBackUrl'] : [])], bank: ['bankHolder', 'bankAccount', 'bankIfsc', ...(vendor ? ['bankProofUrl'] : [])], gst: ['gstin', 'gstImageUrl'], businessProof: ['businessProofUrl'] }
  const kycOk = (...keys) => keys.every((k) => KYC_PARTS[k].every((p) => String(f.kyc[p] || '').trim() !== ''))
  const has = (k) => (KYC_PARTS[k] ? kycOk(k) : Array.isArray(f[k]) ? f[k].length > 0 : typeof f[k] === 'number' ? true : String(f[k] ?? '').trim() !== '')
  // a section can be passed only when every compulsory item in it is filled
  const ready = (...keys) => keys.filter(need).every(has)
  const optionalIf = (...keys) => !keys.some(need)
  const kycFormatsOk = () => Object.keys(KYC_RULES).every((k) => !kycBad(k, f.kyc[k] || ''))

  const save = async () => {
    setSaving(true)
    try {
      const body = { ...f }
      if (body.requestedCharge === '') delete body.requestedCharge
      if (body.experience === '') delete body.experience
      if (registration) {
        const { token: session, refreshToken, profile } = await authAPI.registerPartner(token, body)
        setSession(session, profile, 'vendor', refreshToken)
        toast.success('Submitted. Our team will verify and approve your profile.')
      } else {
        updateProfile(await appAPI.patch('/vendor/me', body), 'vendor')
        toast.success('Details saved.')
      }
      onDone()
    } catch (e) {
      toast.error(apiError(e))
    } finally {
      setSaving(false)
    }
  }

  const steps = [
    {
      key: 'personal', title: 'Personal details', hint: 'Shown to customers once your profile is approved',
      optional: false, valid: () => f.name.trim().length >= 2 && ready('imageUrl', 'email', 'city'),
      render: () => (
        <>
          <PhotoPick url={f.imageUrl} onChange={(u) => set('imageUrl', u)} token={token} />
          {need('imageUrl') && <p className="-mt-1 text-xs text-rose-500">Profile photo is required</p>}
          <Field label={<>Full name{STAR}</>}><input className={inputClass} value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={<>Email{star('email')}</>}><input type="email" className={inputClass} value={f.email} onChange={(e) => set('email', e.target.value)} /></Field>
            <Field label={<>City{star('city')}</>}><input className={inputClass} value={f.city} onChange={(e) => set('city', e.target.value)} /></Field>
          </div>
        </>
      ),
    },
    {
      key: 'professional', title: 'Professional details', hint: 'Your specialization, experience and languages',
      optional: optionalIf('category', 'experience', 'languages', 'bio'), valid: () => ready('category', 'experience', 'languages', 'bio'),
      render: () => (
        <>
          <Field label={<>Astrology category / specialization{star('category')}</>}>
            <select className={inputClass} value={f.category} onChange={(e) => set('category', e.target.value)}>
              <option value="">Select…</option>{options.data?.categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={<>Experience (years){star('experience')}</>}><input type="number" min={0} className={inputClass} value={f.experience} onChange={(e) => set('experience', e.target.value)} /></Field>
            <Field label={<>Languages{star('languages')}</>}><input className={inputClass} placeholder="Hindi, English" value={f.languages} onChange={(e) => set('languages', e.target.value)} /></Field>
          </div>
          <Field label={<>About you{star('bio')}</>}><textarea rows={3} className={inputClass} placeholder="Your approach, expertise and achievements" value={f.bio} onChange={(e) => set('bio', e.target.value)} /></Field>
        </>
      ),
    },
    {
      key: 'services', title: 'Services & charges', hint: 'Tick your services, set their price, then your per-minute charge',
      optional: optionalIf('servicesOffered', 'requestedCharge'), valid: () => ready('servicesOffered', 'requestedCharge'),
      render: () => (
        <>
          <Field label={<>Services you offer{star('servicesOffered')}</>}>
            <ServicePicker options={options.data?.services || []} selected={f.servicesOffered} prices={f.servicePrices} onChange={(servicesOffered, servicePrices) => setF((x) => ({ ...x, servicesOffered, servicePrices }))} />
          </Field>
          <Field label={<>Consultation charge (₹ per minute){star('requestedCharge')}</>}><input type="number" min={0} className={inputClass} placeholder="e.g. 25" value={f.requestedCharge} onChange={(e) => set('requestedCharge', e.target.value)} /></Field>
        </>
      ),
    },
    {
      key: 'certs', title: 'Certifications', hint: 'Upload degrees or course certificates',
      optional: optionalIf('certifications'), valid: () => ready('certifications'),
      render: () => <DocList items={f.certifications} onChange={(v) => set('certifications', v)} titlePlaceholder="Certificate name" addLabel="Upload" token={token} />,
    },
    {
      key: 'kyc', title: 'KYC & bank details', hint: 'PAN, Aadhaar and the bank account for your payouts. Seen only by our team',
      optional: optionalIf('pan', 'aadhaar', 'bank', 'gst', 'businessProof'), valid: () => ready('pan', 'aadhaar', 'bank', ...(accountType === 'vendor' ? ['gst', 'businessProof'] : [])) && kycFormatsOk(),
      render: () => {
        const text = (k, label, props = {}) => (
          <Field label={label}>
            <input className={inputClass} value={f.kyc[k] || ''} onChange={(e) => kyc(k, props.upper ? e.target.value.toUpperCase() : e.target.value)} placeholder={props.placeholder} maxLength={props.max} inputMode={props.mode} />
            {kycBad(k, f.kyc[k] || '') && <p className="mt-1 text-xs text-rose-500">{kycBad(k, f.kyc[k] || '')}</p>}
          </Field>
        )
        return (
          <>
            <div className="space-y-3 rounded-2xl border border-slate-200 p-3">
              <p className="text-sm font-bold text-slate-800">PAN card{star('pan')}</p>
              {text('panNumber', 'PAN number', { upper: true, placeholder: 'ABCDE1234F', max: 10 })}
              <ImageSlot label="PAN card photo" url={f.kyc.panImageUrl} onChange={(u) => kyc('panImageUrl', u)} token={token} />
            </div>
            <div className="space-y-3 rounded-2xl border border-slate-200 p-3">
              <p className="text-sm font-bold text-slate-800">Aadhaar card{star('aadhaar')}</p>
              {text('aadhaarNumber', 'Aadhaar number', { placeholder: '12 digit number', max: 14, mode: 'numeric' })}
              <div className="grid grid-cols-2 gap-3">
                <ImageSlot label="Front side" url={f.kyc.aadhaarFrontUrl} onChange={(u) => kyc('aadhaarFrontUrl', u)} token={token} />
                <ImageSlot label={vendor ? 'Back side' : 'Back side (optional)'} url={f.kyc.aadhaarBackUrl} onChange={(u) => kyc('aadhaarBackUrl', u)} token={token} />
              </div>
            </div>
            <div className="space-y-3 rounded-2xl border border-slate-200 p-3">
              <p className="text-sm font-bold text-slate-800">Bank account for payouts{star('bank')}</p>
              {text('bankHolder', 'Account holder name', { placeholder: 'As in bank records' })}
              <div className="grid grid-cols-2 gap-3">
                {text('bankAccount', 'Account number', { mode: 'numeric', max: 18 })}
                {text('bankIfsc', 'IFSC code', { upper: true, placeholder: 'SBIN0001234', max: 11 })}
              </div>
              <div className="grid grid-cols-2 gap-3">
                {text('bankName', 'Bank name (optional)')}
                {text('upi', 'UPI ID (optional)', { placeholder: 'name@bank' })}
              </div>
              <ImageSlot label={vendor ? 'Cancelled cheque / passbook' : 'Cancelled cheque / passbook (optional)'} url={f.kyc.bankProofUrl} onChange={(u) => kyc('bankProofUrl', u)} token={token} />
            </div>
            {accountType === 'vendor' && (
              <>
                <div className="space-y-3 rounded-2xl border border-slate-200 p-3">
                  <p className="text-sm font-bold text-slate-800">GST registration{star('gst')}</p>
                  {text('gstin', 'GSTIN', { upper: true, placeholder: '23ABCDE1234F1Z5', max: 15 })}
                  <ImageSlot label="GST certificate" url={f.kyc.gstImageUrl} onChange={(u) => kyc('gstImageUrl', u)} token={token} />
                </div>
                <div className="space-y-3 rounded-2xl border border-slate-200 p-3">
                  <p className="text-sm font-bold text-slate-800">Business / shop proof{star('businessProof')}</p>
                  <ImageSlot label="Shop licence, Udyam or trade licence" url={f.kyc.businessProofUrl} onChange={(u) => kyc('businessProofUrl', u)} token={token} />
                </div>
              </>
            )}
          </>
        )
      },
    },
    {
      key: 'docs', title: 'Other documents', hint: 'Anything else that helps us verify you (optional)',
      optional: optionalIf('documents'), valid: () => ready('documents'),
      render: () => <DocList items={f.documents} onChange={(v) => set('documents', v)} titlePlaceholder="Document name" addLabel="Upload" token={token} />,
    },
  ]

  // product-only vendors skip the astrology specialisation / services / price sections and describe their business instead
  const businessStep = {
    key: 'business', title: 'About your business', hint: 'What you sell and how you work',
    optional: optionalIf('bio'), valid: () => ready('bio'),
    render: () => <Field label={<>Business description{star('bio')}</>}><textarea rows={4} className={inputClass} placeholder="e.g. Certified gemstones and rudraksha, lab-tested, delivered across India" value={f.bio} onChange={(e) => set('bio', e.target.value)} /></Field>,
  }
  const pick = (k) => steps.find((s) => s.key === k)
  const visible = accountType === 'vendor' ? [pick('personal'), businessStep, pick('kyc'), pick('certs'), pick('docs')] : steps

  if (rules.loading || options.loading) return <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
  return <Wizard steps={visible} saving={saving} onDone={save} onSkip={save} skipLabel="Skip the optional sections and submit" doneLabel="Submit for approval" />
}

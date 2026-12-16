// DELIVERY BOY (OFF): whole file commented out. To bring it back, remove the leading "// " from every line below.
// import { useState } from 'react'
// import { ArrowLeft, ArrowRight, Camera, Check, Loader2 } from 'lucide-react'
// import { toast } from 'sonner'
// import useApi from '@/shared/hooks/useApi'
// import api from '@/services/api/axios'
// import { apiError } from '@/services/api'
// import { Button, inputClass } from '@/shared/components/ui'

// const STEPS = ['About you', 'Address', 'Vehicle', 'Documents', 'Payment']
// const VEHICLES = [['bike', 'Bike'], ['scooter', 'Scooter'], ['electric', 'Electric'], ['cycle', 'Cycle']]

// /** Phone photos are large; they are resized to a JPEG before sending. */
// const shrink = (file) => new Promise((resolve, reject) => {
//   const img = new Image()
//   img.onload = () => {
//     const scale = Math.min(1, 1400 / Math.max(img.width, img.height))
//     const canvas = document.createElement('canvas')
//     canvas.width = img.width * scale
//     canvas.height = img.height * scale
//     canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
//     URL.revokeObjectURL(img.src)
//     canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not read the photo'))), 'image/jpeg', 0.8)
//   }
//   img.onerror = () => reject(new Error('This file is not a photo'))
//   img.src = URL.createObjectURL(file)
// })

// function Doc({ label, optional, value, onChange, token, selfie }) {
//   const [busy, setBusy] = useState(false)
//   const [preview, setPreview] = useState('')
//   const pick = async (e) => {
//     const file = e.target.files?.[0]
//     e.target.value = ''
//     if (!file) return
//     setBusy(true)
//     try {
//       const blob = await shrink(file)
//       const form = new FormData()
//       form.append('file', blob, 'doc.jpg')
//       const res = await api.post('/auth/delivery/register/upload', form, { headers: { Authorization: `Bearer ${token}` } })
//       setPreview(URL.createObjectURL(blob))
//       onChange(res.data.data.file)
//     } catch (err) {
//       toast.error(apiError(err, 'Upload failed'))
//     } finally {
//       setBusy(false)
//     }
//   }
//   return (
//     <label className={`relative flex h-28 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed text-center ${value ? 'border-emerald-500' : 'border-slate-300 bg-slate-50'}`}>
//       {preview && <img src={preview} alt="" className="absolute inset-0 h-full w-full object-cover" />}
//       {busy ? <Loader2 className="h-6 w-6 animate-spin text-indigo-800" /> : !value && <Camera className="h-6 w-6 text-slate-400" />}
//       <span className={`relative mt-1 px-2 text-xs font-semibold ${preview ? 'rounded bg-black/65 py-0.5 text-white' : 'text-slate-600'}`}>{label}{optional && ' (optional)'}</span>
//       {value && <span className="absolute right-1.5 top-1.5 rounded-full bg-emerald-600 p-0.5 text-white"><Check className="h-3 w-3" /></span>}
//       <input type="file" accept="image/*" capture={selfie ? 'user' : undefined} className="sr-only" onChange={pick} />
//     </label>
//   )
// }

// const L = ({ label, children }) => <label className="block"><span className="mb-1 block text-[13px] font-semibold text-slate-700">{label}</span>{children}</label>

// const EMPTY = { name: '', email: '', aadhaar: '', pan: '', zone: '', address: { line: '', city: '', state: '', pincode: '' }, emergency: { name: '', phone: '' }, vehicleType: 'bike', vehicleModel: '', vehicleNumber: '', licenceNumber: '', licenceExpiry: '', bank: { holder: '', account: '', ifsc: '', upi: '' }, documents: {} }
// const digits = (v, n) => v.replace(/\D/g, '').slice(0, n)

// /** The five-step registration form, after the number has been verified. */
// export default function Register({ token, phone, onDone, onCancel }) {
//   const [step, setStep] = useState(0)
//   const [f, setF] = useState(EMPTY)
//   const [busy, setBusy] = useState(false)
//   const zones = useApi('/auth/delivery/zones')
//   const set = (k, v) => setF((s) => ({ ...s, [k]: v }))
//   const sub = (group, k, v) => setF((s) => ({ ...s, [group]: { ...s[group], [k]: v } }))
//   const motor = f.vehicleType !== 'cycle'
//   const input = (value, onChange, props) => <input className={inputClass} value={value} onChange={(e) => onChange(e.target.value)} {...props} />
//   const doc = (key, label, more) => <Doc label={label} token={token} value={f.documents[key]} onChange={(v) => sub('documents', key, v)} {...more} />

//   // what each step still needs; the server checks everything again
//   const missing = [
//     () => (!f.documents.photo ? 'Add your photo' : f.name.trim().length < 2 ? 'Enter your full name' : f.aadhaar.length !== 12 ? 'Aadhaar number has 12 digits' : !/^[A-Z]{5}\d{4}[A-Z]$/.test(f.pan) ? 'Check your PAN number' : ''),
//     () => (!f.address.line || !f.address.city || !f.address.state || f.address.pincode.length !== 6 ? 'Fill your full address' : !f.emergency.name || f.emergency.phone.length !== 10 ? 'Add an emergency contact' : ''),
//     () => (motor && (!f.vehicleModel || f.vehicleNumber.length < 6) ? 'Enter vehicle model and number' : motor && (f.licenceNumber.length < 8 || !f.licenceExpiry) ? 'Enter licence number and expiry date' : ''),
//     () => (['aadhaarFront', 'aadhaarBack', 'panCard', ...(motor ? ['licenceFront', 'licenceBack', 'rc'] : [])].some((k) => !f.documents[k]) ? 'Upload all the required photos' : ''),
//     () => (!f.bank.upi && !(f.bank.holder && f.bank.account && f.bank.ifsc) ? 'Give bank details or a UPI ID' : ''),
//   ]

//   const next = async (e) => {
//     e.preventDefault()
//     const problem = missing[step]()
//     if (problem) return toast.error(problem)
//     if (step < STEPS.length - 1) return setStep(step + 1)
//     setBusy(true)
//     try {
//       await api.post('/auth/delivery/register', f, { headers: { Authorization: `Bearer ${token}` } })
//       onDone()
//     } catch (err) {
//       toast.error(apiError(err))
//     } finally {
//       setBusy(false)
//     }
//   }

//   return (
//     <form onSubmit={next} className="flex min-h-full flex-1 flex-col bg-white">
//       <div className="sticky top-0 z-10 bg-brand-950 px-5 pb-4 pt-5 text-white">
//         <div className="flex items-center gap-3">
//           <button type="button" aria-label="Back" onClick={() => (step ? setStep(step - 1) : onCancel())} className="rounded-full bg-white/10 p-2"><ArrowLeft className="h-4 w-4" /></button>
//           <div><p className="font-[Outfit] text-lg font-bold">{STEPS[step]}</p><p className="text-xs text-white/60">Step {step + 1} of {STEPS.length} · +91 {phone}</p></div>
//         </div>
//         <div className="mt-3 flex gap-1.5">{STEPS.map((s, i) => <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-amber-400' : 'bg-white/15'}`} />)}</div>
//       </div>

//       <div className="flex-1 space-y-4 p-5">
//         {step === 0 && (
//           <>
//             <div className="mx-auto w-32">{doc('photo', 'Your photo', { selfie: true })}</div>
//             <L label="Full name (as on Aadhaar)">{input(f.name, (v) => set('name', v))}</L>
//             <L label="E-mail (optional)">{input(f.email, (v) => set('email', v), { type: 'email' })}</L>
//             <L label="Aadhaar number">{input(f.aadhaar, (v) => set('aadhaar', digits(v, 12)), { inputMode: 'numeric', placeholder: '12 digits' })}</L>
//             <L label="PAN number">{input(f.pan, (v) => set('pan', v.toUpperCase().slice(0, 10)), { placeholder: 'ABCDE1234F' })}</L>
//           </>
//         )}
//         {step === 1 && (
//           <>
//             <L label="House / street / landmark">{input(f.address.line, (v) => sub('address', 'line', v))}</L>
//             <div className="grid grid-cols-2 gap-3">
//               <L label="City">{input(f.address.city, (v) => sub('address', 'city', v))}</L>
//               <L label="State">{input(f.address.state, (v) => sub('address', 'state', v))}</L>
//             </div>
//             <L label="Pincode">{input(f.address.pincode, (v) => sub('address', 'pincode', digits(v, 6)), { inputMode: 'numeric' })}</L>
//             {zones.data?.length > 0 && (
//               <L label="Area you want to deliver in">
//                 <select className={inputClass} value={f.zone} onChange={(e) => set('zone', e.target.value)}>
//                   <option value="">Choose an area</option>
//                   {zones.data.map((z) => <option key={z._id} value={z._id}>{z.name}</option>)}
//                 </select>
//               </L>
//             )}
//             <p className="border-t border-slate-100 pt-3 text-sm font-bold text-indigo-950">Emergency contact</p>
//             <L label="Contact person name">{input(f.emergency.name, (v) => sub('emergency', 'name', v))}</L>
//             <L label="Their mobile number">{input(f.emergency.phone, (v) => sub('emergency', 'phone', digits(v, 10)), { inputMode: 'numeric' })}</L>
//           </>
//         )}
//         {step === 2 && (
//           <>
//             <div className="grid grid-cols-4 gap-2">
//               {VEHICLES.map(([k, l]) => <button key={k} type="button" onClick={() => set('vehicleType', k)} className={`rounded-xl border-2 py-3 text-sm font-semibold ${f.vehicleType === k ? 'border-amber-400 bg-amber-50 text-indigo-950' : 'border-slate-200 text-slate-500'}`}>{l}</button>)}
//             </div>
//             {motor ? (
//               <>
//                 <L label="Vehicle brand and model">{input(f.vehicleModel, (v) => set('vehicleModel', v), { placeholder: 'Honda Activa 6G' })}</L>
//                 <L label="Vehicle number">{input(f.vehicleNumber, (v) => set('vehicleNumber', v.toUpperCase().replace(/\s/g, '').slice(0, 15)), { placeholder: 'MP09AB1234' })}</L>
//                 <L label="Driving licence number">{input(f.licenceNumber, (v) => set('licenceNumber', v.toUpperCase().slice(0, 20)))}</L>
//                 <L label="Licence valid till">{input(f.licenceExpiry, (v) => set('licenceExpiry', v), { type: 'date', min: new Date().toISOString().slice(0, 10) })}</L>
//               </>
//             ) : <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">No licence or registration papers are needed for a cycle.</p>}
//           </>
//         )}
//         {step === 3 && (
//           <>
//             <p className="text-sm text-slate-500">Take clear photos. All four corners should be visible.</p>
//             <div className="grid grid-cols-2 gap-3">
//               {doc('aadhaarFront', 'Aadhaar front')}
//               {doc('aadhaarBack', 'Aadhaar back')}
//               {doc('panCard', 'PAN card')}
//               {motor && <>{doc('licenceFront', 'Licence front')}{doc('licenceBack', 'Licence back')}{doc('rc', 'Vehicle RC')}{doc('insurance', 'Insurance', { optional: true })}</>}
//             </div>
//           </>
//         )}
//         {step === 4 && (
//           <>
//             <p className="text-sm text-slate-500">Your earnings are sent here. Fill the bank details or only a UPI ID.</p>
//             <L label="Account holder name">{input(f.bank.holder, (v) => sub('bank', 'holder', v))}</L>
//             <L label="Account number">{input(f.bank.account, (v) => sub('bank', 'account', digits(v, 18)), { inputMode: 'numeric' })}</L>
//             <L label="IFSC code">{input(f.bank.ifsc, (v) => sub('bank', 'ifsc', v.toUpperCase().slice(0, 11)), { placeholder: 'SBIN0001234' })}</L>
//             <p className="text-center text-xs text-slate-400">or</p>
//             <L label="UPI ID">{input(f.bank.upi, (v) => sub('bank', 'upi', v.trim()), { placeholder: 'name@bank' })}</L>
//           </>
//         )}
//       </div>

//       <div className="sticky bottom-0 border-t border-slate-100 bg-white p-4">
//         <Button type="submit" className="w-full !rounded-xl !bg-indigo-950 !py-3.5 font-bold !text-amber-300" loading={busy}>{step < STEPS.length - 1 ? 'Continue' : 'Submit for approval'}<ArrowRight className="h-4 w-4" /></Button>
//       </div>
//     </form>
//   )
// }

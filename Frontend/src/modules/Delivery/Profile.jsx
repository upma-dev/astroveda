// DELIVERY BOY (OFF): whole file commented out. To bring it back, remove the leading "// " from every line below.
// import { useEffect, useState } from 'react'
// import { ArrowLeft, ArrowRight, Bike, Briefcase, ChevronRight, LogOut, Phone, User, Wallet } from 'lucide-react'
// import useApi from '@/shared/hooks/useApi'
// import api from '@/services/api/axios'
// import { formatDate } from '@/shared/utils/format'

// const DOCS = { aadhaarFront: 'Aadhaar front', aadhaarBack: 'Aadhaar back', panCard: 'PAN card', licenceFront: 'Licence front', licenceBack: 'Licence back', rc: 'Vehicle RC', insurance: 'Insurance' }
// const VEHICLE = { bike: 'Bike', scooter: 'Scooter', electric: 'Electric', cycle: 'Cycle' }

// /** One of the rider's own private photos, fetched with their login. */
// function Photo({ name, alt, className }) {
//   const [src, setSrc] = useState('')
//   useEffect(() => {
//     let alive = true
//     let made = ''
//     api.get(`/delivery/documents/${name}`, { responseType: 'blob' }).then((r) => { if (alive) { made = URL.createObjectURL(r.data); setSrc(made) } }).catch(() => {})
//     return () => { alive = false; if (made) URL.revokeObjectURL(made) }
//   }, [name])
//   return src ? <a href={src} target="_blank" rel="noreferrer"><img src={src} alt={alt} className={className} /></a> : <span className={`block animate-pulse bg-slate-200 ${className}`} />
// }

// const Card = ({ title, rows }) => {
//   const filled = rows.filter(([, v]) => v)
//   if (!filled.length) return null
//   return (
//     <div className="rounded-xl bg-white px-4 py-3 shadow-sm">
//       <p className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-400">{title}</p>
//       <dl className="divide-y divide-gray-100 text-sm">
//         {filled.map(([label, value]) => <div key={label} className="flex items-start justify-between gap-4 py-2.5"><dt className="shrink-0 text-gray-500">{label}</dt><dd className="min-w-0 break-words text-right font-semibold text-gray-900">{value}</dd></div>)}
//       </dl>
//     </div>
//   )
// }

// const Line = ({ icon: Icon, label, onClick, href, red }) => {
//   const Tag = href ? 'a' : 'button'
//   return (
//     <Tag type={href ? undefined : 'button'} href={href} onClick={onClick} className="flex w-full items-center justify-between rounded-xl bg-white p-4 text-left shadow-sm active:bg-gray-50">
//       <span className={`flex items-center gap-3 text-sm font-bold ${red ? 'text-red-600' : 'text-gray-900'}`}><Icon className="h-5 w-5" />{label}</span>
//       <ArrowRight className={`h-5 w-5 ${red ? 'text-red-200' : 'text-gray-300'}`} />
//     </Tag>
//   )
// }

// /** The profile hub, and behind the name everything the store holds. Aadhaar and account numbers show only their last digits. */
// export default function Profile({ onLogout, onOpen, storePhone }) {
//   const { data: p, loading, error } = useApi('/delivery/profile')
//   const [details, setDetails] = useState(false)
//   const [confirm, setConfirm] = useState(false)
//   if (loading && !p) return <p className="py-10 text-center text-sm text-gray-500">Loading profile…</p>
//   if (error || !p) return <p className="m-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>
//   const k = p.kyc
//   const docs = Object.entries(DOCS).filter(([key]) => k?.documents?.[key])

//   if (details) {
//     return (
//       <>
//         <div className="flex items-center gap-4 border-b border-gray-200 bg-white px-4 py-4">
//           <button type="button" aria-label="Back" onClick={() => setDetails(false)} className="rounded-lg p-1"><ArrowLeft className="h-5 w-5 text-gray-600" /></button>
//           <h2 className="text-lg font-bold text-gray-900">Profile details</h2>
//         </div>
//         <div className="space-y-3 p-4">
//           <Card title="Work" rows={[['Area', (p.zones || []).map((z) => z.name).join(', ') || 'Not set by admin'], ['Delivered', `${p.delivered} order${p.delivered === 1 ? '' : 's'}`], ['Joined', formatDate(p.createdAt)]]} />
//           <Card title="Vehicle" rows={[['Type', VEHICLE[k?.vehicleType]], ['Model', k?.vehicleModel], ['Number', k?.vehicleNumber || (!k && p.vehicle)], ['Licence no.', k?.licenceNumber], ['Licence valid till', k?.licenceExpiry && formatDate(k.licenceExpiry)]]} />
//           {k ? (
//             <>
//               <Card title="Personal" rows={[['E-mail', k.email], ['Aadhaar', k.aadhaar], ['PAN', k.pan], ['Address', [k.address?.line, k.address?.city, k.address?.state, k.address?.pincode].filter(Boolean).join(', ')], ['Emergency contact', k.emergency?.name && `${k.emergency.name} · ${k.emergency.phone}`]]} />
//               <Card title="Payment" rows={[['Account holder', k.bank?.holder], ['Account no.', k.bank?.account], ['IFSC', k.bank?.ifsc], ['UPI ID', k.bank?.upi]]} />
//               {docs.length > 0 && (
//                 <div className="rounded-xl bg-white p-4 shadow-sm">
//                   <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-400">Documents</p>
//                   <div className="grid grid-cols-2 gap-3">
//                     {docs.map(([key, label]) => <figure key={key}><Photo name={key} alt={label} className="h-24 w-full rounded-lg object-cover" /><figcaption className="mt-1 text-center text-xs text-gray-600">{label}</figcaption></figure>)}
//                   </div>
//                 </div>
//               )}
//             </>
//           ) : (
//             <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">Your account was added by the admin, so Aadhaar, PAN, address, bank and document details are not on file.</p>
//           )}
//           <p className="px-1 text-xs text-gray-500">To change any detail, contact the admin.</p>
//         </div>
//       </>
//     )
//   }

//   return (
//     <>
//       <div className="flex items-start justify-between gap-4 bg-white p-4 shadow-sm">
//         <button type="button" onClick={() => setDetails(true)} className="min-w-0 flex-1 text-left">
//           <span className="flex items-center gap-2 text-2xl font-bold text-gray-900"><span className="truncate">{p.name}</span><ChevronRight className="h-5 w-5 shrink-0 text-gray-400" /></span>
//           <span className="mt-1 block text-sm font-medium text-gray-600">+91 {p.phone}</span>
//           <span className="mt-2 inline-block rounded-full bg-green-50 px-2.5 py-1 text-[11px] font-bold text-green-600">Approved partner</span>
//         </button>
//         <div className="relative shrink-0">
//           {k?.documents?.photo
//             ? <Photo name="photo" alt="Your photo" className="h-20 w-20 rounded-full border-2 border-gray-200 object-cover" />
//             : <span className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-gray-200 bg-gray-100"><User className="h-10 w-10 text-gray-400" /></span>}
//           <span className="absolute bottom-0 right-0 rounded-full border-2 border-white bg-white p-1.5 shadow-md"><Briefcase className="h-4 w-4 text-gray-600" /></span>
//         </div>
//       </div>

//       <div className="space-y-4 px-4 py-6">
//         <div className="grid grid-cols-2 gap-3">
//           {[[Bike, 'Trips history', 'history'], [Wallet, 'My pocket', 'pocket']].map(([Icon, label, page]) => (
//             <button key={page} type="button" onClick={() => onOpen(page)} className="flex flex-col items-center gap-2 rounded-xl bg-white p-4 shadow-sm active:bg-gray-50">
//               <span className="rounded-full bg-gray-50 p-3"><Icon className="h-6 w-6 text-gray-700" /></span>
//               <span className="text-sm font-bold text-gray-900">{label}</span>
//             </button>
//           ))}
//         </div>
//         <Line icon={User} label="Profile details & documents" onClick={() => setDetails(true)} />
//         {storePhone && (
//           <div>
//             <h3 className="mb-3 px-1 text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Support</h3>
//             <Line icon={Phone} label="Call the store" href={`tel:${storePhone}`} />
//           </div>
//         )}
//         <Line icon={LogOut} label="Log out" red onClick={() => setConfirm(true)} />
//       </div>

//       {confirm && (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4" onClick={() => setConfirm(false)}>
//           <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
//             <h3 className="mb-2 text-base font-black text-gray-900">Do you want to log out?</h3>
//             <p className="mb-5 text-sm text-gray-500">You will be signed out from your delivery account.</p>
//             <div className="flex gap-3">
//               <button type="button" onClick={() => setConfirm(false)} className="h-11 flex-1 rounded-xl border border-gray-200 font-bold text-gray-700">No</button>
//               <button type="button" onClick={onLogout} className="h-11 flex-1 rounded-xl bg-red-600 font-bold text-white">Yes</button>
//             </div>
//           </div>
//         </div>
//       )}
//     </>
//   )
// }

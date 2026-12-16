// DELIVERY BOY (OFF): whole file commented out. To bring it back, remove the leading "// " from every line below.
// import { useEffect, useState } from 'react'
// import api from '@/services/api/axios'
// import { Modal } from '@/shared/components/ui'
// import { formatDate } from '@/shared/utils/format'

// const BASE = '/admin/ecommerce/delivery-partners'
// const DOCS = { photo: 'Photo', aadhaarFront: 'Aadhaar front', aadhaarBack: 'Aadhaar back', panCard: 'PAN card', licenceFront: 'Licence front', licenceBack: 'Licence back', rc: 'Vehicle RC', insurance: 'Insurance' }

// /** A private document: fetched with the admin's login, opened large on tap. */
// function Picture({ url, label }) {
//   const [src, setSrc] = useState('')
//   useEffect(() => {
//     let alive = true
//     let made = ''
//     api.get(url, { responseType: 'blob' }).then((r) => { if (alive) { made = URL.createObjectURL(r.data); setSrc(made) } }).catch(() => {})
//     return () => { alive = false; if (made) URL.revokeObjectURL(made) }
//   }, [url])
//   return (
//     <a href={src || undefined} target="_blank" rel="noreferrer" className="block">
//       <span className="block h-28 overflow-hidden rounded-lg bg-slate-100">{src && <img src={src} alt={label} className="h-full w-full object-cover" />}</span>
//       <span className="mt-1 block text-center text-xs text-slate-600">{label}</span>
//     </a>
//   )
// }

// export default function RiderKyc({ row, close }) {
//   const [p, setP] = useState(null)
//   useEffect(() => { api.get(`${BASE}/${row._id}/kyc`).then((r) => setP(r.data.data)).catch(() => setP({})) }, [row._id])
//   const k = p?.kyc
//   const rows = k && [
//     ['Mobile', p.phone], ['E-mail', k.email], ['Aadhaar', k.aadhaar], ['PAN', k.pan],
//     ['Address', [k.address?.line, k.address?.city, k.address?.state, k.address?.pincode].filter(Boolean).join(', ')],
//     ['Emergency contact', k.emergency?.name && `${k.emergency.name} (${k.emergency.phone})`],
//     ['Vehicle', p.vehicle], ['Licence', k.licenceNumber && `${k.licenceNumber}, valid till ${formatDate(k.licenceExpiry)}`],
//     ['Bank', k.bank?.account && `${k.bank.holder}, A/c ${k.bank.account}, ${k.bank.ifsc}`], ['UPI', k.bank?.upi],
//   ]
//   return (
//     <Modal title={`${row.name}: documents`} onClose={close} wide>
//       {!p && <p className="py-6 text-center text-sm text-slate-500">Loading…</p>}
//       {p && !k && <p className="py-6 text-center text-sm text-slate-500">Added by the admin: no documents were submitted.</p>}
//       {k && (
//         <>
//           <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
//             {rows.filter(([, v]) => v).map(([label, v]) => <div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="break-words font-medium text-slate-900">{v}</dd></div>)}
//           </dl>
//           <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
//             {Object.entries(DOCS).filter(([key]) => k.documents?.[key]).map(([key, label]) => <Picture key={key} url={`${BASE}/${row._id}/documents/${key}`} label={label} />)}
//           </div>
//         </>
//       )}
//     </Modal>
//   )
// }

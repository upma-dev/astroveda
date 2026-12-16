// DELIVERY BOY (OFF): whole file commented out. To bring it back, remove the leading "// " from every line below.
// import { formatDateTime, formatINR } from '@/shared/utils/format'

// /** Finished deliveries, with the cash taken and what each one paid. */
// export default function TripHistory({ orders, loading }) {
//   if (loading && !orders) return <p className="py-10 text-center text-sm text-gray-500">Loading…</p>
//   const list = orders || []
//   return (
//     <>
//       <div className="border-b border-gray-100 bg-white px-4 py-4">
//         <h2 className="text-lg font-black text-gray-950">Trip History</h2>
//         <p className="text-xs text-gray-500">Your last {list.length} deliveries</p>
//       </div>
//       <div className="space-y-4 p-4">
//         <div className="flex items-center justify-between rounded-2xl border border-[#D1F2E8] bg-[#E9F9F4] p-5">
//           <div><p className="text-[11px] font-bold text-[#10B981]">COD collected</p><p className="text-xl font-bold text-gray-950">{formatINR(list.reduce((n, o) => n + (o.cod ? o.total : 0), 0))}</p></div>
//           <div className="text-right"><p className="text-[11px] font-bold text-[#10B981]">Earnings</p><p className="text-xl font-bold text-gray-950">{formatINR(list.reduce((n, o) => n + (o.riderPay || 0), 0))}</p></div>
//         </div>
//         {list.length === 0 && <p className="py-10 text-center text-sm text-gray-500">Nothing delivered yet</p>}
//         {list.map((o) => (
//           <div key={o._id} className="rounded-3xl border border-[#EEF2F6] bg-white p-5 shadow-[0_10px_30px_rgba(15,23,42,0.06)]">
//             <div className="flex items-start justify-between gap-3">
//               <div className="min-w-0">
//                 <p className="font-bold text-gray-950">{o.orderId}</p>
//                 <p className="text-sm font-medium text-gray-500">{o.pickup.name}</p>
//                 <p className="truncate text-xs text-gray-400">{o.items.join(', ')}</p>
//               </div>
//               <span className={`text-sm font-bold ${o.status === 'delivered' ? 'text-[#10B981]' : 'text-orange-500'}`}>{o.status === 'delivered' ? 'Delivered' : 'Return'}</span>
//             </div>
//             <span className={`mt-3 inline-block rounded-full px-3 py-1 text-[10px] font-bold ${o.cod ? 'bg-orange-50 text-orange-600' : 'bg-green-50 text-[#10B981]'}`}>{o.cod ? 'COD' : 'Online'}</span>
//             <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[#F4F7FA] pt-4 text-sm font-bold text-gray-950">
//               <div><p className="mb-1 text-[11px] font-medium text-gray-400">Time</p>{o.deliveredAt ? formatDateTime(o.deliveredAt) : '—'}</div>
//               <div className="text-center"><p className="mb-1 text-[11px] font-medium text-gray-400">{o.cod ? 'COD' : 'Paid online'}</p>{o.cod ? formatINR(o.total) : 'No cash'}</div>
//               <div className="text-right"><p className="mb-1 text-[11px] font-medium text-gray-400">Earning</p>{formatINR(o.riderPay || 0)}</div>
//             </div>
//           </div>
//         ))}
//       </div>
//     </>
//   )
// }

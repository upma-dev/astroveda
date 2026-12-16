// DELIVERY BOY (OFF): whole file commented out. To bring it back, remove the leading "// " from every line below.
// import { useState } from 'react'
// import { ArrowLeft, Banknote, ChevronRight, FileText, IndianRupee, LayoutGrid, Loader2, TriangleAlert, Wallet } from 'lucide-react'
// import { toast } from 'sonner'
// import useApi from '@/shared/hooks/useApi'
// import { appAPI, apiError } from '@/services/api'
// import { formatDate, formatINR } from '@/shared/utils/format'

// const Head = ({ title, onBack }) => (
//   <div className="flex items-center gap-4 border-b border-gray-200 bg-white px-4 py-4">
//     <button type="button" aria-label="Back" onClick={onBack} className="rounded-lg p-1"><ArrowLeft className="h-5 w-5 text-gray-600" /></button>
//     <h2 className="text-lg font-bold text-gray-900">{title}</h2>
//   </div>
// )

// const Row = ({ label, value, hint }) => (
//   <div className="flex items-start justify-between gap-4 border-b border-gray-100 py-4 last:border-0">
//     <div><p className="text-sm font-semibold text-gray-800">{label}</p>{hint && <p className="mt-0.5 text-[11px] text-gray-400">{hint}</p>}</div>
//     <p className="text-sm font-bold text-black">{value}</p>
//   </div>
// )

// const Empty = ({ children }) => <p className="py-16 text-center text-sm font-medium text-gray-400">{children}</p>

// /** The delivery boy's money: this week, the balance that can be withdrawn, past withdrawals and every delivery's pay. */
// export default function Pocket() {
//   const { data: w, loading, error, reload } = useApi('/delivery/wallet')
//   const [view, setView] = useState('home')
//   const [busy, setBusy] = useState(false)
//   if (loading && !w) return <Empty>Loading Pocket…</Empty>
//   if (!w) return <p className="m-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>

//   const home = () => setView('home')
//   const canWithdraw = w.balance >= w.minWithdrawal

//   const withdraw = async () => {
//     setBusy(true)
//     try { await appAPI.post('/delivery/withdrawals'); toast.success('Withdrawal requested'); await reload() } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
//   }

//   if (view === 'balance') {
//     return (
//       <>
//         <Head title="Pocket balance" onBack={home} />
//         {!canWithdraw && (
//           <div className="flex items-start gap-3 bg-yellow-400 p-4">
//             <TriangleAlert className="h-5 w-5 shrink-0" />
//             <div><p className="text-xs font-bold">Withdraw currently disabled</p><p className="mt-0.5 text-[11px] font-medium">{w.balance <= 0 ? 'Withdrawable amount is ₹0' : `Minimum withdrawal is ${formatINR(w.minWithdrawal)}`}</p></div>
//           </div>
//         )}
//         <div className="border-b border-gray-100 bg-white p-8 text-center shadow-sm">
//           <p className="mb-2 text-xs font-bold uppercase tracking-widest text-gray-400">Withdrawable amount</p>
//           <p className="mb-6 text-5xl font-black tracking-tighter text-black">{formatINR(w.balance)}</p>
//           <button type="button" onClick={withdraw} disabled={!canWithdraw || busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-black py-4 text-sm font-bold text-white shadow-lg disabled:bg-gray-100 disabled:text-gray-400 disabled:shadow-none">
//             {busy && <Loader2 className="h-4 w-4 animate-spin" />}Withdraw
//           </button>
//           {w.requested > 0 && <p className="mt-3 text-xs font-semibold text-amber-600">{formatINR(w.requested)} requested. The admin will pay it soon.</p>}
//         </div>
//         <p className="py-2 text-center text-[10px] font-black uppercase tracking-widest text-gray-400">Pocket details</p>
//         <div className="bg-white px-4">
//           <Row label="Total earnings" value={formatINR(w.earned)} />
//           <Row label="Waiting for payment" value={formatINR(w.requested)} />
//           <Row label="Amount withdrawn" value={formatINR(w.withdrawn)} />
//           <Row label="Min. withdrawal amount" value={formatINR(w.minWithdrawal)} hint="You can withdraw once your balance reaches this." />
//           <Row label="Pay per delivery" value={formatINR(w.perDelivery)} />
//         </div>
//       </>
//     )
//   }

//   if (view === 'payouts') {
//     return (
//       <>
//         <Head title="Withdrawal history" onBack={home} />
//         <div className="space-y-3 p-4">
//           {w.withdrawals.length === 0 && <Empty>No withdrawals yet</Empty>}
//           {w.withdrawals.map((x) => (
//             <div key={x._id} className={`rounded-xl border bg-white p-4 shadow-sm ${x.status === 'paid' ? 'border-green-200' : 'border-amber-200'}`}>
//               <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${x.status === 'paid' ? 'bg-green-50 text-green-600' : 'bg-amber-50 text-amber-600'}`}>{x.status}</span>
//               <p className="mt-2 text-xl font-bold text-gray-900">{formatINR(x.amount)}</p>
//               <p className="text-[11px] font-medium text-gray-500">{x.status === 'paid' ? 'Paid' : 'Requested'}: {formatDate(x.date)}</p>
//             </div>
//           ))}
//         </div>
//       </>
//     )
//   }

//   if (view === 'statement') {
//     return (
//       <>
//         <Head title="Pocket statement" onBack={home} />
//         <div className="bg-white px-4">
//           {w.statement.length === 0 && <Empty>Nothing delivered yet</Empty>}
//           {w.statement.map((s) => <Row key={s._id} label={s.orderId} hint={`${formatDate(s.date)}${s.cash ? ` · ${formatINR(s.cash)} cash collected` : ''}`} value={<span className="text-green-600">+{formatINR(s.pay)}</span>} />)}
//         </div>
//       </>
//     )
//   }

//   const day = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
//   const weekEnd = new Date(w.weekStart).getTime() + 6 * 86_400_000
//   const line = (Icon, label, sub, value, to) => (
//     <button type="button" onClick={() => setView(to)} className="flex w-full items-center justify-between gap-3 border-b border-gray-50 p-5 text-left">
//       <span className="flex items-center gap-4">
//         <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-gray-100 bg-gray-50"><Icon className="h-6 w-6" /></span>
//         <span><span className="block text-sm font-bold text-gray-800">{label}</span><span className="block text-[10px] font-bold uppercase text-gray-400">{sub}</span></span>
//       </span>
//       <span className="flex items-center gap-2 text-base font-black text-black">{value}<ChevronRight className="h-4 w-4 text-gray-300" /></span>
//     </button>
//   )
//   const tile = (Icon, tone, label, value, to) => (
//     <button type="button" onClick={() => setView(to)} className="min-w-0 rounded-2xl border border-gray-100 bg-white p-5 text-left shadow-sm">
//       <span className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
//       <span className="block text-sm font-bold text-gray-800">{label}</span>
//       <span className="block truncate text-xs font-semibold text-gray-400">{value}</span>
//     </button>
//   )

//   return (
//     <>
//       {!w.bankOnFile && (
//         <div className="flex items-center gap-3 bg-yellow-400 px-4 py-3">
//           <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-black text-white"><FileText className="h-6 w-6" /></span>
//           <div><p className="text-sm font-bold text-black">Bank details missing</p><p className="text-xs font-medium text-black/80">Give your bank or UPI details to the admin to get paid.</p></div>
//         </div>
//       )}
//       <div className="space-y-5 p-4">
//         <div className="rounded-xl border border-gray-100 bg-white p-6 text-center shadow-sm">
//           <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-gray-500">Earnings: {day(w.weekStart)} - {day(weekEnd)}</p>
//           <p className="text-4xl font-black tracking-tighter text-black">{formatINR(w.weekEarnings)}</p>
//           <p className="mt-1 text-xs font-medium text-gray-400">{w.weekOrders} order{w.weekOrders === 1 ? '' : 's'} this week</p>
//         </div>
//         <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
//           {line(Wallet, 'Pocket balance', 'Withdrawal hub', formatINR(w.balance), 'balance')}
//           {line(Banknote, 'Cash collected', 'From COD orders', formatINR(w.cashCollected), 'statement')}
//           <div className="p-5"><button type="button" onClick={() => setView('balance')} className="w-full rounded-xl bg-[#ff8100] py-4 text-sm font-bold text-white shadow-lg shadow-orange-500/20">Withdraw</button></div>
//         </div>
//         <div className="grid grid-cols-2 gap-4">
//           {tile(IndianRupee, 'bg-blue-50 text-blue-600', 'Withdrawals', `${formatINR(w.withdrawn)} paid`, 'payouts')}
//           {tile(LayoutGrid, 'bg-purple-50 text-purple-600', 'Pocket statement', 'Pay per order', 'statement')}
//         </div>
//       </div>
//     </>
//   )
// }

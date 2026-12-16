import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'
// DELIVERY BOY (OFF): import RiderKyc from './RiderKyc'
// import MapView from '@/shared/components/MapView'

const BASE = '/admin/ecommerce'
const active = { key: 'active', label: 'Active', type: 'toggle' }

// DELIVERY BOY (OFF): zones and delivery boys
// const zones = {
//   title: 'Zones', itemName: 'zone', endpoint: `${BASE}/zones`, addLabel: 'Add zone', searchPlaceholder: 'Search zone or pincode', exportName: false,
//   columns: [
//     { key: 'name', label: 'Zone' },
//     { key: 'boundary', label: 'Boundary', render: (r) => (r.boundary?.length >= 3 ? <Badge value="active" label={`Drawn (${r.boundary.length} points)`} /> : <span className="text-xs text-slate-400">Pincode only</span>), text: (r) => r.boundary?.length || 0 },
//     { key: 'pincodes', label: 'Pincodes', render: (r) => <span className="text-xs">{(r.pincodes || []).join(', ')}</span>, text: (r) => (r.pincodes || []).join(', ') },
//     active,
//   ],
//   fields: [
//     { name: 'name', label: 'Zone name', required: true, placeholder: 'Dewas city', full: true },
//     { name: 'boundary', type: 'hidden' },
//     {
//       name: 'map', type: 'note',
//       render: (v, set) => {
//         const corners = Array.isArray(v.boundary) ? v.boundary : []
//         return (
//           <div>
//             <p className="mb-1.5 text-sm font-semibold text-slate-700">Boundary of the zone <span className="font-normal text-slate-500">(tap the corners one after another)</span></p>
//             <MapView zones={[{ boundary: corners }]} onPick={(lat, lng) => set({ boundary: [...corners, [lat, lng]] })} className="h-80 rounded-xl border border-slate-200" />
//             <div className="mt-2 flex items-center gap-4 text-xs">
//               <span className={corners.length >= 3 ? 'font-semibold text-emerald-700' : 'text-slate-500'}>{corners.length} point{corners.length === 1 ? '' : 's'}{corners.length >= 3 ? ' · area is drawn' : ' · at least 3 needed'}</span>
//               <button type="button" className="font-semibold text-indigo-700 underline disabled:opacity-40" disabled={!corners.length} onClick={() => set({ boundary: corners.slice(0, -1) })}>Undo last</button>
//               <button type="button" className="font-semibold text-rose-600 underline disabled:opacity-40" disabled={!corners.length} onClick={() => set({ boundary: [] })}>Clear</button>
//             </div>
//           </div>
//         )
//       },
//     },
//     { name: 'pincodes', label: 'Pincodes (optional backup)', type: 'textarea', rows: 2, full: true, placeholder: '455001, 455002', help: 'Used only when a customer has not shared their location' },
//     { name: 'active', label: 'Active', type: 'checkbox', checkboxLabel: 'Deliver in this zone', defaultValue: true },
//   ],
// }

// const partners = {
//   title: 'Delivery boys', itemName: 'delivery boy', endpoint: `${BASE}/delivery-partners`, addLabel: 'Add delivery boy', searchPlaceholder: 'Search name or phone', exportName: false,
//   columns: [
//     { key: 'name', label: 'Name', type: 'avatar', sub: (r) => r.phone },
//     { key: 'vehicle', label: 'Vehicle' },
//     { key: 'zones', label: 'Zones', render: (r) => (r.zones || []).map((z) => z.name).join(', ') || '—', text: (r) => (r.zones || []).map((z) => z.name).join(', ') },
//     { key: 'pending', label: 'Sign-up', render: (r) => (r.pending ? <Badge value="pending" label="Waiting for approval" /> : <span className="text-slate-400">—</span>), text: (r) => (r.pending ? 'Waiting' : '') },
//     active,
//   ],
//   actions: [
//     { label: 'Documents', tone: 'primary', render: (r, close) => <RiderKyc row={r} close={close} /> },
//     { label: 'Approve', tone: 'success', when: (r) => r.pending, confirm: 'Approve this delivery boy? Check the documents first.', patch: { active: true }, success: 'Approved. They can log in now.' },
//     { label: 'Reject', tone: 'danger', when: (r) => r.pending, confirm: 'Reject and remove this sign-up with its documents? They can apply again.', request: { url: (r) => `${BASE}/delivery-partners/${r._id}/reject` }, success: 'Rejected' },
//   ],
//   fields: [
//     { name: 'name', label: 'Full name', required: true },
//     { name: 'phone', label: 'Mobile number (used to log in)', required: true },
//     { name: 'vehicle', label: 'Vehicle', placeholder: 'Bike MP09 AB 1234' },
//     { name: 'zones', label: 'Delivers in', type: 'multiselect', toggles: true, full: true, emptyLabel: 'Add a zone first.', optionsFrom: { endpoint: `${BASE}/zones`, cacheKey: 'partner' } },
//     { name: 'active', label: 'Active', type: 'checkbox', checkboxLabel: 'Can log in and get orders', defaultValue: true },
//   ],
// }

const couriers = {
  title: 'Courier partners', itemName: 'courier company', endpoint: `${BASE}/couriers`, addLabel: 'Add courier company', searchPlaceholder: 'Search name or phone', exportName: false,
  columns: [
    { key: 'name', label: 'Company' },
    { key: 'phone', label: 'Phone' },
    { key: 'trackingUrl', label: 'Tracking link', render: (r) => <span className="break-all text-xs">{r.trackingUrl || '—'}</span>, text: (r) => r.trackingUrl },
    active,
  ],
  fields: [
    { name: 'name', label: 'Company name', required: true, placeholder: 'Delhivery' },
    { name: 'phone', label: 'Contact number' },
    { name: 'trackingUrl', label: 'Tracking link (optional)', full: true, placeholder: 'https://example.com/track/{awb}', help: 'Write {awb} where the tracking number goes. The customer sees this link' },
    { name: 'active', label: 'Active', type: 'checkbox', checkboxLabel: 'Orders can be given to this company', defaultValue: true },
  ],
}

export function Couriers() {
  return <PageShell title="Courier Partners" subtitle="Third-party companies that deliver your orders. Assign one from the Orders page"><ResourcePage config={couriers} /></PageShell>
}

// export function Zones() {
//   return <PageShell title="Delivery Zones" subtitle="Areas your own delivery boys cover. Other pincodes go by courier"><ResourcePage config={zones} /></PageShell>
// }

// export default function DeliveryBoys() {
//   return <PageShell title="Delivery Boys" subtitle="They log in at /delivery/login with this mobile number"><ResourcePage config={partners} /></PageShell>
// }

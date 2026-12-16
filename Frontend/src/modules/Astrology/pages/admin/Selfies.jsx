import { useEffect, useState } from 'react'
import api from '@/services/api/axios'
import { PageShell } from '@/shared/components/ui'
import ResourcePage from '@/shared/components/ResourcePage'
import { formatDateTime } from '@/shared/utils/format'

const BASE = '/admin/astrology/selfies'
const PURPOSE = { login: 'Login', online: 'Going online', offline: 'Going offline' }

/** A selfie is private, so it is fetched with the admin's token and shown from memory. Tap to see it large. */
function Photo({ id }) {
  const [src, setSrc] = useState('')
  const [big, setBig] = useState(false)
  useEffect(() => {
    let url = ''
    let alive = true
    api.get(`${BASE}/${id}/image`, { responseType: 'blob' }).then((r) => { if (alive) { url = URL.createObjectURL(r.data); setSrc(url) } }).catch(() => {})
    return () => { alive = false; if (url) URL.revokeObjectURL(url) }
  }, [id])
  return (
    <>
      <button type="button" onClick={() => src && setBig(true)} className="h-16 w-16 overflow-hidden rounded-xl bg-slate-100" aria-label="View selfie">{src && <img src={src} alt="Selfie" className="h-full w-full object-cover" />}</button>
      {big && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-6" onClick={() => setBig(false)}><img src={src} alt="Selfie" className="max-h-full max-w-full rounded-2xl" /></div>}
    </>
  )
}

const review = (status, label, tone) => ({ label, tone, when: (r) => r.status !== status, request: { method: 'POST', url: (r) => `${BASE}/${r._id}/review`, body: { status } }, success: `Selfie ${status}` })

const config = {
  title: 'Selfies',
  endpoint: BASE,
  searchPlaceholder: 'Search by name',
  exportName: false,
  filters: [
    { key: 'status', label: 'statuses', options: ['submitted', 'approved', 'rejected'] },
    { key: 'purpose', label: 'types', options: Object.entries(PURPOSE).map(([value, label]) => ({ value, label })) },
  ],
  columns: [
    { key: 'astrologerName', label: 'Person', render: (r) => <div><p className="font-medium text-slate-900">{r.astrologerName}</p><p className="text-xs text-slate-500">{r.deliveryPartner ? 'Delivery boy' : 'Astrologer'} · {(r.astrologer || r.deliveryPartner)?.phone}</p></div> },
    { key: 'selfie', label: 'Live selfie', render: (r) => <Photo id={r._id} /> },
    { key: 'profile', label: 'Profile photo', render: (r) => (r.astrologer?.imageUrl ? <a href={r.astrologer.imageUrl} target="_blank" rel="noreferrer"><img src={r.astrologer.imageUrl} alt="Profile" className="h-16 w-16 rounded-xl object-cover" /></a> : <span className="text-xs text-slate-400">No photo</span>) },
    { key: 'purpose', label: 'For', render: (r) => PURPOSE[r.purpose] },
    { key: 'createdAt', label: 'When', render: (r) => formatDateTime(r.createdAt) },
    { key: 'status', label: 'Status', type: 'badge' },
  ],
  actions: [review('approved', 'Approve', 'success'), review('rejected', 'Reject', 'danger')],
}

export default function Selfies() {
  return (
    <PageShell title="Selfie Verification" subtitle="Compare each live selfie with the profile photo. Astrologers and delivery boys. Rejecting one sets the person offline">
      <ResourcePage config={config} />
    </PageShell>
  )
}

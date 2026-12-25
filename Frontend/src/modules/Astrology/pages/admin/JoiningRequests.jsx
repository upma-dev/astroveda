import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, X } from 'lucide-react'
import { adminAPI } from '@/services/api'
import ResourcePage from '@/shared/components/ResourcePage'
import { PageShell } from '@/shared/components/ui'
import useLiveReload from '@/shared/hooks/useLiveReload'
import { cn } from '@/shared/utils/cn'
import { astrologerColumns, astrologerFields } from './Astrologers'
import KycDialog from './KycDialog'

const ENDPOINT = '/admin/astrology/astrologers'
const TYPES = [['astrologer', 'Astrologers'], ['vendor', 'Vendors']]
const STATUSES = [['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected']]

const approve = { label: 'Approve', icon: Check, tone: 'success', when: (r) => r.status !== 'approved', patch: { status: 'approved' }, confirm: 'Approve this profile? Check the KYC documents first (View KYC).', success: 'Profile approved' }
const reject = { label: 'Reject', icon: X, tone: 'danger', when: (r) => r.status === 'pending', patch: { status: 'rejected' }, confirm: 'Reject this application?', success: 'Application rejected' }

const base = {
  itemName: 'astrologer',
  endpoint: ENDPOINT,
  searchPlaceholder: 'Search by name or phone',
  columns: astrologerColumns.filter((c) => c.key !== 'rating' && c.key !== 'status').map((c) => (['documents', 'commissionPercent'].includes(c.key) ? { ...c, inDetail: true } : c)),
  detailOnClick: true,
  fields: astrologerFields,
  canCreate: false,
  canDelete: false,
  actions: [
    { label: 'View KYC', tone: 'primary', render: (r, close, reload) => <KycDialog row={r} close={close} reload={reload} endpoint={ENDPOINT} /> },
    approve,
    reject,
  ],
}

/** New astrologer and vendor registrations, split into Pending / Approved / Rejected lists. */
export default function JoiningRequests() {
  const [params, setParams] = useSearchParams()
  const type = params.get('tab') === 'vendor' ? 'vendor' : 'astrologer'
  const status = STATUSES.find(([k]) => k === params.get('status'))?.[0] || 'pending'
  const [counts, setCounts] = useState({})

  const count = useCallback(() => {
    Promise.all(STATUSES.map(([k]) => adminAPI.list(ENDPOINT, { status: k, accountType: type, page: 1, limit: 1 })))
      .then((all) => setCounts(Object.fromEntries(all.map((d, i) => [`${type}.${STATUSES[i][0]}`, d.total]))))
      .catch(() => {}) // the list below shows the error; the tabs simply stay without numbers
  }, [type])
  useEffect(() => { count() }, [count])
  useLiveReload(count)

  const label = STATUSES.find(([k]) => k === status)[1]
  const config = { ...base, title: `${label} ${type} requests`, exportName: `${type}-${status}-requests`, baseParams: { status, accountType: type }, onChange: count }

  const tabs = (items, active, pick) => (
    <div className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl bg-slate-200/70 p-1">
      {items.map(([k, text]) => (
        <button key={k} type="button" aria-pressed={k === active} onClick={() => pick(k)} className={cn('rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-all', k === active ? 'bg-white text-indigo-900 shadow-sm' : 'text-slate-600 hover:text-slate-900')}>
          {text}
          {counts[`${type}.${k}`] !== undefined && <span className="ml-1.5 rounded-full bg-indigo-50 px-2 text-[11px] font-bold text-indigo-700">{counts[`${type}.${k}`]}</span>}
        </button>
      ))}
    </div>
  )

  return (
    <PageShell title="Joining Requests" subtitle="Verify and approve new astrologer and vendor registrations">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {tabs(TYPES, type, (k) => setParams({ tab: k, status }, { replace: true }))}
        {tabs(STATUSES, status, (k) => setParams({ tab: type, status: k }, { replace: true }))}
      </div>
      <ResourcePage key={`${type}.${status}`} config={config} />
    </PageShell>
  )
}

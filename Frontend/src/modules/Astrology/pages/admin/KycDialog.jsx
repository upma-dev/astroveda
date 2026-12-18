import { useState } from 'react'
import { toast } from 'sonner'
import { BadgeCheck, ShieldAlert } from 'lucide-react'
import { Modal, Button, Badge } from '@/shared/components/ui'
import { adminAPI, apiError } from '@/services/api'
import PrivateImage, { PrivateLink } from '@/shared/components/PrivateImage'

const Row = ({ label, value }) => (
  <div className="flex justify-between gap-4 py-1.5 text-sm"><span className="text-slate-500">{label}</span><span className="break-all text-right font-medium text-slate-900">{value || <span className="font-normal text-slate-300">Not given</span>}</span></div>
)
const Photo = ({ label, url }) => url ? (
  <PrivateLink value={url} base="/admin" className="block">
    <PrivateImage value={url} base="/admin" alt={label} className="h-24 w-full rounded-lg border border-slate-200 object-cover hover:opacity-90" />
    <p className="mt-1 text-center text-[11px] font-medium text-indigo-600">{label}</p>
  </PrivateLink>
) : (
  <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-slate-200 text-center text-[11px] text-slate-400">{label}<br />not uploaded</div>
)
const Block = ({ title, children }) => <div className="mb-4 rounded-xl border border-slate-200 p-4"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{title}</p>{children}</div>

/** Shows everything a partner submitted for KYC and lets the admin mark it verified. Used as a row action (`render`). */
export default function KycDialog({ row, close, reload, endpoint }) {
  const k = row.kyc || {}
  const [busy, setBusy] = useState(false)
  const vendor = row.accountType === 'vendor'
  const setVerified = async (v) => {
    setBusy(true)
    try { await adminAPI.update(endpoint, row._id, { 'kyc.verified': v }); toast.success(v ? 'KYC marked as verified' : 'KYC verification removed'); reload?.(); close() } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }
  return (
    <Modal wide title={`KYC · ${row.name}`} onClose={close} footer={<>
      <Button variant="outline" onClick={close}>Close</Button>
      {k.verified ? <Button variant="danger" loading={busy} onClick={() => setVerified(false)}>Remove verification</Button> : <Button variant="success" loading={busy} onClick={() => setVerified(true)}>Mark KYC verified</Button>}
    </>}>
      <div translate="no">
      <p className="mb-4 flex items-center gap-2 text-sm">
        {k.verified ? <><BadgeCheck className="h-5 w-5 text-emerald-600" /><Badge value="active" label="KYC verified" /></> : <><ShieldAlert className="h-5 w-5 text-amber-600" /><Badge value="pending" label="Not verified yet" /></>}
        <span className="text-slate-500">{vendor ? 'Vendor' : 'Astrologer'} · {row.phone}</span>
      </p>
      <Block title="PAN card"><Row label="PAN number" value={k.panNumber} /><div className="mt-2 grid grid-cols-2 gap-3"><Photo label="PAN photo" url={k.panImageUrl} /></div></Block>
      <Block title="Aadhaar card"><Row label="Aadhaar number" value={k.aadhaarNumber} /><div className="mt-2 grid grid-cols-2 gap-3"><Photo label="Front" url={k.aadhaarFrontUrl} /><Photo label="Back" url={k.aadhaarBackUrl} /></div></Block>
      <Block title="Bank account"><Row label="Account holder" value={k.bankHolder} /><Row label="Account number" value={k.bankAccount} /><Row label="IFSC" value={k.bankIfsc} /><Row label="Bank" value={k.bankName} /><Row label="UPI" value={k.upi} /><div className="mt-2 grid grid-cols-2 gap-3"><Photo label="Cheque / passbook" url={k.bankProofUrl} /></div></Block>
      {vendor && <Block title="Business"><Row label="GSTIN" value={k.gstin} /><div className="mt-2 grid grid-cols-2 gap-3"><Photo label="GST certificate" url={k.gstImageUrl} /><Photo label="Business proof" url={k.businessProofUrl} /></div></Block>}
      </div>
    </Modal>
  )
}

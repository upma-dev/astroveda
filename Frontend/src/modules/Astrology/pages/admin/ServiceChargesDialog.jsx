import { useState } from 'react'
import { toast } from 'sonner'
import { Modal, Button } from '@/shared/components/ui'
import useApi from '@/shared/hooks/useApi'
import { adminAPI, apiError } from '@/services/api'
import ServicePicker from '@vendor/components/ServicePicker'

/** The services one astrologer offers and the charge of each. Used as a row action (`render`). */
export default function ServiceChargesDialog({ row, close, reload, endpoint }) {
  const services = useApi('/admin/astrology/services', { limit: 200, active: 'true' })
  const [selected, setSelected] = useState(row.servicesOffered || [])
  const [prices, setPrices] = useState(row.servicePrices || [])
  const [busy, setBusy] = useState(false)
  const save = async () => {
    setBusy(true)
    try {
      await adminAPI.update(endpoint, row._id, { servicesOffered: selected, servicePrices: prices.filter((p) => selected.includes(p.name) && Number(p.price) > 0) })
      toast.success('Services and charges saved')
      reload?.()
      close()
    } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }
  return (
    <Modal title={`Services & charges · ${row.name}`} onClose={close} footer={<><Button variant="outline" onClick={close}>Cancel</Button><Button variant="gold" loading={busy} onClick={save}>Save</Button></>}>
      <p className="mb-3 text-sm text-slate-500">Platform fee and GST are added for the customer (Global → Price Management).</p>
      <ServicePicker options={(services.data?.items || []).map((s) => s.name)} selected={selected} prices={prices} onChange={(s, p) => { setSelected(s); setPrices(p) }} />
    </Modal>
  )
}

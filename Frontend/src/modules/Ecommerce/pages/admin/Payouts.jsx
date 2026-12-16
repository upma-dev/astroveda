import TabbedPage from '@/shared/components/TabbedPage'
import { payoutsConfig } from '@/shared/configs/finance'

const tabs = [
  { key: 'vendors', label: 'Vendors', config: payoutsConfig('/admin/ecommerce', 'ecommerce', 'Vendor') },
  // DELIVERY BOY (OFF): { key: 'delivery', label: 'Delivery boys', config: payoutsConfig('/admin/ecommerce', 'delivery', 'Delivery boy') },
]

export default function Payouts() {
  return <TabbedPage title="Vendor Payouts" subtitle="Settle product sale earnings with vendors after commission" tabs={tabs} />
}

import { Link } from 'react-router-dom'
import TabbedPage from '@/shared/components/TabbedPage'
import SettingsForm from '@/shared/components/SettingsForm'
import { formatDate } from '@/shared/utils/format'

const shipments = {
  title: 'Shipments in transit',
  endpoint: '/admin/ecommerce/orders',
  baseParams: { status: 'shipped' },
  searchPlaceholder: 'Search by order ID or AWB',
  exportName: 'shipments',
  columns: [
    { key: 'orderId', label: 'Order' },
    { key: 'customerName', label: 'Customer' },
    { key: 'address', label: 'Address' },
    { key: 'courier', label: 'Courier' },
    { key: 'awb', label: 'AWB' },
    { key: 'updatedAt', label: 'Shipped', render: (r) => formatDate(r.updatedAt), text: (r) => formatDate(r.updatedAt) },
  ],
}

export default function Shipping() {
  return (
    <TabbedPage
      title="Shipping & Delivery"
      subtitle="Shipping charges, logistics partner and shipments in transit"
      tabs={[
        {
          key: 'charges',
          label: 'Shipping charges',
          render: () => (
            <div className="max-w-xl text-sm text-slate-700">
              <p className="mb-3">Delivery charge, free-delivery limit, Cash on Delivery and GST are now managed together in <b>Price Management</b>, so the cart, the bill and the e-mail always use the same numbers.</p>
              <Link to="/admin/ecommerce/pricing" className="inline-block rounded-lg bg-amber-400 px-4 py-2 font-semibold text-indigo-950">Open Shop GST &amp; Delivery</Link>
            </div>
          ),
        },
        {
          key: 'logistics',
          label: 'Logistics integration',
          render: () => (
            <SettingsForm
              settingKey="ecommerce.logistics"
              defaults={{ provider: 'Shiprocket', enabled: false }}
              note="Shiprocket credentials are set on the server (Backend/.env). Automatic AWB generation is not connected yet, so enter the AWB when shipping an order."
              fields={[
                { name: 'provider', label: 'Logistics provider', required: true },
                { name: 'pickupPincode', label: 'Pickup pincode' },
                { name: 'enabled', label: 'Integration', type: 'checkbox', checkboxLabel: 'Use third-party logistics API' },
              ]}
            />
          ),
        },
        { key: 'shipments', label: 'Shipments', config: shipments },
      ]}
    />
  )
}

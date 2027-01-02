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
      subtitle="Logistics partner and shipments in transit"
      tabs={[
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

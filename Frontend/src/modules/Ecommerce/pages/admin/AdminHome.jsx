import { useCallback, useEffect, useState } from 'react'
import useLiveReload from '@/shared/hooks/useLiveReload'
import { Link } from 'react-router-dom'
import { ShoppingBag, Package, IndianRupee, Undo2, Loader2 } from 'lucide-react'
import { adminAPI, apiError } from '@/services/api'
import { PageShell, StatCard, Card, BarChart, Badge } from '@/shared/components/ui'
import { formatINR } from '@/shared/utils/format'

export default function AdminHome() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => adminAPI.list('/admin/ecommerce/dashboard').then(setData).catch((e) => setError(apiError(e, 'Failed to load dashboard'))), [])
  useEffect(() => { load() }, [load])
  useLiveReload(load) // totals follow every booking, payment and order as it happens

  if (error) return <PageShell title="Dashboard"><p className="text-rose-600">{error}</p></PageShell>
  if (!data) return <div className="flex min-h-[400px] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>

  const { totals, salesByMonth, recentOrders } = data
  return (
    <PageShell title="E-commerce Dashboard" subtitle="Gemstones, rudraksha, yantras and pooja samagri: orders, stock and sales">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ShoppingBag} label="Total orders" value={totals.orders.toLocaleString('en-IN')} hint={`${totals.pendingOrders} awaiting confirmation`} tone="indigo" />
        <StatCard icon={Package} label="Active products" value={totals.products.toLocaleString('en-IN')} hint={`${totals.lowStock} low / out of stock`} tone="amber" />
        <StatCard icon={IndianRupee} label="Total sales" value={formatINR(totals.sales)} tone="emerald" />
        <StatCard icon={Undo2} label="Return requests" value={totals.returnRequests} tone="rose" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card title="Sales (last 6 months)" className="lg:col-span-2">
          <BarChart data={salesByMonth} format={(v) => `₹${Math.round(v / 1000)}k`} />
        </Card>
        <Card title="Needs attention">
          <ul className="divide-y divide-slate-100 text-sm">
            <li className="flex justify-between py-3"><Link to="/admin/ecommerce/orders" className="hover:underline">Orders to confirm</Link><b>{totals.pendingOrders}</b></li>
            <li className="flex justify-between py-3"><Link to="/admin/ecommerce/returns" className="hover:underline">Return requests</Link><b>{totals.returnRequests}</b></li>
            <li className="flex justify-between py-3"><Link to="/admin/ecommerce/vendor-products" className="hover:underline">Vendor products to approve</Link><b>{totals.pendingProducts}</b></li>
            <li className="flex justify-between py-3"><Link to="/admin/ecommerce/inventory" className="hover:underline">Low / out of stock</Link><b>{totals.lowStock}</b></li>
          </ul>
        </Card>
      </div>

      <Card title="Recent orders" className="mt-6" action={<Link className="text-sm font-medium text-indigo-600 hover:underline" to="/admin/ecommerce/orders">All orders</Link>}>
        {recentOrders.length === 0 && <p className="text-sm text-slate-500">No orders yet.</p>}
        <ul className="divide-y divide-slate-100">
          {recentOrders.map((o) => (
            <li key={o._id} className="flex items-center justify-between py-3 text-sm">
              <span><b className="text-slate-900">{o.orderId}</b> · {o.customerName}</span>
              <span className="flex items-center gap-4"><b>{formatINR(o.total)}</b><Badge value={o.status} /></span>
            </li>
          ))}
        </ul>
      </Card>
    </PageShell>
  )
}

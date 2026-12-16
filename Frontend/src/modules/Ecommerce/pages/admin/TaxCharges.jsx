import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import TabbedPage from '@/shared/components/TabbedPage'
import SettingsForm from '@/shared/components/SettingsForm'
import PriceManagement from '@/modules/Global/pages/admin/PriceManagement'
import { Button, Card, inputClass } from '@/shared/components/ui'
import { adminAPI, apiError } from '@/services/api'
import { downloadCSV, formatINR, toCSV } from '@/shared/utils/format'

const Rate = ({ v, suffix = '%' }) => (v == null ? <span className="text-xs text-slate-400">Store default</span> : <span className="font-medium">{v}{suffix}</span>)

// Like SMS Pro's header categories: GST, commission and return window are set once per category and every product in it follows.
const ratesConfig = {
  title: 'Category rates',
  itemName: 'category',
  endpoint: '/admin/ecommerce/categories',
  searchPlaceholder: 'Search categories',
  canCreate: false,
  canDelete: false,
  columns: [
    { key: 'name', label: 'Category', render: (r) => <div><p className="font-medium text-slate-900">{r.name}</p><p className="text-xs text-slate-500">{r.parent?.name ? `Under ${r.parent.name}` : 'Top level'}</p></div>, text: (r) => r.name },
    { key: 'gstPercent', label: 'GST', render: (r) => <Rate v={r.gstPercent} />, text: (r) => r.gstPercent ?? '' },
    { key: 'commissionPercent', label: 'Vendor commission', render: (r) => <Rate v={r.commissionPercent} />, text: (r) => r.commissionPercent ?? '' },
    { key: 'returnWindowDays', label: 'Return window', render: (r) => (r.returnWindowDays == null ? <Rate v={null} /> : r.returnWindowDays === 0 ? <span className="font-medium text-rose-600">No returns</span> : <span className="font-medium">{r.returnWindowDays} days</span>), text: (r) => r.returnWindowDays ?? '' },
    { key: 'active', label: 'Active', type: 'toggle' },
  ],
  fields: [
    { name: 'gstPercent', label: 'GST (%)', type: 'number', min: 0, nullable: true, help: 'Leave empty to use the store default. A product can still set its own GST' },
    { name: 'commissionPercent', label: 'Platform commission on vendor sales (%)', type: 'number', min: 0, nullable: true, help: 'Leave empty to use the default commission' },
    { name: 'returnWindowDays', label: 'Return window (days after delivery)', type: 'number', min: 0, nullable: true, help: '0 = products in this category cannot be returned. Empty = store default' },
  ],
}

const today = () => new Date().toISOString().slice(0, 10)
const monthStart = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).toLocaleDateString('en-CA') }

function TaxReport() {
  const [from, setFrom] = useState(monthStart())
  const [to, setTo] = useState(today())
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(true)
  const load = () => {
    setBusy(true)
    adminAPI.request('GET', `/admin/ecommerce/tax-report?from=${from}&to=${to}`).then(setData).catch((e) => toast.error(apiError(e))).finally(() => setBusy(false))
  }
  useEffect(load, []) // eslint-disable-line react-hooks/exhaustive-deps
  const exportCsv = () => data && downloadCSV(`gst-report-${from}-to-${to}.csv`, toCSV(['GST rate', 'Orders', 'Items', 'Taxable value', 'GST collected'], [...data.rows.map((r) => [`${r.rate}%`, r.orders, r.items, r.taxable, r.gst]), ['Total', data.totals.orders, '', data.totals.taxable, data.totals.gst]]))
  const t = data?.totals
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="text-sm font-semibold text-slate-700">From<input type="date" className={`${inputClass} mt-1`} value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="text-sm font-semibold text-slate-700">To<input type="date" className={`${inputClass} mt-1`} value={to} min={from} max={today()} onChange={(e) => setTo(e.target.value)} /></label>
        <Button onClick={load} loading={busy}>Show report</Button>
        <Button variant="outline" onClick={exportCsv} disabled={!data?.rows.length}>Download CSV</Button>
      </div>
      {busy && !data ? <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /> : data && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[['Orders', t.orders, false], ['Taxable value', t.taxable], ['GST collected', t.gst], ['Total billed', t.grandTotal]].map(([l, v, money = true]) => (
              <div key={l} className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">{l}</p><p className="text-lg font-bold text-slate-900">{money === false ? v : formatINR(v)}</p></div>
            ))}
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500"><tr>{['GST rate', 'Orders', 'Items sold', 'Taxable value', 'GST collected'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.rows.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No orders in this period.</td></tr>}
                {data.rows.map((r) => <tr key={r.rate}><td className="px-4 py-3 font-semibold">{r.rate}%</td><td className="px-4 py-3">{r.orders}</td><td className="px-4 py-3">{r.items}</td><td className="px-4 py-3">{formatINR(r.taxable)}</td><td className="px-4 py-3 font-medium">{formatINR(r.gst)}</td></tr>)}
              </tbody>
              {data.rows.length > 0 && <tfoot className="bg-slate-50 font-bold"><tr><td className="px-4 py-3">Total</td><td className="px-4 py-3">{t.orders}</td><td className="px-4 py-3" /><td className="px-4 py-3">{formatINR(t.taxable)}</td><td className="px-4 py-3">{formatINR(t.gst)}</td></tr></tfoot>}
            </table>
          </div>
          <p className="mt-3 text-xs text-slate-500">Also in this period: delivery charges {formatINR(t.shipping)}, COD charges {formatINR(t.codCharge)}, platform fees {formatINR(t.platformFee)}, discounts {formatINR(t.discount)}. Cancelled and returned orders are not counted.</p>
        </>
      )}
    </div>
  )
}

export default function TaxCharges() {
  return (
    <TabbedPage
      title="Tax & Charges"
      subtitle="GST, platform fee, delivery, commission and return rules for the store"
      tabs={[
        { key: 'rates', label: 'Category rates', config: ratesConfig },
        {
          key: 'store',
          label: 'Store defaults',
          render: () => (
            <div className="space-y-6">
              <PriceManagement only="shop" bare />
              <Card title="Default vendor commission">
                <SettingsForm settingKey="ecommerce.commission" defaults={{ productCommissionPercent: 10 }} fields={[{ name: 'productCommissionPercent', label: 'Commission on vendor product sales (%)', type: 'number', min: 0, required: true, help: 'Used when a category has no commission of its own' }]} />
              </Card>
            </div>
          ),
        },
        { key: 'report', label: 'GST report', render: () => <TaxReport /> },
      ]}
    />
  )
}

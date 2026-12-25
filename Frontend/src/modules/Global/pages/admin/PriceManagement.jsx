import { useEffect, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { Loader2, MessageCircle, Phone, Plus, Video, X } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { Button, Card, PageShell, Switch, inputClass } from '@/shared/components/ui'
import { formatINR } from '@/shared/utils/format'
// DELIVERY BOY (OFF): import MapView from '@/shared/components/MapView'
import { cn } from '@/shared/utils/cn'

const TABS = [
  ['consultation', 'Chat / Call rates'],
  ['session', 'Session time & reasons'],
  ['reports', 'All prices: Kundli & PDF'],
  ['bill', 'Bill & E-mail'],
]

const L = ({ label, hint, children, className }) => (
  <label className={cn('block', className)}>
    <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
  </label>
)
const Num = ({ value, onChange, ...p }) => <input type="number" min="0" className={inputClass} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} {...p} />
const Row = ({ label, hint, checked, onChange }) => (
  <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 px-4 py-3">
    <div><p className="text-sm font-semibold text-slate-800">{label}</p>{hint && <p className="text-xs text-slate-500">{hint}</p>}</div>
    <Switch checked={!!checked} onChange={onChange} />
  </div>
)

/** Editable list of short texts (chat-end reasons, message suggestions). */
function ListEditor({ items, onChange, placeholder, max = 30 }) {
  const [draft, setDraft] = useState('')
  const add = () => { const t = draft.trim(); if (t && !items.includes(t) && items.length < max) { onChange([...items, t]); setDraft('') } }
  return (
    <div>
      <ul className="mb-2 space-y-1.5">
        {items.map((t, i) => (
          <li key={i} className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
            <span className="flex-1">{t}</span>
            <button type="button" aria-label="Remove" onClick={() => onChange(items.filter((_, j) => j !== i))} className="text-slate-400 hover:text-rose-600"><X className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <input className={inputClass} value={draft} placeholder={placeholder} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} />
        <Button type="button" variant="outline" onClick={add}><Plus className="h-4 w-4" /></Button>
      </div>
    </div>
  )
}

const MODE_META = { chat: ['Chat', MessageCircle], audio: ['Audio call', Phone], video: ['Video call', Video] }

function Consultation({ cfg, set }) {
  const c = cfg.consultation
  const upd = (patch) => set((s) => ({ ...s, consultation: { ...s.consultation, ...patch } }))
  const mode = (k, patch) => upd({ [k]: { ...c[k], ...patch } })
  const svc = (patch) => set((s) => ({ ...s, service: { ...s.service, ...patch } }))
  const sample = (perMin) => {
    const base = (perMin || 10) * 10
    const gst = c.gstInclusive ? base - base / (1 + c.gstPercent / 100) : (base * c.gstPercent) / 100
    return { base, gst, total: c.gstInclusive ? base : base + gst }
  }
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        {Object.entries(MODE_META).map(([k, [label, Icon]]) => (
          <Card key={k} title={<span className="flex items-center gap-2"><Icon className="h-4 w-4 text-indigo-600" />{label}</span>}>
            <div className="space-y-3">
              <Row label="Available to users" checked={c[k].enabled} onChange={(v) => mode(k, { enabled: v })} />
              <L label="Price per minute (₹)" hint="0 = use each astrologer's own rate"><Num value={c[k].perMinute} onChange={(v) => mode(k, { perMinute: v })} /></L>
              <L label="Minimum minutes to book"><Num value={c[k].minMinutes} min="1" onChange={(v) => mode(k, { minMinutes: v })} /></L>
            </div>
          </Card>
        ))}
      </div>
      <Card title="Special service booking: platform fee & GST">
        <p className="mb-4 text-sm text-slate-600">The astrologer sets the charge of each service. These are added on top, and the user sees one final price. The bill shows each part.</p>
        <div className="grid gap-4 md:grid-cols-3">
          <L label="Platform fee (₹ per booking)" hint="0 = no platform fee"><Num value={cfg.service.platformFee} onChange={(v) => svc({ platformFee: v })} /></L>
          <L label="GST (%)" hint="On the charge + platform fee"><Num value={cfg.service.gstPercent} max="100" onChange={(v) => svc({ gstPercent: v })} /></L>
          <L label="Session time (minutes)"><Num value={cfg.service.minutes} min="5" onChange={(v) => svc({ minutes: v })} /></L>
        </div>
        <div className="mt-4 rounded-lg bg-indigo-50 p-4 text-sm text-indigo-900">
          <b>Example: astrologer charge ₹1,000</b>
          {(() => { const fee = Number(cfg.service.platformFee) || 0; const gst = Math.round((1000 + fee) * (Number(cfg.service.gstPercent) || 0)) / 100; return <p className="mt-1">Charge {formatINR(1000)} + platform fee {formatINR(fee)} + GST {formatINR(gst)} · <b>User pays {formatINR(1000 + fee + gst)}</b></p> })()}
        </div>
      </Card>
      <Card title="Offer price (like a sale)">
        <div className="max-w-sm"><L label="Discount on chat / call rates (%)" hint={c.offerPercent > 0 ? `A ₹40/min astrologer shows as ₹40 struck through, ₹${Math.round(40 * (100 - c.offerPercent)) / 100}/min` : '0 = no offer'}><Num value={c.offerPercent} max="90" onChange={(v) => upd({ offerPercent: v })} /></L></div>
        <p className="mt-3 text-xs text-slate-500">The platform bears this discount: the astrologer still earns on the full rate. An offer bigger than your commission means a loss on each session.</p>
      </Card>
      <Card title="GST on consultations">
        <div className="grid gap-4 md:grid-cols-2">
          <L label="GST (%)" hint="0 = no GST on consultations"><Num value={c.gstPercent} max="100" onChange={(v) => upd({ gstPercent: v })} /></L>
          <div className="self-end"><Row label="Price already includes GST" hint="Off = GST is added on top of the price" checked={c.gstInclusive} onChange={(v) => upd({ gstInclusive: v })} /></div>
        </div>
        <div className="mt-4 rounded-lg bg-indigo-50 p-4 text-sm text-indigo-900">
          <b>Example: 10 minutes of chat</b>
          {(() => { const x = sample(c.chat.perMinute); return <p className="mt-1">Price {formatINR(x.base)} · GST {formatINR(x.gst)} · <b>User pays {formatINR(x.total)}</b>{c.chat.perMinute === 0 && <span className="text-indigo-700"> (using ₹10/min as a sample, the astrologer's own rate applies)</span>}</p> })()}
        </div>
      </Card>
    </div>
  )
}

function Session({ cfg, set }) {
  const s = cfg.session
  const upd = (patch) => set((c) => ({ ...c, session: { ...c.session, ...patch } }))
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="When the booked time is over">
        <p className="mb-4 text-sm text-slate-600">The chat locks by itself. The user is shown the price below to continue, or can end the session and tell us why.</p>
        <L label="Time the user has to decide (minutes)" hint="After this the session closes by itself"><Num value={s.graceMinutes} min="1" onChange={(v) => upd({ graceMinutes: v })} /></L>
        <L className="mt-4" label="Refund request: allowed for (hours after the session ends)" hint="0 = users cannot ask for a refund. A request reaches the admin under Disputes; you refund or reject it."><Num value={s.refundHours} min="0" onChange={(v) => upd({ refundHours: v })} /></L>
        <L className="mt-4" label="'Continue' time options (minutes)" hint="Comma separated. The price is the per-minute rate above × minutes (+ GST).">
          <input className={inputClass} value={s.extendOptions.join(', ')} onChange={(e) => upd({ extendOptions: e.target.value.split(',').map((x) => Number(x.trim())).filter((x) => x > 0) })} />
        </L>
      </Card>
      <Card title="Wallet: adding money">
        <p className="mb-4 text-sm text-slate-600">The smallest and largest amount a user can add at one time, and the quick buttons shown on the Wallet screen.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <L label="Smallest amount (₹)"><Num value={cfg.wallet.minTopup} min="1" onChange={(v) => set((c) => ({ ...c, wallet: { ...c.wallet, minTopup: v } }))} /></L>
          <L label="Largest amount (₹)"><Num value={cfg.wallet.maxTopup} min="1" onChange={(v) => set((c) => ({ ...c, wallet: { ...c.wallet, maxTopup: v } }))} /></L>
          <L label="Quick buttons (₹)" hint="Separate with commas, up to 6"><input className={inputClass} value={(cfg.wallet.quickAmounts || []).join(', ')} onChange={(e) => set((c) => ({ ...c, wallet: { ...c.wallet, quickAmounts: e.target.value.split(',').map((x) => Number(x.trim())).filter((x) => Number.isFinite(x) && x > 0) } }))} /></L>
        </div>
      </Card>
      <Card title="Free offers for new users">
        <p className="mb-4 text-sm text-slate-600">A new user's first chat is free. The user pays nothing and the astrologer is still paid their usual share from the platform.</p>
        <label className="flex items-center gap-3 text-sm font-medium text-slate-700"><Switch checked={cfg.freeChat.enabled} onChange={(v) => set((c) => ({ ...c, freeChat: { ...c.freeChat, enabled: v } }))} />First chat free</label>
        <L className="mt-3" label="Free chat length (minutes)"><Num value={cfg.freeChat.minutes} min="1" onChange={(v) => set((c) => ({ ...c, freeChat: { ...c.freeChat, minutes: v } }))} /></L>
        <L className="mt-3" label="Offer valid until (date)" hint="After this date new users pay normally. Leave empty for no end date."><input type="date" className={inputClass} value={cfg.freeChat.until || ''} onChange={(e) => set((c) => ({ ...c, freeChat: { ...c.freeChat, until: e.target.value } }))} /></L>
        <hr className="my-4 border-slate-100" />
        <label className="flex items-center gap-3 text-sm font-medium text-slate-700"><Switch checked={cfg.ai.enabled} onChange={(v) => set((c) => ({ ...c, ai: { ...c.ai, enabled: v } }))} />AI consultation on</label>
        <L className="mt-3" label="Free AI chat time per day (minutes)" hint="A timer starts at the user's first question; the AI chat locks when it ends. 0 = no time limit"><Num value={cfg.ai.freeMinutes} min="0" onChange={(v) => set((c) => ({ ...c, ai: { ...c.ai, freeMinutes: v } }))} /></L>
        <L className="mt-3" label="Free AI questions per user per day" hint="0 turns the free questions off"><Num value={cfg.ai.dailyFree} min="0" onChange={(v) => set((c) => ({ ...c, ai: { ...c.ai, dailyFree: v } }))} /></L>
      </Card>
      <Card title="Reasons shown when the user ends or cancels">
        <p className="mb-3 text-sm text-slate-600">Every answer reaches you as a notification and is saved with the booking.</p>
        <ListEditor items={s.endReasons} onChange={(v) => upd({ endReasons: v })} placeholder="Add a reason…" />
      </Card>
    </div>
  )
}

/** Price, on/off and free period of the Kundli tools and the Kundli PDF. */
function ToolPrices({ cfg, set }) {
  return (
    <div className="mb-4">
      <Card title="Kundli & PDF prices">
        <p className="mb-4 text-sm text-slate-600">Set a price of 0 to keep a tool free. With a price, users pay from their wallet, except until the "free until" date.</p>
        <L className="mb-4" label="GST (%) added on these prices" hint={`0 = no GST. A ₹100 price becomes ₹${100 + (Number(cfg.toolsGstPercent) || 0)} for the user`}><Num value={cfg.toolsGstPercent} max="100" onChange={(v) => set((c) => ({ ...c, toolsGstPercent: v }))} /></L>
        {[['kundli', 'Kundli AI (on screen)'], ['kundliPdf', 'Kundli PDF download'], ['milan', 'Kundli Milan'], ['sketch', 'Partner sketch (AI picture)'], ['palm', 'Palm reading (AI)']].map(([k, name]) => (
          <div key={k} className="mb-4 rounded-xl border border-slate-200 p-3">
            <label className="flex items-center gap-3 text-sm font-semibold text-slate-800"><Switch checked={cfg.tools[k].enabled} onChange={(v) => set((c) => ({ ...c, tools: { ...c.tools, [k]: { ...c.tools[k], enabled: v } } }))} />{name} on</label>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <L label="Price per use (₹)"><Num value={cfg.tools[k].price} min="0" onChange={(v) => set((c) => ({ ...c, tools: { ...c.tools, [k]: { ...c.tools[k], price: v } } }))} /></L>
              <L label="Free until (date)"><input type="date" className={inputClass} value={cfg.tools[k].freeUntil || ''} onChange={(e) => set((c) => ({ ...c, tools: { ...c.tools, [k]: { ...c.tools[k], freeUntil: e.target.value } } }))} /></L>
              {k === 'kundliPdf' && <L label="Free downloads for each user" hint="0 = none. After these, the price applies"><Num value={cfg.tools[k].freeDownloads ?? 0} min="0" onChange={(v) => set((c) => ({ ...c, tools: { ...c.tools, [k]: { ...c.tools[k], freeDownloads: v } } }))} /></L>}
            </div>
          </div>
        ))}
        <p className="text-xs text-slate-500">Rashifal stays free for everyone.</p>
      </Card>
    </div>
  )
}

/** One stage of an order in the cancellation rules. */
const Stage = ({ title, on, onChange, children }) => (
  <div className={cn('rounded-lg border p-3', on ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50')}>
    <div className="flex items-center justify-between gap-2">
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      {onChange && <Switch checked={on} onChange={onChange} />}
    </div>
    <p className={cn('mb-2 text-xs font-bold', on ? 'text-emerald-700' : 'text-rose-700')}>{on ? '✓ Can cancel' : '✕ Cannot cancel'}</p>
    <div className="text-xs text-slate-600">{children}</div>
  </div>
)

function Shop({ cfg, set }) {
  const s = cfg.shop
  const upd = (patch) => set((c) => ({ ...c, shop: { ...c.shop, ...patch } }))
  // the live calculator: a sample cart, worked out the same way the checkout does it
  const [price, setPrice] = useState(500)
  const [qty, setQty] = useState(1)
  const [pay, setPay] = useState('cod')
  const items = (Number(price) || 0) * (Number(qty) || 0)
  const pct = Number(s.gstPercent) || 0
  const gst = s.gstInclusive ? (items * pct) / (100 + pct) : (items * pct) / 100
  const free = items >= (Number(s.freeShippingAbove) || 0)
  const ship = free ? 0 : Number(s.baseCharge) || 0
  const cod = pay === 'cod' && s.codEnabled ? Number(s.codCharge) || 0 : 0
  const fee = Number(s.platformFee) || 0
  const total = items + (s.gstInclusive ? 0 : gst) + ship + cod + fee
  const beforeShip = s.cancelBeforeShip !== false
  const returnsOn = s.returnsEnabled !== false
  const refundOn = s.refundEnabled !== false
  const line = (label, value, note) => (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <span className="text-slate-600">{label}{note && <span className="block text-xs text-slate-400">{note}</span>}</span>
      <span className="whitespace-nowrap font-semibold text-slate-900">{value}</span>
    </div>
  )
  return (
    <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="space-y-3">
        <Card title="GST & platform fee">
          <div className="grid gap-3 sm:grid-cols-2">
            <L label="GST on products (%)" hint="A product or category can have its own"><Num value={s.gstPercent} max="100" onChange={(v) => upd({ gstPercent: v })} /></L>
            <L label="Platform fee (₹ per order)" hint="0 = none"><Num value={s.platformFee} onChange={(v) => upd({ platformFee: v })} /></L>
          </div>
          <div className="mt-3"><Row label="Product prices already include GST" hint="Off = GST is added at checkout" checked={s.gstInclusive} onChange={(v) => upd({ gstInclusive: v })} /></div>
        </Card>
        <Card title="Delivery & Cash on Delivery">
          <div className="grid gap-3 sm:grid-cols-2">
            <L label="Delivery charge (₹)" hint="Per seller's parcel"><Num value={s.baseCharge} onChange={(v) => upd({ baseCharge: v })} /></L>
            <L label="Free delivery from (₹)" hint="Order value of one seller"><Num value={s.freeShippingAbove} onChange={(v) => upd({ freeShippingAbove: v })} /></L>
            <div className="self-end"><Row label="Cash on Delivery" checked={s.codEnabled} onChange={(v) => upd({ codEnabled: v })} /></div>
            <L label="Extra COD charge (₹)"><Num value={s.codCharge} onChange={(v) => upd({ codCharge: v })} /></L>
          </div>
        </Card>
        {/* DELIVERY BOY (OFF): "Delivery boy pay" and "Store pickup point (for distance)" cards were here; see git history */}
        <Card title="Cancellation: till when can the customer cancel?">
          <div className="grid gap-3 md:grid-cols-3">
            <Stage title="1. After ordering" on={beforeShip} onChange={(v) => upd({ cancelBeforeShip: v })}>
              {beforeShip ? (
                <select aria-label="Till when before shipping" className={inputClass} value={s.cancelUntil || 'confirmed'} onChange={(e) => upd({ cancelUntil: e.target.value })}>
                  <option value="placed">Till seller accepts</option>
                  <option value="confirmed">Till it is shipped</option>
                </select>
              ) : <p>The customer cannot cancel before shipping.</p>}
            </Stage>
            <Stage title="2. After shipping" on={!!s.cancelShipped} onChange={(v) => upd({ cancelShipped: v })}>
              <p>{s.cancelShipped ? 'Can cancel while the parcel is on the way. Stock is added back at once, so call the parcel back from the courier.' : 'The parcel is with the courier: cannot cancel.'}</p>
            </Stage>
            <Stage title="3. After delivery" on={false}>
              <p>Cancel is not possible. The customer can only ask for a return{returnsOn ? '' : ', and returns are OFF'}.</p>
            </Stage>
          </div>
        </Card>
        <Card title="Return & refund">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-3">
              <Row label={`Return: ${returnsOn ? 'ON' : 'OFF'}`} hint={returnsOn ? 'Customer can ask; the seller has to accept' : 'No return button for any product'} checked={returnsOn} onChange={(v) => upd({ returnsEnabled: v })} />
              {returnsOn && <L label="Return window (days after delivery)" hint="A category can set its own"><Num value={s.returnWindowDays} max="60" onChange={(v) => upd({ returnWindowDays: v })} /></L>}
            </div>
            <div className="space-y-2">
              <Row label={`Automatic refund: ${refundOn ? 'ON' : 'OFF'}`} hint="On customer cancel or accepted return" checked={refundOn} onChange={(v) => upd({ refundEnabled: v })} />
              <p className={cn('rounded-lg p-3 text-xs', refundOn ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900')}>{refundOn ? "Money paid online goes back to the customer's wallet in full, with delivery and platform fee." : 'Nothing goes back by itself. The order stays "paid" and you have to return the money to the customer yourself.'} Cash on Delivery orders not yet paid have nothing to refund. If the seller or admin cancels, the refund is always given.</p>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Live calculator: what the customer pays" className="xl:sticky xl:top-3">
        <div className="grid grid-cols-2 gap-3">
          <L label="Product price (₹)"><Num value={price} onChange={setPrice} /></L>
          <L label="Quantity"><Num value={qty} onChange={setQty} /></L>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
          {[['cod', 'Cash on Delivery'], ['online', 'Online']].map(([k, l]) => (
            <button key={k} type="button" disabled={k === 'cod' && !s.codEnabled} onClick={() => setPay(k)} className={cn('rounded-md px-2 py-1.5 text-sm font-semibold disabled:opacity-40', pay === k ? 'bg-white text-indigo-900 shadow-sm' : 'text-slate-600')}>{l}</button>
          ))}
        </div>
        <div className="mt-3 divide-y divide-slate-100 text-sm">
          {line('Items', formatINR(items))}
          {line(`GST ${pct}%`, s.gstInclusive ? formatINR(gst) : `+ ${formatINR(gst)}`, s.gstInclusive ? 'already inside the price' : 'added on top')}
          {line('Delivery', free ? 'FREE' : `+ ${formatINR(ship)}`, !free && s.freeShippingAbove > 0 ? `${formatINR(s.freeShippingAbove - items)} more for free delivery` : '')}
          {pay === 'cod' && s.codEnabled && line('COD charge', `+ ${formatINR(cod)}`)}
          {line('Platform fee', `+ ${formatINR(fee)}`)}
        </div>
        <div className="mt-2 flex items-center justify-between rounded-lg bg-indigo-600 px-4 py-3 text-white">
          <span className="font-semibold">Customer pays</span>
          <span className="text-xl font-bold">{formatINR(total)}</span>
        </div>
        <p className="mt-2 text-xs text-slate-500">Coupons and plan benefits, if any, reduce this further.</p>
      </Card>
    </div>
  )
}

function Bill({ cfg, set }) {
  const b = cfg.business
  const upd = (patch) => set((c) => ({ ...c, business: { ...c.business, ...patch } }))
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Business details on the bill">
        <p className="text-sm text-slate-600">Name, address, phone, e-mail and GSTIN are set in one place.</p>
        <a href="/admin/global/business" className="mt-2 inline-block text-sm font-semibold text-indigo-700 underline">Open Business details</a>
        <L className="mt-4" label="Invoice prefix"><input className={inputClass} value={b.invoicePrefix} maxLength={8} onChange={(e) => upd({ invoicePrefix: e.target.value })} /></L>
      </Card>
      <Card title="E-mail to users">
        <Row label="Send e-mails (price, bill, messages)" hint="Goes to the e-mail the user saved in their profile" checked={cfg.email.enabled} onChange={(v) => set((c) => ({ ...c, email: { ...c.email, enabled: v } }))} />
        <div className={cn('mt-4 rounded-lg p-4 text-sm', cfg.mailConfigured ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900')}>
          {cfg.mailConfigured ? 'The mail server is connected. E-mails will be delivered.' : <>The mail server is <b>not connected</b> yet, so no e-mail can leave. Add <code>SMTP_HOST</code>, <code>SMTP_PORT</code>, <code>SMTP_USER</code>, <code>SMTP_PASS</code> and <code>MAIL_FROM</code> to <code>Backend/.env</code> and restart the server.</>}
        </div>
        <p className="mt-4 text-sm text-slate-600">What is sent: a price summary when a consultation is booked, a tax bill when it ends, the closing message, and a bill for every shop order. Write those messages in <b>Global → Messages &amp; Bills</b>.</p>
      </Card>
    </div>
  )
}

/** `only` shows a single tab (no tab bar); `bare` drops the page frame so it can sit inside another page. */
export default function PriceManagement({ initialTab = 'consultation', only, bare }) {
  const [params, setParams] = useSearchParams()
  // the shop's charges live in the E-commerce panel (only="shop"); old links to them are sent there
  const moved = !only && params.get('tab') === 'shop'
  const tab = only || (TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : initialTab)
  const [cfg, setCfg] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { adminAPI.request('GET', '/admin/pricing').then(setCfg).catch((e) => setError(apiError(e, 'Failed to load'))) }, [])
  const set = (fn) => { setCfg(fn); setDirty(true) }
  const save = async () => {
    setSaving(true)
    try { setCfg(await adminAPI.request('PUT', '/admin/pricing', cfg)); setDirty(false); toast.success('Price settings saved. New prices apply immediately.') } catch (e) { toast.error(apiError(e)) } finally { setSaving(false) }
  }

  if (moved) return <Navigate to="/admin/ecommerce/pricing" replace />
  if (error) return <PageShell title="Price Management"><p className="text-rose-600">{error}</p></PageShell>
  if (!cfg) return <div className="flex min-h-[400px] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>

  const pageProps = { cfg, set }
  const saveBtn = <Button variant="gold" loading={saving} disabled={!dirty} onClick={save}>{dirty ? 'Save changes' : 'Saved'}</Button>
  const content = (
    <>
      {!only && (
        <div className="mb-4 flex w-fit max-w-full flex-wrap gap-1 rounded-xl bg-slate-200/70 p-1">
          {TABS.map(([k, l]) => (
            <button key={k} onClick={() => setParams({ tab: k }, { replace: true })} className={cn('rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-all', tab === k ? 'bg-white text-indigo-900 shadow-sm' : 'text-slate-600 hover:text-slate-900')}>{l}</button>
          ))}
        </div>
      )}
      {tab === 'consultation' && <Consultation {...pageProps} />}
      {tab === 'session' && <Session {...pageProps} />}
      {tab === 'reports' && <ToolPrices {...pageProps} />}
      {tab === 'shop' && <Shop {...pageProps} />}
      {tab === 'bill' && <Bill {...pageProps} />}
    </>
  )
  if (bare) return <div><div className="mb-3 flex justify-end">{saveBtn}</div>{content}</div>
  return (
    <PageShell
      title={only === 'shop' ? 'Shop GST & Delivery' : 'Price Management'}
      subtitle={only === 'shop' ? 'GST, delivery, COD, platform fee and returns for every product order, whether the seller is the store, a vendor or an astrologer' : 'Chat, audio and video rates, reports, GST on consultations, bills and e-mails'}
      actions={saveBtn}
    >
      {content}
    </PageShell>
  )
}

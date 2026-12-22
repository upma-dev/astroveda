import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Minus, Plus, Trash2, Gem, Tag, MapPin } from 'lucide-react'
import MapView from '@/shared/components/MapView'
import { currentPlace, savedPlace } from '@/shared/utils/location'
import { toast } from 'sonner'
import useApi from '@/shared/hooks/useApi'
import { appAPI, apiError } from '@/services/api'
import { Button, inputClass } from '@/shared/components/ui'
import { formatINR } from '@/shared/utils/format'
import { cn } from '@/shared/utils/cn'
import { lineKey, useCart } from '@user/context/CartContext'
import { Empty } from '@user/components/common'
import AddressInput from '@user/components/AddressInput'
import { loadCheckout, openCheckout } from '@/services/razorpay'
import { askAppRating } from '@user/components/AppRating'

export default function Cart() {
  const cart = useCart()
  const navigate = useNavigate()
  const me = useApi('/user/me')
  const [addrIndex, setAddrIndex] = useState(0)
  const [custom, setCustom] = useState({ line: '', city: '', pincode: '' })
  const [payment, setPayment] = useState('cod')
  const [coupon, setCoupon] = useState('') // what is typed
  const [applied, setApplied] = useState('') // the code the bill is worked out with
  const offers = useApi('/user/coupons')
  const [busy, setBusy] = useState(false)
  const [quote, setQuote] = useState(null)
  // the exact spot, so the right delivery boys get the order
  const [spot, setSpot] = useState(null) // [lat, lng]

  const [showMap, setShowMap] = useState(false)
  const [locating, setLocating] = useState(false)
  const saved = me.data?.addresses || []
  // the current location is asked for as soon as the cart opens; it can be moved on the map
  const [locationError, setLocationError] = useState('')
  /** Marks the spot and fills the address from it, in place of the old saved one. */
  const takePlace = (p) => {
    setSpot([p.lat, p.lng])
    setCustom((c) => ({ line: c.line || p.line, city: p.city || c.city, pincode: p.pincode || c.pincode }))
    setAddrIndex(-1)
  }
  useEffect(() => {
    const known = savedPlace()
    if (known) takePlace(known)
    else currentPlace().then(takePlace).catch((e) => setLocationError(e.message))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const useSaved = saved.length > 0 && addrIndex >= 0
  const address = useSaved ? saved[addrIndex] : custom

  // The bill (delivery, COD charge, GST) is worked out by the server. It is asked for only when the cart or payment method changes.
  const cartSig = useMemo(() => JSON.stringify(cart.items.map((i) => [i.product._id, i.variant?._id || '', i.qty])), [cart.items])
  useEffect(() => {
    if (cart.items.length === 0) return undefined
    let alive = true
    const t = setTimeout(() => {
      appAPI.post('/user/orders/quote', { items: cart.items.map((i) => ({ productId: i.product._id, variantId: i.variant?._id, qty: i.qty })), paymentMethod: payment, couponCode: applied || undefined, lat: spot?.[0], lng: spot?.[1] })
        .then((q) => alive && setQuote(q)).catch(() => alive && setQuote(null))
    }, 300)
    return () => { alive = false; clearTimeout(t) }
  }, [cartSig, payment, applied, spot]) // eslint-disable-line react-hooks/exhaustive-deps

  const reach = useApi('/user/serviceable', { pincode: address?.pincode || '', lat: spot?.[0] ?? '', lng: spot?.[1] ?? '' })

  if (cart.items.length === 0) {
    return <div className="p-4"><Empty>Your cart is empty.</Empty><Link to="/user/shop" className="mx-auto block w-fit rounded-full bg-amber-400 px-6 py-2 font-semibold text-indigo-950">Browse shop</Link></div>
  }

  const useMyLocation = async () => {
    setLocating(true)
    setLocationError('')
    try {
      const p = await currentPlace()
      setSpot([p.lat, p.lng])
      setCustom({ line: p.line, city: p.city, pincode: p.pincode })
      setAddrIndex(-1)
    } catch (e) {
      setLocationError(e.message)
    }
    setShowMap(true)
    setLocating(false)
  }

  const place = async () => {
    if (!address.line?.trim()) return toast.error('Please enter a delivery address')
    if (coupon.trim() && coupon.trim().toUpperCase() !== applied) return toast.error('Press Apply to use your coupon, or clear the box')
    setBusy(true)
    const body = {
      items: cart.items.map((i) => ({ productId: i.product._id, variantId: i.variant?._id, qty: i.qty })),
      address: { ...address, lat: spot?.[0], lng: spot?.[1] }, couponCode: quote?.coupon || undefined,
    }
    const placed = (orders) => {
      cart.clear()
      askAppRating('order', 2500)
      toast.success(`Order placed${orders.length > 1 ? ` (${orders.length} shipments)` : ''}`)
      navigate('/user/shop/orders')
    }
    try {
      if (payment === 'online') {
        // real payment: the server works out the total, Razorpay takes the money, the server checks it and places the order
        let order = null
        try { [order] = await Promise.all([appAPI.post('/user/orders/razorpay/order', body), loadCheckout()]) } catch (e) { if (e.response?.status !== 501) throw e }
        if (order) {
          return openCheckout(order, {
            description: 'Shop order',
            onPaid: async (res) => {
              setBusy(true)
              try { placed(await appAPI.post('/user/orders/razorpay/verify', res)) } catch (e) { toast.error(apiError(e), { duration: 9000 }) } finally { setBusy(false) }
            },
            onStop: (message, failed) => { setBusy(false); failed ? toast.error(message) : toast(message) },
          })
        }
      }
      placed(await appAPI.post('/user/orders', { ...body, paymentMethod: payment }))
    } catch (e) {
      toast.error(e.response ? apiError(e) : e.message)
    }
    setBusy(false)
  }

  return (
    <div className="space-y-4 p-4 pb-8">
      <h1 className="font-[Outfit] text-xl font-semibold text-indigo-950">Your cart</h1>
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {cart.items.map((line) => { const { product: p, qty, variant } = line; const k = lineKey(line); return (
          <li key={k} className="flex items-center gap-3 p-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-amber-50 text-xl text-amber-400">{p.imageUrl ? <img src={p.imageUrl} alt="" className="h-full w-full object-cover" /> : <Gem className="h-5 w-5" />}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">{p.name}</p>
              {variant && <p className="flex items-center gap-1 text-xs text-slate-500">{variant.colorHex && <span className="h-3 w-3 rounded-full border border-slate-300" style={{ background: variant.colorHex }} />}{variant.label}: {variant.value}</p>}
              <p className="text-sm font-bold text-indigo-800">{formatINR(p.price * qty)}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => cart.setQty(k, qty - 1)} className="rounded-full border p-1" aria-label="Decrease"><Minus className="h-4 w-4" /></button>
              <span className="w-5 text-center text-sm font-semibold">{qty}</span>
              <button onClick={() => cart.setQty(k, qty + 1)} className="rounded-full border p-1" aria-label="Increase"><Plus className="h-4 w-4" /></button>
              <button onClick={() => cart.remove(k)} className="ml-1 text-rose-500" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
            </div>
          </li>
        ) })}
      </ul>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-2 font-semibold text-slate-900">Delivery address</h2>
        {saved.map((a, i) => (
          <label key={i} className={cn('mb-2 flex cursor-pointer gap-2 rounded-xl border p-3 text-sm', addrIndex === i ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200')}>
            <input type="radio" checked={addrIndex === i} onChange={() => setAddrIndex(i)} />
            <span><b>{a.label || 'Address'}</b><br />{a.line}, {a.city} {a.pincode}</span>
          </label>
        ))}
        {saved.length > 0 && (
          <label className={cn('mb-2 flex cursor-pointer gap-2 rounded-xl border p-3 text-sm', addrIndex === -1 ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200')}>
            <input type="radio" checked={addrIndex === -1} onChange={() => setAddrIndex(-1)} /> Use a different address
          </label>
        )}
        {(!useSaved) && (
          <div className="space-y-2">
            {spot && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">📍 Filled from your current location. Please add your house number.</p>}
            {/* a picked street also marks the delivery spot; a picked city alone is too rough for that */}
            <AddressInput className={inputClass} placeholder="House no, street, area" value={custom.line} near={custom.city} onChange={(line) => setCustom({ ...custom, line })} onPick={(p) => { setCustom({ line: p.line || custom.line, city: p.city || custom.city, pincode: p.pincode || custom.pincode }); if (p.line) setSpot([p.lat, p.lng]) }} />
            <AddressInput className={inputClass} placeholder="City" value={custom.city} onChange={(city) => setCustom({ ...custom, city })} onPick={(p) => setCustom({ ...custom, city: p.city || custom.city, pincode: p.pincode || custom.pincode })} />
            <input className={inputClass} placeholder="Pincode" value={custom.pincode} onChange={(e) => setCustom({ ...custom, pincode: e.target.value })} />
          </div>
        )}
        <div className="mt-3 border-t border-slate-100 pt-3">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-800"><MapPin className="h-4 w-4 text-rose-600" />Delivery location {spot && <span className="text-emerald-600">✓ marked</span>}</p>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" loading={locating} onClick={useMyLocation}>Use my location</Button>
            <Button type="button" variant="outline" onClick={() => setShowMap((v) => !v)}>{showMap ? 'Hide map' : 'Mark on map'}</Button>
          </div>
          {locationError && !spot && <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">📍 {locationError}</p>}
          {showMap && (
            <>
              <MapView me={spot} points={spot ? [{ lat: spot[0], lng: spot[1], label: 'Deliver here' }] : []} onPick={(lat, lng) => setSpot([lat, lng])} className="mt-2 h-56 rounded-xl border border-slate-200" />
              <p className="mt-1 text-xs text-slate-500">Zoom in and tap your house.</p>
            </>
          )}
          {reach.data?.zone && <p className="mt-2 text-xs font-medium text-emerald-700">⚡ Our delivery partner reaches you ({reach.data.zone})</p>}
        </div>
        <p className="mt-2 text-xs text-slate-500">Save addresses in Profile to reuse them.</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-2 font-semibold text-slate-900">Payment</h2>
        <div className="grid grid-cols-2 gap-2">
          {[['cod', 'Cash on Delivery'], ['online', 'Pay online']].map(([k, l]) => (
            <button key={k} onClick={() => setPayment(k)} className={cn('rounded-xl border py-3 text-sm font-medium', payment === k ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600')}>{l}</button>
          ))}
        </div>
        {payment === 'online' && <p className="mt-2 text-xs text-amber-700">Test mode until Razorpay is connected.</p>}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-2 flex items-center gap-2 font-semibold text-slate-900"><Tag className="h-4 w-4 text-amber-600" />Coupon <span className="text-xs font-normal text-slate-500">(optional)</span></h2>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setApplied(coupon.trim().toUpperCase()) }}>
          <input className={`${inputClass} uppercase`} aria-label="Coupon code" placeholder="Enter code" value={coupon} onChange={(e) => setCoupon(e.target.value)} />
          <Button type="submit" variant="outline" disabled={!coupon.trim()}>Apply</Button>
        </form>
        {applied && quote?.coupon && <p className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700"><span>✅ {quote.coupon} applied: you save {formatINR(quote.discount)}</span><button type="button" className="text-xs underline" onClick={() => { setApplied(''); setCoupon('') }}>Remove</button></p>}
        {applied && quote?.couponError && <p className="mt-2 text-sm text-rose-600">{quote.couponError}</p>}
        {offers.data?.length > 0 && (
          <ul className="mt-3 space-y-2">
            {offers.data.map((c) => (
              <li key={c._id} className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-amber-400 bg-amber-50 px-3 py-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold tracking-wide text-slate-900">{c.code}</p>
                  <p className="text-xs text-slate-600">{c.type === 'percent' ? `${c.value}% off` : `${formatINR(c.value)} off`}{c.minOrder > 0 ? ` on orders above ${formatINR(c.minOrder)}` : ''}</p>
                </div>
                <button type="button" className="shrink-0 text-sm font-semibold text-indigo-700" onClick={() => { setCoupon(c.code); setApplied(c.code) }}>{quote?.coupon === c.code ? 'Applied' : 'Apply'}</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between"><span className="text-slate-600">Items total</span><b>{formatINR(quote?.subtotal ?? cart.subtotal)}</b></div>
          {quote && <>
            {quote.discount > 0 && <div className="flex justify-between text-emerald-600"><span>Coupon discount ({quote.coupon})</span><b>− {formatINR(quote.discount)}</b></div>}
            <div className="flex justify-between"><span className="text-slate-600">Delivery{quote.distanceKm !== null ? ` (${quote.distanceKm} km)` : ''}{quote.shipments > 1 ? ` (${quote.shipments} shipments)` : ''}</span><b>{quote.shipping > 0 ? formatINR(quote.shipping) : <span className="text-emerald-600">Free</span>}</b></div>
            {quote.codCharge > 0 && <div className="flex justify-between"><span className="text-slate-600">Cash on delivery charge</span><b>{formatINR(quote.codCharge)}</b></div>}
            {quote.platformFee > 0 && <div className="flex justify-between"><span className="text-slate-600">Platform fee</span><b>{formatINR(quote.platformFee)}</b></div>}
            {quote.gst > 0 && <div className="flex justify-between"><span className="text-slate-600">GST{quote.gstInclusive ? ' (included)' : ''}</span><b>{formatINR(quote.gst)}</b></div>}
            <div className="flex justify-between border-t border-slate-100 pt-2 text-base"><span className="font-semibold text-slate-800">To pay</span><b className="text-indigo-800">{formatINR(quote.total)}</b></div>
          </>}
        </div>
        {quote?.needsLocation && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">📍 Mark your delivery location above to get the exact delivery charge.</p>}
        <p className="mt-1 text-xs text-slate-500">The bill is sent to your e-mail.</p>
        <Button variant="gold" className="mt-3 w-full" loading={busy} onClick={place}>Place order</Button>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Plus, Minus, Gem, Star, X, ShieldCheck, Truck, RotateCcw, Lock, MapPin, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import useApi from '@/shared/hooks/useApi'
import AutoScrollRow from '@/shared/components/AutoScrollRow'
import AstrologerSeller from '@/shared/components/AstrologerSeller'
import { formatINR } from '@/shared/utils/format'
import { cn } from '@/shared/utils/cn'
import { lineKey, useCart } from '@user/context/CartContext'
import { currentPlace, savedPlace } from '@/shared/utils/location'
import Posters from '@user/components/Posters'
import { Section, Spinner, ErrorNote, Empty, StaggerList, Item } from '@user/components/common'

function ProductCard({ p, className }) {
  const cart = useCart()
  const navigate = useNavigate()
  const open = () => navigate(`/user/shop/product/${p._id}`)
  const off = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0
  const hasOptions = p.variants?.length > 0
  const line = hasOptions ? null : cart.items.find((i) => i.product._id === p._id)
  const qty = line?.qty || 0
  const price = Math.min(p.price, ...(p.variants || []).filter((v) => v.price > 0).map((v) => v.price))

  const stop = (fn) => (e) => { e.stopPropagation(); fn() }
  const add = () => {
    if (hasOptions) return open() // choose the colour / size first
    if (p.stock <= qty) return toast.error(`Only ${p.stock} available`)
    cart.add(p)
  }

  return (
    <motion.div whileTap={{ scale: 0.98 }} onClick={open} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && open()} className={cn('flex cursor-pointer flex-col rounded-2xl bg-white p-2 shadow-[0_6px_18px_-12px_rgba(30,27,75,.45)] ring-1 ring-slate-200 dark:ring-white/10', className)}>
      <div className="relative aspect-square overflow-hidden rounded-xl bg-gradient-to-br from-indigo-50 to-amber-50">
        {p.imageUrl
          ? <img src={p.imageUrl} alt={p.name} loading="lazy" className="h-full w-full object-cover" />
          : <div className="flex h-full items-center justify-center text-amber-400"><Gem className="h-10 w-10" /></div>}
        {off > 0 && <span className="absolute left-0 top-0 rounded-br-xl rounded-tl-xl bg-violet-600 px-2 py-1 text-center text-[10px] font-black leading-none text-white">{off}%<br />OFF</span>}
        {p.stock <= 0 && <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-xs font-bold text-white">Sold out</span>}
      </div>
      <p className="mt-2 line-clamp-2 min-h-[2.4rem] text-[12.5px] font-semibold leading-snug text-slate-900">{p.name}</p>
      <AstrologerSeller p={p} compact />
      <p className="flex items-center gap-1 text-[10px] text-slate-500">
        {p.reviewCount > 0 && <><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{p.rating} ·</>}
        {p.stock > 0 && p.stock < 5 ? <span className="font-semibold text-amber-600">Only {p.stock} left</span> : hasOptions ? `${p.variants.length} options` : p.category?.name}
      </p>
      <div className="mt-auto flex items-end justify-between gap-1 pt-2">
        <div className="leading-none">
          <p className="font-[Outfit] text-[15px] font-bold text-slate-900">{formatINR(price)}</p>
          {p.mrp > price && <p className="mt-1 text-[11px] text-slate-400 line-through">{formatINR(p.mrp)}</p>}
        </div>
        {p.stock > 0 && (qty > 0 ? (
          <div className="flex h-8 items-center overflow-hidden rounded-lg bg-emerald-600 text-white">
            <button type="button" aria-label="One less" onClick={stop(() => cart.setQty(lineKey(line), qty - 1))} className="px-2"><Minus className="h-3.5 w-3.5" /></button>
            <span className="min-w-4 text-center text-xs font-bold">{qty}</span>
            <button type="button" aria-label="One more" onClick={stop(add)} className="px-2"><Plus className="h-3.5 w-3.5" /></button>
          </div>
        ) : (
          <motion.button type="button" whileTap={{ scale: 0.85 }} onClick={stop(add)} aria-label={`Add ${p.name} to cart`} className="h-8 rounded-lg border border-emerald-600 bg-emerald-50 px-4 text-xs font-black text-emerald-700">ADD</motion.button>
        ))}
      </div>
    </motion.div>
  )
}

/** Round category pictures that drift sideways on their own. */
function CategoryStrip({ cats, active, onPick }) {
  return (
    <AutoScrollRow className="-mx-4 gap-3 px-4 pb-1 pt-2" items={cats} render={(c, i, copy) => {
      const on = active === c._id
      return (
        <motion.button whileTap={{ scale: 0.92 }} onClick={() => onPick(c._id)} tabIndex={copy ? -1 : 0} className="flex w-[66px] shrink-0 flex-col items-center gap-1.5 text-center">
          <span className={cn('flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-amber-100 to-amber-50 p-0.5 dark:from-white/10 dark:to-white/5', on ? 'ring-2 ring-amber-500 ring-offset-2 ring-offset-transparent' : 'ring-1 ring-amber-300/60')}>
            {c.imageUrl ? <img src={c.imageUrl} alt="" loading="lazy" className="h-full w-full rounded-full object-cover" /> : <Gem className="h-6 w-6 text-amber-600" strokeWidth={1.6} />}
          </span>
          <span className={cn('line-clamp-2 text-[11px] leading-tight', on ? 'font-bold text-slate-900' : 'font-medium text-slate-600')}>{c.name}</span>
        </motion.button>
      )
    }} />
  )
}

/** One category's products in a sideways row. */
function Rail({ title, items, onSeeAll }) {
  return (
    <div className="pt-3">
      <div className="mb-2 flex items-center justify-between px-4">
        <h2 className="flex items-center gap-2 font-[Outfit] text-base font-bold text-slate-900"><span className="h-5 w-1.5 rounded-full bg-gradient-to-b from-amber-400 to-rose-500" />{title}</h2>
        {onSeeAll && <button onClick={onSeeAll} className="text-xs font-bold text-amber-600 dark:text-gold">See all →</button>}
      </div>
      <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto px-4 pb-2">
        {items.map((p) => <ProductCard key={p._id} p={p} className="w-[138px] shrink-0 snap-start" />)}
      </div>
    </div>
  )
}

const TRUST = [[ShieldCheck, 'Certified', 'Authentic items'], [Truck, 'Delivered', 'To your door'], [RotateCcw, 'Easy return', 'If not right'], [Lock, 'Secure', 'Safe payment']]

export default function ShopHome() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const category = params.get('category') || ''
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(search.trim()); setPage(1) }, 350)
    return () => clearTimeout(t)
  }, [search])

  const banners = useApi('/user/banners', { section: 'shop' })
  const cats = useApi('/user/shop/categories')
  const { data, loading, error, reload } = useApi('/user/shop/products', { category, search: debounced, page, limit: 50 })
  const pick = (id) => { const n = new URLSearchParams(params); id ? n.set('category', id) : n.delete('category'); setParams(n, { replace: true }); setPage(1) }
  const topCats = (cats.data || []).filter((c) => !c.parent)
  const activeCat = topCats.find((c) => c._id === category)

  // where it goes: the first saved address, and whether our own delivery boys cover it
  const me = useApi('/user/me')
  const address = me.data?.addresses?.[0]
  const [here, setHere] = useState(savedPlace)
  const [locating, setLocating] = useState(false)
  const zone = useApi('/user/serviceable', { pincode: here?.pincode || address?.pincode || '', lat: here?.lat ?? '', lng: here?.lng ?? '' })
  const locate = async () => {
    setLocating(true)
    try { setHere(await currentPlace()) } catch (e) { toast.error(e.message, { duration: 8000 }) }
    setLocating(false)
  }
  // asked once when the shop is first opened
  useEffect(() => { if (!here) currentPlace().then(setHere).catch(() => {}) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const cart = useCart()

  // with nothing picked or searched, the store is shown as one row per category
  const browsing = !category && !debounced
  const rails = browsing ? Object.values((data?.items || []).reduce((m, p) => { const k = p.category?._id || 'other'; (m[k] ||= { id: k, name: p.category?.name || 'More', items: [] }).items.push(p); return m }, {})) : []

  return (
    <div className="pb-6">
      <button onClick={locate} className="flex w-full items-center gap-2 px-4 pt-3 text-left">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-white/10"><MapPin className="h-4 w-4" /></span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block text-[13px] font-bold text-slate-900">{zone.data?.zone ? '⚡ Fast local delivery' : 'Delivery to your door'}</span>
          <span className="block truncate text-[11px] text-slate-500">{locating ? 'Finding your location…' : here ? `Current: ${[here.line, here.city, here.pincode].filter(Boolean).join(', ') || `${here.lat}, ${here.lng}`}` : 'Tap to use your current location'}</span>
        </span>
        <span className="shrink-0 text-xs font-bold text-amber-600">{here ? 'Refresh' : 'Allow'}</span>
      </button>

      {/* search */}
      <div className="sticky top-0 z-20 px-4 py-2 backdrop-blur">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-600" />
          <input className="w-full rounded-2xl border-0 bg-white py-3 pl-11 pr-10 text-sm text-slate-800 shadow-[0_8px_20px_-12px_rgba(30,27,75,.5)] outline-none ring-1 ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-amber-400 dark:bg-[#15103a] dark:text-white dark:ring-white/10" placeholder="Search rudraksha, gemstones, diya…" value={search} onChange={(e) => setSearch(e.target.value)} />
          {search && <button onClick={() => setSearch('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-slate-100 p-1 text-slate-500"><X className="h-3.5 w-3.5" /></button>}
        </div>
      </div>

      <div className="mt-3"><Posters banners={banners.data || []} /></div>

      {/* trust strip */}
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-4">
        {TRUST.map(([Icon, t, d]) => (
          <div key={t} className="flex shrink-0 items-center gap-2 rounded-full bg-white/80 py-1.5 pl-1.5 pr-3.5 ring-1 ring-amber-200/80 dark:bg-white/5 dark:ring-white/10">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-indigo-950"><Icon className="h-3.5 w-3.5" /></span>
            <span className="leading-tight"><span className="block text-[11px] font-semibold text-slate-800 dark:text-white/85">{t}</span><span className="block text-[9px] text-slate-500 dark:text-white/50">{d}</span></span>
          </div>
        ))}
      </div>

      {/* categories */}
      <Section title="Shop by Category" className="pt-4">
        <CategoryStrip cats={[{ _id: '', name: 'All', imageUrl: '' }, ...topCats]} active={category} onPick={pick} />
      </Section>

      {loading && <Spinner />}
      {error && <ErrorNote message={error} onRetry={reload} />}
      {!loading && data?.items.length === 0 && <Empty>No products found.</Empty>}

      {!loading && browsing && rails.map((r) => <Rail key={r.id} title={r.name} items={r.items} onSeeAll={r.id !== 'other' ? () => pick(r.id) : undefined} />)}

      {!loading && data && !browsing && data.items.length > 0 && (
        <div className="px-4 pt-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-[Outfit] text-base font-bold text-slate-900">{activeCat ? activeCat.name : 'Search results'}</h2>
            <span className="text-xs font-semibold text-amber-600 dark:text-gold">{data.total} items</span>
          </div>
          <StaggerList key={`${category}-${debounced}-${page}`} className="grid grid-cols-2 gap-3">
            {data.items.map((p) => <Item key={p._id}><ProductCard p={p} className="h-full" /></Item>)}
          </StaggerList>
        </div>
      )}

      {data?.pages > 1 && (
        <div className="mt-5 flex items-center justify-between px-4 text-sm">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-full bg-white px-5 py-2 font-medium text-indigo-950 shadow ring-1 ring-amber-300/70 disabled:opacity-40">Prev</button>
          <span className="text-xs text-slate-500">Page {page} of {data.pages}</span>
          <button disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)} className="rounded-full bg-gradient-to-br from-amber-300 to-amber-500 px-5 py-2 font-semibold text-indigo-950 shadow disabled:opacity-40">Next</button>
        </div>
      )}

      {/* what is in the cart, always one tap away (room is left for the assistant button) */}
      <AnimatePresence>
        {cart.count > 0 && (
          <motion.button initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} onClick={() => navigate('/user/shop/cart')} className="sticky bottom-3 z-30 ml-3 mt-4 flex w-[calc(100%-5.5rem)] items-center justify-between rounded-2xl bg-emerald-600 px-4 py-3 text-white shadow-xl">
            <span className="text-left leading-tight"><span className="block text-xs font-medium text-white/80">{cart.count} item{cart.count > 1 ? 's' : ''}</span><span className="block text-sm font-bold">{formatINR(cart.subtotal)}</span></span>
            <span className="flex items-center gap-1 text-sm font-bold">View cart<ChevronRight className="h-4 w-4" /></span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}

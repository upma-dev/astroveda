import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Camera, Check, Gem, Loader2, ShoppingBag, Star, X } from 'lucide-react'
import { toast } from 'sonner'
import useApi from '@/shared/hooks/useApi'
import { appAPI, apiError, uploadImage } from '@/services/api'
import shrinkImage from '@/shared/utils/shrinkImage'
import { Button, inputClass } from '@/shared/components/ui'
import AstrologerSeller from '@/shared/components/AstrologerSeller'
import { formatDate, formatINR } from '@/shared/utils/format'
import { cn } from '@/shared/utils/cn'
import { lineKey, useCart } from '@user/context/CartContext'
import { Spinner, ErrorNote } from '@user/components/common'

const Stars = ({ value, className }) => (
  <span className={cn('inline-flex', className)}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cn('h-4 w-4', n <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-slate-300')} />)}</span>
)

/** One product: photos, options (colour / size), price, description, rating and what other customers said. */
export default function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const cart = useCart()
  const { data: p, loading, error, reload, setData } = useApi(`/user/shop/products/${id}`)
  const [chosen, setChosen] = useState(null)
  const [review, setReview] = useState({ rating: 5, text: '' })
  const [busy, setBusy] = useState(false)
  const [photos, setPhotos] = useState([])
  const [uploading, setUploading] = useState(false)
  const [added, setAdded] = useState(false)

  const variants = useMemo(() => p?.variants || [], [p])
  const variant = variants.find((v) => v._id === chosen) || null
  const stock = variant ? variant.stock : p?.stock ?? 0
  const price = variant && variant.price > 0 ? variant.price : p?.price ?? 0
  const inCart = p ? cart.items.find((i) => lineKey(i) === `${p._id}:${variant?._id || ''}`)?.qty || 0 : 0

  if (loading) return <Spinner />
  if (error || !p) return <ErrorNote message={error || 'Product not found'} onRetry={reload} />

  const off = p.mrp > price ? Math.round(((p.mrp - price) / p.mrp) * 100) : 0
  const image = variant?.imageUrl || p.imageUrl
  const groups = [...new Set(variants.map((v) => v.label))]

  const add = () => {
    if (variants.length && !variant) return toast.error(`Please choose ${groups.join(' / ').toLowerCase()} first`)
    if (stock <= inCart) return toast.error('No more stock available')
    cart.add(p, variant)
    setAdded(true)
    setTimeout(() => setAdded(false), 1200)
  }
  const addPhotos = async (e) => {
    const files = [...e.target.files].slice(0, 3 - photos.length)
    e.target.value = ''
    setUploading(true)
    try {
      for (const file of files) {
        const { url } = await uploadImage(await shrinkImage(file), '/user/uploads')
        setPhotos((list) => [...list, url].slice(0, 3))
      }
    } catch (err) { toast.error(apiError(err, 'Upload failed')) } finally { setUploading(false) }
  }
  const submitReview = async () => {
    setBusy(true)
    try { setData(await appAPI.post(`/user/shop/products/${p._id}/reviews`, { ...review, images: photos })); setPhotos([]); toast.success('Thanks for your review') } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }

  return (
    <div>
      <div className="relative bg-gradient-to-br from-indigo-50 to-amber-50">
        <button onClick={() => navigate(-1)} aria-label="Back" className="absolute left-3 top-3 z-10 rounded-full bg-white/90 p-2 text-black shadow"><ArrowLeft className="h-5 w-5" /></button>
        <div className="flex h-80 items-center justify-center overflow-hidden">
          {image ? <img src={image} alt={p.name} className="h-full w-full object-contain" /> : <Gem className="h-16 w-16 text-amber-400" />}
        </div>
        {off > 0 && <span className="absolute bottom-3 left-3 rounded-full bg-rose-600 px-2.5 py-1 text-xs font-bold text-white">{off}% OFF</span>}
      </div>

      <div className="space-y-4 p-4">
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{p.category?.name}</p>
          <AstrologerSeller p={p} />
          <h1 className="mt-2 font-[Outfit] text-xl font-semibold text-indigo-950">{p.name}</h1>
          <div className="mt-1 flex items-center gap-2 text-sm">
            <Stars value={p.rating} /><span className="text-slate-500">{p.reviewCount > 0 ? `${p.rating} · ${p.reviewCount} review${p.reviewCount > 1 ? 's' : ''}` : 'No reviews yet'}</span>
          </div>
          <div className="mt-2 flex items-end gap-2">
            <span className="text-2xl font-bold text-indigo-800">{formatINR(price)}</span>
            {p.mrp > price && <span className="text-sm text-slate-400 line-through">{formatINR(p.mrp)}</span>}
          </div>
          <p className={cn('mt-1 text-xs font-medium', stock === 0 ? 'text-rose-600' : stock < 5 ? 'text-amber-600' : 'text-emerald-600')}>{variants.length && !variant ? 'Choose an option' : stock === 0 ? 'Out of stock' : stock < 5 ? `Only ${stock} left` : 'In stock'}</p>
        </div>

        {groups.map((g) => (
          <div key={g}>
            <p className="mb-2 text-sm font-semibold text-slate-700">{g}{variant && variant.label === g ? `: ${variant.value}` : ''}</p>
            <div className="flex flex-wrap gap-2">
              {variants.filter((v) => v.label === g).map((v) => (
                <button key={v._id} disabled={v.stock === 0} onClick={() => setChosen(v._id)} className={cn('relative inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium disabled:opacity-40', chosen === v._id ? 'border-indigo-600 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-200' : 'border-slate-200 text-slate-700')}>
                  {v.colorHex && <span className="h-5 w-5 rounded-full border border-slate-300" style={{ background: v.colorHex }} />}
                  {v.value}{v.stock === 0 && <span className="text-[10px] text-rose-600">sold out</span>}
                </button>
              ))}
            </div>
          </div>
        ))}

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="mb-1 font-semibold text-slate-900">Description</h2>
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">{p.description || 'No description added yet.'}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="mb-2 font-semibold text-slate-900">Reviews</h2>
          {p.reviews.length === 0 && <p className="text-sm text-slate-500">{p.canReview ? 'Your order was delivered. Be the first to review it.' : 'No reviews yet. Buyers can review after delivery.'}</p>}
          <ul className="divide-y divide-slate-100">
            {p.reviews.map((r, i) => (
              <li key={i} className="py-2.5 text-sm">
                <div className="flex items-center justify-between"><b className="text-slate-800">{r.customerName}</b><Stars value={r.rating} /></div>
                {r.text && <p className="mt-0.5 text-slate-600">{r.text}</p>}
                {r.images?.length > 0 && (
                  <div className="mt-2 flex gap-2">
                    {r.images.map((src) => <a key={src} href={src} target="_blank" rel="noreferrer"><img src={src} alt={`Photo from ${r.customerName}`} loading="lazy" className="h-16 w-16 rounded-lg object-cover" /></a>)}
                  </div>
                )}
                <p className="text-[11px] text-slate-400">{formatDate(r.createdAt)}</p>
              </li>
            ))}
          </ul>
          {p.canReview && (
            <div className="mt-3 rounded-xl bg-slate-50 p-3">
              <p className="mb-1 text-sm font-semibold text-slate-700">Rate this product</p>
              <div className="mb-2 flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setReview((r) => ({ ...r, rating: n }))} aria-label={`${n} stars`}><Star className={cn('h-7 w-7', n <= review.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300')} /></button>)}</div>
              <textarea className={inputClass} rows={2} maxLength={600} placeholder="Share your experience (optional)" value={review.text} onChange={(e) => setReview((r) => ({ ...r, text: e.target.value }))} />
              <div className="mt-2 flex flex-wrap gap-2">
                {photos.map((src) => (
                  <span key={src} className="relative">
                    <img src={src} alt="Your photo" className="h-16 w-16 rounded-lg object-cover" />
                    <button type="button" aria-label="Remove photo" onClick={() => setPhotos((list) => list.filter((x) => x !== src))} className="absolute -right-1.5 -top-1.5 rounded-full bg-rose-600 p-0.5 text-white"><X className="h-3 w-3" /></button>
                  </span>
                ))}
                {photos.length < 3 && (
                  <label className="flex h-16 w-16 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 text-[10px] text-slate-500">
                    {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <><Camera className="h-5 w-5" />Add photo</>}
                    <input type="file" accept="image/*" multiple className="hidden" disabled={uploading} onChange={addPhotos} />
                  </label>
                )}
              </div>
              <Button variant="gold" className="mt-2" loading={busy} disabled={uploading} onClick={submitReview}>Submit review</Button>
            </div>
          )}
        </div>
      </div>

      {/* sticks to the bottom of the app frame, above the tabs, never wider than the phone view */}
      <div className="sticky bottom-0 z-30 border-t border-slate-200 bg-white p-3">
        <div className="flex gap-2">
          <button onClick={add} disabled={stock === 0 && (!variants.length || Boolean(variant))} className={cn('flex flex-1 items-center justify-center gap-2 rounded-xl py-3 font-semibold text-indigo-950 disabled:opacity-50', added ? 'bg-emerald-400' : 'bg-amber-400')}>
            {added ? <><Check className="h-5 w-5" />Added</> : <><ShoppingBag className="h-5 w-5" />Add to cart · {formatINR(price)}</>}
          </button>
          {cart.count > 0 && <button onClick={() => navigate('/user/shop/cart')} className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 font-semibold text-indigo-800">Cart ({cart.count})</button>}
        </div>
      </div>
    </div>
  )
}

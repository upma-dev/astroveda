import { useState } from 'react'
import { Camera, Loader2, Star, X } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import { apiError, uploadImage } from '@/services/api'
import { Button, inputClass } from '@/shared/components/ui'
import shrinkImage from '@/shared/utils/shrinkImage'
import { cn } from '@/shared/utils/cn'

// what each number of stars means, shown the moment it is tapped
const MOODS = [
  ['🤔', 'Tap a star to rate', 'text-slate-500'],
  ['😡', 'Very bad', 'text-rose-600'],
  ['😕', 'Not good', 'text-rose-600'],
  ['🙂', 'It was okay', 'text-amber-600'],
  ['😄', 'Good, I liked it', 'text-emerald-600'],
  ['🤩', 'Loved it!', 'text-emerald-600'],
]

/** Stars, a few words and up to 3 photos. `onSubmit({ rating, text, images })` saves them. */
export default function ReviewForm({ onSubmit }) {
  const [rating, setRating] = useState(0) // nothing is chosen for the shopper
  const [hover, setHover] = useState(0)
  const [text, setText] = useState('')
  const [photos, setPhotos] = useState([])
  const [uploading, setUploading] = useState(false)
  const [busy, setBusy] = useState(false)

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
  const submit = async () => {
    setBusy(true)
    try { await onSubmit({ rating, text, images: photos }); toast.success('Thanks for your review') } catch (e) { toast.error(apiError(e)) } finally { setBusy(false) }
  }

  const shown = hover || rating
  const [emoji, words, tone] = MOODS[shown]

  return (
    <div>
      <div className="mb-3 rounded-2xl bg-amber-50 px-3 py-4 text-center">
        <div className="flex h-14 items-center justify-center" aria-hidden>
          <AnimatePresence mode="wait">
            <motion.span key={shown} initial={{ scale: 0.3, rotate: -25, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} exit={{ scale: 0.3, opacity: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 18, duration: 0.15 }} className="text-5xl leading-none">{emoji}</motion.span>
          </AnimatePresence>
        </div>
        <p aria-live="polite" className={cn('mt-1 text-sm font-bold', tone)}>{words}</p>
        <div className="mt-2 flex justify-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <motion.button key={n} type="button" whileTap={{ scale: 1.4 }} whileHover={{ scale: 1.15 }} onMouseEnter={() => setHover(n)} onClick={() => setRating(n)} aria-label={`${n} stars`} aria-pressed={rating === n} className="p-1">
              <Star className={cn('h-9 w-9 transition-colors', n <= shown ? 'fill-amber-400 text-amber-400' : 'text-slate-300')} />
            </motion.button>
          ))}
        </div>
      </div>
      <textarea className={inputClass} rows={2} maxLength={600} placeholder="Share your experience (optional)" value={text} onChange={(e) => setText(e.target.value)} />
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
      <Button variant="gold" className="mt-2" loading={busy} disabled={uploading || !rating} onClick={submit}>Submit review</Button>
    </div>
  )
}

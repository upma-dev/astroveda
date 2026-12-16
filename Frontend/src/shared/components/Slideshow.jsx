import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

/** Full-bleed photo background: cross-fades between images with a slow zoom. */
export default function Slideshow({ images = [], interval = 5500 }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    images.forEach((src) => { const img = new Image(); img.src = src }) // preload so fades don't flash
    if (images.length < 2) return undefined
    const t = setInterval(() => setI((n) => (n + 1) % images.length), interval)
    return () => clearInterval(t)
  }, [images, interval])

  if (!images.length) return null
  return (
    <div className="absolute inset-0 overflow-hidden bg-brand-950">
      <AnimatePresence initial={false}>
        <motion.img
          key={`${i}-${images[i % images.length]}`}
          src={images[i % images.length]}
          alt=""
          initial={{ opacity: 0, scale: 1.02 }}
          animate={{ opacity: 1, scale: 1.14 }}
          exit={{ opacity: 0 }}
          transition={{ opacity: { duration: 1.2 }, scale: { duration: (interval + 1200) / 1000, ease: 'linear' } }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      </AnimatePresence>
    </div>
  )
}

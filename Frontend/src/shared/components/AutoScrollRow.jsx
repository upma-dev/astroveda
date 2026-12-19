import { useEffect, useRef } from 'react'
import { cn } from '@/shared/utils/cn'
import { isTouch } from '@/shared/utils/touch'

/**
 * Horizontal row that drifts sideways on its own and loops forever. It pauses while the person touches, drags or hovers it
 * and resumes a moment later. Pass `items` (rendered by `render(item, index)`) so the list can be repeated for a seamless loop.
 * When everything fits on screen it does not move.
 */
export default function AutoScrollRow({ items, render, speed = 0.5, minItems = 4, className }) {
  const ref = useRef(null)
  const paused = useRef(false)
  // on a phone the row only moves with the finger: drifting by itself fights the swipe and keeps the screen busy
  const loop = !isTouch && items.length > minItems
  useEffect(() => {
    const el = ref.current
    if (!el || !loop) return undefined
    let raf
    let resume
    const tick = () => {
      if (!paused.current) {
        el.scrollLeft += speed
        const half = el.scrollWidth / 2
        if (el.scrollLeft >= half) el.scrollLeft -= half // the second copy is identical to the first, so the jump is invisible
      }
      raf = requestAnimationFrame(tick)
    }
    const hold = () => { paused.current = true; clearTimeout(resume) }
    const release = () => { clearTimeout(resume); resume = setTimeout(() => { paused.current = false }, 1800) }
    const evs = [['pointerdown', hold], ['pointerenter', hold], ['pointerleave', release], ['pointerup', release], ['touchend', release]]
    evs.forEach(([e, f]) => el.addEventListener(e, f))
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); clearTimeout(resume); evs.forEach(([e, f]) => el.removeEventListener(e, f)) }
  }, [loop, speed])

  const all = loop ? [...items, ...items] : items
  return (
    <div ref={ref} className={cn('no-scrollbar flex overflow-x-auto', className)}>
      {all.map((it, i) => <div key={i} aria-hidden={i >= items.length || undefined} className="flex shrink-0">{render(it, i % items.length, i >= items.length)}</div>)}
    </div>
  )
}

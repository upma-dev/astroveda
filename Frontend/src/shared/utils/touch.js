/** A phone or tablet (finger, not mouse). Screens use it to skip effects that make weaker phones stutter. */
export const isTouch = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: coarse)').matches)

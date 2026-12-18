import { useEffect } from 'react'
import { startTranslating } from './translate'

/** Keeps the screen that uses it in the chosen language. */
/** `role` ('user' / 'vendor') also translates names and new text on the fly; admin screens use the ready list only. */
export default function useTranslation(role) {
  useEffect(() => {
    let stop = null
    let left = false
    startTranslating(role).then((s) => { if (left) s(); else stop = s })
    return () => { left = true; stop?.() }
  }, [role])
}

import { Power } from 'lucide-react'

/** Shown instead of an app the admin has switched off. */
export default function AppClosed({ message }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-gradient-to-b from-[#fffdf6] to-[#ffdca8] p-6 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-orange-600 shadow"><Power className="h-7 w-7" /></span>
      <h1 className="text-xl font-bold text-[#4a2a0a]">We will be back soon</h1>
      <p className="max-w-xs text-sm text-amber-900">{message || 'This is switched off for now. Please try again later.'}</p>
    </div>
  )
}

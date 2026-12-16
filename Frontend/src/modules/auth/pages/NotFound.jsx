import { Link } from 'react-router-dom'

const LINKS = [
  ['User app', '/user'],
  ['Astrologer login', '/astrologer/login'],
  ['Vendor login', '/vendor/login'],
  ['Admin panel', '/admin'],
]

/** Shown for any address that is not a page, instead of silently landing in the user app. */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-brand-800 via-brand-900 to-brand-950 p-6 text-center text-white">
      <p className="font-[Outfit] text-6xl font-bold text-gold">404</p>
      <h1 className="mt-2 font-[Outfit] text-xl font-semibold">This page does not exist</h1>
      <p className="mt-1 text-sm text-indigo-200/80">Check the address, or open one of the apps:</p>
      <div className="mt-6 grid w-full max-w-sm gap-2">
        {LINKS.map(([label, to]) => <Link key={to} to={to} className="rounded-xl bg-white/10 px-4 py-3 text-sm font-medium ring-1 ring-white/15 hover:bg-white/15">{label}<span className="ml-2 text-xs text-white/50">{to}</span></Link>)}
      </div>
    </div>
  )
}
